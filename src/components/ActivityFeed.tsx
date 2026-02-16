'use client';

import { useEffect, useState, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2Icon,
  ClockIcon,
  ZapIcon,
  CpuIcon,
  TerminalIcon,
  GlobeIcon,
  FileCodeIcon,
  SearchIcon,
  WrenchIcon,
  ActivityIcon,
  BotIcon
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface SessionTask {
  id: string;
  title: string;
  status: 'thinking' | 'responding' | 'idle' | 'completed';
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  durationMs: number;
  model: string;
  tokensUsed: number;
  sessionKey: string;
  lastActivity?: string;
  isSubAgent?: boolean;
  label?: string;
  parentSession?: string;
}

interface ActivityData {
  activeTasks: SessionTask[];
  activeSubAgents: SessionTask[];
  recentSubAgents: SessionTask[];
  recentTasks: SessionTask[];
  globalStatus: 'idle' | 'thinking' | 'responding' | 'tools';
  summary: {
    active: number;
    activeSubAgents: number;
    completed: number;
    totalTokens: number;
  };
}

const STATUS_CONFIG = {
  idle: { emoji: '\u{1F4A4}', label: 'Idle', color: 'text-zinc-500', bg: 'bg-zinc-500/10', border: 'border-zinc-500/20' },
  thinking: { emoji: '\u{1F914}', label: 'Thinking', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
  responding: { emoji: '\u{270D}\u{FE0F}', label: 'Responding', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
  tools: { emoji: '\u{1F527}', label: 'Tools', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
  completed: { emoji: '\u{2705}', label: 'Done', color: 'text-zinc-500', bg: 'bg-zinc-800/30', border: 'border-zinc-700/30' },
};

function LiveTimer({ startedAt }: { startedAt: string }) {
  const [elapsed, setElapsed] = useState('');
  const ref = useRef<ReturnType<typeof setInterval>>(null);

  useEffect(() => {
    const update = () => {
      const ms = Date.now() - new Date(startedAt).getTime();
      if (ms < 0) { setElapsed('0s'); return; }
      const s = Math.floor(ms / 1000);
      const m = Math.floor(s / 60);
      const h = Math.floor(m / 60);
      if (h > 0) setElapsed(`${h}h ${m % 60}m ${s % 60}s`);
      else if (m > 0) setElapsed(`${m}m ${s % 60}s`);
      else setElapsed(`${s}s`);
    };
    update();
    ref.current = setInterval(update, 1000);
    return () => { if (ref.current) clearInterval(ref.current); };
  }, [startedAt]);

  return <span className="tabular-nums font-mono">{elapsed}</span>;
}

function formatDuration(ms: number) {
  if (ms < 1000) return `${ms}ms`;
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

function getToolIcon(activity?: string) {
  if (!activity || !activity.includes('🔧')) return null;
  const toolName = activity.split('🔧')[1].split(':')[0].trim().toLowerCase();
  
  if (['exec', 'shell', 'terminal'].some(t => toolName.includes(t))) return TerminalIcon;
  if (['web_search', 'search', 'google', 'brave'].some(t => toolName.includes(t))) return SearchIcon;
  if (['web_fetch', 'browser', 'navigate', 'url'].some(t => toolName.includes(t))) return GlobeIcon;
  if (['read', 'write', 'edit', 'ls', 'find', 'filesystem'].some(t => toolName.includes(t))) return FileCodeIcon;
  
  return WrenchIcon;
}

export function GlobalStatusIndicator({ status }: { status: ActivityData['globalStatus'] }) {
  const config = STATUS_CONFIG[status];
  return (
    <div className={cn(
      "inline-flex items-center gap-2 px-2.5 py-1 rounded-full border transition-all duration-500",
      config.bg, config.border
    )}>
      <span className="text-sm">{config.emoji}</span>
      <span className={cn("text-[10px] font-bold uppercase tracking-wider", config.color)}>{config.label}</span>
      {(status === 'thinking' || status === 'responding') && (
        <span className="relative flex h-1.5 w-1.5">
          <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", status === 'thinking' ? 'bg-amber-400' : 'bg-emerald-400')} />
          <span className={cn("relative inline-flex rounded-full h-1.5 w-1.5", status === 'thinking' ? 'bg-amber-500' : 'bg-emerald-500')} />
        </span>
      )}
    </div>
  );
}

function ActiveTaskItem({ task }: { task: SessionTask }) {
  const isActive = task.status === 'thinking' || task.status === 'responding';
  const config = STATUS_CONFIG[task.status];
  const ToolIcon = getToolIcon(task.lastActivity);

  return (
    <div className="group relative py-4 first:pt-0 border-b border-zinc-800/30 last:border-0 transition-all">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span className={cn(
              "px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest",
              config.bg, config.color, "border", config.border
            )}>
              {config.label}
            </span>
            <span className="text-[10px] text-zinc-500 font-mono flex items-center gap-1">
              <CpuIcon className="h-2.5 w-2.5" />
              {task.model}
            </span>
          </div>
          
          <h3 className="text-sm font-semibold text-zinc-200 leading-snug">
            {task.title}
          </h3>
          
          {task.lastActivity && (
            <div className="flex items-center gap-2 mt-2 px-2 py-1.5 rounded-md bg-zinc-900/50 border border-zinc-800/30">
              {ToolIcon ? <ToolIcon className="h-3 w-3 text-blue-400 shrink-0" /> : <ActivityIcon className="h-3 w-3 text-zinc-500 shrink-0" />}
              <span className="text-[11px] text-zinc-400 italic line-clamp-1">
                {task.lastActivity}
              </span>
            </div>
          )}
          
          <div className="flex items-center gap-3 mt-2.5 text-[10px] text-zinc-600">
            {task.tokensUsed > 0 && (
              <span className="flex items-center gap-1">
                <ZapIcon className="h-2.5 w-2.5" />
                {task.tokensUsed.toLocaleString()} tokens
              </span>
            )}
            <span className="text-zinc-700">•</span>
            <span className="tabular-nums">{new Date(task.startedAt).toLocaleTimeString()}</span>
          </div>
        </div>
        
        <div className="text-right shrink-0">
          <div className={cn(
            "text-sm font-mono font-bold tabular-nums",
            isActive ? "text-emerald-500" : "text-zinc-500"
          )}>
            <LiveTimer startedAt={task.startedAt} />
          </div>
        </div>
      </div>
    </div>
  );
}

function SubAgentItem({ task }: { task: SessionTask }) {
  const isActive = task.status === 'thinking' || task.status === 'responding';
  const config = STATUS_CONFIG[task.status];
  const ToolIcon = getToolIcon(task.lastActivity);

  return (
    <div className="group relative py-3 border-b border-zinc-800/20 last:border-0 transition-all pl-4 border-l-2 border-l-indigo-500/20">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] text-indigo-400/80 font-bold uppercase tracking-tighter flex items-center gap-1">
              <BotIcon className="h-2.5 w-2.5" />
              Sub-Agent
            </span>
            <span className={cn("text-[9px] font-medium uppercase", config.color)}>
              • {config.label}
            </span>
          </div>
          
          <h3 className="text-xs font-medium text-zinc-300 leading-snug truncate">
            {task.label || task.title}
          </h3>
          
          {task.lastActivity && (
            <p className="text-[10px] text-zinc-500 mt-1 line-clamp-1 italic flex items-center gap-1.5">
              {ToolIcon && <ToolIcon className="h-2.5 w-2.5 text-indigo-400/50 shrink-0" />}
              {task.lastActivity}
            </p>
          )}
        </div>
        
        <div className="text-right shrink-0">
          <div className={cn(
            "text-[11px] font-mono tabular-nums",
            isActive ? "text-indigo-400" : "text-zinc-600"
          )}>
            {task.status === 'completed' ? formatDuration(task.durationMs) : <LiveTimer startedAt={task.startedAt} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function CompletedTaskRow({ task }: { task: SessionTask }) {
  return (
    <div className="group flex items-center gap-3 py-2 px-2 rounded-md hover:bg-zinc-900/40 transition-colors">
      <div className="w-1.5 h-1.5 rounded-full bg-zinc-700 shrink-0 group-hover:bg-zinc-500 transition-colors" />
      <span className="text-[12px] text-zinc-500 group-hover:text-zinc-400 truncate flex-1 transition-colors">
        {task.title}
      </span>
      <div className="flex items-center gap-3 shrink-0">
        <span className="text-[10px] text-zinc-600 font-mono">
          {formatDuration(task.durationMs)}
        </span>
        <span className="text-[10px] text-zinc-700 font-mono w-14 text-right">
          {task.tokensUsed > 0 ? `${(task.tokensUsed/1000).toFixed(1)}k` : ''}
        </span>
      </div>
    </div>
  );
}

export function ActivityFeed({ data }: { data: ActivityData | null }) {
  if (!data) return null;

  const { activeTasks, activeSubAgents = [], recentSubAgents = [], recentTasks } = data;
  const hasSubAgents = activeSubAgents.length > 0 || recentSubAgents.length > 0;

  return (
    <div className="space-y-8">
      {/* Active Main Tasks */}
      {(activeTasks.length > 0 || (!hasSubAgents && recentTasks.length === 0)) && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em]">
              Primary Tasks
            </h4>
            {activeTasks.length > 0 && (
              <span className="text-[9px] font-medium text-emerald-500/80 bg-emerald-500/5 px-1.5 py-0.5 rounded border border-emerald-500/10">
                {activeTasks.length} Active
              </span>
            )}
          </div>
          
          {activeTasks.length > 0 ? (
            <div className="space-y-0">
              {activeTasks.map((task) => (
                <ActiveTaskItem key={task.id} task={task} />
              ))}
            </div>
          ) : (
            <div className="py-12 flex flex-col items-center justify-center text-zinc-700">
              <div className="relative mb-3">
                <ActivityIcon className="w-8 h-8 opacity-20" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-zinc-800" />
                </div>
              </div>
              <p className="text-[10px] font-medium uppercase tracking-widest">System Standby</p>
            </div>
          )}
        </div>
      )}

      {/* Sub-agents */}
      {hasSubAgents && (
        <div className="space-y-3">
          <h4 className="text-[10px] font-bold text-indigo-400/60 uppercase tracking-[0.2em] px-1">
            Sub-Agent Processes
          </h4>
          <div className="space-y-0">
            {activeSubAgents.map((task) => (
              <SubAgentItem key={task.id} task={task} />
            ))}
            {recentSubAgents.map((task) => (
              <SubAgentItem key={task.id} task={task} />
            ))}
          </div>
        </div>
      )}

      {/* Completed tasks */}
      {recentTasks.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-[10px] font-bold text-zinc-600 uppercase tracking-[0.2em] px-1">
            Recent History
          </h4>
          <div className="space-y-1">
            {recentTasks.map((task) => (
              <CompletedTaskRow key={task.id} task={task} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
