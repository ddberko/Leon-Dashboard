'use client';

import { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';

// ---- Types ----

export interface SessionTask {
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
  isSubAgent: boolean;
  label?: string;
  parentSession?: string;
}

export interface ActivityData {
  activeTasks: SessionTask[];
  activeSubAgents: SessionTask[];
  recentSubAgents: SessionTask[];
  recentTasks: SessionTask[];
  globalStatus: 'idle' | 'thinking' | 'responding' | 'tools';
  isWorking: boolean;
  activeSubagents: number;
  currentTask: string | null;
  gatewayStatus: string;
  summary: {
    active: number;
    activeSubAgents: number;
    completed: number;
    totalTokens: number;
  };
  timestamp: string;
}

export type TaskStatus = 'Recurring' | 'Backlog' | 'In Progress' | 'Review' | 'Done';
export type TaskPriority = 'Low' | 'Medium' | 'High';

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority?: TaskPriority;
  owner?: string;
  tags?: string[];
  createdAt: number;
  updatedAt?: number;
}

export interface TaskHistoryEntry {
  timestamp: number;
  action: string;
  taskTitle: string;
  details: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  timestamp: string;
  type?: 'text' | 'tool_call' | 'tool_result' | 'thinking';
  toolName?: string;
  toolArgs?: Record<string, any>;
  toolResult?: string;
  isError?: boolean;
  collapsed?: boolean;
}

export interface StatusData {
  gateway: any;
  quotas: any;
  claudeSessions: any[];
  agents: any[];
  memory: any;
  channels: any[];
}

export interface DataContextType {
  activity: ActivityData | null;
  tasks: TaskItem[];
  taskHistory: TaskHistoryEntry[];
  chatMessages: ChatMessage[];
  status: StatusData | null;
  loading: boolean;
  isFetching: boolean;
  lastUpdate: Date;
  refreshAll: () => Promise<void>;
  refreshTasks: () => Promise<void>;
}

// ---- Context ----

const DataContext = createContext<DataContextType | null>(null);

export function useData(): DataContextType {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}

// ---- Provider ----

const POLL_INTERVAL = 5000;

export function DataProvider({ children }: { children: ReactNode }) {
  const [activity, setActivity] = useState<ActivityData | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [taskHistory, setTaskHistory] = useState<TaskHistoryEntry[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const mountedRef = useRef(true);

  // Fetch critical data (fast endpoints) — blocks initial render
  const fetchCore = useCallback(async () => {
    setIsFetching(true);
    try {
      const [activityRes, historyRes, logsRes, statusRes] = await Promise.all([
        fetch('/api/activity').then(r => r.ok ? r.json() : null).catch(() => null),
        fetch('/api/tasks/history').then(r => r.ok ? r.json() : null).catch(() => null),
        fetch('/api/logs').then(r => r.ok ? r.json() : null).catch(() => null),
        fetch('/api/status').then(r => r.ok ? r.json() : null).catch(() => null),
      ]);

      if (!mountedRef.current) return;

      if (activityRes) setActivity(activityRes);
      if (Array.isArray(historyRes)) setTaskHistory(historyRes);
      if (logsRes?.messages) setChatMessages(logsRes.messages);
      if (statusRes) setStatus(statusRes);

      setLastUpdate(new Date());
    } catch (error) {
      console.error('DataProvider fetchCore error:', error);
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        setTimeout(() => {
          if (mountedRef.current) setIsFetching(false);
        }, 600);
      }
    }
  }, []);

  // Fetch tasks separately (Taskr API is slow ~20-40s)
  const fetchTasksAsync = useCallback(async () => {
    try {
      const tasksRes = await fetch('/api/tasks').then(r => r.ok ? r.json() : null).catch(() => null);
      if (!mountedRef.current) return;
      if (Array.isArray(tasksRes)) setTasks(tasksRes);
    } catch (error) {
      console.error('DataProvider fetchTasks error:', error);
    }
  }, []);

  const fetchAll = useCallback(async () => {
    // Fire core (fast) and tasks (slow) independently
    fetchCore();
    fetchTasksAsync();
  }, [fetchCore, fetchTasksAsync]);

  const refreshTasks = useCallback(async () => {
    try {
      const [tasksRes, historyRes] = await Promise.all([
        fetch('/api/tasks').then(r => r.ok ? r.json() : null).catch(() => null),
        fetch('/api/tasks/history').then(r => r.ok ? r.json() : null).catch(() => null),
      ]);
      if (!mountedRef.current) return;
      if (Array.isArray(tasksRes)) setTasks(tasksRes);
      if (Array.isArray(historyRes)) setTaskHistory(historyRes);
    } catch (error) {
      console.error('DataProvider refreshTasks error:', error);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    // Initial load: core fast, tasks async
    fetchCore();
    fetchTasksAsync();
    // Core data every 5s
    const coreInterval = setInterval(fetchCore, POLL_INTERVAL);
    // Tasks every 60s (Taskr API is slow)
    const tasksInterval = setInterval(fetchTasksAsync, 60_000);
    return () => {
      mountedRef.current = false;
      clearInterval(coreInterval);
      clearInterval(tasksInterval);
    };
  }, [fetchCore, fetchTasksAsync]);

  return (
    <DataContext.Provider
      value={{
        activity,
        tasks,
        taskHistory,
        chatMessages,
        status,
        loading,
        isFetching,
        lastUpdate,
        refreshAll: fetchAll,
        refreshTasks,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}
