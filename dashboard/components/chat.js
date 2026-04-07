/* ═══════════════════════════════════════════════════════════════════════════
   Chat Module — Handles message rendering, input, and conversation state
   ═══════════════════════════════════════════════════════════════════════════ */

const ChatModule = (() => {
    // ── State ────────────────────────────────────────────────────────────
    let messages = [];
    let isTyping = false;

    // ── DOM refs (set on init) ───────────────────────────────────────────
    let messagesEl, inputEl, sendBtn, welcomeEl, typingEl, containerEl;

    // ── Init ─────────────────────────────────────────────────────────────
    function init() {
        messagesEl = document.getElementById('chat-messages');
        inputEl = document.getElementById('chat-input');
        sendBtn = document.getElementById('chat-send');
        welcomeEl = document.getElementById('chat-welcome');
        typingEl = document.getElementById('typing-indicator');
        containerEl = document.getElementById('chat-container');

        // Input handlers
        inputEl.addEventListener('input', handleInputChange);
        inputEl.addEventListener('keydown', handleKeyDown);
        sendBtn.addEventListener('click', handleSend);

        // Suggestion chips
        document.querySelectorAll('.suggestion-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const prompt = chip.getAttribute('data-prompt');
                inputEl.value = prompt;
                handleInputChange();
                handleSend();
            });
        });

        // Auto-resize textarea
        inputEl.addEventListener('input', autoResize);
    }

    // ── Auto-resize textarea ─────────────────────────────────────────────
    function autoResize() {
        inputEl.style.height = 'auto';
        inputEl.style.height = Math.min(inputEl.scrollHeight, 200) + 'px';
    }

    // ── Input change → enable/disable send ───────────────────────────────
    function handleInputChange() {
        const hasText = inputEl.value.trim().length > 0;
        sendBtn.disabled = !hasText;
    }

    // ── Keyboard shortcuts ───────────────────────────────────────────────
    function handleKeyDown(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (inputEl.value.trim()) handleSend();
        }
    }

    // ── Send message ─────────────────────────────────────────────────────
    function handleSend() {
        const text = inputEl.value.trim();
        if (!text) return;

        // Hide welcome screen on first message
        if (welcomeEl && !welcomeEl.classList.contains('hidden')) {
            welcomeEl.classList.add('hidden');
        }

        // Add user message
        addMessage('user', text);

        // Clear input
        inputEl.value = '';
        inputEl.style.height = 'auto';
        sendBtn.disabled = true;

        // Show typing indicator
        showTyping(true);

        // Send to gateway via app
        if (window.AtlasApp && window.AtlasApp.sendMessage) {
            window.AtlasApp.sendMessage(text);
        } else {
            // Fallback: simulate a response for demo/offline mode
            simulateResponse(text);
        }
    }

    // ── Add message to chat ──────────────────────────────────────────────
    function addMessage(role, content, opts = {}) {
        const msg = { role, content, timestamp: new Date(), ...opts };
        messages.push(msg);
        renderMessage(msg);
        scrollToBottom();
    }

    // ── Render a single message ──────────────────────────────────────────
    function renderMessage(msg) {
        const el = document.createElement('div');
        el.className = `message ${msg.role}`;

        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.textContent = msg.role === 'user' ? 'Y' : 'A';

        const content = document.createElement('div');
        content.className = 'message-content';

        if (msg.role === 'assistant') {
            // Render markdown for assistant messages
            content.innerHTML = renderMarkdown(msg.content);
            // Highlight code blocks
            content.querySelectorAll('pre code').forEach(block => {
                if (window.hljs) hljs.highlightElement(block);
            });
        } else {
            content.textContent = msg.content;
        }

        el.appendChild(avatar);
        el.appendChild(content);
        messagesEl.appendChild(el);
    }

    // ── Markdown rendering ───────────────────────────────────────────────
    function renderMarkdown(text) {
        if (window.marked) {
            marked.setOptions({
                breaks: true,
                gfm: true,
                headerIds: false,
                mangle: false
            });
            return marked.parse(text);
        }
        // Fallback: basic text with line breaks
        return text.replace(/\n/g, '<br>');
    }

    // ── Typing indicator ─────────────────────────────────────────────────
    function showTyping(show) {
        isTyping = show;
        if (typingEl) {
            typingEl.classList.toggle('hidden', !show);
        }
        if (show) scrollToBottom();
    }

    // ── Scroll to bottom ─────────────────────────────────────────────────
    function scrollToBottom() {
        requestAnimationFrame(() => {
            containerEl.scrollTop = containerEl.scrollHeight;
        });
    }

    // ── Receive response from gateway ────────────────────────────────────
    function receiveResponse(text) {
        showTyping(false);
        addMessage('assistant', text);
    }

    // ── Demo/offline fallback ────────────────────────────────────────────
    function simulateResponse(userText) {
        const responses = {
            default: `I received your message. However, I'm currently running in **offline demo mode** — the OpenClaw gateway isn't connected yet.\n\n### To get me fully operational:\n1. Run \`./setup/install.sh\` on your Mac Mini\n2. Start the gateway: \`openclaw gateway start\`\n3. Update the gateway URL in Settings\n\nOnce connected, I'll be able to:\n- 🔍 **Research** topics with web search & citations\n- 💻 **Execute code** in a sandbox\n- 📄 **Generate documents** and reports\n- 📁 **Manage files** on your Mac Mini\n- ⏰ **Run background tasks** with notifications`,

            status: `## System Status (Demo Mode)\n\n| Component | Status |\n|-----------|--------|\n| Gateway | ⚪ Not connected |\n| Model | Ollama (pending setup) |\n| Web Search | Not configured |\n| File System | Not connected |\n| Tasks | No active tasks |\n\n> **Note:** Connect to the OpenClaw gateway to see live status.`,

            research: `I'd love to help with research! Once the gateway is connected, I'll be able to:\n\n1. **Search the web** using DuckDuckGo or configured search providers\n2. **Read & extract** content from web pages\n3. **Synthesize** findings into structured summaries\n4. **Cite sources** with URLs\n\nFor now, please complete the setup to enable these capabilities.`,

            script: `Here's a preview of what I can do once connected:\n\n\`\`\`python\nimport os\nfrom pathlib import Path\n\ndef organize_downloads(path=\"~/Downloads\"):\n    \"\"\"Organize files by extension.\"\"\"\n    downloads = Path(path).expanduser()\n    for f in downloads.iterdir():\n        if f.is_file():\n            ext = f.suffix.lower().strip('.') or 'other'\n            dest = downloads / ext\n            dest.mkdir(exist_ok=True)\n            f.rename(dest / f.name)\n            print(f\"Moved {f.name} → {ext}/\")\n\norganize_downloads()\n\`\`\`\n\n> ⚠️ Running in demo mode — code execution requires gateway connection.`
        };

        const lower = userText.toLowerCase();
        let response = responses.default;
        if (lower.includes('status')) response = responses.status;
        else if (lower.includes('research') || lower.includes('trend')) response = responses.research;
        else if (lower.includes('script') || lower.includes('code') || lower.includes('python')) response = responses.script;

        // Simulate typing delay
        setTimeout(() => receiveResponse(response), 800 + Math.random() * 1200);
    }

    // ── Public API ───────────────────────────────────────────────────────
    return {
        init,
        addMessage,
        receiveResponse,
        showTyping,
        getMessages: () => [...messages]
    };
})();
