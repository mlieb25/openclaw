/* ═══════════════════════════════════════════════════════════════════════════
   Tasks Module — Background task visualization and management
   ═══════════════════════════════════════════════════════════════════════════ */

const TasksModule = (() => {
    // ── State ────────────────────────────────────────────────────────────
    let tasks = [];
    let refreshTimer = null;

    // ── DOM refs ─────────────────────────────────────────────────────────
    let taskListEl, refreshBtn;
    let statQueued, statRunning, statCompleted, statFailed;
    let tasksBadge;

    // ── Init ─────────────────────────────────────────────────────────────
    function init() {
        taskListEl = document.getElementById('task-list');
        refreshBtn = document.getElementById('tasks-refresh');
        statQueued = document.getElementById('stat-queued');
        statRunning = document.getElementById('stat-running');
        statCompleted = document.getElementById('stat-completed');
        statFailed = document.getElementById('stat-failed');
        tasksBadge = document.getElementById('tasks-badge');

        refreshBtn.addEventListener('click', () => {
            refreshBtn.style.transform = 'rotate(360deg)';
            setTimeout(() => refreshBtn.style.transform = '', 600);
            refreshTasks();
        });

        // Load demo tasks
        loadDemoTasks();
    }

    // ── Refresh tasks from gateway ───────────────────────────────────────
    function refreshTasks() {
        if (window.AtlasApp && window.AtlasApp.isConnected()) {
            // Request task list from gateway
            window.AtlasApp.requestTasks();
        } else {
            loadDemoTasks();
        }
    }

    // ── Update tasks from gateway data ───────────────────────────────────
    function updateTasks(taskData) {
        tasks = taskData || [];
        renderTasks();
        updateStats();
        updateBadge();
    }

    // ── Demo tasks for offline mode ──────────────────────────────────────
    function loadDemoTasks() {
        tasks = [
            {
                id: 'demo-1',
                title: 'System setup pending',
                status: 'queued',
                runtime: 'cli',
                createdAt: new Date().toISOString(),
                description: 'Complete OpenClaw installation and gateway startup'
            },
            {
                id: 'demo-2',
                title: 'Install Ollama models',
                status: 'queued',
                runtime: 'cli',
                createdAt: new Date().toISOString(),
                description: 'Download and configure local LLM models'
            }
        ];
        renderTasks();
        updateStats();
        updateBadge();
    }

    // ── Render task list ─────────────────────────────────────────────────
    function renderTasks() {
        if (tasks.length === 0) {
            taskListEl.innerHTML = `
                <div class="empty-state">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.3">
                        <path d="M9 11l3 3L22 4"/>
                        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                    </svg>
                    <p>No tasks yet</p>
                    <span>Background tasks will appear here when they're created</span>
                </div>`;
            return;
        }

        taskListEl.innerHTML = tasks.map(task => `
            <div class="task-item" data-task-id="${task.id}">
                <div class="task-status-dot ${task.status}"></div>
                <div class="task-info">
                    <div class="task-title">${escapeHtml(task.title || task.id)}</div>
                    <div class="task-meta">
                        ${task.runtime || 'unknown'} · ${formatTimeAgo(task.createdAt)}
                        ${task.description ? ' · ' + escapeHtml(task.description).substring(0, 60) : ''}
                    </div>
                </div>
                <span class="task-badge ${task.status}">${task.status}</span>
            </div>
        `).join('');

        // Click handlers for task details
        taskListEl.querySelectorAll('.task-item').forEach(el => {
            el.addEventListener('click', () => {
                const id = el.getAttribute('data-task-id');
                showTaskDetail(id);
            });
        });
    }

    // ── Update stat counters ─────────────────────────────────────────────
    function updateStats() {
        const counts = { queued: 0, running: 0, succeeded: 0, failed: 0 };
        tasks.forEach(t => {
            if (t.status === 'queued') counts.queued++;
            else if (t.status === 'running') counts.running++;
            else if (t.status === 'succeeded') counts.succeeded++;
            else if (['failed', 'timed_out', 'lost'].includes(t.status)) counts.failed++;
        });

        animateCounter(statQueued, counts.queued);
        animateCounter(statRunning, counts.running);
        animateCounter(statCompleted, counts.succeeded);
        animateCounter(statFailed, counts.failed);
    }

    // ── Update nav badge ─────────────────────────────────────────────────
    function updateBadge() {
        const active = tasks.filter(t => ['queued', 'running'].includes(t.status)).length;
        if (active > 0) {
            tasksBadge.textContent = active;
            tasksBadge.classList.remove('hidden');
        } else {
            tasksBadge.classList.add('hidden');
        }
    }

    // ── Animate counter change ───────────────────────────────────────────
    function animateCounter(el, newValue) {
        const current = parseInt(el.textContent) || 0;
        if (current === newValue) return;
        el.textContent = newValue;
        el.style.transform = 'scale(1.2)';
        setTimeout(() => el.style.transform = 'scale(1)', 200);
    }

    // ── Show task detail (basic alert for prototype) ─────────────────────
    function showTaskDetail(id) {
        const task = tasks.find(t => t.id === id);
        if (!task) return;

        // For prototype, just add details to chat
        const details = [
            `## Task: ${task.title || task.id}`,
            `- **Status:** ${task.status}`,
            `- **Runtime:** ${task.runtime || 'unknown'}`,
            `- **Created:** ${task.createdAt ? new Date(task.createdAt).toLocaleString() : 'unknown'}`,
            task.description ? `- **Description:** ${task.description}` : ''
        ].filter(Boolean).join('\n');

        if (window.ChatModule) {
            // Switch to chat view and show task details
            document.querySelector('[data-view="chat"]').click();
            ChatModule.addMessage('assistant', details);
        }
    }

    // ── Utilities ────────────────────────────────────────────────────────
    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function formatTimeAgo(dateStr) {
        if (!dateStr) return 'unknown';
        const now = new Date();
        const date = new Date(dateStr);
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);

        if (diffMins < 1) return 'just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        const diffHours = Math.floor(diffMins / 60);
        if (diffHours < 24) return `${diffHours}h ago`;
        const diffDays = Math.floor(diffHours / 24);
        return `${diffDays}d ago`;
    }

    // ── Auto-refresh on interval ─────────────────────────────────────────
    function startAutoRefresh(intervalMs = 30000) {
        stopAutoRefresh();
        refreshTimer = setInterval(refreshTasks, intervalMs);
    }

    function stopAutoRefresh() {
        if (refreshTimer) {
            clearInterval(refreshTimer);
            refreshTimer = null;
        }
    }

    // ── Public API ───────────────────────────────────────────────────────
    return {
        init,
        refreshTasks,
        updateTasks,
        startAutoRefresh,
        stopAutoRefresh,
        getActiveTasks: () => tasks.filter(t => ['queued', 'running'].includes(t.status))
    };
})();
