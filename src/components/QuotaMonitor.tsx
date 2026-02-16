'use client';

import { DatabaseIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useData } from '@/contexts/DataContext';
import { useMemo } from 'react';

interface QuotaData {
  id: string;
  name: string;
  limit: number;
  usage: number;
  unit?: string;
  variant?: 'default' | 'dual';
  daily?: { usage: number; limit: number; label: string };
  total?: { usage: number; limit: number; label: string };
}

interface ClaudeSession {
  id: string;
  pid: number;
  startTime: string;
  cpuTime: string;
  lastPrompt: string;
  activity: string;
  status: string;
}

export function QuotaMonitor() {
  const { status } = useData();

  const { quotas, claudeSessions } = useMemo(() => {
    if (!status) return { quotas: null, claudeSessions: [] };

    const claudeSess: ClaudeSession[] = status.claudeSessions || [];
    let quotaList: QuotaData[] | null = null;

    if (status.quotas) {
      quotaList = Array.isArray(status.quotas)
        ? status.quotas
        : Object.entries(status.quotas).map(([id, q]: [string, any]) => {
            const normalized: QuotaData = {
              id,
              name: q.name || id,
              limit: typeof q.limit === 'number' ? q.limit : 0,
              usage: typeof q.usage === 'number' ? q.usage : 0,
              unit: q.unit || 'tok',
              variant: q.variant,
              daily: q.daily ? {
                usage: typeof q.daily.usage === 'number' ? q.daily.usage : 0,
                limit: typeof q.daily.limit === 'number' ? q.daily.limit : 1,
                label: q.daily.label || 'Daily'
              } : undefined,
              total: q.total ? {
                usage: typeof q.total.usage === 'number' ? q.total.usage : 0,
                limit: typeof q.total.limit === 'number' ? q.total.limit : 1,
                label: q.total.label || 'Total'
              } : undefined,
            };
            return normalized;
          });
    }

    return { quotas: quotaList, claudeSessions: claudeSess };
  }, [status]);

  if (!quotas || quotas.length === 0) return null;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
          <DatabaseIcon className="w-3.5 h-3.5" />
          Resource Quotas
        </h3>
        {claudeSessions.length > 0 && (
          <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-medium border border-emerald-500/20">
            <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
            {claudeSessions.length} Claude {claudeSessions.length > 1 ? 'Tasks' : 'Task'}
          </span>
        )}
      </div>

      <div className="space-y-4 sm:space-y-5">
        {quotas.map((quota) => {
          if (quota.variant === 'dual' && quota.daily && quota.total) {
            const dPercent = Math.min(100, Math.round((quota.daily.usage / quota.daily.limit) * 100));
            const tPercent = Math.min(100, Math.round((quota.total.usage / quota.total.limit) * 100));
            
            return (
              <div key={quota.id} className="space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold text-zinc-300">{quota.name}</span>
                </div>
                
                <div className="space-y-2">
                  <div className="group">
                    <div className="flex justify-between text-[10px] mb-1.5">
                      <span className="text-zinc-500 group-hover:text-zinc-400 transition-colors">{quota.daily.label}</span>
                      <span className="text-zinc-400 font-mono">{quota.daily.usage.toLocaleString()} / {quota.daily.limit.toLocaleString()}</span>
                    </div>
                    <div className="relative h-1 w-full bg-zinc-800/50 rounded-full overflow-hidden">
                      <div 
                        className={cn(
                          "absolute top-0 left-0 h-full transition-all duration-500 ease-out rounded-full",
                          dPercent > 95 ? "bg-red-500" : dPercent > 80 ? "bg-amber-500" : "bg-emerald-500/80"
                        )}
                        style={{ width: `${dPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="group">
                    <div className="flex justify-between text-[10px] mb-1.5">
                      <span className="text-zinc-500 group-hover:text-zinc-400 transition-colors">{quota.total.label}</span>
                      <span className="text-zinc-400 font-mono">{quota.total.usage.toLocaleString()} / {quota.total.limit.toLocaleString()}</span>
                    </div>
                    <div className="relative h-1 w-full bg-zinc-800/50 rounded-full overflow-hidden">
                      <div 
                        className={cn(
                          "absolute top-0 left-0 h-full transition-all duration-500 ease-out rounded-full",
                          tPercent > 95 ? "bg-red-500" : tPercent > 80 ? "bg-amber-500" : "bg-blue-500/80"
                        )}
                        style={{ width: `${tPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          }

          const percent = Math.min(100, Math.round((quota.usage / quota.limit) * 100));
          return (
            <div key={quota.id} className="space-y-2">
              <div className="flex justify-between items-end mb-1">
                <span className="text-xs font-semibold text-zinc-300">{quota.name}</span>
                <span className="text-[10px] text-zinc-500 font-mono">
                  {quota.usage.toLocaleString()} {quota.unit}
                </span>
              </div>
              <div className="relative h-1.5 w-full bg-zinc-800/50 rounded-full overflow-hidden">
                <div 
                  className={cn(
                    "absolute top-0 left-0 h-full transition-all duration-500 ease-out rounded-full",
                    percent > 85 ? "bg-red-500" : "bg-zinc-500"
                  )}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {claudeSessions.length > 0 && (
        <div className="pt-4 border-t border-zinc-800/50 space-y-3">
          <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-tighter">Live Sessions</div>
          <div className="space-y-2">
            {claudeSessions.map((s) => (
              <div key={s.pid} className="group relative flex flex-col gap-1.5 p-2.5 rounded-xl bg-zinc-950/50 border border-zinc-800/30 hover:border-zinc-700/50 transition-all">
                <div className="flex justify-between items-center">
                  <span className="text-[9px] text-zinc-600 font-mono">PID {s.pid}</span>
                  <span className={cn(
                    "px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest",
                    s.activity === 'Working' ? 'bg-emerald-500/10 text-emerald-500' : 
                    s.activity === 'Thinking' ? 'bg-indigo-500/10 text-indigo-400' : 
                    'bg-zinc-800 text-zinc-500'
                  )}>
                    {s.activity}
                  </span>
                </div>
                <div className="text-[10px] text-zinc-300 font-medium leading-relaxed italic line-clamp-2">
                  &ldquo;{s.lastPrompt}&rdquo;
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
