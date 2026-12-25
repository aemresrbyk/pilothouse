# Posts after the launch

One post a day at most, by yourself, from your own account. Each one is about one useful thing, not about the launch. Read a subreddit's rules the same day, stay to answer comments, never ask for stars or votes. Start after v1.16.0 is out.

## 1. X / LinkedIn: hand-off when the limit hits

Attach a screen recording: the limit card on the phone, then the other agent continuing.

> My coding agent hit its usage limit while I was out. From my phone I handed the tab to another agent. It started with the conversation, the changed files and the project notes, and kept going.
>
> Free and open source: https://usepilothouse.com

## 2. Reddit r/ClaudeAI or r/codex (one of them, not both)

**Title:** What do you do when you hit the limit in the middle of a task?

> I kept losing the thread when a plan ran out halfway through something. What works for me now: write the last messages, the git diff and the project notes to a file, and start a second agent with "read this and continue". The diff matters more than the chat; without it the second agent redoes work.
>
> I built this into an open-source app I make (Pilothouse), but the file trick works by hand too. How do you handle it?

## 3. LinkedIn (Türkçe)

> Kodlama ajanım ben dışarıdayken kullanım sınırına takıldı. Telefondan işi başka bir ajana devrettim. Son konuşma, değişen dosyalar ve proje notlarıyla başladı, kaldığı yerden sürdürdü.
>
> Pilothouse artık Türkçe sitesiyle de yayında. Ücretsiz ve açık kaynak: https://usepilothouse.com/tr/

## 4. Dev.to or your own blog: how the relay stays blind

A technical article is worth more than a short post here. Outline:

1. The problem: approve a command on your computer from a phone, with no account and no VPN.
2. Pairing: a one-time code in the QR, then a security code you compare on both screens.
3. Each message sealed with AES-256-GCM, a timestamp and a nonce against replays; what the relay can still see (room and device ids, sizes, times).
4. The mistake to avoid: approving a prompt that changed since you looked. Send the prompt's fingerprint with the tap and refuse a mismatch.
5. Link to the code: `electron/relayLink.ts`, `relay/worker.js`.

## 5. Spanish and Japanese

The site has /es/ and /ja/. Post there only if you can answer comments in that language.
