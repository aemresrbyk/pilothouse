import React, { useState, useEffect } from 'react';
import { X, Settings, Terminal, Code2, Sliders, Check, Palette } from 'lucide-react';
import QRCode from 'qrcode';
import { UI_LANGUAGES } from '../i18n';
import { AppSettings, TerminalOption, AppTheme, isDangerFlag, DEFAULT_QUICK_COMMANDS, AGENTS, shownAgents, agentFlagPresets, RemoteInfo } from '../types';
import { THEMES, themeOrDefault } from '../theme';
import { playClickSound } from '../utils/audio';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSaveSettings: (settings: Partial<AppSettings>) => void;
  onRunSetup: () => void;
}

// Gemini CLI needs an API key now (personal Google logins go to Antigravity). Saved in ~/.gemini/.env, not here.
const GeminiKeyField: React.FC = () => {
  const [status, setStatus] = useState<{ hasKey: boolean; last4?: string } | null>(null);
  const [key, setKey] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => { window.electronAPI.geminiKeyStatus().then(setStatus).catch(() => {}); }, []);
  const save = async (value: string) => {
    const r = await window.electronAPI.setGeminiKey(value);
    setMsg(r.error || (value ? 'Saved. Gemini CLI uses it from now on.' : 'Removed.'));
    if (!r.error) { setKey(''); setStatus(await window.electronAPI.geminiKeyStatus()); }
  };
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-zinc-300">Gemini API key</span>
      <div className="flex gap-1.5">
        <input
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder={status?.hasKey ? `Saved (…${status.last4})` : 'Paste a key from aistudio.google.com'}
          aria-label="Gemini API key"
          autoComplete="off"
          className="flex-1 px-2 py-1.5 rounded border text-xs bg-transparent outline-none border-zinc-700 text-zinc-200"
        />
        <button type="button" disabled={!key.trim()} onClick={() => save(key)} className="px-2 rounded border border-zinc-700 text-xs text-zinc-300 disabled:opacity-40">Save</button>
        {status?.hasKey && <button type="button" onClick={() => save('')} className="px-2 rounded border border-zinc-700 text-xs text-zinc-500">Remove</button>}
      </div>
      <span className="text-[10px] text-zinc-600">
        {msg || 'For Gemini CLI. Stored in ~/.gemini/.env (only you can read it). With a Google account, use the Antigravity agent instead.'}
      </span>
    </div>
  );
};

// Languages Whisper recognises well, by its own codes, each named in its own language.
const VOICE_LANGUAGES: [string, string][] = [
  ['ar', 'العربية'], ['cs', 'Čeština'], ['da', 'Dansk'], ['de', 'Deutsch'], ['el', 'Ελληνικά'], ['en', 'English'], ['es', 'Español'],
  ['fa', 'فارسی'], ['fi', 'Suomi'], ['fr', 'Français'], ['he', 'עברית'], ['hi', 'हिन्दी'], ['hu', 'Magyar'], ['id', 'Bahasa Indonesia'],
  ['it', 'Italiano'], ['ja', '日本語'], ['ko', '한국어'], ['ms', 'Bahasa Melayu'], ['nl', 'Nederlands'], ['no', 'Norsk'], ['pl', 'Polski'],
  ['pt', 'Português'], ['ro', 'Română'], ['ru', 'Русский'], ['sv', 'Svenska'], ['th', 'ไทย'], ['tr', 'Türkçe'], ['uk', 'Українська'],
  ['ur', 'اردو'], ['vi', 'Tiếng Việt'], ['zh', '中文']
];

