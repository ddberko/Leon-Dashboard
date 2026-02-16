'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Loader2Icon, AlertCircleIcon } from 'lucide-react';
import { useData } from '@/contexts/DataContext';

export function ActivityIndicator() {
  const { activity } = useData();
  const [isHovered, setIsHovered] = useState(false);

  const isWorking = activity?.isWorking || false;
  const activeSubagents = activity?.activeSubagents || 0;
  const currentTask = activity?.currentTask || null;
  const gatewayStatus = activity?.gatewayStatus || 'inactive';

  const getStatusColor = () => {
    if (gatewayStatus === 'unreachable') return 'bg-red-500';
    if (isWorking) return 'bg-emerald-500';
    return 'bg-zinc-500';
  };

  const getStatusText = () => {
    if (gatewayStatus === 'unreachable') return 'Déconnecté';
    if (isWorking) {
      if (activeSubagents > 0) {
        return `${activeSubagents} tâche${activeSubagents > 1 ? 's' : ''} en cours`;
      }
      return 'En cours...';
    }
    return 'En veille';
  };

  return (
    <div 
      className="relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={cn(
        "flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all cursor-default",
        gatewayStatus === 'unreachable' 
          ? "bg-red-500/10 border-red-500/30 text-red-400"
          : isWorking 
            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
            : "bg-zinc-900/50 border-zinc-800 text-zinc-500"
      )}>
        {/* Status indicator */}
        <div className="relative flex items-center justify-center">
          {isWorking ? (
            <Loader2Icon className="w-4 h-4 animate-spin" />
          ) : gatewayStatus === 'unreachable' ? (
            <AlertCircleIcon className="w-4 h-4" />
          ) : (
            <>
              <div className={cn(
                "w-2 h-2 rounded-full",
                getStatusColor()
              )} />
              {gatewayStatus === 'active' && (
                <div className={cn(
                  "absolute w-2 h-2 rounded-full animate-ping",
                  getStatusColor(),
                  "opacity-75"
                )} />
              )}
            </>
          )}
        </div>
        
        <span className="text-xs font-medium whitespace-nowrap">
          {getStatusText()}
        </span>
      </div>

      {/* Tooltip with details */}
      {isHovered && currentTask && (
        <div className="absolute top-full right-0 mt-2 p-3 bg-zinc-900 border border-zinc-800 rounded-lg shadow-xl z-50 min-w-[200px] max-w-[300px]">
          <p className="text-xs text-zinc-400 mb-1">Tâche en cours :</p>
          <p className="text-sm text-zinc-200 line-clamp-3">{currentTask}</p>
        </div>
      )}
    </div>
  );
}
