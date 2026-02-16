'use client';

import { useState, useEffect, useRef } from 'react';
import { Task, TaskStatus, TaskPriority, TaskHistoryEntry, addTask, updateTaskStatus, deleteTask, getTaskHistory } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PlusIcon, ArrowLeftIcon, ArrowRightIcon, Trash2Icon, CircleIcon, CircleDotIcon, CheckCircle2Icon, ClockIcon, XIcon, ActivityIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TaskHistorySidebar } from './TaskHistorySidebar';

import { TaskActivityBar } from './TaskActivityBar';

const COLUMNS: { id: TaskStatus; label: string; icon: any }[] = [
  { id: 'Recurring', label: 'Recurring', icon: ClockIcon },
  { id: 'Backlog', label: 'Backlog', icon: CircleIcon },
  { id: 'In Progress', label: 'In Progress', icon: CircleDotIcon },
  { id: 'Review', label: 'Review', icon: CircleIcon },
  { id: 'Done', label: 'Done', icon: CheckCircle2Icon },
];

const PRIORITY_CONFIG: Record<TaskPriority, { color: string; dot: string }> = {
  Low: { color: 'text-blue-400', dot: 'bg-blue-400' },
  Medium: { color: 'text-yellow-400', dot: 'bg-yellow-400' },
  High: { color: 'text-red-400', dot: 'bg-red-400' },
};