// Remote control: applied live (not on SAVE), so the QR code shows up right away.
const RemoteField: React.FC = () => {
  const [info, setInfo] = useState<RemoteInfo | null>(null);
  const [qr, setQr] = useState('');
  // Which way in the QR is for: any browser through the encrypted relay, or the iPhone app over Tailscale.
  const [via, setVia] = useState<'web' | 'tailscale'>('web');
  const [viewCopied, setViewCopied] = useState(false);
  // Like WhatsApp's linked devices: a paired phone stays paired, so the QR only shows when adding another one.
  const [adding, setAdding] = useState(false);
  const paired = !!info?.devices?.some((d) => !d.viewOnly);
  // Polled: a pairing code works once and for 10 minutes, so the QR (and the device list) must follow along.
  useEffect(() => {
    const load = () => window.electronAPI.remoteInfo().then(setInfo).catch(() => {});
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, []);
  const link = via === 'web' ? info?.webUrl : info?.url;
  useEffect(() => {
    setQr('');
    if (link) QRCode.toDataURL(link, { margin: 1, width: 180 }).then(setQr).catch(() => {});
  }, [link]);
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex items-start gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={!!info?.enabled}
          onChange={async (e) => setInfo(await window.electronAPI.setRemote(e.target.checked))}
          className="mt-0.5 w-3.5 h-3.5 rounded bg-zinc-900 border-[#2a344a] accent-[#C8FF2E] cursor-pointer"
        />
        <span>
          <span className="text-xs text-zinc-300 block">Remote control</span>
          <span className="text-[10px] text-zinc-600">
            Watch and answer your agents from your phone or any other computer: approvals, messages, the live terminal, changes. End-to-end encrypted, no account. Risky commands need two taps; every action is logged to ~/.pilothouse/remote-audit.jsonl.
          </span>
        </span>
      </label>
      {info?.enabled && (
        <div className="ml-5 flex flex-col gap-2">
          {/* One QR for everything: the phone's camera opens the web app, the iPhone app pairs with it too. */}
          {paired && !adding && (
            <div className="flex flex-col gap-1.5 text-[11px] text-zinc-400">
              <span>Your phone stays paired until you remove it below or unpair it on the phone. No need to scan again.</span>
              <button type="button" onClick={() => setAdding(true)} className="self-start px-2 py-1 rounded border border-zinc-700 text-xs text-zinc-300">Pair another device</button>
            </div>
          )}
          {link && (!paired || adding) && (
            <div className="flex items-center gap-4">
              {qr && <img src={qr} alt={via === 'web' ? 'QR code to pair a phone or browser' : 'QR code to pair the Pilothouse iPhone app over Tailscale'} width={168} height={168} className="rounded-lg bg-white p-1" />}
              <div className="flex flex-col gap-1.5 text-[11px] text-zinc-400 max-w-[220px]">
                <span className="text-xs text-zinc-200">Scan with your phone</span>
                <span>The camera opens the web app; the Pilothouse iPhone app scans it too.</span>
                <span>Both screens then show a security code. Click Allow here if they match.</span>
                {via === 'web' && (
                  <span style={{ color: info.webOnline ? '#C8FF2E' : '#f87171' }}>
                    {info.webOnline ? '● Ready' : '● Connecting to the relay…'}
                  </span>
                )}
              </div>
            </div>
          )}
          {via === 'tailscale' && info.error && <span className="text-[10px] text-red-400">{info.error}</span>}
          <details className="text-[11px] text-zinc-500">
            <summary className="cursor-pointer select-none">More options</summary>
            <div className="flex flex-col gap-1.5 mt-1.5">
              <span className="text-[10px]">Each code pairs one device and expires after 10 minutes.</span>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={async () => setInfo(await window.electronAPI.resetRemote())} className="px-2 py-1 rounded border border-zinc-700 text-xs text-zinc-300">New code</button>
                {link && <button type="button" onClick={() => window.electronAPI.copyToClipboard(link)} className="px-2 py-1 rounded border border-zinc-700 text-xs text-zinc-300">Copy link</button>}
                {via === 'web' && <button type="button" onClick={() => window.electronAPI.openRemoteWeb()} className="px-2 py-1 rounded border border-zinc-700 text-xs text-zinc-300">Open in browser</button>}
                {via === 'web' && (
                  <button type="button" onClick={async () => setViewCopied(!!(await window.electronAPI.copyViewOnlyLink()))} className="px-2 py-1 rounded border border-zinc-700 text-xs text-zinc-300"
                    title="Someone with this link can watch your agents (terminals, changes) but cannot type, approve or open anything. Works once, for 10 minutes; remove them below any time.">
                    {viewCopied ? 'View-only link copied' : 'Share view-only link'}
                  </button>
                )}
              </div>
              <label className="flex items-center gap-1.5 cursor-pointer select-none">
                <input type="checkbox" checked={via === 'tailscale'} onChange={(e) => setVia(e.target.checked ? 'tailscale' : 'web')} className="w-3 h-3 accent-[#C8FF2E]" />
                Pair over Tailscale instead of the relay (iPhone app, same Tailscale account)
              </label>
              <span className="text-[10px] text-zinc-600">{info.push === 'direct' ? 'iPhone notifications: sent straight to Apple with your APNs key.' : 'iPhone notifications: end-to-end encrypted through the Pilothouse relay (it cannot read them).'}</span>
            </div>
          </details>
        </div>
      )}
      {!!info?.devices?.length && (
        <div className="ml-5 flex flex-col gap-1">
          <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Paired devices</span>
          {info.devices.map((d) => (
            <div key={d.id} className="flex items-center justify-between gap-2 text-xs text-zinc-300">
              <span className="truncate">
                {d.name}{d.viewOnly ? ' (view only)' : ''}
                <span className="text-[10px] text-zinc-600"> · {d.lastSeen ? `seen ${new Date(d.lastSeen).toLocaleString()}` : 'never used'}{d.push ? ' · notifications' : ''}</span>
              </span>
              <button type="button" onClick={async () => setInfo(await window.electronAPI.revokeRemoteDevice(d.id))} className="px-2 py-0.5 rounded border border-zinc-700 text-[11px] text-zinc-400 flex-shrink-0">
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  onRunSetup
}) => {
  const [formData, setFormData] = useState<AppSettings>(settings);
  const [terminals, setTerminals] = useState<TerminalOption[]>([]);
  const [isSaved, setIsSaved] = useState(false);
  // Toolbar flags are edited per agent; presetsText holds the one currently shown.
  const [editAgent, setEditAgent] = useState('claude');
  const [presetsByAgent, setPresetsByAgent] = useState<Record<string, string>>({});
  const presetsText = presetsByAgent[editAgent] ?? '';
  const setPresetsText = (text: string) => setPresetsByAgent((prev) => ({ ...prev, [editAgent]: text }));
  const toList = (text: string) => [...new Set(text.split('\n').map((l) => l.trim()).filter(Boolean))];
  const presetList = toList(presetsText);
  const defaultAgent = formData.defaultAgent || 'claude';
  const [quickText, setQuickText] = useState('');
  const [rulesText, setRulesText] = useState('');

  useEffect(() => {
    setFormData(settings);
    setPresetsByAgent(Object.fromEntries(AGENTS.map((a) => [a.id, agentFlagPresets(settings, a.id).join('\n')])));
    setEditAgent(settings.defaultAgent || 'claude');
    setQuickText((settings.quickCommands ?? DEFAULT_QUICK_COMMANDS).join('\n'));
    setRulesText((settings.autoApproveRules ?? []).join('\n'));
    if (isOpen) {
      window.electronAPI.getTerminals().then(setTerminals);
    }
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const agents = shownAgents(settings, [settings.defaultAgent]);
  if (!isOpen) return null;

  const handleSave = () => {
    playClickSound();
    // Drop defaults whose toolbar toggle was removed.
    const agentPresets = Object.fromEntries(AGENTS.map((a) => [a.id, toList(presetsByAgent[a.id] ?? '')]));
    // remoteEnabled is set live by RemoteField; a stale copy here would undo it.
    const { remoteEnabled: _live, ...rest } = formData;
    onSaveSettings({
      ...rest,
      agentFlagPresets: agentPresets,
      // Unchanged built-ins stay unset so future default updates still reach the user.
      quickCommands: toList(quickText).join('\n') === DEFAULT_QUICK_COMMANDS.join('\n') ? undefined : toList(quickText),
      autoApproveRules: toList(rulesText),
      defaultFlags: formData.defaultFlags.filter((f) => agentPresets[defaultAgent].includes(f))
    });
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm select-none font-mono">
      <div className="bg-[#0c0e14] border border-[#21283a] rounded-xl w-full max-w-lg max-h-full flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex-shrink-0 flex items-center justify-between px-5 py-3.5 border-b border-[#1b2131] bg-[#10131d]">
          <div className="flex items-center gap-2.5">
            <Settings className="w-4 h-4 text-[#C8FF2E]" />
            <div>
              <h3 className="text-xs font-bold text-zinc-100 tracking-wider uppercase">
                // SYSTEM CONFIGURATION
              </h3>
            </div>
          </div>
          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            className="p-1 text-zinc-500 hover:text-zinc-200 hover:bg-[#1a2030] rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body: scrolls so header (close) and footer (save) stay on screen in a short window */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Setup wizard again: find agents, choose projects and their agents */}
          <button
            type="button"
            onClick={() => { onClose(); onRunSetup(); }}
            className="w-full text-left px-3 py-2 rounded-lg border text-xs hover:opacity-90"
            style={{ borderColor: '#3f3f46', color: '#e4e4e7' }}
          >
            <span className="font-bold">Run setup again</span>
            <span className="block text-[10px] text-zinc-500">Find agent CLIs, choose projects and which agent each one uses</span>
          </button>

          {/* Theme Selection */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-300">Interface language</span>
            <select
              aria-label="Interface language"
              value={formData.uiLanguage || 'auto'}
              onChange={(e) => setFormData({ ...formData, uiLanguage: e.target.value })}
              className="bg-[#0c0e14] border border-[#1b2233] text-xs text-zinc-200 rounded px-1.5 py-0.5 outline-none"
            >
              {UI_LANGUAGES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
              <Palette className="w-3.5 h-3.5 text-[#C8FF2E]" />
              <span>APPLICATION THEME</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(THEMES) as AppTheme[]).map((tId) => {
                const t = THEMES[tId];
                const isSelected = themeOrDefault(formData.theme) === tId;
                return (
                  <button
                    key={tId}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setFormData({ ...formData, theme: tId });
                    }}
                    className={`p-2 rounded border text-xs transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-[#C8FF2E]/80 bg-[#C8FF2E]/15 text-white font-bold'
                        : 'border-[#1b2233] bg-[#10131c] text-zinc-400 hover:border-[#2b354e]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full border" style={{ backgroundColor: t.accent, borderColor: t.bgMain }} />
                      <span>{t.name}</span>
                    </div>
                    {isSelected && <span className="text-[#C8FF2E] text-[10px]">✓</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preferred Terminal */}
          <div>
            <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
              <Terminal className="w-3.5 h-3.5 text-[#C8FF2E]" />
              <span>TERMINAL EMULATOR</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {terminals.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setFormData({ ...formData, defaultTerminal: t.id });
                  }}
                  className={`text-left p-2 rounded border text-xs transition-all flex items-center justify-between ${
                    formData.defaultTerminal === t.id
                      ? 'border-[#C8FF2E]/80 bg-[#C8FF2E]/15 text-white font-bold'
                      : 'border-[#1b2233] bg-[#10131c] text-zinc-400 hover:border-[#2b354e]'
                  }`}
                >
                  <span className="truncate">{t.name}</span>
                  {t.installed && (
                    <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1 rounded ml-1">
                      INSTALLED
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Preferred Editor */}
          <div>
            <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
              <Code2 className="w-3.5 h-3.5 text-zinc-500" />
              <span>PRIMARY IDE / EDITOR</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {['VSCode', 'Cursor'].map((ed) => (
                <button
                  key={ed}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setFormData({ ...formData, defaultEditor: ed });
                  }}
                  className={`p-2 rounded border text-xs transition-all text-center ${
                    formData.defaultEditor === ed
                      ? 'border-[#C8FF2E]/80 bg-[#C8FF2E]/15 text-white font-bold'
                      : 'border-[#1b2233] bg-[#10131c] text-zinc-400 hover:border-[#2b354e]'
                  }`}
                >
                  {ed === 'VSCode' ? 'Visual Studio Code' : 'Cursor IDE'}
                </button>
              ))}
            </div>
          </div>

          {/* Claude Binary Path */}
          <div>
            <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
              CLAUDE CLI BINARY PATH
            </label>
            <input
              type="text"
              value={formData.claudePath}
              onChange={(e) => setFormData({ ...formData, claudePath: e.target.value })}
              placeholder="claude or /path/to/claude"
              className="w-full bg-[#10131c] border border-[#1b2233] focus:border-[#C8FF2E] text-xs text-zinc-200 rounded px-2.5 py-1.5 outline-none"
            />
            <p className="text-[10px] text-zinc-600 mt-1">
              Auto-detected at ~/.local/bin/claude or in system PATH.
            </p>
          </div>

          {/* Toolbar flags + which of them new projects start with */}
          <div>
            <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
              <Sliders className="w-3.5 h-3.5 text-zinc-500" />
              <span>AGENTS &amp; TOOLBAR FLAGS</span>
            </label>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] text-zinc-500">New projects use</span>
              <select
                value={defaultAgent}
                onChange={(e) => setFormData({ ...formData, defaultAgent: e.target.value, defaultFlags: [] })}
                className="bg-[#10131c] border border-[#1b2233] text-xs text-zinc-200 rounded px-1.5 py-1 outline-none"
              >
                {agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div className="flex gap-1 mb-1.5">
              {agents.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setEditAgent(a.id)}
                  className={`px-2 py-0.5 rounded text-[10px] border ${editAgent === a.id ? 'border-[#C8FF2E]/80 bg-[#C8FF2E]/15 text-white' : 'border-[#1b2233] text-zinc-400'}`}
                >
                  {a.name}
                </button>
              ))}
            </div>
            <textarea
              value={presetsText}
              onChange={(e) => setPresetsText(e.target.value)}
              rows={4}
              spellCheck={false}
              placeholder={'--continue\n--model opus'}
              className="w-full bg-[#10131c] border border-[#1b2233] focus:border-[#C8FF2E] text-xs text-zinc-200 rounded px-2.5 py-1.5 outline-none font-mono resize-y"
            />
            <p className="text-[10px] text-zinc-600 mt-1 mb-2">
              One flag per line. Each becomes an on/off toggle in the toolbar when a project runs this agent.
              {editAgent === defaultAgent && ' Tick the ones new projects should start with:'}
            </p>
            {editAgent === defaultAgent && presetList.length > 0 && <div className="bg-[#10131c] border border-[#1b2233] rounded p-2.5 space-y-2">
              {presetList.map((flag) => (
                <label key={flag} className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formData.defaultFlags.includes(flag)}
                    onChange={(e) => {
                      playClickSound();
                      setFormData({
                        ...formData,
                        defaultFlags: e.target.checked
                          ? [...formData.defaultFlags, flag]
                          : formData.defaultFlags.filter((f) => f !== flag)
                      });
                    }}
                    className="w-3.5 h-3.5 rounded bg-zinc-900 border-[#2a344a] text-[#C8FF2E] accent-[#C8FF2E] cursor-pointer"
                  />
                  <span className={`text-xs font-mono ${isDangerFlag(flag) ? 'text-red-400' : 'text-zinc-300'}`}>{flag}</span>
                </label>
              ))}
            </div>}
          </div>

          {/* Quick commands: the "Send to agent" list in the toolbar's … menu */}
          <div>
            <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">QUICK COMMANDS</label>
            <textarea
              value={quickText}
              onChange={(e) => setQuickText(e.target.value)}
              rows={4}
              spellCheck={false}
              placeholder={'/compact\nReview the recent git diff'}
              className="w-full bg-[#10131c] border border-[#1b2233] focus:border-[#C8FF2E] text-xs text-zinc-200 rounded px-2.5 py-1.5 outline-none font-mono resize-y"
            />
            <p className="text-[10px] text-zinc-600 mt-1">
              One per line: a prompt or a slash command. They appear in the toolbar's … menu and are sent to the agent with one click.
            </p>
          </div>

          {/* Auto-approval rules */}
          <div>
            <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">AUTO-APPROVE</label>
            <textarea
              value={rulesText}
              onChange={(e) => setRulesText(e.target.value)}
              rows={3}
              spellCheck={false}
              placeholder={'npm test\ngit status\nRead('}
              className="w-full bg-[#10131c] border border-[#1b2233] focus:border-[#C8FF2E] text-xs text-zinc-200 rounded px-2.5 py-1.5 outline-none font-mono resize-y"
            />
            <p className="text-[10px] text-zinc-600 mt-1">
              One phrase per line. When an agent asks for approval and the request contains one, Pilothouse answers with its first option (Yes). Risky commands (rm -rf, force-push, deploy, sudo, .env …) are never auto-approved. Works for every agent; each one is logged.
            </p>
          </div>

          {/* Voice */}
          <div>
            <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">VOICE PROMPTS</label>
            <div className="bg-[#10131c] border border-[#1b2233] rounded p-2.5 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.voiceEnabled !== false}
                  onChange={(e) => setFormData({ ...formData, voiceEnabled: e.target.checked })}
                  className="w-3.5 h-3.5 accent-[#C8FF2E] cursor-pointer"
                />
                <span className="text-xs text-zinc-300">Global hotkey</span>
                <input
                  type="text"
                  value={formData.voiceHotkey || 'CommandOrControl+Shift+Space'}
                  onChange={(e) => setFormData({ ...formData, voiceHotkey: e.target.value })}
                  spellCheck={false}
                  aria-label="Voice hotkey"
                  className="flex-1 bg-[#0c0e14] border border-[#1b2233] focus:border-[#C8FF2E] text-[11px] text-zinc-200 rounded px-2 py-0.5 outline-none font-mono"
                />
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-300">Language</span>
                <select
                  value={formData.voiceLanguage || 'auto'}
                  onChange={(e) => setFormData({ ...formData, voiceLanguage: e.target.value })}
                  className="bg-[#0c0e14] border border-[#1b2233] text-xs text-zinc-200 rounded px-1.5 py-0.5 outline-none"
                >
                  <option value="auto">Auto-detect (slower)</option>
                  {VOICE_LANGUAGES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                </select>
              </div>
              <label className="flex items-start gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.voiceConversation !== false}
                  onChange={(e) => setFormData({ ...formData, voiceConversation: e.target.checked })}
                  className="mt-0.5 w-3.5 h-3.5 accent-[#C8FF2E] cursor-pointer"
                />
                <span>
                  <span className="text-xs text-zinc-300 block">Conversation mode</span>
                  <span className="text-[10px] text-zinc-600">
                    Reads the agent's answers aloud, asks you to repeat what it didn't catch, takes approvals by voice and keeps listening. You can talk over it. Off: plain dictation.
                  </span>
                </span>
              </label>
              {formData.voiceConversation === false && <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={!!formData.voiceAutoSend}
                  onChange={(e) => setFormData({ ...formData, voiceAutoSend: e.target.checked })}
                  className="w-3.5 h-3.5 accent-[#C8FF2E] cursor-pointer"
                />
                <span className="text-xs text-zinc-300">Send right away</span>
                <span className="text-[10px] text-zinc-600">(off: the text is typed and you press Enter)</span>
              </label>}
              <label className="flex items-start gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={!!formData.wakeWordEnabled}
                  onChange={(e) => setFormData({ ...formData, wakeWordEnabled: e.target.checked })}
                  className="mt-0.5 w-3.5 h-3.5 accent-[#C8FF2E] cursor-pointer"
                />
                <span>
                  <span className="text-xs text-zinc-300 block">Say "Hey Pilothouse" to start</span>
                  <span className="text-[10px] text-zinc-600">
                    Keeps the microphone on (macOS shows the orange dot) and listens for the phrase on this computer. Closing the window keeps Pilothouse in the menu bar / system tray.
                  </span>
                </span>
              </label>
              {formData.wakeWordEnabled && (
                <label className="flex items-center gap-2 cursor-pointer select-none pl-5">
                  <input
                    type="checkbox"
                    checked={!!formData.openAtLogin}
                    onChange={(e) => setFormData({ ...formData, openAtLogin: e.target.checked })}
                    className="w-3.5 h-3.5 accent-[#C8FF2E] cursor-pointer"
                  />
                  <span className="text-xs text-zinc-300">Open at login, in the menu bar</span>
                </label>
              )}
              <p className="text-[10px] text-zinc-600">Speech is recognised on this computer with Whisper; audio never leaves your computer.</p>
            </div>
          </div>

          {agents.some((a) => a.id === 'gemini') && <GeminiKeyField />}

          {/* Notifications */}
          <label className="flex items-start gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={formData.notificationsEnabled !== false}
              onChange={(e) => setFormData({ ...formData, notificationsEnabled: e.target.checked })}
              className="mt-0.5 w-3.5 h-3.5 rounded bg-zinc-900 border-[#2a344a] accent-[#C8FF2E] cursor-pointer"
            />
            <span>
              <span className="text-xs text-zinc-300 block">Notifications</span>
              <span className="text-[10px] text-zinc-600">
                Notify when an agent in a background tab finishes or asks for approval.
              </span>
            </span>
          </label>

          {/* Newest models */}
          <label className="flex items-start gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={formData.newestModels !== false}
              onChange={(e) => setFormData({ ...formData, newestModels: e.target.checked })}
              className="mt-0.5 w-3.5 h-3.5 rounded bg-zinc-900 border-[#2a344a] accent-[#C8FF2E] cursor-pointer"
            />
            <span>
              <span className="text-xs text-zinc-300 block">Always the newest models</span>
              <span className="text-[10px] text-zinc-600">
                Opens Claude Code and Codex on the newest version of the model you use, and says when one of them needs an update for it.
              </span>
            </span>
          </label>

          {/* Second-agent review */}
          <label className="flex items-start gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={!!formData.secondReview}
              onChange={(e) => setFormData({ ...formData, secondReview: e.target.checked })}
              className="mt-0.5 w-3.5 h-3.5 rounded bg-zinc-900 border-[#2a344a] accent-[#C8FF2E] cursor-pointer"
            />
            <span>
              <span className="text-xs text-zinc-300 block">Second-agent review</span>
              <span className="text-[10px] text-zinc-600">
                Adds a button to finished tabs in the Inbox: another agent reads the changes and lists problems. Runs only when you press it, on your account with that agent.
              </span>
            </span>
          </label>

          {/* Local control API */}
          <label className="flex items-start gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={!!formData.controlApiEnabled}
              onChange={(e) => setFormData({ ...formData, controlApiEnabled: e.target.checked })}
              className="mt-0.5 w-3.5 h-3.5 rounded bg-zinc-900 border-[#2a344a] accent-[#C8FF2E] cursor-pointer"
            />
            <span>
              <span className="text-xs text-zinc-300 block">Local control API</span>
              <span className="text-[10px] text-zinc-600">
                Lets other apps on this computer open tabs, send prompts and read terminal output (token in ~/.pilothouse/control.json). Takes effect after a restart.
              </span>
            </span>
          </label>

          <RemoteField />
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 flex items-center justify-end gap-2 px-5 py-3 border-t border-[#1b2131] bg-[#10131d]">
          <button
            onClick={() => window.electronAPI.openRepo()}
            className="mr-auto text-xs text-zinc-500 hover:text-[#C8FF2E] px-2 py-1 rounded transition-colors"
          >
            ★ <span>Star on GitHub</span>
          </button>
          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            className="text-xs text-zinc-400 hover:text-zinc-200 px-3 py-1 rounded hover:bg-[#1a2030] transition-colors"
          >
            CANCEL
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 bg-[#C8FF2E] text-[#0B0D10] text-xs font-bold px-4 py-1.5 rounded shadow transition-all active:scale-95"
          >
            {isSaved ? <Check className="w-3.5 h-3.5" /> : null}
            <span>{isSaved ? 'STORED' : 'SAVE CHANGES'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
