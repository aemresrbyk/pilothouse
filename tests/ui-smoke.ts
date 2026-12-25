// UI smoke test: opens the built app in a throwaway home (so it never sees your projects, settings or pairings) and
// clicks through the main screens over the Chrome DevTools protocol. Fails on any page error.
// Run: npm run build && bun tests/ui-smoke.ts   (CI on Linux: xvfb-run -a bun tests/ui-smoke.ts)
import { spawn, execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import electron from 'electron';

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-ui-'));
const project = path.join(home, 'demo-project');
fs.mkdirSync(project);
fs.writeFileSync(path.join(project, 'README.md'), '# demo\n');
execFileSync('git', ['init', '-q'], { cwd: project });
// Claude's plan usage as its status line hook saves it: 91% used, so the Inbox should suggest a hand-off.
fs.mkdirSync(path.join(home, '.pilothouse'));
const setUsage = (used: number, resetsAt: number) =>
  fs.writeFileSync(path.join(home, '.pilothouse', 'claude-status.json'), JSON.stringify({ rate_limits: { five_hour: { used_percentage: used, resets_at: resetsAt } } }));
setUsage(91, 4102444800);
// Stand-in agents, so the test never starts a real CLI (~/.local/bin is first on a tab's PATH; codex is set by path).
// claude: "work" keeps it busy for 3 s, "burn" does too and then hits the limit, "continue" answers RESUMED.
fs.mkdirSync(path.join(home, '.local', 'bin'), { recursive: true });
fs.writeFileSync(path.join(home, '.local', 'bin', 'claude'), `#!/bin/sh
echo ready
while read -r l; do
  case "$l" in
    *continue*) echo RESUMED ;;
    *work*|*burn*) i=0; while [ $i -lt 30 ]; do printf .; sleep 0.1; i=$((i+1)); done
      case "$l" in *burn*) echo; echo "Claude usage limit reached." ;; *) echo; echo "All done." ;; esac ;;
  esac
done
`, { mode: 0o755 });
const fakeCodex = path.join(home, 'fake-codex');
fs.writeFileSync(fakeCodex, '#!/bin/sh\necho "REVIEW-OK: no problems"\n', { mode: 0o755 });
const port = 9500 + Math.floor(Math.random() * 400);
const env: Record<string, string> = { ...(process.env as Record<string, string>), HOME: home, USERPROFILE: home };
delete env.ELECTRON_RUN_AS_NODE;
const args = ['.', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(home, 'user-data')}`];
args.push('--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'); // behind another window, Chromium stops drawing and every frame wait hangs
if (process.platform === 'linux') args.push('--no-sandbox'); // CI containers lack the setuid sandbox helper
const app = spawn(electron as unknown as string, args, { cwd: path.join(import.meta.dir, '..'), env, stdio: 'ignore' });

let failed = false;
const done = (code: number) => { try { app.kill(); } catch {} fs.rmSync(home, { recursive: true, force: true }); process.exit(code); };
const fail = (msg: string) => { console.error('FAIL', msg); failed = true; };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
setTimeout(() => { console.error('FAIL timed out'); done(1); }, 120_000);

let page: any;
for (let i = 0; i < 60 && !page; i++) {
  await sleep(1000);
  try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((p: any) => p.type === 'page'); } catch {}
}
if (!page) { console.error('FAIL app did not start'); done(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map<number, (v: any) => void>();
const errors: string[] = [];
ws.onmessage = (e) => {
  const m = JSON.parse(String(e.data));
  if (m.id && pending.has(m.id)) { pending.get(m.id)!(m.result); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
};
const send = (method: string, params: any = {}) => new Promise<any>((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const run = async (expr: string) => {
  const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
await send('Runtime.enable');
const waitFor = async (what: string, expr: string, ms = 15_000) => {
  for (let t = 0; t < ms; t += 250) { if (await run(expr).catch(() => false)) return true; await sleep(250); }
  fail(what); return false;
};
const step = async (name: string, fn: () => Promise<void>) => {
  try { await fn(); console.log('ok  ', name); } catch (e: any) { fail(`${name}: ${e.message}`); }
};
const H = `const vis = (e) => e && e.offsetParent !== null;
  const btn = (re) => [...document.querySelectorAll('button')].find((b) => vis(b) && re.test(b.title || b.getAttribute('aria-label') || b.textContent.trim()));`;

await step('renders', async () => { await waitFor('root renders', `return document.querySelector('#root')?.children.length > 0`); });

await step('first run: add a project', async () => {
  await run(`await window.electronAPI.updateSettings({ setupDone: true, uiLanguage: 'en', secondReview: true, agentPaths: { codex: ${JSON.stringify(fakeCodex)} } }); await window.electronAPI.addProject(${JSON.stringify(project)}); location.reload(); return true;`);
  await sleep(1500);
  await waitFor('project listed after reload', `return document.body.innerText.includes('demo-project')`);
});

const openTab = async () => {
  const before = await run(`return document.querySelectorAll('.xterm').length`);
  await run(`${H} btn(/Open or Create Terminal Tab|New tab/i).click(); return true;`);
  await sleep(300);
  await run(`const i = [...document.querySelectorAll('input')].pop(); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return true;`);
  await waitFor('terminal appears', `return document.querySelectorAll('.xterm').length > ${before}`);
};
await step('open two terminal tabs', async () => { await openTab(); await openTab(); });

await step('tab switching stays fast', async () => {
  const times: number[] = await run(`const tabs = [...document.querySelectorAll('[draggable=true]')]; const out = [];
    for (const t of [...tabs, ...tabs]) { const t0 = performance.now(); t.click(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); out.push(Math.round(performance.now() - t0)); await new Promise((r) => setTimeout(r, 100)); }
    return out;`);
  if (Math.max(...times) > 600) throw new Error(`slow switch: ${times.join(',')} ms`);
});

await step('drag a tab to reorder; terminals keep running', async () => {
  // Labels renumber with the order (#1, #2), so mark the tab elements and compare the marks' order.
  const r = await run(`document.querySelectorAll('[draggable=true]').forEach((t, i) => (t.dataset.mark = String(i)));
    const names = () => [...document.querySelectorAll('[draggable=true]')].map((t) => t.dataset.mark);
    document.querySelectorAll('.xterm').forEach((x, i) => (x.dataset.mark = String(i)));
    const before = names(), tabs = [...document.querySelectorAll('[draggable=true]')], dt = new DataTransfer();
    tabs[0].dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
    tabs[1].dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
    tabs[1].dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    await new Promise((r) => setTimeout(r, 300));
    return { moved: JSON.stringify(before) !== JSON.stringify(names()), kept: [...document.querySelectorAll('.xterm')].every((x) => x.dataset.mark !== undefined) };`);
  if (!r.moved || !r.kept) throw new Error(JSON.stringify(r));
});

await step('agent + model picker under the terminal switches agent', async () => {
  const pick = (v: string) => run(`const s = [...document.querySelectorAll('select[aria-label="Agent"]')].find((e) => e.offsetParent);
    s.value = '${v}'; s.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 400));
    const t = [...document.querySelectorAll('.xterm')].find((e) => e.offsetParent).getBoundingClientRect();
    return { value: s.value, groups: s.querySelectorAll('optgroup').length, below: s.getBoundingClientRect().top >= t.bottom - 1 };`);
  const r = await pick('codex|');
  if (process.env.UI_SHOT) fs.writeFileSync(process.env.UI_SHOT, Buffer.from((await send('Page.captureScreenshot')).data, 'base64'));
  const back = await pick('claude|');
  if (r.value !== 'codex|' || back.value !== 'claude|' || r.groups < 3 || !r.below) throw new Error(JSON.stringify({ r, back }));
});

await step('Gemini CLI is not offered where it is not installed', async () => {
  const names: string[] = await run(`return [...document.querySelectorAll('select[aria-label="Agent"] optgroup')].map((g) => g.label);`);
  if (names.includes('Gemini CLI') || !names.includes('Antigravity')) throw new Error(names.join(', '));
});

await step('inbox suggests a hand-off near the plan limit', async () => {
  await run(`${H} btn(/Inbox/i).click(); return true;`);
  await waitFor('near-limit card', `const x = document.body.innerText; return x.includes('Close to its limit') && x.includes('91%') && x.includes('Continue with Codex')`);
  if (process.env.UI_SHOT) fs.writeFileSync(process.env.UI_SHOT.replace('.png', '-inbox.png'), Buffer.from((await send('Page.captureScreenshot')).data, 'base64'));
  await run(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true;`);
});

