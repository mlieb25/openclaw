#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# AIaaS — Mac Mini + OpenClaw Bootstrap Installer
# Run this on the Mac Mini to set up the entire agent foundation.
# Usage:  chmod +x install.sh && ./install.sh
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

# ── Colors ───────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m' # No Color

log()   { echo -e "${CYAN}[AIaaS]${NC} $*"; }
ok()    { echo -e "${GREEN}  ✓${NC} $*"; }
warn()  { echo -e "${YELLOW}  ⚠${NC} $*"; }
fail()  { echo -e "${RED}  ✗${NC} $*"; exit 1; }

# ── Banner ───────────────────────────────────────────────────────────────────
echo ""
echo -e "${BOLD}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BOLD}║    🤖  AIaaS — Private AI Agent Server Setup           ║${NC}"
echo -e "${BOLD}║    Mac Mini + OpenClaw Foundation Installer             ║${NC}"
echo -e "${BOLD}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""

# ── Step 1: Check / Install Node.js ──────────────────────────────────────────
REQUIRED_NODE_MAJOR=22

log "Checking Node.js..."
if command -v node &>/dev/null; then
    NODE_VERSION=$(node --version | sed 's/v//')
    NODE_MAJOR=$(echo "$NODE_VERSION" | cut -d. -f1)
    if (( NODE_MAJOR >= REQUIRED_NODE_MAJOR )); then
        ok "Node.js v${NODE_VERSION} detected (≥ ${REQUIRED_NODE_MAJOR} required)"
    else
        warn "Node.js v${NODE_VERSION} is too old (need ≥ ${REQUIRED_NODE_MAJOR})"
        log "Attempting upgrade via nvm..."

        if command -v nvm &>/dev/null || [ -s "$HOME/.nvm/nvm.sh" ]; then
            # shellcheck source=/dev/null
            [ -s "$HOME/.nvm/nvm.sh" ] && source "$HOME/.nvm/nvm.sh"
            nvm install 22
            nvm use 22
            nvm alias default 22
            ok "Upgraded to Node.js $(node --version)"
        else
            warn "nvm not found. Installing nvm first..."
            curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
            export NVM_DIR="$HOME/.nvm"
            # shellcheck source=/dev/null
            [ -s "$NVM_DIR/nvm.sh" ] && source "$NVM_DIR/nvm.sh"
            nvm install 22
            nvm use 22
            nvm alias default 22
            ok "Installed nvm + Node.js $(node --version)"
        fi
    fi
else
    warn "Node.js not found. Installing via nvm..."
    curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
    export NVM_DIR="$HOME/.nvm"
    # shellcheck source=/dev/null
    [ -s "$NVM_DIR/nvm.sh" ] && source "$NVM_DIR/nvm.sh"
    nvm install 22
    nvm use 22
    nvm alias default 22
    ok "Installed nvm + Node.js $(node --version)"
fi

# ── Step 2: Install OpenClaw ─────────────────────────────────────────────────
log "Installing OpenClaw CLI..."
if command -v openclaw &>/dev/null; then
    CURRENT_VER=$(openclaw --version 2>/dev/null || echo "unknown")
    ok "OpenClaw already installed (${CURRENT_VER}). Updating..."
    npm install -g openclaw@latest
else
    npm install -g openclaw@latest
fi
ok "OpenClaw CLI installed: $(openclaw --version 2>/dev/null || echo 'ready')"

# ── Step 3: Install Ollama (Free Local LLM) ─────────────────────────────────
log "Checking Ollama (local LLM runtime)..."
if command -v ollama &>/dev/null; then
    ok "Ollama is already installed"
else
    log "Installing Ollama..."
    if command -v brew &>/dev/null; then
        brew install ollama
    else
        curl -fsSL https://ollama.com/install.sh | bash
    fi
    ok "Ollama installed"
fi

# Start Ollama service if not running
if ! pgrep -x "ollama" &>/dev/null; then
    log "Starting Ollama service..."
    ollama serve &>/dev/null &
    sleep 2
    ok "Ollama service started"
else
    ok "Ollama service is running"
fi

# Pull the default model
log "Pulling llama3.1:8b model (this may take a few minutes on first run)..."
ollama pull llama3.1:8b 2>/dev/null && ok "Model llama3.1:8b ready" || warn "Model pull failed — you can run 'ollama pull llama3.1:8b' manually"

# ── Step 4: Workspace Setup ─────────────────────────────────────────────────
WORKSPACE_DIR="$HOME/.openclaw/workspace"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

log "Setting up agent workspace..."
mkdir -p "$WORKSPACE_DIR"
mkdir -p "$WORKSPACE_DIR/memory"

# Copy workspace files if they exist in our project
if [ -d "$SCRIPT_DIR/workspace" ]; then
    for f in SOUL.md AGENTS.md MEMORY.md USER.md; do
        if [ -f "$SCRIPT_DIR/workspace/$f" ]; then
            if [ -f "$WORKSPACE_DIR/$f" ]; then
                warn "$f already exists in workspace — backing up to ${f}.bak"
                cp "$WORKSPACE_DIR/$f" "$WORKSPACE_DIR/${f}.bak"
            fi
            cp "$SCRIPT_DIR/workspace/$f" "$WORKSPACE_DIR/$f"
            ok "Installed $f"
        fi
    done
else
    warn "No workspace/ directory found in project. Skipping file copy."
    warn "You can manually copy workspace files later."
fi

# ── Step 5: Apply Reference Config ──────────────────────────────────────────
CONFIG_DIR="$HOME/.openclaw"
CONFIG_FILE="$CONFIG_DIR/openclaw.json"

log "Checking OpenClaw configuration..."
if [ -f "$CONFIG_FILE" ]; then
    ok "Config already exists at $CONFIG_FILE"
    warn "Review setup/openclaw-config.jsonc for recommended settings"
else
    log "No config found. The onboarding wizard will create one."
fi

# ── Step 6: Run Onboarding ──────────────────────────────────────────────────
log "Running OpenClaw onboarding wizard..."
echo ""
echo -e "${BOLD}The onboarding wizard will now guide you through:${NC}"
echo "  1. Model provider setup (Ollama is pre-installed & free)"
echo "  2. Daemon setup (auto-start on boot)"
echo "  3. Gateway password setup"
echo ""
echo -e "${YELLOW}Press Enter to start the wizard, or Ctrl+C to skip...${NC}"
read -r

openclaw onboard --install-daemon

# ── Step 6: Verify Gateway ──────────────────────────────────────────────────
log "Verifying gateway status..."
sleep 2

if openclaw gateway status &>/dev/null; then
    ok "Gateway is running!"
    echo ""
    openclaw gateway status
else
    warn "Gateway may not be running yet."
    warn "Try: openclaw gateway start"
fi

# ── Step 7: Summary ─────────────────────────────────────────────────────────
echo ""
echo -e "${BOLD}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BOLD}║    ✅  Setup Complete!                                  ║${NC}"
echo -e "${BOLD}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "  ${CYAN}Dashboard:${NC}   http://127.0.0.1:18789"
echo -e "  ${CYAN}Workspace:${NC}   $WORKSPACE_DIR"
echo -e "  ${CYAN}Config:${NC}      $CONFIG_FILE"
echo ""
echo -e "  ${BOLD}Next steps:${NC}"
echo "  1. Open http://127.0.0.1:18789 to access the Control UI"
echo "  2. Run setup/remote-access.sh to enable Tailscale remote access"
echo "  3. Open dashboard/index.html for the custom web interface"
echo ""
