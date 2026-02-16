'use server';

import fs from 'fs/promises';
import path from 'path';

// --- Taskr API Config ---
const TASKR_API_URL = process.env.TASKR_API_URL || 'https://www.taskr.one/api/mcp';
const TASKR_PROJECT_ID = process.env.TASKR_PROJECT_ID || 'PR00000000ML7Q8RFMGJYZV9WX4U';
const TASKR_API_KEY = process.env.TASKR_API_KEY || '2e58deb8c08a06c4e398d452d398e4ece3f33dce30f8a38fdd1fd93fc28d6c13';

// --- Tasks ---
const DATA_DIR = path.join(process.cwd(), 'data');
const TASK_HISTORY_FILE = path.join(DATA_DIR, 'task_history.json');

export type TaskStatus = 'Recurring' | 'Backlog' | 'In Progress' | 'Review' | 'Done';
export type TaskPriority = 'Low' | 'Medium' | 'High';

export interface Task {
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

async function ensureDataDir() {
    try {
        await fs.access(DATA_DIR);
    } catch {
        await fs.mkdir(DATA_DIR, { recursive: true });
    }
}

// Helper to call Taskr MCP API
async function taskrCall(toolName: string, args: Record<string, any>): Promise<any> {
  const response = await fetch(TASKR_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-project-id': TASKR_PROJECT_ID,
      'x-user-api-key': TASKR_API_KEY,
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: args,
      },
    }),
  });
  
  const result = await response.json();
  if (result.error) {
    console.error('Taskr API error:', result.error);
    return null;
  }
  
  // Parse the nested JSON in content[0].text
  try {
    const text = result.result?.content?.[0]?.text;
    return text ? JSON.parse(text) : null;
  } catch {
    return result.result;
  }
}

export async function getTaskHistory(): Promise<TaskHistoryEntry[]> {
    try {
        const data = await fs.readFile(TASK_HISTORY_FILE, 'utf-8');
        const raw = JSON.parse(data);
        if (!Array.isArray(raw)) return [];
        
        return raw.map((entry: any) => ({
            timestamp: new Date(entry.timestamp).getTime(),
            action: entry.action || 'unknown',
            taskTitle: entry.taskTitle || entry.task_title || 'Untitled',
            details: typeof entry.details === 'string' ? entry.details : JSON.stringify(entry.details)
        }));
    } catch {
        return [];
    }
}

async function logTaskHistory(action: string, taskTitle: string, details: string) {
    console.log(`[DEBUG] Logging history: ${action} - ${taskTitle}`);
    await ensureDataDir();
    const history = await getTaskHistory();
    history.unshift({
        timestamp: Date.now(),
        action,
        taskTitle,
        details
    });
    // Keep last 100
    if (history.length > 100) history.pop();
    await fs.writeFile(TASK_HISTORY_FILE, JSON.stringify(history, null, 2));
}

// Map Taskr status to Jean-Claude Monitor status
function mapTaskrStatus(taskrStatus: string): TaskStatus {
  const s = taskrStatus?.toLowerCase() || 'open';
  if (s === 'open') return 'Backlog';
  if (s === 'wip' || s === 'in_progress') return 'In Progress';
  if (s === 'review') return 'Review';
  if (s === 'done' || s === 'completed') return 'Done';
  return 'Backlog';
}

