# Product Hunt launch kit

Follows Product Hunt's [Launch Guide](https://help.producthunt.com/en/collections/19793093-launch-guide), [Featuring Guidelines](https://help.producthunt.com/en/articles/9883485-product-hunt-featuring-guidelines) and [Community Guidelines](https://help.producthunt.com/en/articles/3615694-community-guidelines) (read 2026-11-17).

## Product page fields

| Field (limit) | Value |
|---|---|
| Product link | https://usepilothouse.com (direct, no shortener) |
| Name (40) | Pilothouse |
| Tagline (60, no hype) | One window for your coding agents. Approve from your phone. (59) |
| Logo (240×240, ≤2 MB) | [`media/producthunt/logo-240.png`](media/producthunt/logo-240.png) |
| Gallery (1270×760, 3+) | [`media/producthunt`](media/producthunt) gallery-1 … gallery-5 (2540×1520, same ratio). Made from usepilothouse.com so they match the app; regenerate with the headless-Chrome capture after site changes. |
| Video | `docs/media/producthunt/video.mp4` (51 s, 1920×1080, with music). Motion-graphics cut in the style of top dev-tool launches: hook (too many terminals) → reveal → the app animated with a cursor (tabs, grid, Inbox approve, hand-off) → debate → voice → phone + web app → feature chips → end card. Generic names only (`~/code/weather-api`, `user`). On YouTube (public): https://youtu.be/b3EmugofFPY, added to the PH draft. Rebuild: `docs/media/producthunt/video-src/build.sh <dir>` (promo.html is the whole animation, render.cjs renders it frame by frame with Electron, music.py writes the original synth track, rec.sh records the iPhone part) |
| Launch tags (max 3) | Developer Tools, Artificial Intelligence, Open Source |
| Pricing | Free |
| Role | I made this |
| Links | https://github.com/aemresrbyk/pilothouse · https://apps.apple.com/app/id6835669130 |

**Description (500):**

Pilothouse runs Claude Code, Codex, Gemini CLI, Antigravity and opencode side by side in real terminal tabs, with your own models and flags. Everything they ask lands in one Inbox. Step away and keep going from the iPhone app or any browser: live terminal, approvals, diffs, end-to-end encrypted, no account. Hand work to another agent when one hits its limit, or let two debate a plan. Free, open source (MIT), collects nothing.

## Maker comment (5,000; ask for feedback, never for upvotes)

Hi Product Hunt! I'm Ali, and I built Pilothouse because I kept losing track of which coding agent was waiting for me.

**What it does**
- Every project gets a real terminal tab running the agent you pick (Claude Code, Codex, Gemini CLI, Antigravity, opencode), with your own models and flags.
- Everything they ask lands in one Inbox. Risky commands (rm -rf, force-push, deploy) take two taps.
- Away from the desk: scan one QR code and use the iPhone app or usepilothouse.com/app. Live terminal, approvals and diffs, end-to-end encrypted through a relay that can't read anything.
- Hit a plan limit? Hand the work to another agent with the context. Not sure about an approach? Let two agents debate it and write the decision.
- Voice: talk to your agent, or brainstorm out loud and have it write SPEC.md.

**Who it's for:** anyone running more than one coding agent, or one agent for long tasks.

**What's different:** it works with every terminal agent instead of one, it's free and MIT licensed, needs no account, and never touches your agents' logins. Security details: https://usepilothouse.com/security.html

**I'd love your feedback on one thing:** what makes you get up and walk back to your desk when an agent is working? That's what I want Pilothouse to remove next.

## Launch plan

