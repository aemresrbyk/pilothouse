# Awesome list submissions

Do these yourself in the browser, **one per day**, never several in a row (a burst of forks and PRs got the account suspended once). Already open: awesome-mac #5200, awesome-ai-coding-tools #1400, open-source-mac-os-apps #2686. Waiting for 100 stars: sindresorhus/awesome-electron.

| Order | List | Stars | How | Why this order |
|---|---|---|---|---|
| 1 | Piebald-AI/awesome-gemini-cli | 689 | PR (fork + edit) | merges within hours, very active |
| 2 | bradAGI/awesome-cli-coding-agents | 1.5k | Issue (no fork) | best fit; maintainer adds from issues, PRs sit |
| 3 | hesreallyhim/awesome-claude-code | 59k | their web form only | biggest; humans only, no automation |
| 4 | RoggeOhta/awesome-codex-cli | 590 | Issue (no fork) | quiet since September, low cost to try |
| 5 | jamesmurdza/awesome-ai-devtools | 4k | PR | last merge June, slow |

---

## 1. Piebald-AI/awesome-gemini-cli (PR)

Their rule: PRs from authors who haven't starred the repo are not merged. Your call.

1. Open https://github.com/Piebald-AI/awesome-gemini-cli/blob/main/README.md, click the pencil (Edit). GitHub forks for you.
2. Find `## Agent Orchestration & CLI Tools`. Add this line **at the bottom of that section** (after the last `- [` line, before the next `##`):

```
- [Pilothouse](https://github.com/aemresrbyk/pilothouse) - Free, open-source desktop app (macOS, Windows, Linux) that runs Gemini CLI next to Claude Code, Codex and opencode in real terminal tabs, puts every approval prompt in one inbox, and lets you answer from an iPhone app or any browser, end-to-end encrypted.
```

3. Commit message: `Add Pilothouse to Agent Orchestration & CLI Tools` → "Propose changes" → "Create pull request".
4. PR description (their template):

```
## What are you adding?

- **Project:** Pilothouse
- **Section:** Agent Orchestration & CLI Tools
- **Link:** https://github.com/aemresrbyk/pilothouse

## How is it related to Gemini CLI?

Gemini CLI is one of the agent profiles: Pilothouse starts the real `gemini` CLI in a terminal tab with your own model and flags, catches its approval prompts, can hand a task over to it from another agent, and runs it in plan mode for read-only "debate" reviews.

## Checklist

- [x] I've read AGENTS.md
- [x] I've added the entry to the right section
- [ ] I've starred the repo :star: (thank you!)
```

Read their AGENTS.md before ticking the first box; tick the star box only if you starred.

---

## 2. bradAGI/awesome-cli-coding-agents (issue)

Open https://github.com/bradAGI/awesome-cli-coding-agents/issues/new

**Title:** `Add Pilothouse to Session managers & parallel runners`

**Body:**

```
Suggesting an entry for "Harnesses & orchestration → Session managers & parallel runners" (it goes at the bottom, sorted by stars):

- **[Pilothouse](https://github.com/aemresrbyk/pilothouse)** `⭐ <current count>` — Desktop app that runs Claude Code, Codex, Gemini CLI, Antigravity and opencode side by side, one real terminal tab per project with your own flags. Every approval prompt lands in one inbox (rm -rf / force-push need a second confirm), and you can answer from an iPhone app or any browser, end-to-end encrypted. Hand a task to another agent when one hits its limit. MIT, macOS/Windows/Linux.

It starts the unmodified agent CLIs in a PTY, so it fits the "CLI or terminal interface" rule through the agents it runs.
```

Put the real star count where it says `<current count>`.

---

## 3. hesreallyhim/awesome-claude-code (web form)

This list only takes submissions through its own form, filled by a person. Open the repo README, follow "Contributing" / "Recommend a resource" and use the form. Read their rules on that page first (they reject AI-written or bulk submissions). Short description to adapt in your own words:

> Desktop app for running several Claude Code sessions side by side in real terminal tabs. Approval prompts from all sessions land in one inbox, and you can answer them from your phone. Also runs Codex, Gemini CLI and opencode. MIT, no account.

---

## 4. RoggeOhta/awesome-codex-cli (issue)

Open https://github.com/RoggeOhta/awesome-codex-cli/issues/new

**Title:** `Resource suggestion: Pilothouse (GUI & Desktop Apps)`

**Body:**

```
Suggested section: GUI & Desktop Apps

- [aemresrbyk/pilothouse](https://github.com/aemresrbyk/pilothouse) - Desktop app that runs Codex CLI in real terminal tabs next to Claude Code and Gemini CLI, with one inbox for approval prompts and a phone/browser remote (end-to-end encrypted). ![GitHub stars](https://img.shields.io/github/stars/aemresrbyk/pilothouse?style=flat-square)

Codex-specific: a Codex profile with model/effort/flags per project, Codex session history, hand-off to and from Codex with the last conversation and changed files, and `codex exec` read-only runs in its plan "debate" mode. MIT, free, no account.
```

---

## 5. jamesmurdza/awesome-ai-devtools (PR)

1. Edit https://github.com/jamesmurdza/awesome-ai-devtools/blob/main/README.md
2. Under `### Multi-Agent Orchestration`, add at the bottom:

```
- [Pilothouse](https://github.com/aemresrbyk/pilothouse) — Free, open-source desktop app that runs Claude Code, Codex, Gemini CLI and opencode side by side in real terminal tabs, with one inbox for approval prompts, hand-off between agents when one hits its limit, and an end-to-end encrypted phone/browser remote.
```

3. Fill their PR template checklist honestly.