export async function getTasks(): Promise<Task[]> {
  try {
    // Fetch all tasks from all task lists
    const result = await taskrCall('get_task_hierarchy', {
      direction: 'down',
      task_list_id: 'all',
      includeDescription: true,
      includeDetails: true,
      ruleContext: ''
    });
    
    // Structure: data.task_lists[].tasks[]
    if (!result?.data?.task_lists) {
      console.log('No task lists found in Taskr:', result);
      return [];
    }
    
    const allTasks: Task[] = [];
    
    for (const taskList of result.data.task_lists) {
      if (taskList.tasks) {
        for (const t of taskList.tasks) {
          allTasks.push({
            id: t.id,
            title: t.title,
            description: t.description || '',
            status: mapTaskrStatus(t.status),
            priority: 'Medium',
            owner: t.wip_agent_id || 'Jean-Claude',
            tags: [taskList.task_list_name], // Use task list name as tag
            createdAt: new Date(t.created_at).getTime(),
            updatedAt: new Date(t.updated_at).getTime(),
          });
        }
      }
    }
    
    // Sort by updatedAt desc
    return allTasks.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch (error) {
    console.error('Error fetching tasks from Taskr:', error);
    return [];
  }
}

async function ensureWorkspaceTasksDir() {
  try {
    await fs.access(WORKSPACE_TASKS_DIR);
  } catch {
    await fs.mkdir(WORKSPACE_TASKS_DIR, { recursive: true });
  }
}

export async function saveTasks(tasks: Task[]) {
  // Legacy function - kept for compatibility but now writes to workspace
  await ensureWorkspaceTasksDir();
  for (const task of tasks) {
    await saveWorkspaceTask(task);
  }
}

async function saveWorkspaceTask(task: Task) {
  await ensureWorkspaceTasksDir();
  const filename = `${task.id}.json`;
  const filePath = path.join(WORKSPACE_TASKS_DIR, filename);
  
  // Convert to workspace format
  const workspaceTask = {
    id: task.id,
    name: task.title,
    status: task.status,
    description: task.description,
    owner: task.owner,
    tags: task.tags,
    priority: task.priority,
    createdAt: new Date(task.createdAt).toISOString(),
    updatedAt: new Date(task.updatedAt || Date.now()).toISOString(),
  };
  
  await fs.writeFile(filePath, JSON.stringify(workspaceTask, null, 2));
}

export async function addTask(
  title: string, 
  status: TaskStatus = 'Backlog', 
  description: string = '', 
  owner: string = 'Jean-Claude', 
  tags: string[] = [],
  priority: TaskPriority = 'Medium'
) {
  const now = Date.now();
  // Generate slug-like ID from title
  const id = title.toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 50) || Math.random().toString(36).substring(7);
  
  const newTask: Task = {
    id,
    title,
    description,
    status,
    owner,
    tags,
    priority,
    createdAt: now,
    updatedAt: now,
  };
  
  await saveWorkspaceTask(newTask);
  await logTaskHistory('create', title, `Created in ${status}`);
  return newTask;
}

export async function updateTaskStatus(id: string, newStatus: TaskStatus) {
  try {
    const filePath = path.join(WORKSPACE_TASKS_DIR, `${id}.json`);
    const content = await fs.readFile(filePath, 'utf-8');
    const task = JSON.parse(content);
    
    const oldStatus = task.status;
    task.status = newStatus;
    task.updatedAt = new Date().toISOString();
    
    await fs.writeFile(filePath, JSON.stringify(task, null, 2));
    await logTaskHistory('move', task.name || task.title, `Moved from ${oldStatus} to ${newStatus}`);
  } catch (error) {
    console.error('Error updating task status:', error);
  }
}

export async function deleteTask(id: string) {
  try {
    const filePath = path.join(WORKSPACE_TASKS_DIR, `${id}.json`);
    const content = await fs.readFile(filePath, 'utf-8');
    const task = JSON.parse(content);
    
    await fs.unlink(filePath);
    await logTaskHistory('delete', task.name || task.title, 'Task deleted');
  } catch (error) {
    console.error('Error deleting task:', error);
  }
}

// --- Memory ---
const MEMORY_FILE = '/Users/davidberkowicz/.openclaw/workspace/MEMORY.md';

export async function getMemory() {
  try {
    return await fs.readFile(MEMORY_FILE, 'utf-8');
  } catch {
    return '# Memory not found';
  }
}

// --- Conversations (Sessions) ---
const SESSIONS_DIR = '/Users/davidberkowicz/.openclaw/agents/main/sessions';

export interface SessionSummary {
  filename: string;
  mtime: Date;
  size: number;
}

export async function getSessions(): Promise<SessionSummary[]> {
  try {
    try {
      await fs.access(SESSIONS_DIR);
    } catch {
      return [];
    }

    const files = await fs.readdir(SESSIONS_DIR);
    const sessionFiles = files.filter(f => f.endsWith('.jsonl') || f.endsWith('.json') || f.endsWith('.md') || f.endsWith('.txt'));
    
    const summaries = await Promise.all(sessionFiles.map(async (file) => {
      const stats = await fs.stat(path.join(SESSIONS_DIR, file));
      return {
        filename: file,
        mtime: stats.mtime,
        size: stats.size
      };
    }));

    // Sort by newest first
    return summaries.sort((a, b) => b.mtime.getTime() - a.mtime.getTime());
  } catch (error) {
    console.error("Error reading sessions:", error);
    return [];
  }
}

