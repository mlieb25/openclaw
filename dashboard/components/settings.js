/* ═══════════════════════════════════════════════════════════════════════════
   Settings Module — Gateway config, appearance, and system info
   ═══════════════════════════════════════════════════════════════════════════ */

const SettingsModule = (() => {
    // ── Default settings ─────────────────────────────────────────────────
    const DEFAULTS = {
        gatewayUrl: 'ws://127.0.0.1:18789',
        gatewayPassword: '',
        theme: 'dark',
        fontSize: '15'
    };

    let settings = { ...DEFAULTS };

    // ── DOM refs ─────────────────────────────────────────────────────────
    let urlInput, passwordInput, testBtn, saveBtn, resultEl;
    let themeDarkBtn, themeLightBtn, fontSizeSelect;
    let infoVersion, infoModel, infoUptime, infoTasksToday;

    // ── Init ─────────────────────────────────────────────────────────────
    function init() {
        // Connection
        urlInput = document.getElementById('settings-gateway-url');
        passwordInput = document.getElementById('settings-gateway-password');
        testBtn = document.getElementById('settings-test-connection');
        saveBtn = document.getElementById('settings-save-connection');
        resultEl = document.getElementById('settings-connection-result');

        // Appearance
        themeDarkBtn = document.getElementById('theme-dark');
        themeLightBtn = document.getElementById('theme-light');
        fontSizeSelect = document.getElementById('settings-font-size');

        // System info
        infoVersion = document.getElementById('info-version');
        infoModel = document.getElementById('info-model');
        infoUptime = document.getElementById('info-uptime');
        infoTasksToday = document.getElementById('info-tasks-today');

        // Load saved settings
        loadSettings();
        applySettings();

        // Event handlers
        testBtn.addEventListener('click', testConnection);
        saveBtn.addEventListener('click', saveAndReconnect);

        themeDarkBtn.addEventListener('click', () => setTheme('dark'));
        themeLightBtn.addEventListener('click', () => setTheme('light'));

        fontSizeSelect.addEventListener('change', () => {
            settings.fontSize = fontSizeSelect.value;
            applySettings();
            persistSettings();
        });
    }

    // ── Load settings from localStorage ──────────────────────────────────
    function loadSettings() {
        try {
            const saved = localStorage.getItem('atlas-settings');
            if (saved) {
                settings = { ...DEFAULTS, ...JSON.parse(saved) };
            }
        } catch (e) {
            console.warn('Failed to load settings:', e);
        }

        // Apply to inputs
        urlInput.value = settings.gatewayUrl;
        passwordInput.value = settings.gatewayPassword;
        fontSizeSelect.value = settings.fontSize;
    }

    // ── Persist settings ─────────────────────────────────────────────────
    function persistSettings() {
        try {
            localStorage.setItem('atlas-settings', JSON.stringify(settings));
        } catch (e) {
            console.warn('Failed to save settings:', e);
        }
    }

    // ── Apply visual settings ────────────────────────────────────────────
    function applySettings() {
        // Font size
        document.documentElement.style.setProperty('--font-size-base', settings.fontSize + 'px');

        // Theme
        setTheme(settings.theme, false);
    }

    // ── Theme toggle ─────────────────────────────────────────────────────
    function setTheme(theme, save = true) {
        settings.theme = theme;

        if (theme === 'light') {
            document.documentElement.style.setProperty('--bg-primary', '#f5f5f7');
            document.documentElement.style.setProperty('--bg-secondary', '#ffffff');
            document.documentElement.style.setProperty('--bg-tertiary', '#e8e8ed');
            document.documentElement.style.setProperty('--bg-elevated', '#ffffff');
            document.documentElement.style.setProperty('--bg-glass', 'rgba(255, 255, 255, 0.75)');
            document.documentElement.style.setProperty('--bg-glass-hover', 'rgba(255, 255, 255, 0.9)');
            document.documentElement.style.setProperty('--border-subtle', 'rgba(0, 0, 0, 0.06)');
            document.documentElement.style.setProperty('--border-default', 'rgba(0, 0, 0, 0.1)');
            document.documentElement.style.setProperty('--border-strong', 'rgba(0, 0, 0, 0.15)');
            document.documentElement.style.setProperty('--text-primary', '#1a1a2e');
            document.documentElement.style.setProperty('--text-secondary', '#555570');
            document.documentElement.style.setProperty('--text-tertiary', '#8888a0');
            document.documentElement.style.setProperty('--shadow-sm', '0 1px 3px rgba(0,0,0,0.08)');
            document.documentElement.style.setProperty('--shadow-md', '0 4px 12px rgba(0,0,0,0.1)');
            document.documentElement.style.setProperty('--shadow-lg', '0 8px 30px rgba(0,0,0,0.12)');
            themeLightBtn.classList.add('active');
            themeDarkBtn.classList.remove('active');
        } else {
            // Reset to dark defaults
            document.documentElement.style.setProperty('--bg-primary', '#0a0a0f');
            document.documentElement.style.setProperty('--bg-secondary', '#111118');
            document.documentElement.style.setProperty('--bg-tertiary', '#1a1a24');
            document.documentElement.style.setProperty('--bg-elevated', '#1e1e2a');
            document.documentElement.style.setProperty('--bg-glass', 'rgba(25, 25, 40, 0.75)');
            document.documentElement.style.setProperty('--bg-glass-hover', 'rgba(35, 35, 55, 0.85)');
            document.documentElement.style.setProperty('--border-subtle', 'rgba(255, 255, 255, 0.06)');
            document.documentElement.style.setProperty('--border-default', 'rgba(255, 255, 255, 0.1)');
            document.documentElement.style.setProperty('--border-strong', 'rgba(255, 255, 255, 0.15)');
            document.documentElement.style.setProperty('--text-primary', '#f0f0f5');
            document.documentElement.style.setProperty('--text-secondary', '#9898b0');
            document.documentElement.style.setProperty('--text-tertiary', '#6a6a82');
            document.documentElement.style.setProperty('--shadow-sm', '0 1px 3px rgba(0,0,0,0.3)');
            document.documentElement.style.setProperty('--shadow-md', '0 4px 12px rgba(0,0,0,0.4)');
            document.documentElement.style.setProperty('--shadow-lg', '0 8px 30px rgba(0,0,0,0.5)');
            themeDarkBtn.classList.add('active');
            themeLightBtn.classList.remove('active');
        }

        if (save) persistSettings();
    }

    // ── Test connection ──────────────────────────────────────────────────
    function testConnection() {
        const url = urlInput.value.trim();
        if (!url) {
            showResult('error', 'Please enter a gateway URL');
            return;
        }

        showResult('', 'Testing connection…');
        testBtn.disabled = true;

        // Try WebSocket connection
        try {
            const ws = new WebSocket(url);
            const timeout = setTimeout(() => {
                ws.close();
                showResult('error', 'Connection timed out (5s). Is the gateway running?');
                testBtn.disabled = false;
            }, 5000);

            ws.onopen = () => {
                clearTimeout(timeout);
                ws.close();
                showResult('success', '✓ Connected successfully!');
                testBtn.disabled = false;
            };

            ws.onerror = () => {
                clearTimeout(timeout);
                showResult('error', '✗ Connection failed. Check the URL and that the gateway is running.');
                testBtn.disabled = false;
            };
        } catch (e) {
            showResult('error', `✗ Invalid URL: ${e.message}`);
            testBtn.disabled = false;
        }
    }

    // ── Save & reconnect ─────────────────────────────────────────────────
    function saveAndReconnect() {
        settings.gatewayUrl = urlInput.value.trim();
        settings.gatewayPassword = passwordInput.value;
        persistSettings();
        showResult('success', '✓ Settings saved. Reconnecting…');

        // Trigger reconnect in the app
        if (window.AtlasApp && window.AtlasApp.reconnect) {
            window.AtlasApp.reconnect(settings.gatewayUrl, settings.gatewayPassword);
        }
    }

    // ── Show result message ──────────────────────────────────────────────
    function showResult(type, message) {
        resultEl.className = 'settings-result ' + (type || '');
        resultEl.textContent = message;
        resultEl.classList.remove('hidden');

        if (type === 'success') {
            setTimeout(() => resultEl.classList.add('hidden'), 4000);
        }
    }

    // ── Update system info from gateway ──────────────────────────────────
    function updateSystemInfo(info) {
        if (info.version) infoVersion.textContent = info.version;
        if (info.model) {
            infoModel.textContent = info.model;
            document.getElementById('model-status').textContent = info.model;
        }
        if (info.uptime) infoUptime.textContent = formatUptime(info.uptime);
        if (info.tasksToday !== undefined) infoTasksToday.textContent = info.tasksToday;
    }

    // ── Update gateway status indicator ──────────────────────────────────
    function setGatewayStatus(status) {
        const el = document.getElementById('gateway-status');
        el.textContent = status === 'ok' ? 'Online' : status === 'error' ? 'Offline' : '—';
        el.className = 'status-value status-' + (status || 'unknown');
    }

    // ── Format uptime ────────────────────────────────────────────────────
    function formatUptime(seconds) {
        if (!seconds) return '—';
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        if (h > 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
        if (h > 0) return `${h}h ${m}m`;
        return `${m}m`;
    }

    // ── Public API ───────────────────────────────────────────────────────
    return {
        init,
        getSettings: () => ({ ...settings }),
        updateSystemInfo,
        setGatewayStatus,
        getGatewayUrl: () => settings.gatewayUrl,
        getGatewayPassword: () => settings.gatewayPassword
    };
})();
