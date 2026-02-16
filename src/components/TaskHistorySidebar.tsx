'use client';

import { useState, useEffect } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ActivityIcon, MoveIcon, PlusIcon, TrashIcon } from 'lucide-react';

interface TaskHistoryEntry {
  timestamp: number;
  action: string;
  taskTitle: string;
  details: string;
}

export function TaskHistorySidebar({ history }: { history: TaskHistoryEntry[] }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const getIcon = (action: string) => {
    switch (action) {
      case 'create': return <PlusIcon className="w-4 h-4 text-green-400" />;
      case 'move': return <MoveIcon className="w-4 h-4 text-blue-400" />;
      case 'delete': return <TrashIcon className="w-4 h-4 text-red-400" />;
      default: return <ActivityIcon className="w-4 h-4 text-zinc-400" />;
    }
  };

  return (
    <div className="h-full border border-zinc-800 rounded-lg bg-zinc-900/30 flex flex-col">
      <div className="p-4 border-b border-zinc-800">
         <h3 className="font-semibold text-sm text-zinc-300 flex items-center gap-2">
           <ActivityIcon className="w-4 h-4" />
           Activity Log
         </h3>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
           {history.map((entry, i) => (
             <div key={i} className="flex gap-3 text-sm">
                <div className="mt-0.5">{getIcon(entry.action)}</div>
                <div className="flex-1 space-y-1">
                   <p className="font-medium text-zinc-300">{entry.taskTitle}</p>
                   <p className="text-xs text-zinc-500">{entry.details}</p>
                   <p className="text-[10px] text-zinc-600">
                     {mounted ? new Date(entry.timestamp).toLocaleString() : ''}
                   </p>
                </div>
             </div>
           ))}
           {history.length === 0 && (
             <p className="text-zinc-500 text-center text-sm py-4">No activity yet</p>
           )}
        </div>
      </ScrollArea>
    </div>
  );
}
