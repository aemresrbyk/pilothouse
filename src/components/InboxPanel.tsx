import React, { useEffect, useRef, useState } from 'react';
import { Inbox, X, Cpu, ArrowRight, Square, CornerDownLeft, Check, Clock, AlertTriangle, ListChecks } from 'lucide-react';
import { AgentProfile, ProjectItem, TabSession, TabState, InboxEvent, AgentQuota, NEAR_LIMIT, AGENTS, LastTurn, TurnCheck } from '../types';
import { ThemeConfig } from '../theme';
import { parseChoices, Choice } from '../utils/inbox';

interface InboxPanelProps {
  isOpen: boolean;
  onClose: () => void;
  tabs: TabSession[];
  projects: ProjectItem[];
  tabStatus: Record<string, TabState>;
  quotas: AgentQuota[];
  agents: AgentProfile[]; // the agents to offer for a hand-off
  secondReview: boolean; // Settings → Second-agent review
  events: InboxEvent[];
  awaySince: number | null; // set when the panel opened by itself after you were away
  onGoToTab: (tabId: string) => void;
  onStopTab: (tabId: string) => void;
  onHandoff: (tabId: string, agentId: string) => void;
  themeConfig: ThemeConfig;
}

const RED = '#ef4444';
const AMBER = '#f59e0b';
const GREEN = '#22c55e';
const KIND = {
  limit: { color: '#a855f7', label: 'Limit reached' },
  near: { color: '#a855f7', label: 'Close to its limit' },
  waiting: { color: AMBER, label: 'Needs you' },
  failed: { color: RED, label: 'Failed' },
  finished: { color: GREEN, label: 'Finished' }
} as const;

const clock = (t: number) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

