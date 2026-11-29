# Show HN

**When:** Wednesday 2026-12-02, 18:00 Istanbul (08:00 PT). Not on the Product Hunt day. Post from your own account; stay online for 2–3 hours and answer every comment with facts.

**URL:** https://github.com/aemresrbyk/pilothouse (HN prefers the repo for open source)

**Title (80 max):**

Show HN: Pilothouse – coding agents in tabs, approve them from your phone

**First comment (post it right after submitting):**

Hi HN, I'm Ali. I use Claude Code and Codex every day, usually several at once, and I kept missing when one was waiting for an approval.

Pilothouse is an Electron app. Each project is a real terminal tab running the agent CLI you choose (Claude Code, Codex, Gemini CLI, Antigravity, opencode) with your own flags. It notices approval prompts and puts them in one inbox. Commands like rm -rf or a force-push need a second confirmation.

For the phone part, the desktop app joins a room on a small Cloudflare Worker relay. The phone or a browser pairs once with a QR code and a security code you confirm on the computer. Messages are end-to-end encrypted, so the relay only sees room ids and ciphertext. There's no account.

Other bits: hand the work to another agent when one hits its usage limit, let two agents debate a plan, and local voice input with whisper.cpp.

It's MIT licensed and collects nothing. Security notes: https://usepilothouse.com/security.html

I'd like to hear how you handle approvals when an agent runs for a long time, and what you think of the relay design.

**Rules:** no asking for upvotes anywhere, no friends voting from a link (HN detects it), no reposting the same day if it sinks.

**Ready answers (paste only if someone asks):**

*"Is this the same as pilothouse.dev?"* No, different project, same name by coincidence (it started a week before mine). That one is a Go binary with rules before every tool call. Pilothouse is a desktop app: real terminal tabs for each agent, a phone and browser remote, hand-off between agents and on-device voice. MIT, free, no account.

*"Claude Code / Codex already have remote and multi-session features."* They do, each for its own agent. Pilothouse runs all of them side by side in one window and one inbox, stays on your computer, and costs nothing.

*"How are keys exchanged?"* The QR carries a one-time 24-byte code; the pairing request is sealed with a key derived from it, you confirm a 6-digit code on the computer, and the computer then sends a fresh per-device 256-bit key inside the sealed reply. Limits (no forward secrecy, the web app trusts the site's code) are written down at https://usepilothouse.com/security.html (Limits section)
