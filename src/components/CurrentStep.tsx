'use client';

import { useData } from '@/contexts/DataContext';
import { cn } from '@/lib/utils';
import { TerminalIcon, PenLineIcon, MoonIcon, BotIcon, SearchIcon, GlobeIcon, FileCodeIcon, WrenchIcon, ZapIcon } from 'lucide-react';

function getStepDisplay(activity: ReturnType<typeof useData>['activity']) {
  if (!activity) return { icon: MoonIcon, label: 'Connexion...', emoji: '⏳', isActive: false };

  const { activeTasks, activeSubAgents, globalStatus } = activity;

  if (globalStatus === 'idle' && activeTasks.length === 0) {
    return { icon: MoonIcon, label: 'En veille', emoji: '💤', isActive: false };
  }

  // Find the most relevant active task
  const mainTask = activeTasks[0];
  const lastActivity = mainTask?.lastActivity || '';

  // Determine icon and label from last activity
  if (lastActivity.includes('🔧')) {
    const toolPart = lastActivity.replace('🔧 ', '');
    const toolName = toolPart.split(':')[0].trim().toLowerCase();

    if (['exec', 'shell', 'terminal'].some(t => toolName.includes(t))) {
      const cmd = toolPart.split(':').slice(1).join(':').trim();
      return { icon: TerminalIcon, label: cmd ? `Exécution de \`${cmd.slice(0, 80)}\`` : 'Exécution en cours...', emoji: '🔧', isActive: true };
    }
    if (['read', 'write', 'edit'].some(t => toolName.includes(t))) {
      const file = toolPart.split(':').slice(1).join(':').trim();
      return { icon: FileCodeIcon, label: file ? `Édition de ${file}` : 'Édition de fichier...', emoji: '✍️', isActive: true };
    }
    if (['web_search', 'search'].some(t => toolName.includes(t))) {
      const query = toolPart.split(':').slice(1).join(':').trim();
      return { icon: SearchIcon, label: query ? `Recherche: "${query}"` : 'Recherche web...', emoji: '🔍', isActive: true };
    }
    if (['web_fetch', 'browser'].some(t => toolName.includes(t))) {
      const url = toolPart.split(':').slice(1).join(':').trim();
      return { icon: GlobeIcon, label: url ? `Lecture de ${url}` : 'Navigation web...', emoji: '🌐', isActive: true };
    }

    return { icon: WrenchIcon, label: toolPart.slice(0, 100), emoji: '🔧', isActive: true };
  }

  if (globalStatus === 'thinking') {
    return { icon: ZapIcon, label: 'Réflexion en cours...', emoji: '🤔', isActive: true };
  }

  if (globalStatus === 'responding') {
    return { icon: PenLineIcon, label: 'Rédaction en cours...', emoji: '✍️', isActive: true };
  }

  if (mainTask) {
    return { icon: ZapIcon, label: mainTask.title.slice(0, 100), emoji: '⚡', isActive: true };
  }

  return { icon: MoonIcon, label: 'En veille', emoji: '💤', isActive: false };
}

export function CurrentStep() {
  const { activity } = useData();
  const step = getStepDisplay(activity);
  const Icon = step.icon;
  const activeSubAgents = activity?.activeSubAgents || [];

  return (
    <div className={cn(
      "relative rounded-xl sm:rounded-2xl border p-3 sm:p-4 lg:p-5 transition-all duration-500 overflow-hidden",
      step.isActive
        ? "bg-emerald-950/20 border-emerald-500/20"
        : "bg-zinc-900/40 border-zinc-800/50"
    )}>
      {step.isActive && (
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/0 via-emerald-500/20 to-emerald-500/0 animate-pulse" />
        </div>
      )}

      <div className="relative flex items-center gap-2.5 sm:gap-4">
        <div className={cn(
          "flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl shrink-0",
          step.isActive ? "bg-emerald-500/10" : "bg-zinc-800/50"
        )}>
          <Icon className={cn(
            "w-4 h-4 sm:w-5 sm:h-5",
            step.isActive ? "text-emerald-400" : "text-zinc-500"
          )} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-base sm:text-lg">{step.emoji}</span>
            <p className={cn(
              "text-xs sm:text-sm lg:text-base font-medium truncate",
              step.isActive ? "text-zinc-100" : "text-zinc-500"
            )}>
              {step.label}
            </p>
            {step.isActive && (
              <span className="relative flex h-1.5 w-1.5 sm:h-2 sm:w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 sm:h-2 sm:w-2 bg-emerald-500" />
              </span>
            )}
          </div>

          {activeSubAgents.length > 0 && (
            <div className="flex items-center gap-1.5 mt-1">
              <BotIcon className="w-3 h-3 text-indigo-400 shrink-0" />
              <span className="text-[10px] sm:text-xs text-indigo-400/80 truncate">
                {activeSubAgents.length} sous-agent{activeSubAgents.length > 1 ? 's' : ''}
                <span className="hidden sm:inline">
                  {activeSubAgents[0]?.lastActivity && (
                    <span className="text-zinc-500 ml-1">— {activeSubAgents[0].lastActivity.slice(0, 60)}</span>
                  )}
                </span>
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
