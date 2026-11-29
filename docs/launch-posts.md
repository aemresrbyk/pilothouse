# Launch day posts (Dec 1)

Post these yourself after the launch is live (11:01 Istanbul). One per platform, no upvote asks, no copy-paste to many subreddits. Product Hunt link: https://www.producthunt.com/posts/pilothouse (slug checked 2026-11-29 on the edit page; open it once after 11:01 to confirm). Ready answers to "same as pilothouse.dev?" and "Claude/Codex already do this" are at the end of docs/show-hn.md.

---

## X (Twitter)

Attach the video (docs/media/producthunt/video.mp4) or the hero image.

> I launched Pilothouse on Product Hunt today.
>
> It's a free, open-source desktop app for running coding agents side by side: Claude Code, Codex, Gemini CLI, Antigravity, opencode. Their approval prompts land in one inbox, and you can answer them from your phone.
>
> I'd love your feedback: https://www.producthunt.com/posts/pilothouse

Reply to your own post (thread) with:

> No account, no telemetry, MIT licensed. The phone connection is end-to-end encrypted, the relay in between can't read anything.
>
> https://usepilothouse.com
> Code: https://github.com/aemresrbyk/pilothouse

---

## LinkedIn (English)

> Today I launched Pilothouse on Product Hunt.
>
> I use Claude Code and Codex every day, usually several at once in different projects, and I kept missing the moment one of them was waiting for me. So I built a tool for it.
>
> Pilothouse runs your coding agents side by side in real terminal tabs. Everything they ask for shows up in one inbox, risky commands need a second confirmation, and when you step away you can keep going from the iPhone app or any browser, end-to-end encrypted. When one agent hits its usage limit, another one can pick up the work.
>
> It's free and open source (MIT), there's no account and it collects no data.
>
> If you use coding agents, I'd really like to hear what you think: https://www.producthunt.com/posts/pilothouse
>
> Code: https://github.com/aemresrbyk/pilothouse

---

## LinkedIn (Türkçe)

> Bugün Pilothouse'u Product Hunt'ta yayınladım.
>
> Her gün Claude Code ve Codex kullanıyorum, genelde farklı projelerde aynı anda birkaç tane. Hangisinin beni beklediğini sürekli kaçırıyordum, ben de bunun için bir araç yaptım.
>
> Pilothouse, kodlama agent'larını gerçek terminal sekmelerinde yan yana çalıştırıyor. Sordukları her şey tek bir kutuya düşüyor, riskli komutlar ikinci bir onay istiyor, masadan kalkınca da iPhone uygulamasından ya da herhangi bir tarayıcıdan devam edebiliyorsunuz. Bağlantı uçtan uca şifreli. Bir agent'ın kullanım limiti dolunca işi başka bir agent devralabiliyor.
>
> Ücretsiz ve açık kaynak (MIT), hesap gerektirmiyor, hiçbir veri toplamıyor.
>
> Kodlama agent'ları kullanıyorsanız fikrinizi duymak isterim: https://www.producthunt.com/posts/pilothouse
>
> Kod: https://github.com/aemresrbyk/pilothouse

---

## Reddit: r/SideProject

Read the subreddit rules the same day before posting. Post once, answer every comment.

**Title:**

> I built a free app to run several coding agents side by side and approve them from my phone

**Body:**

> I use Claude Code and Codex every day, usually a few at once in different projects, and I kept missing when one of them was waiting for an approval. So I built Pilothouse.
>
> - each project is a real terminal tab running the agent CLI you pick (Claude Code, Codex, Gemini CLI, Antigravity, opencode) with your own flags
> - every approval prompt from every agent shows up in one inbox; rm -rf, force-push and similar need a second confirmation
> - you can answer from an iPhone app or any browser after pairing with a QR code; messages are end-to-end encrypted, the relay only sees ciphertext
> - when one agent hits its usage limit, you can hand the work to another with the context
>
> It's an Electron app, MIT licensed, no account, no telemetry. macOS, Windows and Linux.
>
> Site: https://usepilothouse.com
> Code: https://github.com/aemresrbyk/pilothouse
>
> I'm launching it on Product Hunt today, but I'm mostly here for feedback: what would make you actually use something like this, and what feels missing?

---

## Product Hunt maker comment

Add one line at the end of the scheduled maker comment (edit the draft before Dec 1):

> The code is on GitHub: https://github.com/aemresrbyk/pilothouse

---

## Reddit, after launch: one subreddit per day

Never more than one a day, never the same text twice. Read each sub's rules that day (some only allow self-promo on certain days or in a weekly thread). Answer every comment. Link the repo, not Product Hunt.

| Day | Subreddit | Angle |
|---|---|---|
| Dec 3 | r/ClaudeAI | running several Claude Code sessions, approvals from the phone |
| Dec 4 | r/ChatGPTCoding | Codex + Claude Code side by side, hand-off when a plan runs out |
| Dec 5 | r/macapps | free native-feeling Mac app, signed and notarized |
| Dec 6 | r/commandline | real terminal tabs, the agent CLI unchanged |

### r/ClaudeAI

**Title:** I run 3–4 Claude Code sessions at once, so I made a free app to see which one is waiting for me

> Each project gets a real terminal tab running `claude` with the flags you pick. When any session asks for approval it shows up in one inbox, and you can answer it from your phone (iPhone app or any browser, end-to-end encrypted). If you hit your usage limit, you can hand the work to Codex or Gemini CLI with the context.
>
> MIT, no account, no telemetry. https://github.com/aemresrbyk/pilothouse
>
> What would you want from something like this?

### r/ChatGPTCoding

**Title:** Free open-source app to run Codex, Claude Code and Gemini CLI side by side

> I switch between Codex and Claude Code a lot. Pilothouse puts each agent in a real terminal tab, collects all their approval prompts in one place, and when one runs out of its plan you can pass the task to another with the last conversation and changed files. There's also a read-only "debate" mode where agents review each other's plan.
>
> https://github.com/aemresrbyk/pilothouse. Feedback welcome, especially on what's missing.

### r/macapps

**Title:** Pilothouse: free Mac app for running coding agents in tabs (signed, notarized, open source)

> For people who use Claude Code, Codex or similar CLIs. Tabs per project, one inbox for approvals, a phone remote, voice prompts with a local Whisper model. No account, collects nothing. Apple Silicon and Intel, also on Homebrew: `brew install --cask aemresrbyk/tap/pilothouse`.
>
> https://usepilothouse.com · code: https://github.com/aemresrbyk/pilothouse

### r/commandline

**Title:** A tab manager for terminal coding agents that doesn't wrap or change the CLI

> Pilothouse starts the real agent CLI (claude, codex, gemini, opencode) in a real PTY, one tab per project. It just watches for approval prompts so you can answer them from one inbox or your phone. Flags that skip permissions are off by default and shown in red.
>
> https://github.com/aemresrbyk/pilothouse
