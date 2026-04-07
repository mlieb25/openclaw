/* ═══════════════════════════════════════════════════════════════════════════
   Atlas Dashboard — Core Application
   Orchestrates modules, manages WebSocket connection, handles navigation
   ═══════════════════════════════════════════════════════════════════════════ */

const AtlasApp = (() => {
    // ── State ────────────────────────────────────────────────────────────
    let ws = null;
    let connected = false;
    let reconnectTimer = null;
    let reconnectAttempts = 0;
    const MAX_RECONNECT_DELAY = 30000;

    // ── DOM refs ─────────────────────────────────────────────────────────
    let connectionBar, connectionText, appEl, sidebarEl, overlay;

    // ── Boot ─────────────────────────────────────────────────────────────
    function boot() {
        connectionBar = document.getElementById('connection-bar');
        connectionText = document.getElementById('connection-text');
        appEl = document.getElementById('app');
        sidebarEl = document.getElementById('sidebar');

        // Create mobile overlay
        overlay = document.createElement('div');
        overlay.className = 'sidebar-overlay';
        document.body.appendChild(overlay);

        // Init modules
        ChatModule.init();
        TasksModule.init();
        SettingsModule.init();

        // Navigation
        setupNavigation();

        // Mobile menu
        setupMobileMenu();

        // Attempt gateway connection
        const url = SettingsModule.getGatewayUrl();
        connect(url);

        // Start task auto-refresh
        TasksModule.startAutoRefresh(30000);

        console.log('[Atlas] Dashboard booted');
    }

    // ── Navigation ───────────────────────────────────────────────────────
    function setupNavigation() {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const view = btn.getAttribute('data-view');
                switchView(view);
            });
        });
    }

    function switchView(viewName) {
        // Update nav buttons
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        const activeBtn = document.querySelector(`[data-view="${viewName}"]`);
        if (activeBtn) activeBtn.classList.add('active');

        // Update views
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        const activeView = document.getElementById(`view-${viewName}`);
        if (activeView) activeView.classList.add('active');

        // Close mobile sidebar
        closeMobileSidebar();

        // Refresh tasks when switching to tasks view
        if (viewName === 'tasks') {
            TasksModule.refreshTasks();
        }
    }

    // ── Mobile Menu ──────────────────────────────────────────────────────
    function setupMobileMenu() {
        const toggle = document.getElementById('mobile-nav-toggle');
        toggle.addEventListener('click', () => {
            sidebarEl.classList.toggle('open');
            overlay.classList.toggle('active');
        });
        overlay.addEventListener('click', closeMobileSidebar);
    }

    function closeMobileSidebar() {
        sidebarEl.classList.remove('open');
        overlay.classList.remove('active');
    }

    // ── WebSocket Connection ─────────────────────────────────────────────
    function connect(url) {
        if (ws) {
            ws.onclose = null;
            ws.close();
        }

        setConnectionState('connecting');

        try {
            ws = new WebSocket(url);
        } catch (e) {
            console.warn('[Atlas] Invalid WebSocket URL:', e);
            setConnectionState('disconnected');
            scheduleReconnect();
            return;
        }

        ws.onopen = () => {
            connected = true;
            reconnectAttempts = 0;
            setConnectionState('connected');
            SettingsModule.setGatewayStatus('ok');

            // Request initial status
            sendWsMessage({ type: 'status' });
            sendWsMessage({ type: 'tasks.list' });

            console.log('[Atlas] Connected to gateway');
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                handleGatewayMessage(data);
            } catch (e) {
                // May be plain text
                console.log('[Atlas] Gateway:', event.data);
            }
        };

        ws.onclose = () => {
            connected = false;
            setConnectionState('disconnected');
            SettingsModule.setGatewayStatus('error');
            console.log('[Atlas] Disconnected from gateway');
            scheduleReconnect();
        };

        ws.onerror = (err) => {
            console.warn('[Atlas] WebSocket error:', err);
        };
    }

    // ── Connection state UI ──────────────────────────────────────────────
    function setConnectionState(state) {
        connectionBar.className = 'connection-bar ' + state;

        switch (state) {
            case 'connected':
                connectionText.textContent = 'Connected to Atlas';
                appEl.classList.remove('has-bar');
                // Flash the connected bar briefly
                connectionBar.classList.add('show');
                setTimeout(() => connectionBar.classList.remove('show'), 2000);
                break;
            case 'connecting':
                connectionText.textContent = 'Connecting to Atlas…';
                appEl.classList.add('has-bar');
                break;
            case 'disconnected':
                connectionText.textContent = 'Disconnected — running in demo mode';
                appEl.classList.add('has-bar');
                break;
        }
    }

    // ── Reconnect logic ──────────────────────────────────────────────────
    function scheduleReconnect() {
        if (reconnectTimer) return;

        reconnectAttempts++;
        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts - 1), MAX_RECONNECT_DELAY);

        console.log(`[Atlas] Reconnecting in ${delay / 1000}s (attempt ${reconnectAttempts})`);

        reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            const url = SettingsModule.getGatewayUrl();
            connect(url);
        }, delay);
    }

    // ── Handle incoming gateway messages ─────────────────────────────────
    function handleGatewayMessage(data) {
        switch (data.type) {
            case 'message':
            case 'response':
                ChatModule.showTyping(false);
                ChatModule.receiveResponse(data.content || data.text || JSON.stringify(data));
                break;

            case 'typing':
                ChatModule.showTyping(true);
                break;

            case 'status':
                SettingsModule.updateSystemInfo({
                    version: data.version,
                    model: data.model,
                    uptime: data.uptime,
                    tasksToday: data.tasksToday
                });
                break;

            case 'tasks':
            case 'tasks.list':
                TasksModule.updateTasks(data.tasks || []);
                break;

            case 'task.update':
                TasksModule.refreshTasks();
                break;

            default:
                console.log('[Atlas] Unhandled message type:', data.type, data);
        }
    }

    // ── Send message to gateway ──────────────────────────────────────────
    function sendMessage(text) {
        if (connected && ws && ws.readyState === WebSocket.OPEN) {
            sendWsMessage({
                type: 'message',
                content: text,
                channel: 'webchat'
            });
        }
        // If not connected, the chat module handles demo mode internally
    }

    function sendWsMessage(data) {
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(data));
        }
    }

    // ── Request tasks ────────────────────────────────────────────────────
    function requestTasks() {
        sendWsMessage({ type: 'tasks.list' });
    }

    // ── Reconnect with new settings ──────────────────────────────────────
    function reconnect(url, password) {
        reconnectAttempts = 0;
        if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }
        connect(url);
    }

    // ── Public API ───────────────────────────────────────────────────────
    return {
        sendMessage,
        requestTasks,
        reconnect,
        isConnected: () => connected
    };
})();

// Expose to global scope for module communication
window.AtlasApp = AtlasApp;
window.ChatModule = ChatModule;

// Boot on DOM ready
document.addEventListener('DOMContentLoaded', () => AtlasApp.boot());
