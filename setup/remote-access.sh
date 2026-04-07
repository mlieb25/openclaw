#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# AIaaS — Remote Access Setup (Tailscale + SSH)
# Run this on the Mac Mini to enable secure remote access.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

log()   { echo -e "${CYAN}[AIaaS]${NC} $*"; }
ok()    { echo -e "${GREEN}  ✓${NC} $*"; }
warn()  { echo -e "${YELLOW}  ⚠${NC} $*"; }

echo ""
echo -e "${BOLD}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BOLD}║    🔒  AIaaS — Remote Access Setup                     ║${NC}"
echo -e "${BOLD}║    Tailscale VPN + SSH Configuration                   ║${NC}"
echo -e "${BOLD}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""

# ── Step 1: Install Tailscale ────────────────────────────────────────────────
log "Checking Tailscale..."
if command -v tailscale &>/dev/null; then
    ok "Tailscale is installed"
    TS_STATUS=$(tailscale status --json 2>/dev/null | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('BackendState','unknown'))" 2>/dev/null || echo "unknown")
    if [ "$TS_STATUS" = "Running" ]; then
        ok "Tailscale is connected"
        TS_IP=$(tailscale ip -4 2>/dev/null || echo "unknown")
        ok "Tailscale IP: $TS_IP"
    else
        warn "Tailscale is installed but not connected (state: $TS_STATUS)"
        log "Run: tailscale up"
    fi
else
    log "Installing Tailscale via Homebrew..."
    if command -v brew &>/dev/null; then
        brew install --cask tailscale
        ok "Tailscale installed. Open the Tailscale app and sign in."
    else
        warn "Homebrew not found. Install Tailscale manually from:"
        warn "https://tailscale.com/download/mac"
    fi
fi

# ── Step 2: Enable SSH ──────────────────────────────────────────────────────
log "Checking SSH..."
SSH_STATUS=$(sudo systemsetup -getremotelogin 2>/dev/null | grep -i "on" || echo "")
if [ -n "$SSH_STATUS" ]; then
    ok "Remote Login (SSH) is enabled"
else
    warn "Remote Login (SSH) is disabled"
    echo -e "  ${CYAN}To enable:${NC} System Settings → General → Sharing → Remote Login → ON"
    echo -e "  ${CYAN}Or run:${NC}   sudo systemsetup -setremotelogin on"
fi

# ── Step 3: SSH Key Setup ───────────────────────────────────────────────────
log "Checking SSH keys..."
if [ -f "$HOME/.ssh/id_ed25519.pub" ] || [ -f "$HOME/.ssh/id_rsa.pub" ]; then
    ok "SSH key found"
else
    warn "No SSH key found. Generating ed25519 key..."
    ssh-keygen -t ed25519 -C "aiaas-mac-mini" -f "$HOME/.ssh/id_ed25519" -N ""
    ok "SSH key generated: $HOME/.ssh/id_ed25519.pub"
    echo ""
    echo -e "  ${BOLD}Copy this public key to your other devices:${NC}"
    cat "$HOME/.ssh/id_ed25519.pub"
    echo ""
fi

# ── Step 4: Verify OpenClaw Gateway Binding ─────────────────────────────────
log "Checking OpenClaw gateway configuration..."
CONFIG_FILE="$HOME/.openclaw/openclaw.json"
if [ -f "$CONFIG_FILE" ]; then
    BIND=$(python3 -c "
import json
with open('$CONFIG_FILE') as f:
    c = json.load(f)
print(c.get('gateway',{}).get('bind','not set'))
" 2>/dev/null || echo "not set")
    
    if [ "$BIND" = "127.0.0.1" ]; then
        ok "Gateway bound to 127.0.0.1 (secure — loopback only)"
        ok "Access remotely via Tailscale IP or SSH tunnel"
    elif [ "$BIND" = "0.0.0.0" ]; then
        warn "Gateway bound to 0.0.0.0 — accessible on all interfaces!"
        warn "This is OK if you're behind Tailscale, but risky on open networks"
        warn "Consider changing to 127.0.0.1 and using SSH tunnels"
    else
        ok "Gateway bind: $BIND"
    fi
else
    warn "OpenClaw config not found. Run setup/install.sh first."
fi

# ── Step 5: Summary ─────────────────────────────────────────────────────────
echo ""
echo -e "${BOLD}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BOLD}║    ✅  Remote Access Configuration Complete             ║${NC}"
echo -e "${BOLD}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""

TS_IP=$(tailscale ip -4 2>/dev/null || echo "<tailscale-ip>")
echo -e "  ${BOLD}Access Methods:${NC}"
echo ""
echo -e "  ${CYAN}1. Tailscale (recommended):${NC}"
echo -e "     Dashboard: http://${TS_IP}:18789"
echo -e "     SSH:       ssh $(whoami)@${TS_IP}"
echo ""
echo -e "  ${CYAN}2. SSH Tunnel (fallback):${NC}"
echo -e "     ssh -L 18789:127.0.0.1:18789 $(whoami)@${TS_IP}"
echo -e "     Then open: http://127.0.0.1:18789"
echo ""
echo -e "  ${CYAN}3. Custom Dashboard:${NC}"
echo -e "     Serve dashboard/ on the Mac Mini and access via Tailscale"
echo ""
echo -e "  ${BOLD}Don't forget:${NC}"
echo "  • Install Tailscale on your laptop/phone too"
echo "  • Both devices must be on the same tailnet"
echo "  • See setup/tailscale-config.md for detailed instructions"
echo ""
