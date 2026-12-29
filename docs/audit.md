# Audit, 29 December 2026

Read: the main process, remote control, relay, server, settings, terminal launching and their tests. The React components, the iPhone app and the Android app were only searched for the calls involved.

**Strong:** end-to-end encryption with replay protection, per-device tokens stored as hashes, no shell between folder names and programs, a real test suite in CI.

## Fixed

| Problem | Now |
|---|---|
| One broken message (`null`, a `//` address, a connection cut mid-request) ended `pilothouse-server` with every agent in it. No pairing was needed: reaching the Tailscale address or knowing the room id was enough | The request ends, the server stays |
| When a terminal program places words with absolute cursor moves, spaces were lost: `rm -rf` read as `rm-rf`, so it was not marked risky and an auto-approve rule could accept it | Spaces and lines are kept |
| `rm --recursive`, `find -delete`, `git push origin +main`, `git checkout -- .`, `git branch -D`, `bash <(curl …)` and similar were not marked risky | They are |
| Auto-approve looked for risk only in the last 1,500 characters, so the start of a long command was not seen | It checks all the text kept for the prompt |
| A message sent from the phone while an approval was open ended with Enter, which picks the highlighted "Yes" | Refused with a reason; the web page keeps the text |
| Approve and Deny on the lock screen did nothing for tabs of `pilothouse-server` | They work like the desktop's |
| Remote control switched off while it was starting stayed on | It closes |
| A half-written `config.json` was read as empty and then overwritten: all projects lost | Written in one step; an unreadable file is kept as `config.json.broken-…` |

Vite, cross-spawn and semver were updated for published security problems.

## Checked how

`tests/selfcheck.ts` covers all of these except the switch-off race. The built server was also run against a local relay: the old one exits on `null`, the new one keeps running.

Not checked: a real Codex or Claude Code session, a real phone, Windows.

## Open

- The risk check is a list of known commands. It cannot recognise every harmful one, so auto-approve rules should stay narrow.
- A rule matches a phrase anywhere near the prompt: `npm test` also accepts `npm test && something-else` unless that is on the list.
- `tar` below 8 stays in the packaging tools until electron-builder allows a newer one. It is not part of the app.
- The web app on usepilothouse.com has to be rebuilt (`bun scripts/build-web-app.ts`) to keep the text of a refused message.
