'use client';

import { useEffect, useState, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2Icon,
  ClockIcon,
  ZapIcon,
  CpuIcon,
} from 'lucide-react';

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
  idle: { emoji: '\u{1F4A4}', label: 'Idle', color: 'text-zinc-400', bg: 'bg-zinc-500/10', border: 'border-zinc-500/20' },
  thinking: { emoji: '\u{1F914}', label: 'Thinking', color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30' },
  responding: { emoji: '\u{270D}\u{FE0F}', label: 'Responding', color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30' },
  tools: { emoji: '\u{1F527}', label: 'Tools', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
  completed: { emoji: '\u{2705}', label: 'Done', color: 'text-zinc-500', bg: 'bg-zinc-800/30', border: 'border-zinc-700/30' },
};

function LiveTimer({ startedAt }: { startedAt: string }) {
  const [elapsed, setElapsed] = useState('');
  const ref = useRef<ReturnType<typeof setInterval>>();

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
    return () => clearInterval(ref.current);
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

export function GlobalStatusIndicator({ status }: { status: ActivityData['globalStatus'] }) {
  const config = STATUS_CONFIG[status];
  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${config.bg} ${config.border} border transition-all duration-500`}>
      <span className="text-lg">{config.emoji}</span>
      <span className={`text-sm font-medium ${config.color}`}>{config.label}</span>
      {(status === 'thinking' || status === 'responding') && (
        <span className="relative flex h-2 w-2">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${status === 'thinking' ? 'bg-yellow-400' : 'bg-green-400'}`} />
          <span className={`relative inline-flex rounded-full h-2 w-2 ${status === 'thinking' ? 'bg-yellow-500' : 'bg-green-500'}`} />
        </span>
      )}
    </div>
  );
}

function ActiveTaskCard({ task }: { task: SessionTask }) {
  const isActive = task.status === 'thinking' || task.status === 'responding';
  const config = STATUS_CONFIG[task.status];

  return (
    <div className={`relative rounded-xl border p-5 transition-all duration-500 ${config.border} ${config.bg} ${isActive ? 'shadow-lg' : ''}`}>
      {isActive && (
        <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-green-400 to-transparent animate-pulse" />
      )}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">{config.emoji}</span>
            <Badge variant="outline" className={`text-[10px] ${config.color} ${config.border}`}>
              {config.label}
            </Badge>
          </div>
          <h3 className="text-base font-medium text-zinc-100 leading-snug line-clamp-2">
            {task.title}
          </h3>
          {task.lastActivity && (
            <p className="text-sm text-zinc-400 mt-2 line-clamp-2 italic">
              {task.lastActivity}
            </p>
          )}
          <div className="flex items-center gap-3 mt-3 text-xs text-zinc-500">
            <span className="flex items-center gap-1">
              <CpuIcon className="h-3 w-3" />
              {task.model}
            </span>
            {task.tokensUsed > 0 && (
              <span className="flex items-center gap-1">
                <ZapIcon className="h-3 w-3" />
                {task.tokensUsed.toLocaleString()} tok
              </span>
            )}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className={`text-xl font-bold ${config.color}`}>
            <LiveTimer startedAt={task.startedAt} />
          </div>
        </div>
      </div>
    </div>
  );
}

function SubAgentCard({ task }: { task: SessionTask }) {
  const isActive = task.status === 'thinking' || task.status === 'responding';
  const config = STATUS_CONFIG[task.status];

  return (
    <div className={`relative rounded-lg border p-4 transition-all duration-500 ${config.border} bg-indigo-500/5`}>
      {isActive && (
        <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-indigo-400 to-transparent animate-pulse" />
      )}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-sm">🤖</span>
            <Badge variant="outline" className="text-[10px] text-indigo-400 border-indigo-500/30">
              sous-agent
            </Badge>
            <Badge variant="outline" className={`text-[10px] ${config.color} ${config.border}`}>
              {config.label}
            </Badge>
          </div>
          <h3 className="text-sm font-medium text-zinc-200 leading-snug line-clamp-2">
            {task.label || task.title}
          </h3>
          {task.lastActivity && (
            <p className="text-xs text-zinc-500 mt-1 line-clamp-1 italic">
              {task.lastActivity}
            </p>
          )}
          <div className="flex items-center gap-3 mt-2 text-xs text-zinc-500">
            <span className="flex items-center gap-1">
              <CpuIcon className="h-3 w-3" />
              {task.model}
            </span>
            {task.tokensUsed > 0 && (
              <span className="flex items-center gap-1">
                <ZapIcon className="h-3 w-3" />
                {task.tokensUsed.toLocaleString()} tok
              </span>
            )}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className={`text-base font-bold ${isActive ? 'text-indigo-400' : 'text-zinc-500'}`}>
            {task.status === 'completed' ? formatDuration(task.durationMs) : <LiveTimer startedAt={task.startedAt} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function CompletedTaskRow({ task }: { task: SessionTask }) {
  return (
    <div className="flex items-center gap-3 py-2.5 px-3 rounded-lg hover:bg-zinc-800/50 transition-colors">
      <CheckCircle2Icon className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
      <span className="text-sm text-zinc-400 truncate flex-1">{task.title}</span>
      <span className="text-xs text-zinc-600 flex items-center gap-1 shrink-0">
        <ClockIcon className="h-3 w-3" />
        {formatDuration(task.durationMs)}
      </span>
      {task.tokensUsed > 0 && (
        <span className="text-xs text-zinc-600 shrink-0">
          {task.tokensUsed.toLocaleString()} tok
        </span>
      )}
    </div>
  );
}

export function ActivityFeed({ data }: { data: ActivityData | null }) {
  if (!data) return null;

  const { activeTasks, activeSubAgents = [], recentSubAgents = [], recentTasks } = data;
  const hasSubAgents = activeSubAgents.length > 0 || recentSubAgents.length > 0;

  return (
    <div className="space-y-6">
      {/* Active tasks */}
      {activeTasks.length > 0 ? (
        <div className="space-y-3">
          {activeTasks.map((task) => (
            <ActiveTaskCard key={task.id} task={task} />
          ))}
        </div>
      ) : (
        !hasSubAgents && (
          <div className="text-center py-8 text-zinc-600">
            <span className="text-3xl block mb-2">{'\u{1F4A4}'}</span>
            <p className="text-sm">Aucune tâche en cours</p>
          </div>
        )
      )}

      {/* Sub-agents */}
      {hasSubAgents && (
        <div>
          <h4 className="text-xs font-medium text-indigo-400/70 uppercase tracking-wider mb-3 px-1 flex items-center gap-2">
            <span>🤖</span> Sous-agents ({activeSubAgents.length} actif{activeSubAgents.length !== 1 ? 's' : ''})
          </h4>
          <div className="space-y-2">
            {activeSubAgents.map((task) => (
              <SubAgentCard key={task.id} task={task} />
            ))}
            {recentSubAgents.map((task) => (
              <SubAgentCard key={task.id} task={task} />
            ))}
          </div>
        </div>
      )}

      {/* Completed tasks */}
      {recentTasks.length > 0 && (
        <div>
          <h4 className="text-xs font-medium text-zinc-600 uppercase tracking-wider mb-2 px-3">
            Terminées récemment
          </h4>
          <div className="divide-y divide-zinc-800/50">
            {recentTasks.map((task) => (
              <CompletedTaskRow key={task.id} task={task} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
