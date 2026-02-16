'use client';

import { Task, TaskStatus } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle2Icon, 
  CircleIcon, 
  CircleDotIcon, 
  ClockIcon,
  ChevronRightIcon
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';

const STATUS_ICONS: Record<TaskStatus, any> = {
  'Recurring': ClockIcon,
  'Backlog': CircleIcon,
  'In Progress': CircleDotIcon,
  'Review': CircleIcon,
  'Done': CheckCircle2Icon,
};

export function TaskBoardMini({ 
  tasks, 
  onSelect,
  onTaskUpdate
}: { 
  tasks: Task[], 
  onSelect?: () => void,
  onTaskUpdate?: () => void 
}) {
  const activeTasks = tasks.filter(t => t.status !== 'Done');
  const doneTasks = tasks.filter(t => t.status === 'Done');
  const progress = tasks.length > 0 ? (doneTasks.length / tasks.length) * 100 : 0;

  const cycleStatus = async (task: Task) => {
    const statuses: TaskStatus[] = ['Backlog', 'In Progress', 'Review', 'Done'];
    const currentIndex = statuses.indexOf(task.status);
    if (currentIndex === -1) return; // e.g. 'Recurring'
    
    const nextStatus = statuses[(currentIndex + 1) % statuses.length];
    
    try {
      await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      if (onTaskUpdate) onTaskUpdate();
    } catch (error) {
      console.error('Failed to update task status:', error);
    }
  };

  return (
    <div className="flex flex-col h-full group/mini">
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            Tasks
            <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
              {doneTasks.length}/{tasks.length}
            </Badge>
          </h3>
          <p className="text-[10px] text-zinc-500 mt-0.5">Global completion</p>
        </div>
        <button 
          onClick={onSelect}
          className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          <ChevronRightIcon className="w-4 h-4" />
        </button>
      </div>

      <div className="mb-4">
        <Progress value={progress} className="h-1 bg-zinc-800" />
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto pr-1 custom-scrollbar">
        {activeTasks.slice(0, 5).map(task => {
          const Icon = STATUS_ICONS[task.status];
          return (
            <div key={task.id} className="flex items-center gap-3 p-2 rounded-lg bg-zinc-900/50 border border-zinc-800/50 hover:border-zinc-700 transition-colors group/item">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  cycleStatus(task);
                }}
                className="hover:scale-110 transition-transform active:scale-90"
                title="Cycle status"
              >
                <Icon className={cn(
                  "w-3.5 h-3.5 shrink-0",
                  task.status === 'In Progress' ? "text-yellow-500" : 
                  task.status === 'Review' ? "text-blue-400" :
                  "text-zinc-600"
                )} />
              </button>
              <span className="text-xs text-zinc-300 truncate flex-1">{task.title}</span>
              {task.priority === 'High' && (
                <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
              )}
            </div>
          );
        })}
        {activeTasks.length > 5 && (
          <p className="text-[10px] text-center text-zinc-600 pt-1">
            + {activeTasks.length - 5} more tasks
          </p>
        )}
        {activeTasks.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-zinc-600 space-y-1 py-4">
            <CheckCircle2Icon className="w-6 h-6 opacity-20" />
            <p className="text-xs">All caught up!</p>
          </div>
        )}
      </div>
    </div>
  );
}
