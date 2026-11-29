#!/bin/bash
# Scripted stand-in for an agent CLI, used only to record the demo GIF (record.ts links it as claude, codex, gemini
# and opencode inside a throwaway HOME). Same run every time, no tokens spent. The app around it is the real one.
agent=$(basename "$0"); proj=$(basename "$PWD")
D=$'\e[2m'; B=$'\e[1m'; G=$'\e[32m'; Y=$'\e[33m'; R=$'\e[31m'; C=$'\e[36m'; M=$'\e[35m'; X=$'\e[0m'
say() { printf '%s\n' "$*"; sleep "${P:-0.35}"; }
# spin SECONDS "label": redraws a spinner line ~10x a second, like real agent TUIs do while working.
spin() { local n=$(( $1 * 10 )) i=0 f='⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏'; while [ $i -lt $n ]; do printf '\r%s%s %s%s (%ss)  ' "$M" "${f:i%10:1}" "$2" "$X" $((i/10)); sleep 0.1; i=$((i+1)); done; printf '\r\e[K'; }
ask() { # ask "question" option... → waits for a number key, prints the choice
  printf '\n%s%s%s\n' "$B" "$1" "$X"; shift; local i=1; for o in "$@"; do if [ $i -eq 1 ]; then printf ' %s❯ %d. %s%s\n' "$C" $i "$o" "$X"; else printf '   %d. %s\n' $i "$o"; fi; i=$((i+1)); done
  read -rsn1 k; printf '%s  → %s%s\n\n' "$D" "${k}" "$X"
}
prompt() { local w=$(( $(tput cols) - 4 )); [ $w -gt 60 ] && w=60; local l; l=$(printf '%*s' $w '' | tr ' ' '─'); printf '\n%s╭%s╮%s\n %s>%s %s\n%s╰%s╯%s\n' "$D" "$l" "$X" "$C" "$X" "$1" "$D" "$l" "$X"; }
idle() { prompt ""; while :; do read -rsn1 _; done; }
header() { printf '%s%s%s %s· %s%s\n%s~/%s%s\n\n' "$B" "$1" "$X" "$D" "$2" "$X" "$D" "$proj" "$X"; }
# The recorder starts each scripted run by creating $HOME/go/<project>, so the timing is the same on every take.
wait_go() { while [ ! -e "$HOME/go/$proj" ]; do sleep 0.2; done; }

case "$agent:$proj" in
claude:weather-api)
  header "Claude Code" "Opus · effort high"; wait_go
  prompt "make the server return 404 for unknown cities"; sleep 1.5
  say "${G}●${X} Read src/server.js"; spin 3 "Thinking"
  say "${G}●${X} Read src/forecast.js"; spin 3 "Planning the change"
  say "${G}●${X} Update src/server.js"
  printf '%s   12 │%s %s- res.json(await forecast(city))%s\n' "$D" "$X" "$R" "$X"
  printf '%s   12 │%s %s+ const data = await forecast(city)%s\n' "$D" "$X" "$G" "$X"
  printf '%s   13 │%s %s+ if (!data) return res.status(404).json({ error: "unknown city" })%s\n' "$D" "$X" "$G" "$X"
  ask "Do you want to make this edit to server.js?" "Yes" "Yes, and don't ask again this session" "No, and tell Claude what to do differently"
  spin 3 "Running npm test"
  say "${G}●${X} Bash(npm test)  ${G}✓ 31 passed${X}"
  say "Unknown cities now get a 404 with a short message. Added a test for it."
  idle ;;
codex:landing-page)
  header "Codex" "gpt-5 · medium"; wait_go
  prompt "add a pricing section with three plans"; sleep 1
  say "${C}•${X} Explored index.html, styles.css"; spin 4 "Working"
  say "${C}•${X} Edited index.html ${G}+64${X} ${R}-2${X}"; spin 4 "Working"
  say "${C}•${X} Edited styles.css ${G}+38${X}"; spin 4 "Checking the layout"
  say "Added Free, Pro and Team plans under the hero, responsive down to 360 px."
  idle ;;
gemini:habit-tracker)
  header "Gemini CLI" "gemini-2.5-pro"; wait_go
  prompt "clean up the git history before the release"; sleep 1
  say "${Y}✦${X} Reading git log"; spin 9 "Working"
  say "${Y}✦${X} Squashed 6 fixup commits into 2"; spin 3 "Working"
  ask "Allow command: git push --force origin main ?" "Allow once" "Allow always" "No, suggest changes (esc)"
  spin 3 "Pushing"; say "${G}✓${X} main is now 2 clean commits ahead of the last release."
  idle ;;
opencode:mobile-app)
  header "opencode" "build"; wait_go
  prompt "add dark mode to the settings screen"; sleep 1
  say "${G}→${X} Read app/settings.tsx"; spin 12 "Working"
  say "${G}→${X} Edit app/theme.ts"; spin 8 "Working"
  say ""; say "${R}Error: You've hit your usage limit. Resets in 3h 12m.${X}"
  idle ;;
codex:mobile-app)
  header "Codex" "gpt-5 · medium"
  prompt "Continue the hand-off from opencode: dark mode for the settings screen"; sleep 1
  say "${C}•${X} Read .pilothouse/HANDOFF.md, app/theme.ts"; spin 4 "Working"
  say "${C}•${X} Edited app/settings.tsx ${G}+22${X} ${R}-4${X}"; spin 3 "Working"
  say "Picked up where opencode stopped: the toggle is in Settings and the theme follows the system."
  idle ;;
*)
  header "$agent" "demo"; idle ;;
esac
