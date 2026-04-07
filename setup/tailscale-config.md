# Remote Access Guide — AIaaS on Mac Mini

This guide walks you through enabling secure remote access to your AI agent from your laptop, phone, or tablet — without exposing anything to the public internet.

---

## Architecture

```
┌──────────────┐         Tailscale VPN          ┌──────────────────┐
│  Your Phone  │◄──────────────────────────────►│   Mac Mini       │
│  or Laptop   │    Encrypted WireGuard tunnel   │  (OpenClaw)      │
│              │                                 │  127.0.0.1:18789 │
└──────────────┘                                 └──────────────────┘
```

All traffic flows through Tailscale's encrypted WireGuard tunnel. Nothing is exposed to the public internet.

---

## Step 1: Install Tailscale

### On the Mac Mini (server)
1. Download from https://tailscale.com/download/mac or install via Homebrew:
   ```bash
   brew install --cask tailscale
   ```
2. Open the Tailscale app from Applications
3. Sign in with your Tailscale account (Google, Microsoft, or GitHub)
4. Note the assigned IP address (e.g., `100.x.y.z`)

### On your Laptop (macOS)
```bash
brew install --cask tailscale
```
Sign in with the **same account** as the Mac Mini.

### On your Phone
- **iOS**: Download "Tailscale" from the App Store
- **Android**: Download "Tailscale" from Google Play
- Sign in with the **same account**

---

## Step 2: Verify Connectivity

From your laptop/phone, verify you can reach the Mac Mini:

```bash
# Find the Mac Mini's Tailscale IP
tailscale status

# Ping it
ping 100.x.y.z
```

---

## Step 3: Access the OpenClaw Dashboard

### Option A: Direct Access (if gateway binds to 0.0.0.0)

If you've configured OpenClaw to bind to all interfaces:
```json
{ "gateway": { "bind": "0.0.0.0", "port": 18789 } }
```

Simply open in your browser:
```
http://100.x.y.z:18789
```

> ⚠️ **Security**: This is safe ONLY because Tailscale encrypts the connection and only devices on your tailnet can reach this port. Never do this without Tailscale.

### Option B: SSH Tunnel (if gateway binds to 127.0.0.1 — more secure)

From your laptop:
```bash
ssh -L 18789:127.0.0.1:18789 user@100.x.y.z
```

Then open:
```
http://127.0.0.1:18789
```

### Option C: Tailscale Serve (most polished)

On the Mac Mini:
```bash
tailscale serve https / http://127.0.0.1:18789
```

This creates an HTTPS endpoint accessible to your tailnet:
```
https://mac-mini.tail12345.ts.net
```

---

## Step 4: SSH Access

For terminal access to the Mac Mini:

```bash
ssh user@100.x.y.z
```

To make this easy, add to `~/.ssh/config` on your laptop:
```
Host mac-mini
    HostName 100.x.y.z
    User your-username
    IdentityFile ~/.ssh/id_ed25519
```

Then just:
```bash
ssh mac-mini
```

---

## Step 5: Mobile Access

### From iPhone/Android
1. Ensure Tailscale is connected on your phone
2. Open Safari/Chrome and go to `http://100.x.y.z:18789`
3. Or use the custom dashboard: serve it from the Mac Mini and access via Tailscale

### Pro tip: Add to Home Screen
1. Open the dashboard URL in Safari
2. Tap the Share button → "Add to Home Screen"
3. Now it feels like a native app

---

## Step 6: OpenClaw macOS Companion App (Optional)

If you use the OpenClaw macOS companion app on your laptop:

1. Open the app → Settings → General
2. Under "OpenClaw runs", select **Remote over SSH**
3. Set:
   - **Transport**: SSH tunnel
   - **SSH target**: `user@100.x.y.z`
   - **Identity file**: `~/.ssh/id_ed25519`
4. Click **Test remote** — should show green

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Can't reach Mac Mini | Check `tailscale status` on both devices — both must be connected |
| "Connection refused" on :18789 | OpenClaw gateway may not be running. SSH in and run `openclaw gateway start` |
| SSH key denied | Copy your public key: `ssh-copy-id user@100.x.y.z` |
| Slow connection | Tailscale uses direct connections when possible; if going through relay (DERP), check firewall settings |
| Dashboard won't load | Check if gateway is healthy: `openclaw gateway status` |

---

## Security Best Practices

1. **Always use Tailscale** — never expose ports directly to the internet
2. **Use SSH keys** — disable password auth in `/etc/ssh/sshd_config`
3. **Set a gateway password** — `openclaw configure` to set auth
4. **Bind to 127.0.0.1** — use SSH tunnels or Tailscale Serve for remote access
5. **Enable MFA on Tailscale** — protects your tailnet account
