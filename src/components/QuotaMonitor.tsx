'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { DatabaseIcon } from 'lucide-react';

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
  const [quotas, setQuotas] = useState<QuotaData[] | null>(null);
  const [claudeSessions, setClaudeSessions] = useState<ClaudeSession[]>([]);

  const fetchQuotas = async () => {
    try {
      const res = await fetch('/api/status');
      const data = await res.json();
      if (data.claudeSessions) {
        setClaudeSessions(data.claudeSessions);
      }
      if (data.quotas) {
        const quotaList = Array.isArray(data.quotas) ? data.quotas : Object.entries(data.quotas).map(([id, q]: [string, any]) => {
          // Normalize q to match QuotaData interface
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
        setQuotas(quotaList);
      }
    } catch (e) {
      console.error('Failed to fetch quotas', e);
    }
  };

  useEffect(() => {
    fetchQuotas();
    const interval = setInterval(fetchQuotas, 30000);
    return () => clearInterval(interval);
  }, []);

  if (!quotas || quotas.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
      {quotas.map((quota) => {
        if (quota.variant === 'dual' && quota.daily && quota.total) {
          const dPercent = Math.min(100, Math.round((quota.daily.usage / quota.daily.limit) * 100));
          const tPercent = Math.min(100, Math.round((quota.total.usage / quota.total.limit) * 100));
          
          return (
            <Card key={quota.id} className="bg-zinc-900 border-zinc-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-zinc-400 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <DatabaseIcon className="w-4 h-4" />
                    {quota.name}
                  </div>
                  {claudeSessions.length > 0 && (
                    <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-500/10 text-green-500 text-[10px] animate-pulse">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                      {claudeSessions.length} active{claudeSessions.length > 1 ? 's' : ''}
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-zinc-500">{quota.daily.label}: {quota.daily.usage.toLocaleString()} {quota.unit}</span>
                    <span className="text-zinc-400">{dPercent}%</span>
                  </div>
                  <Progress value={dPercent} className="h-1" />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-zinc-500">{quota.total.label}: {quota.total.usage.toLocaleString()} {quota.unit}</span>
                    <span className="text-zinc-400">{tPercent}%</span>
                  </div>
                  <Progress value={tPercent} className="h-1" />
                </div>
                {claudeSessions.length > 0 && (
                  <div className="pt-2 border-t border-zinc-800/50">
                    <div className="text-[10px] text-zinc-500 mb-1.5">Active Claude Tasks</div>
                    <div className="space-y-1.5">
                      {claudeSessions.map((s) => (
                        <div key={s.pid} className="flex flex-col gap-1 p-2 rounded bg-zinc-950 border border-zinc-800/50">
                          <div className="flex justify-between items-center text-[9px]">
                            <span className="text-zinc-400 font-mono">PID: {s.pid}</span>
                            <span className={`px-1.5 py-0.5 rounded-sm font-medium ${
                              s.activity === 'Working' ? 'bg-blue-500/10 text-blue-400' : 
                              s.activity === 'Thinking' ? 'bg-purple-500/10 text-purple-400' : 
                              'bg-zinc-800 text-zinc-500'
                            }`}>
                              {s.activity}
                            </span>
                          </div>
                          <div className="text-[10px] text-zinc-100 font-medium line-clamp-2 italic" title={s.lastPrompt}>
                            &ldquo;{s.lastPrompt}&rdquo;
                          </div>
                          <div className="text-[8px] text-zinc-600 font-mono">
                            Started: {s.startTime} • CPU: {s.cpuTime}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        }

        const percent = Math.min(100, Math.round((quota.usage / quota.limit) * 100));
        return (
          <Card key={quota.id} className="bg-zinc-900 border-zinc-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-zinc-400 flex items-center gap-2">
                <DatabaseIcon className="w-4 h-4" />
                {quota.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-zinc-500">Usage: {quota.usage.toLocaleString()} {quota.unit}</span>
                <span className={percent > 80 ? 'text-red-400' : 'text-zinc-400'}>{percent}%</span>
              </div>
              <Progress value={percent} className="h-1.5" />
              <div className="mt-2 text-[10px] text-zinc-600 text-right">
                Limit: {quota.limit.toLocaleString()} {quota.unit}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
