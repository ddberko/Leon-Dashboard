'use client';

import { useState, useMemo, useEffect } from 'react';
import { useData, SessionTask, ChatMessage } from '@/contexts/DataContext';
import { cn } from '@/lib/utils';
import {
  UserIcon,
  BotIcon,
  TerminalIcon,
  FileCodeIcon,
  SearchIcon,
  GlobeIcon,
  WrenchIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ZapIcon,
  CheckCircle2Icon,
  Loader2Icon,
} from 'lucide-react';

// ---- Types ----

export interface TimelineEvent {
  type: 'user_message' | 'assistant_message' | 'tool_call' | 'tool_result' | 'subagent_spawn' | 'subagent_complete';
  timestamp: string;
  title: string;
  content?: string;
  collapsed: boolean;
  toolName?: string;
  toolArgs?: Record<string, any>;
  isError?: boolean;
  sessionKey?: string;
  isSubAgent?: boolean;
}

// ---- Helpers ----

function getToolIcon(toolName: string) {
  const name = toolName.toLowerCase();
  if (['exec', 'shell'].some(t => name.includes(t))) return TerminalIcon;
  if (['read', 'write', 'edit'].some(t => name.includes(t))) return FileCodeIcon;
  if (['web_search', 'search'].some(t => name.includes(t))) return SearchIcon;
  if (['web_fetch', 'browser', 'navigate'].some(t => name.includes(t))) return GlobeIcon;
  if (['sessions_spawn', 'spawn'].some(t => name.includes(t))) return BotIcon;
  return WrenchIcon;
}

function buildTimeline(
  chatMessages: ChatMessage[],
  activeTasks: SessionTask[],
  activeSubAgents: SessionTask[],
  recentSubAgents: SessionTask[],
  recentTasks: SessionTask[],
): TimelineEvent[] {
  const events: TimelineEvent[] = [];

  // Add chat messages (incl. tool calls)
  for (const msg of chatMessages) {
    if (msg.type === 'tool_call') {
      events.push({
        type: 'tool_call',
        timestamp: msg.timestamp,
        title: msg.content || msg.toolName || 'Tool call',
        content: msg.toolArgs ? JSON.stringify(msg.toolArgs, null, 2) : undefined,
        collapsed: true,
        toolName: msg.toolName,
        toolArgs: msg.toolArgs,
      });
    } else if (msg.type === 'tool_result') {
      events.push({
        type: 'tool_result',
        timestamp: msg.timestamp,
        title: `Result: ${msg.toolName || 'tool'}`,
        content: msg.content?.slice(0, 2000),
        collapsed: true,
        toolName: msg.toolName,
        isError: msg.isError,
      });
    } else if (msg.role === 'user') {
      events.push({
        type: 'user_message',
        timestamp: msg.timestamp,
        title: msg.content.slice(0, 120),
        content: msg.content.length > 120 ? msg.content : undefined,
        collapsed: true,
      });
    } else if (msg.role === 'assistant') {
      events.push({
        type: 'assistant_message',
        timestamp: msg.timestamp,
        title: msg.content.slice(0, 120),
        content: msg.content.length > 120 ? msg.content : undefined,
        collapsed: true,
      });
    }
  }

  // Add sub-agent events
  for (const sub of [...activeSubAgents, ...recentSubAgents]) {
    events.push({
      type: sub.status === 'completed' ? 'subagent_complete' : 'subagent_spawn',
      timestamp: sub.startedAt,
      title: sub.label || sub.title || `Sub-agent ${sub.sessionKey.slice(-8)}`,
      content: sub.lastActivity || undefined,
      collapsed: true,
      sessionKey: sub.sessionKey,
      isSubAgent: true,
    });
  }

  // Sort by timestamp desc (newest first)
  events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return events;
}

// ---- Components ----

