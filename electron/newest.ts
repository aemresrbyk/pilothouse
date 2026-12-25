// Agents open on the newest version of the model they are set to. Which model a name like "opus" means is built
// into the CLI, so this has two halves: say when the CLI itself is behind, and, only when it is not, turn a saved
// old version ("claude-opus-5-5") into its newest one. Nothing here lists model versions, so nothing goes stale.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { parseCodexModels } from './agentOptions';

const PACKAGES: Record<string, string> = { claude: '@anthropic-ai/claude-code', codex: '@openai/codex' };

export interface AgentUpdate { installed: string; latest: string; command: string; switchesCask?: boolean }

export function isOlder(a: string, b: string): boolean {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i];
  return false;
}

// How this copy was installed decides how it updates. realPath: the binary with symlinks resolved.
export function updateCommand(agent: string, binary: string, realPath: string): Pick<AgentUpdate, 'command' | 'switchesCask'> | null {
  if (/\.app\//.test(realPath)) return null; // comes inside a desktop app, which updates it
  const cask = /\/Caskroom\/([^/]+)\//.exec(realPath)?.[1];
  // Homebrew's plain claude-code cask follows the stable channel, which gets new models about a week late.
  if (cask === 'claude-code') return { command: 'brew update && brew fetch --cask claude-code@latest && brew uninstall --cask claude-code && brew install --cask claude-code@latest', switchesCask: true };
  if (cask) return { command: `brew update && brew upgrade --cask ${cask}` };
  return PACKAGES[agent] ? { command: `${/\s/.test(binary) ? `"${binary}"` : binary} update` } : null;
}

const versionOf = (bin: string) => new Promise<string | undefined>((resolve) =>
  execFile(bin, ['--version'], { timeout: 5000, windowsHide: true, shell: process.platform === 'win32' && bin.endsWith('.cmd') },
    (_err, out) => resolve(/\d+\.\d+\.\d+/.exec(String(out))?.[0])));

const latest = new Map<string, { version: string; at: number }>();
async function latestOf(agent: string): Promise<string | undefined> {
  const hit = latest.get(agent);
  if (hit && Date.now() - hit.at < 6 * 3600_000) return hit.version;
  try {
    const r = await fetch(`https://registry.npmjs.org/-/package/${PACKAGES[agent]}/dist-tags`, { signal: AbortSignal.timeout(3000) });
    const version = (await r.json() as { latest?: string }).latest;
    if (!r.ok || !version || !/^\d+\.\d+\.\d+$/.test(version)) return undefined;
    latest.set(agent, { version, at: Date.now() });
    return version;
  } catch {
    return undefined;
  }
}

const readJson = (file: string): any => { try { return JSON.parse(fs.readFileSync(file, 'utf-8')); } catch { return {}; } };

// null = up to date; undefined = unknown (offline, no version, or the user follows the stable channel on purpose).
export async function agentUpdate(agent: string, binary: string): Promise<AgentUpdate | null | undefined> {
  if (!PACKAGES[agent]) return undefined;
  if (agent === 'claude' && readJson(path.join(os.homedir(), '.claude', 'settings.json')).autoUpdatesChannel === 'stable') return undefined;
  const [installed, newest] = await Promise.all([versionOf(binary), latestOf(agent)]);
  if (!installed || !newest) return undefined;
  if (!isOlder(installed, newest)) return null;
  let real = binary;
  try { real = fs.realpathSync(binary); } catch {}
  const how = updateCommand(agent, binary, real);
  return how ? { installed, latest: newest, ...how } : undefined;
}

// The model argument that replaces a saved old version, or undefined to leave the agent alone. Only the version
// moves: whoever saved Sonnet stays on Sonnet.
export function newestClaudeModel(saved: unknown): string | undefined {
  return typeof saved === 'string' ? /^claude-(opus|sonnet|haiku|fable)-\d{1,2}(-\d{1,2})?$/.exec(saved)?.[1] : undefined;
}
export function newestCodexModel(saved: string | undefined, modelsCache: string): string | undefined {
  const split = (id = '') => /^gpt-([\d.]+)(.*)$/.exec(id);
  const mine = split(saved);
  if (!mine) return undefined;
  const newest = parseCodexModels(modelsCache).map((m) => m.id).filter((id) => split(id)?.[2] === mine[2])
    .sort((a, b) => split(b)![1].localeCompare(split(a)![1], 'en', { numeric: true }))[0];
  return newest && newest !== saved && split(newest)![1].localeCompare(mine[1], 'en', { numeric: true }) > 0 ? newest : undefined;
}

// A command that names a model, reopens a session or picks a profile already says what it wants.
const SAYS_MODEL = /(^|\s)(--model|-m|--resume|-r|--continue|-c|resume|--profile|-p|--settings)(?=[\s=]|$)/;

// Adds the newest version's name to an agent's command when its own settings hold an older one.
export async function withNewestModel(cmd: string, agent: string | undefined, binary: () => Promise<string | undefined>, cwd: string, home = os.homedir(), check = agentUpdate): Promise<string> {
  // The effort level is also a -c for Codex, and says nothing about the model.
  if (SAYS_MODEL.test(cmd.replace(/-c model_reasoning_effort=\S+/, ''))) return cmd;
  let arg: string | undefined;
  if (agent === 'claude') {
    const project = ['settings.json', 'settings.local.json'].some((f) => readJson(path.join(cwd, '.claude', f)).model);
    const m = !project && !process.env.ANTHROPIC_MODEL && newestClaudeModel(readJson(path.join(home, '.claude', 'settings.json')).model);
    if (m) arg = `--model ${m}`;
  } else if (agent === 'codex') {
    try {
      const dir = path.join(home, '.codex');
      const top = fs.readFileSync(path.join(dir, 'config.toml'), 'utf-8').split(/^\s*\[/m)[0]; // keys before the first table
      const m = newestCodexModel(/^\s*model\s*=\s*["']([^"']+)["']/m.exec(top)?.[1], fs.readFileSync(path.join(dir, 'models_cache.json'), 'utf-8'));
      if (m) arg = `-m ${m}`;
    } catch {}
  }
  // An older Claude Code would turn "opus" into an older model than the saved one, so it must be up to date.
  if (!arg) return cmd;
  if (agent === 'claude') {
    const bin = await binary();
    if (!bin || (await check(agent, bin)) !== null) return cmd;
  }
  return cmd.replace(/^\s*("[^"]+"|\S+)/, `$1 ${arg}`);
}