export async function getSessionContent(filename: string) {
  // Security check: prevent path traversal
  const safeFilename = path.basename(filename);
  const filePath = path.join(SESSIONS_DIR, safeFilename);
  try {
    return await fs.readFile(filePath, 'utf-8');
  } catch {
    return 'Error reading session file.';
  }
}

// --- Config Files (SOUL, DECISIONS, etc.) ---
const WORKSPACE_DIR = '/Users/davidberkowicz/.openclaw/workspace';
const CONFIG_FILES = ['SOUL.md', 'DECISIONS.md', 'TOOLS.md', 'USER.md'];

export interface ConfigFile {
  filename: string;
  path: string;
  mtime: Date;
}

export async function getConfigFiles(): Promise<ConfigFile[]> {
  try {
    const files = await Promise.all(CONFIG_FILES.map(async (filename) => {
      const filePath = path.join(WORKSPACE_DIR, filename);
      try {
        const stats = await fs.stat(filePath);
        return {
          filename,
          path: filePath,
          mtime: stats.mtime
        };
      } catch {
        return null;
      }
    }));
    return files.filter(f => f !== null) as ConfigFile[];
  } catch {
    return [];
  }
}

export async function getConfigContent(filename: string) {
  if (!CONFIG_FILES.includes(filename)) return 'Access denied';
  const filePath = path.join(WORKSPACE_DIR, filename);
  try {
    return await fs.readFile(filePath, 'utf-8');
  } catch {
    return 'Error reading config file.';
  }
}

// --- Journals (Daily Summaries) ---
const JOURNALS_DIR = '/Users/davidberkowicz/.openclaw/workspace/memory';

export interface JournalEntry {
  filename: string;
  date: string; // YYYY-MM-DD
  mtime: Date;
}

export async function getJournals(): Promise<JournalEntry[]> {
  try {
    try {
      await fs.access(JOURNALS_DIR);
    } catch {
      return [];
    }

    const files = await fs.readdir(JOURNALS_DIR);
    // Filter for YYYY-MM-DD.md
    const journalFiles = files.filter(f => /^\d{4}-\d{2}-\d{2}\.md$/.test(f));
    
    const summaries = await Promise.all(journalFiles.map(async (file) => {
      const stats = await fs.stat(path.join(JOURNALS_DIR, file));
      return {
        filename: file,
        date: file.replace('.md', ''),
        mtime: stats.mtime
      };
    }));

    // Sort by date descending (Newest first)
    return summaries.sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    console.error("Error reading journals:", error);
    return [];
  }
}

export async function getJournalContent(filename: string) {
  // Security check: prevent path traversal
  const safeFilename = path.basename(filename);
  const filePath = path.join(JOURNALS_DIR, safeFilename);
  try {
    return await fs.readFile(filePath, 'utf-8');
  } catch {
    return 'Error reading journal file.';
  }
}

// --- Logs ---
const LOGS_FILE = '/Users/davidberkowicz/.openclaw/logs/gateway.log';

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  source: string;
  message: string;
}

export async function getSystemLogs(): Promise<LogEntry[]> {
  try {
    const content = await fs.readFile(LOGS_FILE, 'utf-8');
    const lines = content.trim().split('\n').reverse().slice(0, 200); // Last 200 lines

    return lines.map((line, idx) => {
      // Regex to parse: 2026-02-01T19:17:24.816Z [telegram] message...
      const match = line.match(/^(\S+) \[([^\]]+)\] (.+)$/);
      if (match) {
        return {
          id: `log-${idx}`,
          timestamp: match[1],
          level: 'info', // Default to info, heuristic for error below
          source: match[2],
          message: match[3],
        };
      }
      return null;
    }).filter(Boolean) as LogEntry[];
  } catch {
    return [];
  }
}
