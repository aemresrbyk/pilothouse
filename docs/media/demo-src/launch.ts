// Starts the built app (npm run build first) in a throwaway HOME with four demo projects and the scripted agents.
// Usage: bun docs/media/demo-src/launch.ts <home-dir> [port]   → leaves the app running with DevTools on <port>.
import { spawn, execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import electron from 'electron';
import { connect } from './cdp';

const home = path.resolve(process.argv[2]);
const port = Number(process.argv[3] || 9611);
const root = path.join(import.meta.dir, '../../..');
fs.rmSync(home, { recursive: true, force: true });
const bin = path.join(home, '.local/bin');
fs.mkdirSync(bin, { recursive: true });
for (const a of ['claude', 'codex', 'gemini', 'opencode']) fs.symlinkSync(path.join(import.meta.dir, 'fake-agent.sh'), path.join(bin, a));
fs.writeFileSync(path.join(home, '.zshrc'), `export PATH="${bin}:$PATH"\nPROMPT='%F{8}%1~%f ❯ '\n`);

const projects: Record<string, { agent: string; files: Record<string, string> }> = {
  'weather-api': { agent: 'claude', files: { 'package.json': '{"name":"weather-api"}\n', 'src/server.js': '// server\n', 'CLAUDE.md': '# weather-api\n' } },
  'landing-page': { agent: 'codex', files: { 'index.html': '<h1>Hi</h1>\n', 'styles.css': 'h1{}\n' } },
  'habit-tracker': { agent: 'gemini', files: { 'habits.py': 'print(1)\n' } },
  'mobile-app': { agent: 'opencode', files: { 'app/settings.tsx': '// settings\n', 'app/theme.ts': '// theme\n' } },
};
for (const [name, p] of Object.entries(projects)) {
  const dir = path.join(home, 'code', name);
  for (const [f, body] of Object.entries(p.files)) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), body); }
  execSync('git init -q -b main && git add -A && git -c user.name=demo -c user.email=demo@example.com commit -qm init', { cwd: dir });
}

const env: Record<string, string> = { ...(process.env as Record<string, string>), HOME: home, PATH: `${bin}:/usr/bin:/bin:/usr/sbin:/sbin` };
delete env.ELECTRON_RUN_AS_NODE;
for (const k of Object.keys(env)) if (k.startsWith('CLAUDE')) delete env[k];
const app = spawn(electron as unknown as string, ['.', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(home, 'user-data')}`], { cwd: root, env, stdio: 'ignore', detached: true });
app.unref();

const c = await connect(port);
await c.run(`await window.electronAPI.updateSettings({ setupDone: true, uiLanguage: 'en' });
  for (const [name, agent] of ${JSON.stringify(Object.entries(projects).map(([n, p]) => [n, p.agent]))}) {
    const p = await window.electronAPI.addProject(${JSON.stringify(path.join(home, 'code'))} + '/' + name);
    await window.electronAPI.updateProject(p.id, { agent });
  }
  location.reload(); return true;`);
c.close();
console.log(`app running, pid ${app.pid}, devtools port ${port}`);
process.exit(0);
