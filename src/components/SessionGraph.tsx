'use client';

import { useData } from '@/contexts/DataContext';
import { cn } from '@/lib/utils';
import { BotIcon, CpuIcon } from 'lucide-react';

export function SessionGraph() {
  const { activity } = useData();
  if (!activity) return null;

  const { activeTasks = [], activeSubAgents = [] } = activity;
  const mainTask = activeTasks[0];

  if (!mainTask && activeSubAgents.length === 0) return null;

  return (
    <div className="flex items-start gap-4 py-2">
      {/* Main node */}
      {mainTask && (
        <div className="flex flex-col items-center gap-1">
          <div className={cn(
            "w-8 h-8 rounded-lg flex items-center justify-center border",
            mainTask.status !== 'idle'
              ? "bg-emerald-500/10 border-emerald-500/30"
              : "bg-zinc-800 border-zinc-700"
          )}>
            <CpuIcon className={cn(
              "w-4 h-4",
              mainTask.status !== 'idle' ? "text-emerald-400" : "text-zinc-500"
            )} />
          </div>
          <span className="text-[8px] text-zinc-500 font-mono">main</span>
        </div>
      )}

      {/* Lines to sub-agents */}
      {activeSubAgents.length > 0 && (
        <div className="flex flex-col gap-2 pt-1">
          {activeSubAgents.map((sub) => (
            <div key={sub.id} className="flex items-center gap-2">
              <div className="w-6 h-px bg-indigo-500/30" />
              <div className={cn(
                "w-6 h-6 rounded-md flex items-center justify-center border",
                sub.status !== 'completed'
                  ? "bg-indigo-500/10 border-indigo-500/30"
                  : "bg-zinc-800 border-zinc-700"
              )}>
                <BotIcon className="w-3 h-3 text-indigo-400" />
              </div>
              <span className="text-[8px] text-zinc-500 font-mono truncate max-w-[80px]">
                {sub.label || sub.sessionKey.slice(-8)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
