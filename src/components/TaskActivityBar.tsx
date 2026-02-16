'use client';

import { useState, useEffect } from 'react';
import { TaskHistoryEntry } from '@/lib/data';
import { cn } from '@/lib/utils';
import { ClockIcon, PlusIcon, ArrowRightIcon, Trash2Icon, ActivityIcon } from 'lucide-react';

const ACTION_ICONS: Record<string, any> = {
  create: PlusIcon,
  move: ArrowRightIcon,
  delete: Trash2Icon,
};

const ACTION_COLORS: Record<string, string> = {
  create: 'text-emerald-400',
  move: 'text-blue-400',
  delete: 'text-red-400',
};

export function TaskActivityBar({ history }: { history: TaskHistoryEntry[] }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  if (!history || history.length === 0) return null;

  // Take the last 5 activities
  const recent = history.slice(0, 5);

  return (
    <div className="w-full bg-[#1A1A1A]/50 border border-zinc-800/50 rounded-xl p-3 mb-4 overflow-hidden">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-lg shrink-0">
          <ActivityIcon className="w-3.5 h-3.5 text-emerald-500" />
          <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Recent Activity</span>
        </div>
        
        <div className="flex-1 flex gap-4 overflow-x-auto no-scrollbar py-0.5">
          {recent.map((entry, i) => {
            const Icon = ACTION_ICONS[entry.action] || ClockIcon;
            const color = ACTION_COLORS[entry.action] || 'text-zinc-400';
            
            return (
              <div key={i} className="flex items-center gap-2 shrink-0 animate-in fade-in slide-in-from-left-2 duration-300" style={{ animationDelay: `${i * 50}ms` }}>
                <div className={cn("p-1 rounded-md bg-zinc-900 border border-zinc-800", color)}>
                  <Icon className="w-3 h-3" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[11px] font-semibold text-zinc-200 line-clamp-1 max-w-[120px]">
                    {entry.taskTitle}
                  </span>
                  <span className="text-[9px] text-zinc-500 flex items-center gap-1 uppercase font-bold">
                    {entry.action} • {mounted ? formatRelativeTime(entry.timestamp) : ''}
                  </span>
                </div>
                {i < recent.length - 1 && (
                  <div className="ml-2 w-1 h-1 rounded-full bg-zinc-800" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function formatRelativeTime(timestamp: number) {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(timestamp).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' });
}
