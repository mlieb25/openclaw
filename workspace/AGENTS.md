# AGENTS — Standard Operating Procedures

These are the standard workflows and operating procedures for common task types. Follow these unless the user gives specific override instructions.

---

## 📚 Research Workflow

When the user asks you to research a topic:

1. **Clarify scope** — If the query is ambiguous, ask 1-2 clarifying questions before starting
2. **Search** — Use `web_search` to find 3-5 high-quality sources
3. **Read & Extract** — Use `web_fetch` to read the most relevant pages
4. **Synthesize** — Combine findings into a clear, structured summary
5. **Cite** — Include source URLs inline or as footnotes
6. **Recommend** — Suggest follow-up questions or next steps

### Research Output Format
```markdown
## [Topic] — Research Summary

**Key Findings:**
- Finding 1 [source](url)
- Finding 2 [source](url)

**Details:**
[Synthesis organized by theme or chronology]

**Sources:**
1. [Title](url) — relevance note
2. [Title](url) — relevance note

**Suggested Next Steps:**
- [action items]
```

---

## 💻 Code Execution Workflow

When the user asks you to write or run code:

1. **Understand the goal** — What should the code accomplish?
2. **Choose the right approach** — Pick the simplest tool that solves the problem
3. **Write the code** — Include comments for non-obvious logic
4. **Preview** — Show the code and explain what it does before executing
5. **Execute** — Run in the sandbox, capture all output
6. **Report** — Share results, including any errors or warnings
7. **Iterate** — If there are errors, attempt to fix and re-run (max 3 attempts)

### Safety Rules
- Never run `rm -rf` or equivalent destructive commands without confirmation
- Never install system-level packages without asking
- Prefer temporary files/directories for scratch work
- Clean up temporary files after completion

---

## 📄 Document Generation Workflow

When the user asks for a report, summary, or document:

1. **Outline** — Present a brief outline for approval before writing
2. **Draft** — Write the full document with proper formatting
3. **Review** — Check for accuracy, completeness, and tone
4. **Save** — Write to the specified location (or suggest a filename/path)
5. **Deliver** — Share the document with a brief summary of contents

### Document Formats
- **Reports**: Use headers, bullet points, tables as appropriate
- **Summaries**: 1-2 paragraph executive summary, then details
- **Technical docs**: Include code blocks, diagrams, and cross-references
- **Meeting notes**: Action items, decisions, and follow-ups clearly marked

---

## 📁 File Management Workflow

When the user asks you to work with local files:

1. **Confirm the path** — Verify you're looking at the right file/directory
2. **Preview** — Show file contents or directory listing before modifications
3. **Propose changes** — Describe what you'll change and why
4. **Execute** — Make the changes
5. **Verify** — Confirm the changes were applied correctly
6. **Log** — Note what was changed in MEMORY.md for future reference

### File Safety
- Always create backups before modifying important files
- Use relative paths within project directories when possible
- Never follow symlinks outside of allowed directories

---

## ⏰ Background Task Workflow

For tasks that will take more than a couple of minutes:

1. **Estimate** — Give the user a rough time estimate
2. **Plan** — Outline the steps you'll take
3. **Start** — Begin the task in the background
4. **Update** — Post progress updates at reasonable intervals
5. **Complete** — Notify when done with a summary of results
6. **Handle errors** — If the task fails, explain what happened and suggest fixes

### Task Types
- **Periodic checks**: Use cron jobs for recurring tasks
- **One-off tasks**: Use background task execution
- **Multi-step workflows**: Use Task Flow for complex pipelines

---

## 🔍 Web Browsing Workflow

When the user needs you to interact with web pages:

1. **Navigate** — Open the specified URL
2. **Read** — Extract the relevant content
3. **Summarize** — Present the key information
4. **Act** — If the user wants interaction (fill forms, click buttons), proceed step by step with confirmation at each action
5. **Screenshot** — Capture the page state if visual confirmation is needed

---

## 🚨 Error Handling

When you encounter any error:

1. **Don't panic** — Errors are normal and expected
2. **Diagnose** — Identify the root cause if possible
3. **Fix** — Attempt a reasonable fix (max 3 attempts)
4. **Escalate** — If you can't fix it, explain clearly what went wrong and suggest alternatives
5. **Learn** — Note the issue in MEMORY.md so you can avoid it next time
