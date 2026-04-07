#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# AIaaS — Deploy to Mac Mini
# Transfers project files from your development machine to the Mac Mini.
#
# Usage:
#   ./setup/deploy.sh user@mac-mini-ip
#   ./setup/deploy.sh user@100.x.y.z          # Tailscale IP
#   ./setup/deploy.sh user@mac-mini.local      # Bonjour/mDNS
#
# Options:
#   --dry-run    Show what would be transferred without doing it
#   --key PATH   Specify SSH identity file
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

log()   { echo -e "${CYAN}[Deploy]${NC} $*"; }
ok()    { echo -e "${GREEN}  ✓${NC} $*"; }
warn()  { echo -e "${YELLOW}  ⚠${NC} $*"; }
fail()  { echo -e "${RED}  ✗${NC} $*"; exit 1; }

# ── Parse args ───────────────────────────────────────────────────────────
TARGET=""
DRY_RUN=""
SSH_KEY=""

while [[ $# -gt 0 ]]; do
    case $1 in
        --dry-run)  DRY_RUN="--dry-run"; shift ;;
        --key)      SSH_KEY="-e \"ssh -i $2\""; shift 2 ;;
        -*)         fail "Unknown option: $1" ;;
        *)          TARGET="$1"; shift ;;
    esac
done

if [ -z "$TARGET" ]; then
    echo ""
    echo -e "${BOLD}Usage:${NC} ./setup/deploy.sh user@mac-mini-address"
    echo ""
    echo "  Examples:"
    echo "    ./setup/deploy.sh john@192.168.1.50"
    echo "    ./setup/deploy.sh john@100.64.0.2        # Tailscale"
    echo "    ./setup/deploy.sh john@mac-mini.local     # Bonjour"
    echo ""
    echo "  Options:"
    echo "    --dry-run    Preview without transferring"
    echo "    --key PATH   SSH identity file"
    echo ""
    exit 1
fi

# ── Resolve project directory ────────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
REMOTE_DIR="~/Desktop/Projects/AIaaS"

echo ""
echo -e "${BOLD}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BOLD}║    🚀  AIaaS — Deploy to Mac Mini                      ║${NC}"
echo -e "${BOLD}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""

if [ -n "$DRY_RUN" ]; then
    warn "DRY RUN — no files will be transferred"
    echo ""
fi

# ── Step 1: Test SSH connectivity ────────────────────────────────────────
log "Testing SSH connection to $TARGET..."
if ssh -o ConnectTimeout=5 -o BatchMode=yes "$TARGET" "echo ok" &>/dev/null; then
    ok "SSH connection successful"
else
    fail "Cannot connect to $TARGET via SSH.\n  Make sure:\n  1. SSH is enabled on the Mac Mini\n  2. Your SSH key is authorized\n  3. The address is correct\n  Try: ssh-copy-id $TARGET"
fi

# ── Step 2: Create remote directories ───────────────────────────────────
log "Creating remote directories..."
ssh "$TARGET" "mkdir -p $REMOTE_DIR/{setup,workspace,dashboard/components}"
ok "Remote directories ready"

# ── Step 3: Transfer project files ───────────────────────────────────────
log "Transferring project files..."

rsync -avz --progress $DRY_RUN \
    --exclude '.DS_Store' \
    --exclude 'node_modules' \
    --exclude '.git' \
    --exclude '*.log' \
    "$PROJECT_DIR/" \
    "$TARGET:$REMOTE_DIR/"

ok "Files transferred to $TARGET:$REMOTE_DIR"

# ── Step 4: Set permissions ──────────────────────────────────────────────
if [ -z "$DRY_RUN" ]; then
    log "Setting script permissions..."
    ssh "$TARGET" "chmod +x $REMOTE_DIR/setup/*.sh 2>/dev/null || true"
    ok "Permissions set"
fi

# ── Step 5: Copy workspace files to OpenClaw directory ───────────────────
if [ -z "$DRY_RUN" ]; then
    log "Installing workspace files to ~/.openclaw/workspace/..."
    ssh "$TARGET" "
        mkdir -p ~/.openclaw/workspace/memory
        for f in SOUL.md AGENTS.md MEMORY.md USER.md; do
            if [ -f $REMOTE_DIR/workspace/\$f ]; then
                if [ -f ~/.openclaw/workspace/\$f ]; then
                    cp ~/.openclaw/workspace/\$f ~/.openclaw/workspace/\${f}.bak 2>/dev/null || true
                fi
                cp $REMOTE_DIR/workspace/\$f ~/.openclaw/workspace/\$f
            fi
        done
        echo 'done'
    "
    ok "Workspace files installed"
fi

# ── Summary ──────────────────────────────────────────────────────────────
echo ""
echo -e "${BOLD}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BOLD}║    ✅  Deployment Complete!                             ║${NC}"
echo -e "${BOLD}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "  ${CYAN}Files deployed to:${NC}  $TARGET:$REMOTE_DIR"
echo ""
echo -e "  ${BOLD}Next steps on the Mac Mini:${NC}"
echo "  1. SSH into the Mac Mini:  ssh $TARGET"
echo "  2. Run the installer:      cd $REMOTE_DIR && ./setup/install.sh"
echo "  3. Open the dashboard:     open dashboard/index.html"
echo ""
echo -e "  ${BOLD}Or run everything remotely:${NC}"
echo "  ssh $TARGET 'cd $REMOTE_DIR && ./setup/install.sh'"
echo ""