// One column for everything the agents ask you, what failed, and what each tab is using.
export const InboxPanel: React.FC<InboxPanelProps> = ({
  isOpen, onClose, tabs, projects, tabStatus, quotas, agents, secondReview, events, awaySince, onGoToTab, onStopTab, onHandoff, themeConfig: t
}) => {
  const [view, setView] = useState<'inbox' | 'resources'>('inbox');
  const [choices, setChoices] = useState<Record<string, Choice[]>>({});
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [usage, setUsage] = useState<{ id: string; cpu: number; memMB: number }[]>([]);
  const [turns, setTurns] = useState<Record<string, LastTurn | null>>({});
  const [checks, setChecks] = useState<Record<string, { items?: TurnCheck[]; error?: string; busy?: boolean }>>({});
  const [openReply, setOpenReply] = useState<Record<string, boolean>>({});
  const [reviews, setReviews] = useState<Record<string, { by: string; text?: string; error?: string; busy?: boolean }>>({});
  const [reviewers, setReviewers] = useState<string[]>([]);
  const [resumes, setResumes] = useState<Record<string, number | null>>({});
  // Take focus from the terminal, or 1–9 would also be typed into it.
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (isOpen) boxRef.current?.focus(); }, [isOpen]);

  const name = (tab?: TabSession) => {
    const p = projects.find((x) => x.id === tab?.projectId);
    return `${p?.name || 'Project'}${tab?.initialCommand ? ` · ${tab.initialCommand}` : ''}`;
  };
  const waiting = tabs.filter((x) => tabStatus[x.id]?.status === 'waiting');
  const failed = tabs.filter((x) => tabStatus[x.id]?.failed !== undefined && tabStatus[x.id]?.status !== 'waiting');
  const limited = tabs.filter((x) => tabStatus[x.id]?.limit);
  // A review keeps its card until you send or dismiss it, also after you looked at the tab.
  const finished = tabs.filter((x) => (tabStatus[x.id]?.unseen || reviews[x.id]) && tabStatus[x.id]?.status === 'idle' && tabStatus[x.id]?.failed === undefined && !tabStatus[x.id]?.limit);
  const agentOf = (tab: TabSession) => projects.find((p) => p.id === tab.projectId)?.agent || 'claude';
  const quotaOf = (agentId: string) => quotas.find((q) => q.agent === agentId);
  // Only tabs at rest: a hand-off restarts the tab, so never suggest it in the middle of a task.
  const near = tabs.filter((x) => !x.initialCommand && (tabStatus[x.id]?.status ?? 'idle') === 'idle' && !tabStatus[x.id]?.limit && tabStatus[x.id]?.failed === undefined
    && (quotaOf(agentOf(x))?.used ?? 0) >= NEAR_LIMIT);

  // Read each waiting prompt's options from the terminal.
  const waitingKey = waiting.map((x) => x.id).join(',');
  useEffect(() => {
    if (!isOpen) return;
    let live = true;
    Promise.all(waiting.map(async (x) => [x.id, parseChoices(await window.electronAPI.ptyTail(x.id, 3000))] as const))
      .then((rows) => live && setChoices(Object.fromEntries(rows)));
    return () => { live = false; };
  }, [isOpen, waitingKey]);

  // What each finished agent answered and did, from its own conversation log.
  const finishedKey = finished.map((x) => x.id).join(',');
  useEffect(() => {
    if (!isOpen) return;
    let live = true;
    Promise.all(finished.map(async (x) => [x.id, await window.electronAPI.tabLastTurn(x.id).catch(() => null)] as const))
      .then((rows) => live && setTurns(Object.fromEntries(rows)));
    return () => { live = false; };
  }, [isOpen, finishedKey]);

  useEffect(() => {
    if (isOpen && secondReview) window.electronAPI.debateAgents().then(setReviewers).catch(() => {});
  }, [isOpen, secondReview]);
  const dropReview = (tabId: string) => setReviews(({ [tabId]: _gone, ...rest }) => rest);
  const runReview = async (tabId: string, by: string) => {
    setReviews((r) => ({ ...r, [tabId]: { by, busy: true } }));
    const r = await window.electronAPI.tabReview(tabId, by).catch((e) => ({ error: String(e?.message || e) }));
    setReviews((all) => ({ ...all, [tabId]: { by, ...r } }));
  };
  const sendReview = (tabId: string) => {
    const r = reviews[tabId];
    if (!r?.text) return;
    window.electronAPI.ptyPaste(tabId, `${AGENTS.find((a) => a.id === r.by)?.name} reviewed your changes. Fix what is right, and say where you disagree:\n\n${r.text}`);
    dropReview(tabId);
  };

  // A planned resume belongs to one limit; the next limit starts without one.
  const limitedKey = limited.map((x) => x.id).join(',');
  useEffect(() => setResumes((r) => Object.fromEntries(Object.entries(r).filter(([id]) => limitedKey.split(',').includes(id)))), [limitedKey]);
  const setResume = async (tabId: string, on: boolean) => {
    const at = await window.electronAPI.tabResume(tabId, on).catch(() => null);
    setResumes((r) => ({ ...r, [tabId]: at }));
  };

  const runCheck = async (tabId: string) => {
    setChecks((c) => ({ ...c, [tabId]: { busy: true } }));
    const r = await window.electronAPI.tabCheck(tabId).catch((e) => ({ error: String(e?.message || e) }));
    setChecks((c) => ({ ...c, [tabId]: r }));
  };

  useEffect(() => {
    if (!isOpen || view !== 'resources') return;
    // The Windows query can take longer than the interval, so never stack calls.
    let busy = false;
    const poll = () => {
      if (busy) return;
      busy = true;
      window.electronAPI.ptyResources().then(setUsage).catch(() => {}).finally(() => { busy = false; });
    };
    poll();
    const timer = setInterval(poll, 2000);
    return () => clearInterval(timer);
  }, [isOpen, view]);

  const answer = (tabId: string, c: Choice) => window.electronAPI.ptyWrite(tabId, c.key);
  const reply = (tabId: string) => {
    const text = replies[tabId]?.trim();
    if (!text) return;
    window.electronAPI.ptyPaste(tabId, text);
    setReplies((r) => ({ ...r, [tabId]: '' }));
  };

  // 1–9 answers the top prompt, Esc closes.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose();
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || e.metaKey || e.ctrlKey) return;
      const top = waiting[0];
      const c = top && choices[top.id]?.find((x) => x.key.startsWith(e.key));
      if (c && /^[1-9yn]$/i.test(e.key)) { e.preventDefault(); answer(top.id, c); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, waitingKey, choices]);

  if (!isOpen) return null;

  const card = (tab: TabSession, kind: keyof typeof KIND, body: React.ReactNode) => (
    <div key={`${kind}-${tab.id}`} className="rounded-lg border p-3 flex flex-col gap-2"
      style={{ borderColor: kind === 'waiting' ? KIND.waiting.color : t.border, backgroundColor: t.bgMain }}>
      <div className="flex items-center gap-2 text-xs">
        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: KIND[kind].color }} />
        <span className="font-bold truncate" style={{ color: t.textPrimary }}>{name(tab)}</span>
        <span style={{ color: KIND[kind].color }}>{KIND[kind].label}</span>
        <button onClick={() => { onGoToTab(tab.id); onClose(); }} className="ml-auto flex items-center gap-1 hover:opacity-80"
          style={{ color: t.textMuted }} title="Open this tab">
          Open <ArrowRight className="w-3 h-3" />
        </button>
      </div>
      {body}
    </div>
  );

  // The agent's answer, its errors, each step as one line that opens to the details (like its terminal), and an
  // on-demand "was everything done" check. data-no-i18n: the agent's own words are never swapped.
  const summary = (tab: TabSession) => {
    const turn = turns[tab.id];
    if (!turn) return null;
    const errs = turn.steps.filter((x) => x.error);
    const check = checks[tab.id];
    const pre = 'mt-1 p-2 rounded text-[10px] font-mono whitespace-pre-wrap break-words max-h-48 overflow-auto';
    return (
      <div className="flex flex-col gap-2 text-xs">
        {turn.reply && (
          <p data-no-i18n onClick={() => setOpenReply((o) => ({ ...o, [tab.id]: !o[tab.id] }))}
            className={`whitespace-pre-wrap break-words cursor-pointer ${openReply[tab.id] ? '' : 'line-clamp-4'}`} style={{ color: t.textPrimary }}>
            {turn.reply}
          </p>
        )}
        {errs.length > 0 && (
          <div className="flex flex-col gap-0.5 rounded border px-2 py-1.5" style={{ borderColor: RED + '66', backgroundColor: RED + '14' }}>
            <span className="flex items-center gap-1 font-bold" style={{ color: RED }}><AlertTriangle className="w-3 h-3" /> Errors</span>
            {errs.map((x, i) => <span key={i} data-no-i18n className="font-mono text-[11px] truncate" style={{ color: RED }} title={x.detail}>{x.title}</span>)}
          </div>
        )}
        {turn.steps.length > 0 && (
          <div className="flex flex-col max-h-56 overflow-auto" aria-label="Steps">
            {turn.steps.map((x, i) => (
              <details key={i} data-no-i18n>
                <summary className="font-mono text-[11px] cursor-pointer truncate list-none py-0.5" style={{ color: x.error ? RED : t.textSecondary }}>
                  <span style={{ color: x.error ? RED : GREEN }}>⏺</span> {x.title}
                </summary>
                <pre className={pre} style={{ backgroundColor: t.bgCard, color: t.textSecondary }}>{x.detail}</pre>
              </details>
            ))}
          </div>
        )}
        {check?.items ? (
          <div className="flex flex-col gap-0.5" data-no-i18n>
            {check.items.map((x, i) => (
              <span key={i} className="flex items-start gap-1.5" style={{ color: x.done ? t.textPrimary : RED }}>
                {x.done ? <Check className="w-3.5 h-3.5 flex-shrink-0" style={{ color: GREEN }} /> : <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />}
                {x.text}
              </span>
            ))}
          </div>
        ) : (
          <button onClick={() => runCheck(tab.id)} disabled={check?.busy}
            title="Asks your own agent CLI whether each thing you asked for was done (uses your tokens)"
            className="self-start flex items-center gap-1 px-2 py-1 rounded border hover:opacity-80 disabled:opacity-50"
            style={{ borderColor: t.border, color: t.accent }}>
            <ListChecks className="w-3 h-3" /> {check?.busy ? 'Checking…' : 'Check what was done'}
          </button>
        )}
        {check?.error && <span data-no-i18n style={{ color: RED }}>{check.error}</span>}
      </div>
    );
  };

  const when = (at: number) => <span data-no-i18n>{new Date(at).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span>;
  const small = 'px-2 py-1 rounded border text-xs hover:opacity-80 disabled:opacity-50';
  const resumeRow = (tab: TabSession) => {
    const at = resumes[tab.id];
    if (at) return (
      <div className="flex items-center gap-2 text-xs" style={{ color: t.textSecondary }}>
        <Clock className="w-3 h-3" /><span><span>Resumes</span> {when(at)}</span>
        <button onClick={() => setResume(tab.id, false)} className={small} style={{ borderColor: t.border, color: t.textMuted }}>Cancel</button>
      </div>
    );
    const reset = quotaOf(agentOf(tab))?.resetsAt;
    if (!reset) return null;
    return (
      <button onClick={() => setResume(tab.id, true)} className={`self-start flex items-center gap-1 ${small}`} style={{ borderColor: t.accent, color: t.accent }}
        title="Sends “continue” to the agent after the reset. Keep Pilothouse open and the computer awake.">
        <Clock className="w-3 h-3" /> <span>Resume when the limit resets</span> <span>·</span> {when(reset)}
      </button>
    );
  };

  const review = (tab: TabSession) => {
    const r = reviews[tab.id];
    if (r?.busy) return <span className="text-xs" style={{ color: t.textMuted }}>Reviewing…</span>;
    if (r) return (
      <div className="flex flex-col gap-1.5 rounded border p-2 text-xs" style={{ borderColor: t.border }}>
        <span className="font-bold" style={{ color: t.textSecondary }}>{AGENTS.find((a) => a.id === r.by)?.name}</span>
        <p data-no-i18n className="whitespace-pre-wrap break-words max-h-56 overflow-auto" style={{ color: r.error ? RED : t.textPrimary }}>{r.error || r.text}</p>
        <div className="flex gap-1.5">
          {r.text && <button onClick={() => sendReview(tab.id)} className={small} style={{ borderColor: t.border, color: t.accent }}>Send to the agent</button>}
          <button onClick={() => dropReview(tab.id)} className={small} style={{ borderColor: t.border, color: t.textMuted }}>Dismiss</button>
        </div>
      </div>
    );
    if (!secondReview) return null;
    return (
      <div className="flex flex-wrap gap-1.5">
        {AGENTS.filter((a) => a.id !== agentOf(tab) && reviewers.includes(a.id)).map((a) => (
          <button key={a.id} onClick={() => runReview(tab.id, a.id)} className={small} style={{ borderColor: t.border, color: t.accent }}
            title="Another agent reads the changes without touching them (uses your quota there)">
            Review with {a.name}
          </button>
        ))}
      </div>
    );
  };

  const handoffButtons = (tab: TabSession) => (
    <div className="flex flex-wrap gap-1.5">
      {agents.filter((a) => a.id !== agentOf(tab)).map((a) => (
        <button key={a.id} onClick={() => onHandoff(tab.id, a.id)} className="px-2 py-1 rounded border text-xs hover:opacity-80"
          style={{ borderColor: t.border, color: t.textPrimary, backgroundColor: t.bgCard }}>
          Continue with {a.name}
          {quotaOf(a.id) && <span title="Plan limit used" style={{ color: t.textMuted }}> {quotaOf(a.id)!.used}%</span>}
        </button>
      ))}
    </div>
  );

  const inbox = (
    <div className="flex flex-col gap-2">
      {awaySince && (
        <p className="text-xs" style={{ color: t.textSecondary }}>
          While you were away (since {clock(awaySince)}): {events.filter((e) => e.at >= awaySince).length} event(s).
        </p>
      )}
      {limited.map((tab) => card(tab, 'limit', (
        <div className="flex flex-col gap-1.5">
          {resumeRow(tab)}
          <span className="text-xs" style={{ color: t.textSecondary }}>
            Continue with another agent. It gets the conversation, the changed files and the project memory.
          </span>
          {handoffButtons(tab)}
        </div>
      )))}
      {waiting.map((tab) => card(tab, 'waiting', (
        <div className="flex flex-wrap gap-1.5">
          {(choices[tab.id] || []).map((c) => (
            <button key={c.key} onClick={() => answer(tab.id, c)} className="px-2 py-1 rounded border text-xs text-left hover:opacity-80"
              style={{ borderColor: t.border, color: t.textPrimary, backgroundColor: t.bgCard }}>
              <span style={{ color: t.accent }}>{c.key.trim()}</span> {c.label}
            </button>
          ))}
          {!choices[tab.id]?.length && <span className="text-xs" style={{ color: t.textMuted }}>Answer in the terminal.</span>}
        </div>
      )))}
      {failed.map((tab) => card(tab, 'failed', (
        <span className="text-xs" style={{ color: t.textSecondary }}>Exited with code {tabStatus[tab.id]?.failed}.</span>
      )))}
      {finished.map((tab) => card(tab, 'finished', (<>
        {summary(tab)}
        {review(tab)}
        <form onSubmit={(e) => { e.preventDefault(); reply(tab.id); }} className="flex gap-1.5">
          <input value={replies[tab.id] || ''} onChange={(e) => setReplies((r) => ({ ...r, [tab.id]: e.target.value }))}
            placeholder="Reply to the agent…" aria-label={`Reply to ${name(tab)}`}
            className="flex-1 px-2 py-1 rounded border text-xs bg-transparent outline-none"
            style={{ borderColor: t.border, color: t.textPrimary }} />
          <button type="submit" className="px-2 rounded border" style={{ borderColor: t.border, color: t.accent }} aria-label="Send reply">
            <CornerDownLeft className="w-3 h-3" />
          </button>
        </form>
      </>)))}
      {near.map((tab) => {
        const q = quotaOf(agentOf(tab))!;
        return card(tab, 'near', (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs" style={{ color: t.textSecondary }}>
              <span>Plan limit used</span><span>: {q.used}%</span>
              {q.resetsAt && <> · <span>Resets</span> {when(q.resetsAt)}</>}
            </span>
            {handoffButtons(tab)}
          </div>
        ));
      })}
      {!limited.length && !waiting.length && !failed.length && !finished.length && !near.length && (
        <p className="text-xs py-6 text-center" style={{ color: t.textMuted }}>Nothing needs you right now.</p>
      )}
      {events.length > 0 && (
        <div className="mt-2">
          <h3 className="text-[10px] font-bold uppercase mb-1" style={{ color: t.textMuted }}>Activity</h3>
          {events.slice(0, 20).map((e, i) => (
            <div key={i} className="flex gap-2 text-[11px] py-0.5" style={{ color: t.textSecondary }}>
              <span style={{ color: t.textMuted }}>{clock(e.at)}</span>
              <span style={{ color: KIND[e.kind].color }}>{KIND[e.kind].label}{e.code !== undefined ? ` (${e.code})` : ''}</span>
              <span className="truncate">{name(tabs.find((x) => x.id === e.tabId))}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const resources = (
    <table className="w-full text-xs">
      <thead>
        <tr style={{ color: t.textMuted }}>
          <th className="text-left font-normal pb-1">Tab</th><th className="text-right font-normal">CPU</th>
          <th className="text-right font-normal">Memory</th><th />
        </tr>
      </thead>
      <tbody>
        {[...usage].sort((a, b) => b.cpu - a.cpu).map((u) => {
          const tab = tabs.find((x) => x.id === u.id);
          if (!tab) return null;
          return (
            <tr key={u.id} style={{ color: t.textPrimary }}>
              <td className="py-1 truncate max-w-[16rem]">{name(tab)}</td>
              <td className="text-right" style={{ color: u.cpu > 80 ? RED : undefined }}>{u.cpu.toFixed(0)}%</td>
              <td className="text-right">{u.memMB.toFixed(0)} MB</td>
              <td className="text-right whitespace-nowrap pl-2">
                <button onClick={() => { onGoToTab(u.id); onClose(); }} className="px-1 hover:opacity-80" style={{ color: t.textMuted }} title="Open this tab" aria-label="Open this tab"><ArrowRight className="w-3 h-3" /></button>
                <button onClick={() => onStopTab(u.id)} className="px-1 hover:opacity-80" style={{ color: RED }} title="Stop: close the tab and end its processes" aria-label="Stop"><Square className="w-3 h-3" /></button>
              </td>
            </tr>
          );
        })}
        {!usage.length && <tr><td colSpan={4} className="py-6 text-center" style={{ color: t.textMuted }}>No running terminals.</td></tr>}
      </tbody>
    </table>
  );

  const tabBtn = (id: 'inbox' | 'resources', icon: React.ReactNode, label: string) => (
    <button onClick={() => setView(id)} aria-pressed={view === id} className="flex items-center gap-1.5 px-2 py-1 rounded text-xs"
      style={{ color: view === id ? t.accent : t.textMuted, backgroundColor: view === id ? t.accentBg : 'transparent' }}>
      {icon} {label}
    </button>
  );

  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-black/60 backdrop-blur-sm font-mono animate-fade-in">
      <div ref={boxRef} tabIndex={-1} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Inbox"
        className="w-full max-w-xl max-h-[75vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col border"
        style={{ backgroundColor: t.bgCard, borderColor: t.border }}>
        <div className="flex items-center gap-1 px-3 py-2 border-b" style={{ backgroundColor: t.bgHeader, borderColor: t.border }}>
          {tabBtn('inbox', <Inbox className="w-3.5 h-3.5" />, `Inbox${waiting.length ? ` (${waiting.length})` : ''}`)}
          {tabBtn('resources', <Cpu className="w-3.5 h-3.5" />, 'Resources')}
          <span className="ml-auto text-[10px]" style={{ color: t.textMuted }}>{view === 'inbox' && waiting.length ? '1–9 answers the top prompt · ' : ''}Esc</span>
          <button onClick={onClose} className="p-1 hover:opacity-80" style={{ color: t.textMuted }} aria-label="Close"><X className="w-3.5 h-3.5" /></button>
        </div>
        <div className="p-3 overflow-y-auto">{view === 'inbox' ? inbox : resources}</div>
      </div>
    </div>
  );
};
