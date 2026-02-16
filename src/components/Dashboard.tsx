'use client';

import { useState, useEffect } from 'react';
import { ServerIcon } from 'lucide-react';
import { GlobalStatusIndicator } from './ActivityFeed';
import { QuotaMonitor } from './QuotaMonitor';
import { FloatingMic } from './FloatingMic';
import { ChatView } from './ChatView';
import { Navbar } from './layout/Navbar';
import { Timeline } from './Timeline';
import { CurrentStep } from './CurrentStep';
import { SessionGraph } from './SessionGraph';

import { TaskBoard } from './TaskBoard';
import { TaskBoardMini } from './TaskBoardMini';
import { TaskHistorySidebar } from './TaskHistorySidebar';
import { useData } from '@/contexts/DataContext';
import { cn } from '@/lib/utils';

export function Dashboard() {
  const { activity, tasks, taskHistory, loading, isFetching, lastUpdate, refreshAll, refreshTasks } = useData();
  const [view, setView] = useState<'dashboard' | 'tasks'>('dashboard');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-950">
        <div className="w-full max-w-[1800px] px-4 sm:px-6 space-y-6">
          <div className="h-10 bg-zinc-900 rounded-lg animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="col-span-1 lg:col-span-3 h-48 bg-zinc-900 rounded-xl animate-pulse" />
            <div className="col-span-1 lg:col-span-4 h-48 bg-zinc-900 rounded-xl animate-pulse" />
            <div className="col-span-1 lg:col-span-5 h-96 lg:h-[600px] lg:row-span-2 bg-zinc-900 rounded-xl animate-pulse" />
            <div className="col-span-1 lg:col-span-7 h-[400px] lg:h-[500px] bg-zinc-900 rounded-xl animate-pulse" />
          </div>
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
      <Navbar 
        stats={{
          activeAgents: activity.summary.active + activity.summary.activeSubAgents,
          totalTokens: activity.summary.totalTokens
        }}
      >
        <div className="flex items-center gap-2 sm:gap-4 w-full">
          <div className="flex bg-zinc-900 rounded-lg p-1 border border-zinc-800 shrink-0">
            <button 
              onClick={() => setView('dashboard')}
              className={cn(
                "px-2.5 py-1.5 sm:px-3 sm:py-1 text-xs font-medium rounded-md transition-all",
                view === 'dashboard' ? "bg-zinc-800 text-zinc-100 shadow-sm" : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              Dashboard
            </button>
            <button 
              onClick={() => setView('tasks')}
              className={cn(
                "px-2.5 py-1.5 sm:px-3 sm:py-1 text-xs font-medium rounded-md transition-all",
                view === 'tasks' ? "bg-zinc-800 text-zinc-100 shadow-sm" : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              Tasks
            </button>
          </div>
          <div className="hidden sm:block w-px h-4 bg-zinc-800" />
          <div className="flex items-center gap-2 flex-1 justify-end">
            <GlobalStatusIndicator status={activity.globalStatus} />
            {isFetching && (
              <div className="flex gap-0.5">
                <div className="w-1 h-1 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-1 h-1 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-1 h-1 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            )}
            <span className="text-xs font-mono text-zinc-600 hidden sm:inline">
              {mounted ? lastUpdate.toLocaleTimeString() : ''}
            </span>
          </div>
        </div>
      </Navbar>

      {/* Main content */}
      <main className="mx-auto max-w-[1800px] px-2 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6 lg:h-[calc(100vh-64px)] lg:overflow-hidden">
        {view === 'dashboard' ? (
          <div className="flex flex-col gap-3 sm:gap-4 h-full">
            {/* Current Step - Full width top banner */}
            <div className="shrink-0">
              <CurrentStep />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 lg:flex-1 gap-3 sm:gap-4 lg:min-h-0">
              {/* Mobile order: Timeline first (most important), then Chat, then Quotas+Tasks */}
              
              {/* Timeline - Large Zone */}
              <div className="col-span-1 md:col-span-2 lg:col-span-5 lg:row-span-2 bg-zinc-900/40 border border-zinc-800/50 rounded-2xl p-3 sm:p-4 lg:p-6 flex flex-col overflow-hidden order-1 lg:order-3 min-h-[280px] sm:min-h-[320px] lg:min-h-0 lg:h-full">
                <div className="flex items-center justify-between mb-3 sm:mb-4 lg:mb-6">
                  <div>
                    <h2 className="text-sm sm:text-base lg:text-lg font-bold text-zinc-100 flex items-center gap-2">
                      Timeline
                      <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    </h2>
                    <p className="text-xs text-zinc-500">Agent execution stream</p>
                  </div>
                  <div className="hidden sm:block">
                    <SessionGraph />
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 sm:pr-2">
                  <Timeline />
                </div>
              </div>

              {/* Chat View */}
              <div className="col-span-1 md:col-span-2 lg:col-span-7 lg:row-span-1 bg-zinc-900/40 border border-zinc-800/50 rounded-2xl overflow-hidden flex flex-col order-2 lg:order-4 min-h-[350px] sm:min-h-[400px] lg:min-h-0 lg:h-full">
                 <ChatView />
              </div>

              {/* Quotas + Tasks - side by side on mobile/tablet, stacked on desktop */}
              <div className="col-span-1 md:col-span-2 lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-3 sm:gap-4 order-3 lg:order-1">
                {/* Health & Quotas */}
                <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-2xl p-3 sm:p-4 overflow-y-auto custom-scrollbar min-h-[180px] lg:max-h-none">
                  <QuotaMonitor />
                </div>

                {/* TaskBoard Mini */}
                <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-2xl p-3 sm:p-4 overflow-hidden min-h-[180px] lg:max-h-none">
                  <TaskBoardMini 
                    tasks={tasks} 
                    onSelect={() => setView('tasks')} 
                    onTaskUpdate={refreshTasks}
                  />
                </div>
              </div>

            </div>
          </div>
        ) : (
          <div className="h-full bg-zinc-900/40 border border-zinc-800/50 rounded-2xl p-4 sm:p-6 overflow-auto lg:overflow-hidden">
            <TaskBoard initialTasks={tasks} />
          </div>
        )}
      </main>
      <FloatingMic />
    </div>
  );
}