function TimelineNode({ event, onToggle }: { event: TimelineEvent; onToggle: () => void }) {
  const hasContent = !!event.content;
  const [subAgentPreview, setSubAgentPreview] = useState<any[] | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Load sub-agent preview on expand
  useEffect(() => {
    if (!event.collapsed && event.isSubAgent && event.sessionKey && !subAgentPreview) {
      setLoadingPreview(true);
      const encodedKey = encodeURIComponent(event.sessionKey);
      fetch(`/api/sessions/${encodedKey}/preview`)
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (data?.items) setSubAgentPreview(data.items);
        })
        .catch(() => {})
        .finally(() => setLoadingPreview(false));
    }
  }, [event.collapsed, event.isSubAgent, event.sessionKey, subAgentPreview]);

  let Icon = UserIcon;
  let iconColor = 'text-zinc-400';
  let dotColor = 'bg-zinc-600';
  let bgColor = '';

  switch (event.type) {
    case 'user_message':
      Icon = UserIcon;
      iconColor = 'text-blue-400';
      dotColor = 'bg-blue-500';
      break;
    case 'assistant_message':
      Icon = BotIcon;
      iconColor = 'text-emerald-400';
      dotColor = 'bg-emerald-500';
      break;
    case 'tool_call':
      Icon = event.toolName ? getToolIcon(event.toolName) : WrenchIcon;
      iconColor = 'text-amber-400';
      dotColor = 'bg-amber-500';
      bgColor = 'bg-zinc-800/30';
      break;
    case 'tool_result':
      Icon = event.isError ? WrenchIcon : CheckCircle2Icon;
      iconColor = event.isError ? 'text-red-400' : 'text-zinc-500';
      dotColor = event.isError ? 'bg-red-500' : 'bg-zinc-600';
      bgColor = 'bg-zinc-800/20';
      break;
    case 'subagent_spawn':
      Icon = BotIcon;
      iconColor = 'text-indigo-400';
      dotColor = 'bg-indigo-500';
      break;
    case 'subagent_complete':
      Icon = CheckCircle2Icon;
      iconColor = 'text-indigo-400/60';
      dotColor = 'bg-indigo-400';
      break;
  }

  const timeStr = (() => {
    try {
      return new Date(event.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return '';
    }
  })();

  const isToolEvent = event.type === 'tool_call' || event.type === 'tool_result';

  return (
    <div className={cn("relative flex gap-3 group", event.isSubAgent && "ml-6")}>
      {/* Timeline line */}
      <div className="flex flex-col items-center shrink-0">
        <div className={cn("w-2 h-2 rounded-full mt-2 shrink-0 ring-2 ring-zinc-950", dotColor)} />
        <div className="w-px flex-1 bg-zinc-800/60 min-h-[16px]" />
      </div>

      {/* Content */}
      <div className={cn(
        "flex-1 min-w-0 pb-4 -mt-0.5",
      )}>
        <button
          onClick={hasContent || event.isSubAgent ? onToggle : undefined}
          className={cn(
            "w-full text-left rounded-lg px-3 py-2 transition-all",
            bgColor,
            (hasContent || event.isSubAgent) && "hover:bg-zinc-800/40 cursor-pointer",
            !hasContent && !event.isSubAgent && "cursor-default"
          )}
        >
          <div className="flex items-center gap-2">
            <Icon className={cn("w-3.5 h-3.5 shrink-0", iconColor)} />
            <span className={cn(
              "text-xs font-medium truncate flex-1",
              isToolEvent ? "font-mono text-zinc-400" : "text-zinc-300"
            )}>
              {event.title}
            </span>
            <span className="text-[10px] sm:text-xs text-zinc-600 font-mono shrink-0 tabular-nums">{timeStr}</span>
            {(hasContent || event.isSubAgent) && (
              event.collapsed
                ? <ChevronRightIcon className="w-3 h-3 text-zinc-600 shrink-0" />
                : <ChevronDownIcon className="w-3 h-3 text-zinc-600 shrink-0" />
            )}
          </div>
        </button>

        {/* Expanded content */}
        {!event.collapsed && hasContent && (
          <div className={cn(
            "mt-1 ml-3 px-3 py-2 rounded-md text-xs text-zinc-500 overflow-hidden",
            "bg-zinc-900/50 border border-zinc-800/30",
            isToolEvent ? "font-mono" : "",
            "max-h-[300px] overflow-y-auto custom-scrollbar"
          )}>
            <pre className="whitespace-pre-wrap break-words">{event.content}</pre>
          </div>
        )}

        {/* Sub-agent preview */}
        {!event.collapsed && event.isSubAgent && (
          <div className="mt-1 ml-3 px-3 py-2 rounded-md bg-zinc-900/50 border border-indigo-500/10">
            {loadingPreview && (
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <Loader2Icon className="w-3 h-3 animate-spin" />
                Chargement...
              </div>
            )}
            {subAgentPreview && subAgentPreview.length > 0 && (
              <div className="space-y-1">
                {subAgentPreview.slice(-10).map((item: any, idx: number) => (
                  <div key={idx} className="flex items-center gap-2 text-xs">
                    {item.type === 'tool_call' ? (
                      <WrenchIcon className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                    ) : item.role === 'user' ? (
                      <UserIcon className="w-2.5 h-2.5 text-blue-400 shrink-0" />
                    ) : (
                      <BotIcon className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                    )}
                    <span className="text-zinc-500 truncate">{item.content?.slice(0, 80) || item.toolName || '...'}</span>
                  </div>
                ))}
              </div>
            )}
            {subAgentPreview && subAgentPreview.length === 0 && (
              <p className="text-xs text-zinc-600">Aucune donnée</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ---- Main Timeline ----

export function Timeline() {
  const { chatMessages, activity } = useData();
  const [collapsedState, setCollapsedState] = useState<Record<number, boolean>>({});

  const events = useMemo(() => {
    return buildTimeline(
      chatMessages,
      activity?.activeTasks || [],
      activity?.activeSubAgents || [],
      activity?.recentSubAgents || [],
      activity?.recentTasks || [],
    );
  }, [chatMessages, activity]);

  const toggleCollapse = (idx: number) => {
    setCollapsedState(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  // Merge collapsed state with events
  const displayEvents = events.map((e, idx) => ({
    ...e,
    collapsed: collapsedState[idx] !== undefined ? collapsedState[idx] : e.collapsed,
  }));

  if (displayEvents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-zinc-700 space-y-2 py-8">
        <ZapIcon className="w-8 h-8 opacity-20" />
        <p className="text-xs font-medium uppercase tracking-widest">En attente d&apos;activité...</p>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {displayEvents.map((event, idx) => (
        <TimelineNode
          key={`${event.type}-${event.timestamp}-${idx}`}
          event={event}
          onToggle={() => toggleCollapse(idx)}
        />
      ))}
    </div>
  );
}