const click = (text: string) => run(`const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${JSON.stringify(text)})); if (!b) throw new Error('no button: ' + ${JSON.stringify(text)}); b.click(); return true;`);
const shows = (text: string) => `return document.body.innerText.includes(${JSON.stringify(text)})`;
const openInbox = () => run(`${H} if (!document.body.innerText.includes('Resources')) btn(/Inbox/i).click(); return true;`);
const shot = async (name: string) => { if (process.env.UI_SHOT) fs.writeFileSync(process.env.UI_SHOT.replace('.png', `-${name}.png`), Buffer.from((await send('Page.captureScreenshot')).data, 'base64')); };
// A Claude tab that still runs its stand-in and is not the one on screen, so finishing counts as unseen.
const agentTab = await run(`const s = await window.electronAPI.getSettings();
  for (const x of s.savedTabs || []) if (x.id !== s.activeTabId && (await window.electronAPI.ptyTail(x.id, 500)).includes('ready')) return x.id; return '';`);

await step('second agent reviews a finished tab', async () => {
  if (!agentTab) throw new Error('no background agent tab');
  await run(`await window.electronAPI.ptyPaste('${agentTab}', 'work'); return true;`);
  await openInbox();
  if (!(await waitFor('review button', shows('Review with Codex')))) return;
  await click('Review with Codex');
  await waitFor('review text', shows('REVIEW-OK'));
  await shot('review');
  await click('Dismiss');
});

