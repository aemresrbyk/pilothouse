// Records docs/media/demo.gif (and demo.mp4) from the real app: npm run build && bun docs/media/demo-src/record.ts
// The app runs in a throwaway HOME (launch.ts) with scripted agents (fake-agent.sh); captions are overlaid in the page.
import { execSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { connect } from './cdp';

const PORT = 9611;
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-demo-'));
const home = path.join(work, 'home'), frames = path.join(work, 'frames');
fs.mkdirSync(frames);
const out = path.join(import.meta.dir, '..');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

execSync(`bun ${path.join(import.meta.dir, 'launch.ts')} ${home} ${PORT}`, { stdio: 'inherit' });
const c = await connect(PORT);
const kill = () => { try { execSync(`pkill -f "remote-debugging-port=${PORT}"`); } catch {} };
process.on('exit', kill);
await sleep(2500);

const H = `const vis = (e) => e && e.offsetParent !== null;
  const btn = (t) => [...document.querySelectorAll('button')].find((b) => vis(b) && (b.title === t || b.textContent.trim() === t || b.getAttribute('aria-label') === t));
  const click = (t) => { const b = btn(t); if (!b) throw new Error('no button ' + t); b.click(); };`;
const ui = (js: string) => c.run(`${H} ${js}`);
const until = async (what: string, js: string, ms = 30_000) => {
  for (let t = 0; t < ms; t += 200) { if (await ui(js).catch(() => false)) return; await sleep(200); }
  throw new Error('timed out: ' + what);
};
const go = (p: string) => fs.writeFileSync(path.join(home, 'go', p), '');
fs.mkdirSync(path.join(home, 'go'));

// Caption bar and full-screen cards, drawn inside the page so they are part of the recording.
await c.run(`const s = document.createElement('style'); s.textContent = \`
  @font-face { font-family: InterDemo; src: url(data:font/woff2;base64,${fs.readFileSync(path.join(import.meta.dir, '../producthunt/video-src/fonts/inter-latin-wght-normal.woff2')).toString('base64')}) format('woff2'); font-weight: 100 900; }
  #cap { position: fixed; left: 50%; bottom: 46px; transform: translateX(-50%); z-index: 99999; max-width: 86%;
    background: rgba(11,13,16,.94); border: 1px solid #C8FF2E; border-radius: 14px; padding: 14px 22px; text-align: center;
    font: 600 21px/1.35 InterDemo, sans-serif; color: #F2F4F7; box-shadow: 0 20px 60px rgba(0,0,0,.6);
    transition: opacity .25s; pointer-events: none; }
  #cap b { color: #C8FF2E; font-weight: 700; } #cap small { display: block; font-weight: 500; font-size: 15px; color: #A3ABB8; margin-top: 4px; }
  #card { position: fixed; inset: 0; z-index: 99998; background: #0B0D10; display: flex; flex-direction: column; align-items: center;
    justify-content: center; gap: 14px; font-family: InterDemo, sans-serif; color: #F2F4F7; text-align: center; transition: opacity .35s; }
  #card h1 { font-size: 54px; margin: 0; letter-spacing: -.02em; } #card h1 span { color: #C8FF2E; }
  #card p { font-size: 22px; color: #A3ABB8; margin: 0; } #card .row { color: #C8FF2E; font-size: 19px; }\`;
  document.head.appendChild(s); await document.fonts.load('600 20px InterDemo'); return true;`);
const caption = (html: string) => c.run(`let e = document.getElementById('cap'); if (!e) { e = document.createElement('div'); e.id = 'cap'; document.body.appendChild(e); }
  e.style.opacity = ${html ? 1 : 0}; if (${JSON.stringify(html)}) e.innerHTML = ${JSON.stringify(html)}; return true;`);
const card = (html: string) => c.run(`let e = document.getElementById('card'); if (!e) { e = document.createElement('div'); e.id = 'card'; document.body.appendChild(e); }
  e.style.opacity = ${html ? 1 : 0}; e.style.pointerEvents = ${html ? "'auto'" : "'none'"}; if (${JSON.stringify(html)}) e.innerHTML = ${JSON.stringify(html)}; return true;`);

// Make sure all four projects have a tab, then start on Claude Code's tab, one pane.
await ui(`if (!document.body.innerText.includes('weather-api')) { click('Open or Create Terminal Tab (⌘T)'); }
  return true;`);
await sleep(600);
if (!(await ui(`return [...document.querySelectorAll('[draggable=true]')].some((t) => t.textContent.includes('weather-api'))`))) {
  await ui(`const i = [...document.querySelectorAll('input')].filter(vis).pop(); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(i, 'weather-api'); i.dispatchEvent(new Event('input', { bubbles: true })); return true;`);
  await sleep(400);
  await ui(`const i = [...document.querySelectorAll('input')].filter(vis).pop(); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return true;`);
  await until('weather-api tab', `return [...document.querySelectorAll('[draggable=true]')].some((t) => t.textContent.includes('weather-api'))`);
}
await ui(`[...document.querySelectorAll('[draggable=true]')].find((t) => t.textContent.includes('weather-api')).click(); return true;`);
await sleep(1500);

// Terminals draw on a canvas, so watch the app's own status events instead of reading the screen.
await c.run(`window.__waits = 0; window.electronAPI.onPtyStatus((i) => { if (i.status === 'waiting') window.__waits++; }); return true;`);

// ---- capture loop ----
let rec = true;
const stamps: number[] = [];
const loop = (async () => {
  while (rec) {
    const t0 = Date.now();
    const r = await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    fs.writeFileSync(path.join(frames, `${String(stamps.length).padStart(5, '0')}.jpg`), Buffer.from(r.result.data, 'base64'));
    stamps.push(t0);
    await sleep(Math.max(0, 90 - (Date.now() - t0)));
  }
})();

// ---- the film ----
await card(`<h1>Pilo<span>t</span>house</h1><p>One window for your coding agents. Approve from your phone.</p>
  <p class="row">Running several agents at once? Stop missing the one that is waiting for you.</p>`);
await sleep(4200);
await card('');
await caption(`<b>Every agent in a real terminal tab</b><small>Claude Code, Codex, Gemini CLI, opencode, with your own models and flags</small>`);
await sleep(600);
for (const p of ['weather-api', 'landing-page', 'habit-tracker', 'mobile-app']) go(p);
await sleep(2800);
await ui(`click('Show all tabs in a grid'); return true;`);
await caption(`<b>See them all at once</b><small>The dot on each tab says who is working, done, or waiting for you</small>`);
await until('claude asks', `return window.__waits > 0`);
await sleep(1200);
const inboxOpen = `return !!btn('Resources')`;
if (!(await ui(inboxOpen))) await ui(`click('Inbox (⌘I)'); return true;`);
await caption(`<b>Every question lands in one Inbox</b><small>Across agents and projects. Answer without hunting for the tab</small>`);
await until('inbox shows claude', `return [...document.querySelectorAll('button')].some((b) => vis(b) && b.textContent.trim() === '1 Yes')`);
await sleep(2200);
await ui(`click('1 Yes'); return true;`);
await sleep(1200);
await until('gemini asks', `return [...document.querySelectorAll('button')].some((b) => vis(b) && b.textContent.trim() === '1 Allow once')`, 40_000);
await caption(`<b>Approve with one click</b><small>The agent's own options, as buttons</small>`);
await sleep(2000);
await ui(`click('1 Allow once'); return true;`);
await until('opencode limit', `return [...document.querySelectorAll('button')].some((b) => vis(b) && b.textContent.trim() === 'Continue with Codex')`, 40_000);
await caption(`<b>Out of plan? Hand the work to another agent</b><small>It gets the conversation, the changed files and the project memory</small>`);
await sleep(3000);
await ui(`click('Continue with Codex'); return true;`);
await sleep(1500);
if (await ui(inboxOpen)) await ui(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true;`);
await sleep(600);
if (await ui(inboxOpen)) await ui(`const x = [...document.querySelectorAll('button')].filter(vis).find((b) => (b.getAttribute('aria-label') || b.title || '').match(/close/i) && b.closest('[role=dialog]')); x && x.click(); return true;`);
await caption(`<b>Codex picks up where opencode stopped</b><small>Same tab, same project, no copy and paste</small>`);
await sleep(6500);
await caption(`<b>Finished while you were away?</b><small>Green dot, a sound, and a notification on your phone</small>`);
await sleep(3000);
// Remote control: the QR pairs the iPhone app or any browser.
await ui(`click('System Settings'); return true;`);
await until('settings', `return document.body.innerText.includes('Remote control')`);
await ui(`const l = [...document.querySelectorAll('label')].find((x) => x.textContent.includes('Remote control')); l.scrollIntoView({ block: 'center' });
  const cb = l.querySelector('input[type=checkbox]'); if (!cb.checked) cb.click(); return true;`);
await until('qr', `return !!document.querySelector('img[alt^="QR code"]')`, 20_000);
await ui(`document.querySelector('img[alt^="QR code"]').scrollIntoView({ block: 'center' }); return true;`);
await caption(`<b>Away from your desk? Answer from your phone</b><small>iPhone app or any browser. Scan once, end-to-end encrypted, no account</small>`);
await sleep(4200);
await caption('');
await card(`<h1>Pilo<span>t</span>house</h1><p>Every agent at once, not just one vendor's · Runs on your computer, your own logins</p>
  <p>Free and open source (MIT) · No account · Collects nothing</p>
  <p class="row">Claude Code · Codex · Gemini CLI · Antigravity · opencode</p><p>usepilothouse.com · macOS, Windows, Linux, iPhone</p>`);
await sleep(4500);
rec = false;
await loop;
c.close();
kill();

// ---- encode: real timings → 15 fps mp4 → gif ----
const list = stamps.map((t, i) => `file '${path.join(frames, `${String(i).padStart(5, '0')}.jpg`)}'\nduration ${(((stamps[i + 1] ?? t + 90) - t) / 1000).toFixed(3)}`).join('\n');
fs.writeFileSync(path.join(work, 'list.txt'), list + `\nfile '${path.join(frames, `${String(stamps.length - 1).padStart(5, '0')}.jpg`)}'\n`);
const mp4 = path.join(work, 'demo.mp4');
execSync(`ffmpeg -v error -y -f concat -safe 0 -i ${work}/list.txt -vf "fps=15,scale=1280:-2:flags=lanczos" -c:v libx264 -crf 22 -pix_fmt yuv420p -movflags +faststart ${mp4}`);
execSync(`ffmpeg -v error -y -i ${mp4} -vf "fps=10,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" ${path.join(out, 'demo.gif')}`);
fs.copyFileSync(mp4, path.join(out, 'demo.mp4'));
console.log(`frames ${stamps.length}, ${((stamps.at(-1)! - stamps[0]) / 1000).toFixed(1)} s → docs/media/demo.gif, demo.mp4 (work dir ${work})`);
process.exit(0);