- **Date:** Tuesday 2026-12-01 (avoids US Thanksgiving week). Goes live 12:01 AM Pacific = 11:01 Istanbul; be online for the first hours and Pacific morning (≈ 18:00–22:00 Istanbul).
- **Schedule** up to 30 days ahead; scheduled launches are reviewed, so schedule only when every field above is filled. Use "Create draft" until then.
- **Before scheduling:** the product works in production (download, first run, pairing, App Store link live); test in a clean browser; maker comment ready.
- **Weeks before:** be active on Product Hunt (comment on launches, forums); tell people who already use it.
- **Launch day:** reply to every comment; share the link where you are already active (X, LinkedIn, r/ClaudeAI only if you post there) asking people to try it and leave feedback. Add the Product Hunt badge to usepilothouse.com.
- **Never:** ask for upvotes, giveaways tied to upvotes, paid votes/comments, mass DMs, extra accounts, a company account.
- **Goal:** e.g. 200 downloads and 50 GitHub stars from the launch; turn feedback into the next release.
- **Relaunch:** only after a major update; within two months of a launch it needs a relaunch request.

## Featuring (editorial, not guaranteed)

- Judged on **Useful, Novel, High Craft, Creative**; a launch can spike in one or two. Lead with what's novel: one Inbox across every agent, approve from the phone with a security-code pairing, hand-off and debate between agents.
- **Only products available now.** On launch day the desktop download, the web app and the **App Store listing** must all be live (TestFlight or "in review" doesn't count). If the App Store review isn't through by 2026-11-29, move the date rather than launch without it, or drop the iPhone from the tagline.
- Not featured: waitlists, templates/boilerplates, services, vaporware, "minimal, undifferentiated products" chasing money. Free + open source + no account is on our side.
- Contacting the team rarely helps; only for critical missing information (hello@producthunt.com).

## Profile (Community Guidelines)

The maker account must look like a person: first and last name, a clear photo of yourself, a headline/about, a personal (non-company) username. No brand account as maker.

## Launch day rules (Community Guidelines)

- No asking for upvotes anywhere (posts, DMs, groups), no mass messages, no bots, no incentives. Say "we launched today, I'd love your feedback".
- Don't self-promote in other launches' comments; reply to questions in ours with facts.
- Breaking these can remove the launch or suspend the account.

## Badge (after launch)

Post page (as maker) → arrow next to the title → **Embed** → pick the theme; once ranked, the "Featured" / "Top Post" variants appear. Put it in the usepilothouse.com footer linking to the product page (not phrased as an upvote request).


## Pre-launch forum threads (post from your own account, answer every reply the same day)

1. **Now, `p/introduce-yourself`** (why it's free, no money expected, what it solves; plain, no story):

   **Title:** Hello from Turkey, building a free tool for people who use coding agents

   Hey everyone, I'm Ali, an electrical engineer from Turkey. I make small puzzle games at Kitefold Games, and lately I've been working on a tool for my own workflow with AI coding agents.

   I use Claude Code and Codex every day, usually a few of them at once in different projects, and keeping track of them was getting messy. I couldn't find anything that did what I wanted, so I started building it myself. It's called Pilothouse. It's free and open source (MIT), there's no account and it doesn't collect any data. I'm not trying to make money from it, I'd just like other people with the same problem to be able to use it too.

   What it does right now:
   - runs Claude Code, Codex, Gemini CLI, Antigravity and opencode side by side in tabs, each with its own model and flags
   - collects every approval request from every agent in one inbox, with an extra confirmation for risky commands like rm -rf or force-push
   - lets you check in from your phone (iPhone app or any browser): live terminal, approvals and diffs, end-to-end encrypted
   - hands the work to another agent with the context when one hits its usage limit
   - lets two agents debate a plan and write down the decision
   - voice input, if you'd rather talk than type

   The part I don't really know is how to get it in front of people. I've never launched anything like this before, so I'm planning to launch here in December and learn as I go.

   If you've launched on Product Hunt before, what's one thing you'd do differently? And if you use coding agents, I'd like to hear what bothers you the most.

2. **2–3 days later, `p/vibecoding`:** "How do you know when your coding agent is waiting for you?" Ask how people notice approvals across several agents (notifications, tmux, auto-approve and where they draw the line). Don't mention Pilothouse unless someone asks.

3. **Nov 28–29, `p/self-promotion`:** "Launching Pilothouse on Dec 1: which tagline is clearer?" A) "One window for your coding agents. Approve from your phone." B) "Never miss an agent waiting for your approval." Ask for feedback on usepilothouse.com. No upvote ask.