// --- New Task Modal ---
function NewTaskModal({ open, onClose, onSubmit }: {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { title: string; description: string; status: TaskStatus; priority: TaskPriority; owner: string; tags: string[] }) => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('Backlog');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [owner, setOwner] = useState('David');
  const [tagsInput, setTagsInput] = useState('');
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTitle(''); setDescription(''); setStatus('Backlog'); setPriority('Medium'); setOwner('David'); setTagsInput('');
      setTimeout(() => titleRef.current?.focus(), 50);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const tags = tagsInput.split(',').map(t => t.trim()).filter(Boolean);
    onSubmit({ title, description, status, priority, owner, tags });
  };

  const inputClass = "w-full bg-[#141414] border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 transition-all";
  const labelClass = "text-xs font-medium text-zinc-500 mb-1.5 block";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      {/* Panel */}
      <div className="relative w-full max-w-lg mx-4 bg-[#111111] border border-zinc-800 rounded-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2 className="text-base font-semibold text-zinc-100">New Task</h2>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-zinc-500 hover:text-zinc-300" onClick={onClose}>
            <XIcon className="w-4 h-4" />
          </Button>
        </div>
        <form onSubmit={handleSubmit} className="px-6 pb-6 space-y-4">
          {/* Title */}
          <div>
            <label className={labelClass}>Title *</label>
            <input ref={titleRef} type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="What needs to be done?" className={inputClass} />
          </div>
          {/* Description */}
          <div>
            <label className={labelClass}>Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional details..." rows={2} className={cn(inputClass, "resize-none")} />
          </div>
          {/* Row: Status + Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Status</label>
              <select value={status} onChange={e => setStatus(e.target.value as TaskStatus)} className={inputClass}>
                {COLUMNS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Priority</label>
              <select value={priority} onChange={e => setPriority(e.target.value as TaskPriority)} className={inputClass}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>
          {/* Row: Owner + Tags */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Owner</label>
              <input type="text" value={owner} onChange={e => setOwner(e.target.value)} placeholder="Name" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Tags (comma-separated)</label>
              <input type="text" value={tagsInput} onChange={e => setTagsInput(e.target.value)} placeholder="ui, bug, ..." className={inputClass} />
            </div>
          </div>
          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" className="text-zinc-400 hover:text-zinc-200" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5">Create</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --- Main Board ---
export function TaskBoard({ initialTasks, initialHistory = [] }: { initialTasks: Task[], initialHistory?: TaskHistoryEntry[] }) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [history, setHistory] = useState<TaskHistoryEntry[]>(initialHistory);
  const [modalOpen, setModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showHistory, setShowHistory] = useState(true);

  useEffect(() => { setMounted(true); }, []);

  const refreshData = async () => {
    try {
      const [tasksRes] = await Promise.all([
        fetch('/api/tasks'),
      ]);
      
      if (tasksRes.ok) {
        const newTasks = await tasksRes.json();
        setTasks(newTasks);
      }
      
      const h = await getTaskHistory();
      setHistory(h);
    } catch (e) {
      console.error("Failed to refresh tasks:", e);
    }
  };

  const refreshHistory = async () => {
    const h = await getTaskHistory();
    setHistory(h);
  };

  const handleAddTask = async (data: { title: string; description: string; status: TaskStatus; priority: TaskPriority; owner: string; tags: string[] }) => {
    const tempId = Math.random().toString();
    const tempTask: Task = {
      id: tempId,
      title: data.title,
      description: data.description,
      status: data.status,
      priority: data.priority,
      owner: data.owner,
      tags: data.tags,
      createdAt: Date.now(),
    };

    setTasks(prev => [...prev, tempTask]);
    setModalOpen(false);

    try {
      const actualTask = await addTask(data.title, data.status, data.description, data.owner, data.tags, data.priority);
      setTasks(prev => prev.map(t => (t.id === tempId ? actualTask : t)));
      refreshHistory();
    } catch (e) {
      console.error(e);
      setTasks(prev => prev.filter(t => t.id !== tempId));
    }
  };

  const moveTask = async (task: Task, direction: 'left' | 'right') => {
    const colIds = COLUMNS.map(c => c.id);
    const currentIndex = colIds.indexOf(task.status);
    const newIndex = direction === 'left' ? currentIndex - 1 : currentIndex + 1;

    if (newIndex < 0 || newIndex >= colIds.length) return;

    const newStatus = colIds[newIndex];

    setTasks(prev =>
      prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
    );

    try {
      await updateTaskStatus(task.id, newStatus);
      refreshHistory();
    } catch {
      setTasks(prev =>
        prev.map(t => t.id === task.id ? { ...t, status: task.status } : t)
      );
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this task?')) return;
    const originalTasks = [...tasks];
    setTasks(prev => prev.filter(t => t.id !== id));
    try {
      await deleteTask(id);
      refreshHistory();
    } catch {
      setTasks(originalTasks);
    }
  };

  return (
    <div className="h-full flex flex-col gap-6">
      {/* Modal */}
      <NewTaskModal open={modalOpen} onClose={() => setModalOpen(false)} onSubmit={handleAddTask} />

      {/* Action Bar */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              onClick={() => setModalOpen(true)}
              className="rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-6 shadow-lg shadow-emerald-900/20 transition-all active:scale-95"
            >
              <PlusIcon className="w-4 h-4 mr-2" />
              New task
            </Button>
            <div className="h-6 w-px bg-zinc-800" />
            <div className="flex gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-zinc-800/50 text-zinc-400 hover:text-zinc-200 cursor-pointer transition-colors border border-transparent hover:border-zinc-700">David</span>
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-zinc-800/50 text-zinc-400 hover:text-zinc-200 cursor-pointer transition-colors border border-transparent hover:border-zinc-700">System</span>
            </div>
          </div>

          <Button 
            variant="ghost" 
            size="sm" 
            className={cn("text-xs gap-2", showHistory ? "text-emerald-400" : "text-zinc-500")}
            onClick={() => setShowHistory(!showHistory)}
          >
            <ActivityIcon className="w-4 h-4" />
            {showHistory ? "Hide History" : "Show History"}
          </Button>
        </div>

        {/* New Activity Bar */}
        <TaskActivityBar history={history} />
      </div>

      <div className="flex-1 flex gap-6 overflow-hidden">
        {/* Kanban Board */}
        <div className="flex-1 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
          <div className="flex gap-6 min-w-max h-full px-1">
            {COLUMNS.map((column) => {
              const columnTasks = tasks.filter(t => t.status === column.id);
              const Icon = column.icon;

              return (
                <div key={column.id} className="w-[300px] flex flex-col gap-4">
                  {/* Column Header */}
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <Icon className={cn("w-4 h-4", column.id === 'Done' ? "text-emerald-500" : "text-zinc-600")} />
                      <h3 className="text-sm font-medium text-zinc-400">{column.label}</h3>
                      <span className="ml-1 px-1.5 py-0.5 rounded-md bg-zinc-900 text-[10px] font-bold text-zinc-600 border border-zinc-800">
                        {columnTasks.length}
                      </span>
                    </div>
                  </div>

                  {/* Task List */}
                  <div className="flex-1 flex flex-col gap-3 overflow-y-auto pr-2 pb-20">
                    {columnTasks.map((task) => {
                      const priorityCfg = PRIORITY_CONFIG[task.priority || 'Medium'];

                      return (
                        <div
                          key={task.id}
                          className="group relative bg-[#1A1A1A] hover:bg-[#202020] border border-zinc-800/50 hover:border-zinc-700 p-4 rounded-xl shadow-sm transition-all duration-200 cursor-default"
                        >
                          {/* Priority indicator line */}
                          <div className={cn("absolute top-0 left-4 right-4 h-[2px] rounded-b", priorityCfg.dot, "opacity-60")} />

                          <div className="flex justify-between items-start gap-3">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-zinc-200 leading-relaxed font-semibold">{task.title}</p>
                              {task.description && (
                                <p className="mt-1 text-xs text-zinc-500 leading-relaxed line-clamp-2">{task.description}</p>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity -mr-2 -mt-2 hover:text-red-400 hover:bg-red-950/20 shrink-0"
                              onClick={() => handleDelete(task.id)}
                            >
                              <Trash2Icon className="w-3 h-3" />
                            </Button>
                          </div>

                          {/* Tags + Owner row */}
                          {((task.tags && task.tags.length > 0) || task.owner) && (
                            <div className="mt-3 flex items-center gap-1.5 flex-wrap">
                              {task.tags?.map(tag => (
                                <Badge key={tag} variant="secondary" className="px-1.5 py-0 text-[10px] font-medium bg-zinc-800 text-zinc-400 border-zinc-700/50 rounded-md">
                                  {tag}
                                </Badge>
                              ))}
                              {task.owner && (
                                <span className="ml-auto shrink-0 inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-900/40 text-[10px] font-bold text-emerald-400 border border-emerald-800/30" title={task.owner}>
                                  {task.owner.charAt(0).toUpperCase()}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Actions footer (on hover) */}
                          <div className="mt-4 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity pt-2 border-t border-zinc-800/30">
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-[10px] text-zinc-500 hover:text-zinc-300 bg-zinc-900/50 hover:bg-zinc-800"
                                disabled={column.id === COLUMNS[0].id}
                                onClick={() => moveTask(task, 'left')}
                              >
                                <ArrowLeftIcon className="w-3 h-3 mr-1" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-[10px] text-zinc-500 hover:text-zinc-300 bg-zinc-900/50 hover:bg-zinc-800"
                                disabled={column.id === COLUMNS[COLUMNS.length - 1].id}
                                onClick={() => moveTask(task, 'right')}
                              >
                                <ArrowRightIcon className="w-3 h-3 ml-1" />
                              </Button>
                            </div>
                            <span className="text-[10px] text-zinc-700 font-mono">
                              {mounted ? new Date(task.createdAt).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' }) : ''}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar */}
        {showHistory && (
          <div className="w-[300px] shrink-0 animate-in slide-in-from-right duration-300">
            <TaskHistorySidebar history={history} />
          </div>
        )}
      </div>
    </div>
  );
}
