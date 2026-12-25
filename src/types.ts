// CLI flags that are switched on, e.g. ['--continue', '--model opus'].
export type ProjectFlags = string[];

export const SKIP_PERMS_FLAG = '--dangerously-skip-permissions';
// Flags that let an agent act without asking (Claude's skip-permissions, Codex/Gemini --yolo, bypass-approvals …).
export const isDangerFlag = (flag: string) => /dangerous|yolo|bypass/i.test(flag);
// Toggle pills shown in the toolbar until the user edits the list in Settings.
export const DEFAULT_FLAG_PRESETS = ['--continue', SKIP_PERMS_FLAG, '--verbose', '--chrome'];

// Terminal AI agents Pilothouse can drive. Only the command, flags and instructions file differ;
// conversation history is read for the agents that have hasHistory.
export interface AgentProfile {
  id: string;
  name: string;
  command: string;
  instructionsFile: string;
  flagPresets: string[];
  resumeArgs?: string; // {id} is replaced with the session id
  hasHistory?: boolean;
  promptArgs: string; // how the CLI takes a first prompt and stays interactive; {p} is the quoted prompt
  modelArgs: string; // {m} = model id
  effortArgs?: string; // {e} = effort level; missing = the CLI has no effort setting
  legacy?: boolean; // replaced by its maker: offered only where it is installed or already in use
}

// The model and effort a project runs an agent with; empty = the agent's own default for the account.
export interface ModelChoice {
  model?: string;
  effort?: string;
}

export const AGENTS: AgentProfile[] = [
  { id: 'claude', name: 'Claude Code', command: 'claude', instructionsFile: 'CLAUDE.md', flagPresets: DEFAULT_FLAG_PRESETS, resumeArgs: '--resume {id}', hasHistory: true, promptArgs: '{p}', modelArgs: '--model {m}', effortArgs: '--effort {e}' },
  { id: 'codex', name: 'Codex', command: 'codex', instructionsFile: 'AGENTS.md', flagPresets: ['--full-auto', '--search'], resumeArgs: 'resume {id}', hasHistory: true, promptArgs: '{p}', modelArgs: '-m {m}', effortArgs: '-c model_reasoning_effort={e}' },
  { id: 'gemini', name: 'Gemini CLI', command: 'gemini', instructionsFile: 'GEMINI.md', flagPresets: ['--yolo'], promptArgs: '-i {p}', modelArgs: '-m {m}', legacy: true },
  // Google's successor to Gemini CLI (which only works with a paid API key or a company licence since June 2026).
  { id: 'antigravity', name: 'Antigravity', command: 'agy', instructionsFile: 'GEMINI.md', flagPresets: ['--dangerously-skip-permissions'], resumeArgs: '--conversation {id}', promptArgs: '-i {p}', modelArgs: '--model {m}', effortArgs: '--effort {e}' },
  { id: 'opencode', name: 'opencode', command: 'opencode', instructionsFile: 'AGENTS.md', flagPresets: [], promptArgs: '--prompt {p}', modelArgs: '-m {m}' }
];

// Agents with a read-only one-shot mode, so they can take part in a debate (electron/debate.ts).
export const DEBATE_AGENTS = ['claude', 'codex', 'antigravity', 'gemini', 'opencode'];

// The agents to offer: all but the replaced ones this computer doesn't have (inUse: agents a project already runs).
export const shownAgents = (settings: Pick<AppSettings, 'agentPaths'>, inUse: (string | undefined)[] = []): AgentProfile[] =>
  AGENTS.filter((a) => !a.legacy || !!settings.agentPaths?.[a.id] || inUse.includes(a.id));

export const agentById = (id?: string): AgentProfile => AGENTS.find((a) => a.id === id) || AGENTS[0];

export function agentFlagPresets(settings: Pick<AppSettings, 'agentFlagPresets'>, agentId?: string): string[] {
  const agent = agentById(agentId);
  return settings.agentFlagPresets?.[agent.id] ?? agent.flagPresets;
}

// Paths found or picked during setup win; Claude also has its older Settings field; else the login shell's PATH.
export const agentBinary = (agent: AgentProfile, settings: Pick<AppSettings, 'claudePath' | 'agentPaths'>): string =>
  settings.agentPaths?.[agent.id] || (agent.id === 'claude' ? settings.claudePath : '') || agent.command;

// Model ids and effort levels come from the agent's own lists; anything with shell characters is dropped.
const SAFE_ARG = /^[\w.:@/-]+$/;