await step('resume when the limit resets', async () => {
  await run(`await window.electronAPI.ptyPaste('${agentTab}', 'burn'); return true;`);
  await openInbox();
  if (!(await waitFor('resume button', shows('Resume when the limit resets')))) return;
  await click('Resume when the limit resets');
  await waitFor('planned resume', shows('Resumes'));
  await shot('resume');
  await click('Cancel');
  await waitFor('cancelled', shows('Resume when the limit resets'));
  if (await run(`return (await window.electronAPI.ptyTail('${agentTab}', 2000)).includes('RESUMED')`)) throw new Error('resumed before the reset');
  setUsage(100, 1); // the reset time has passed
  await click('Resume when the limit resets');
  await waitFor('agent resumed', `return (await window.electronAPI.ptyTail('${agentTab}', 2000)).includes('RESUMED')`);
  await run(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true;`);
});

await step('drafts → debate panel', async () => {
  await run(`${H} btn(/Prompt Drafter/i).click(); return true;`);
  await waitFor('drafts open', `return [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Debate')`);
  await run(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Debate').click(); return true;`);
  await waitFor('debate panel', `return !!document.querySelector('[aria-label="Agents in the debate"]')`);
});

await step('settings: remote control, voice languages, interface language', async () => {
  const b = await run(`const b = document.querySelector('button[title="System Settings"]'); if (b) { b.click(); return ''; } return [...document.querySelectorAll('button[title]')].map((x) => x.title).join(' | ');`); // may be off-screen in a small window
  if (b) throw new Error('no English settings button (a translation stuck?): ' + b.slice(0, 300));
  await waitFor('settings open', `return document.body.innerText.includes('Remote control')`);
  const r = await run(`const sels = [...document.querySelectorAll('select')];
    return { voice: Math.max(0, ...sels.map((s) => s.options.length)), ui: !!document.querySelector('select[aria-label="Interface language"]') };`);
  if (r.voice < 30) throw new Error(`voice languages: ${r.voice}`);
  if (!r.ui) throw new Error('no interface language picker');
});

await step('interface language switches (Türkçe) and back', async () => {
  await run(`await window.electronAPI.updateSettings({ uiLanguage: 'tr' }); location.reload(); return true;`);
  await waitFor('Turkish UI', `return document.body.innerText.includes('Dosyalar') || document.body.innerText.includes('Geçmiş')`);
  await run(`await window.electronAPI.updateSettings({ uiLanguage: 'en' }); location.reload(); return true;`);
  await waitFor('English UI again', `return document.body.innerText.includes('demo-project')`);
});

if (errors.length) fail(`page errors:\n${errors.join('\n')}`);
console.log(failed ? 'ui smoke FAILED' : 'ui smoke ok');
done(failed ? 1 : 0);
