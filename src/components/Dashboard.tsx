'use client';

import { useState, useEffect } from 'react';
import { ActivityIcon, ServerIcon } from 'lucide-react';
import { ActivityFeed, GlobalStatusIndicator } from './ActivityFeed';
import { QuotaMonitor } from './QuotaMonitor';
import { FloatingMic } from './FloatingMic';
import { ChatView } from './ChatView';

interface ActivityData {
  activeTasks: any[];
  activeSubAgents: any[];
  recentSubAgents: any[];
  recentTasks: any[];
  globalStatus: 'idle' | 'thinking' | 'responding' | 'tools';
  summary: {
    active: number;
    activeSubAgents: number;
    completed: number;
    totalTokens: number;
  };
}

export function Dashboard() {
  const [activity, setActivity] = useState<ActivityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const fetchData = async () => {
    try {
      const res = await fetch('/api/activity');
      const data = await res.json();
      setActivity(data);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Failed to fetch activity:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-950">
        <div className="flex items-center space-x-2 text-zinc-400">
          <ActivityIcon className="w-5 h-5 animate-spin" />
          <span>Connexion au gateway...</span>
        </div>
      </div>
    );
  }

  if (!activity) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-950">
        <div className="text-center text-zinc-500">
          <ServerIcon className="w-10 h-10 mx-auto mb-3" />
          <p>Gateway injoignable</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-800/50 px-6 py-4">
        <div className="mx-auto max-w-4xl flex items-center justify-between">
          <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
            Léon
          </h1>
          <div className="flex items-center gap-4">
            <GlobalStatusIndicator status={activity.globalStatus} />
            <span className="text-xs text-zinc-600">
              {lastUpdate.toLocaleTimeString()}
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-4xl px-6 py-8 space-y-8">
        <QuotaMonitor />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <ActivityFeed data={activity} />
          <ChatView />
        </div>
      </main>
      <FloatingMic />
    </div>
  );
}