// Shell command line for an agent. resumeId reopens a past session (and drops --continue, which conflicts).
export function buildAgentCommand(agent: AgentProfile, binary: string, flags: string[], extra?: string, resumeId?: string, choice?: ModelChoice): string {
  const parts = [/\s/.test(binary) ? `"${binary}"` : binary];
  if (resumeId && agent.resumeArgs) parts.push(agent.resumeArgs.replace('{id}', resumeId));
  if (choice?.model && SAFE_ARG.test(choice.model)) parts.push(agent.modelArgs.replace('{m}', choice.model));
  if (choice?.effort && agent.effortArgs && SAFE_ARG.test(choice.effort)) parts.push(agent.effortArgs.replace('{e}', choice.effort));
  parts.push(...flags.filter((f) => !(resumeId && (f === '--continue' || f === '-c'))));
  if (!resumeId && extra?.trim()) parts.push(extra.trim());
  return parts.join(' ');
}

// First prompt for an agent's command line. Double quotes work in sh, zsh, bash and cmd; the prompt must not
// contain quotes, $, ` or !, so only text Pilothouse writes itself goes through here.
export function promptArgs(agent: AgentProfile, prompt: string): string {
  if (/["$`!\\]/.test(prompt)) throw new Error('prompt contains shell characters');
  return agent.promptArgs.replace('{p}', `"${prompt}"`);
}

// A restart a tab owes after a hand-off (first prompt) or a resume in another agent (session id).
export interface PendingLaunch {
  prompt?: string;
  resumeId?: string;
}

export const handoffPrompt = (fromName: string) =>
  `Read .pilothouse/handoff.md first: it shows what ${fromName} did in this project (last conversation, changed files, project memory). Then continue that work from where it stopped.`;

const LEGACY_FLAG_KEYS: Record<string, string> = {
  dangerouslySkipPermissions: SKIP_PERMS_FLAG,
  continueLast: '--continue',
  chrome: '--chrome',
  verbose: '--verbose',
  bare: '--bare'
};

// Configs before v1.2 stored flags as { dangerouslySkipPermissions: true, ... }.
export function toFlagList(flags: unknown): ProjectFlags {
  if (Array.isArray(flags)) return flags.filter((f): f is string => typeof f === 'string');
  if (!flags || typeof flags !== 'object') return [];
  return Object.entries(flags as Record<string, unknown>)
    .filter(([k, on]) => on === true && LEGACY_FLAG_KEYS[k])
    .map(([k]) => LEGACY_FLAG_KEYS[k]);
}

export interface GitInfo {
  isGit: boolean;
  branch?: string;
  hasUncommitted?: boolean;
  uncommittedCount?: number;
  commitHash?: string;
}

export interface ClaudeSession {
  id: string;
  modifiedAt: number;
  sizeBytes: number;
  formattedSize: string;
  dateStr: string;
  title?: string;
  file?: string; // the session's .jsonl on disk
  agent?: string; // AgentProfile id of the agent that wrote it
}

// The latest request in a tab's conversation and what the agent did about it (Inbox summary).
export interface TurnStep { title: string; detail: string; error?: boolean }
export interface LastTurn { request: string; reply: string; steps: TurnStep[] }
export interface TurnCheck { text: string; done: boolean }

export interface TranscriptMessage {
  role: 'user' | 'assistant';
  text: string;
  time?: string; // ISO timestamp
}

export interface HistoryHit {
  sessionId: string;
  file: string;
  title?: string;
  index: number; // message index in the transcript
  role: 'user' | 'assistant';
  time?: string;
  snippet: string;
  agent?: string;
}

export interface ClaudeMetrics {
  lastCost?: number;
  models?: string[];
  inputTokens?: number;
  outputTokens?: number;
  lastDurationMs?: number;
  lastSessionId?: string;
  sessions?: ClaudeSession[];
}

export interface ProjectItem {
  id: string;
  name: string;
  path: string;
  flags: ProjectFlags;
  customFlags: string;
  lastLaunched?: number;
  createdAt: number;
  isFavorite: boolean;
  gitInfo?: GitInfo;
  hasClaudeMd: boolean;
  hasPackageJson: boolean;
  tags?: string[];
  terminalOverride?: string;
  metrics?: ClaudeMetrics;
  commandHistory?: string[];
  customRunCommands?: RunCommand[];
  agent?: string; // AgentProfile id, default 'claude'
  agentFlags?: Record<string, ProjectFlags>; // flags remembered for the agents this project switched away from
  agentModels?: Record<string, ModelChoice>; // model + effort per agent id
}

export interface RunCommand {
  label: string;
  command: string;
  source: string;
}

export interface MemoryFile {
  label: string;
  path: string;
}

export type PtyStatus = 'running' | 'waiting' | 'idle';

// unseen = it finished or asked for approval while you looked elsewhere; failed = exit code of a command that failed.
export interface TabState {
  status: PtyStatus;
  unseen: boolean;
  failed?: number;
  limit?: boolean; // the agent hit its plan's usage limit; the Inbox offers to continue with another agent
}

// One line of the Inbox activity log.
// How much of an agent's plan is used (its fullest window). From this share on, the Inbox suggests a hand-off.
export interface AgentQuota {
  agent: string;
  used: number; // percent
  resetsAt?: number;
}
export const NEAR_LIMIT = 85;
// Agents that just got close to their limit while one of their tabs is open; each is reported once until it resets.
export function newlyNear(quotas: AgentQuota[], open: (string | undefined)[], warned: Set<string>): AgentQuota[] {
  return quotas.filter((q) => {
    if (q.used < NEAR_LIMIT) { warned.delete(q.agent); return false; }
    if (!open.includes(q.agent) || warned.has(q.agent)) return false;
    warned.add(q.agent);
    return true;
  });
}

export interface InboxEvent {
  tabId: string;
  kind: 'waiting' | 'finished' | 'failed' | 'limit';
  at: number;
  code?: number;
}

import type { AppTheme } from './theme';
export type { AppTheme };

// Built-in "…" menu commands; the user can replace them in Settings.
export const DEFAULT_QUICK_COMMANDS = [
  '/doctor',
  '/compact',
  '/init',
  '/cost',
  'Review the recent git diff and summarize key changes, edge cases or bugs',
  'Carefully inspect recent changes and identify any edge cases or bugs',
  'Write unit tests for the recent changes in this project'
];

// url carries the pairing token, so it is only shown inside Settings.
export interface RemoteDevice { id: string; name: string; created: number; lastSeen?: number; push: boolean; viewOnly?: boolean }
// url: Tailscale pairing link (iPhone app); webUrl: usepilothouse.com/app pairing link (any browser, via the relay).
export interface RemoteInfo { enabled: boolean; url?: string; webUrl?: string; webOnline?: boolean; error?: string; devices?: RemoteDevice[]; push?: 'direct' | 'relay' }

export interface AppSettings {
  theme?: AppTheme;
  defaultTerminal: string;
  defaultEditor: string;
  defaultFlags: ProjectFlags;
  agentFlagPresets?: Record<string, string[]>; // per agent id; missing = the agent's built-in presets
  defaultAgent?: string;
  claudePath: string;
  agentPaths?: Record<string, string>; // agent id -> CLI path, from the setup wizard
  setupDone?: boolean; // the first-run setup wizard was finished or skipped
  autoDetectOnStartup: boolean;
  controlApiEnabled?: boolean;
  remoteEnabled?: boolean; // phone remote over Tailscale, toggled live from Settings
  autoApproveRules?: string[]; // phrases; a non-risky approval prompt containing one is answered with its first option
  notificationsEnabled?: boolean;
  secondReview?: boolean; // opt-in: "Review with …" buttons on finished tabs in the Inbox
  newestModels?: boolean; // open agents on the newest version of their model, and say when an agent is out of date (default on)
  voiceEnabled?: boolean;
  voiceHotkey?: string; // Electron accelerator, default CommandOrControl+Shift+Space
  voiceLanguage?: string; // 'auto' | 'en' | 'tr' …
  uiLanguage?: string; // interface language: 'auto' (system) | 'en' | 'tr' … (src/i18n)
  voiceAutoSend?: boolean; // press Enter after typing the transcript
  voiceConversation?: boolean; // talk back: read answers aloud, ask to repeat, approve by voice (default on)
  wakeWordEnabled?: boolean; // keep the mic open for "Hey Pilothouse"
  openAtLogin?: boolean;
  quickCommands?: string[]; // "…" menu: prompts or slash commands sent to the agent; missing = DEFAULT_QUICK_COMMANDS
  soundEnabled?: boolean;
  savedTabs?: TabSession[];
  activeTabId?: string;
}

export interface TerminalOption {
  id: string;
  name: string;
  installed: boolean;
  command: string;
}

export interface FileItem {
  name: string;
  path: string;
  isDirectory: boolean;
  size?: number;
  extension?: string;
}

export interface TabSession {
  id: string;
  projectId: string;
  customInput: string;
  isLaunched: boolean;
  launchedAt?: number;
  lastCommand?: string;
  commandHistory?: string[];
  // Set for tabs opened to run a repo command (dev server etc.) instead of Claude.
  initialCommand?: string;
}

// Opening a tab from outside the window (control API, phone). choice: switch the project to this agent and model first.
export interface OpenTabRequest { projectId: string; command?: string; choice?: { agent: string; model?: string } }

export interface LaunchPayload {
  projectId: string;
  command: string;
  terminal: string;
}

