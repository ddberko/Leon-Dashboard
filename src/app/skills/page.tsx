'use client';

import { Navbar } from '@/components/layout/Navbar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  WrenchIcon, 
  CheckCircle2Icon, 
  XCircleIcon, 
  KeyIcon, 
  FolderIcon,
  GlobeIcon,
  SettingsIcon,
  XIcon,
  ChevronLeftIcon,
  SearchIcon
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface SkillInfo {
  name: string;
  enabled: boolean;
  hasApiKey: boolean;
  hasEnv: boolean;
  envKeys: string[];
  config: Record<string, unknown>;
  description?: string;
  location?: string;
}

interface SkillDetail {
  name: string;
  location: string;
  description: string;
  skillMd: string;
  config: Record<string, unknown>;
  enabled: boolean;
  hasApiKey: boolean;
}

const locationMeta = {
  workspace: { icon: FolderIcon, label: 'Workspace', color: 'text-purple-400 bg-purple-500/10' },
  global: { icon: GlobeIcon, label: 'Global', color: 'text-blue-400 bg-blue-500/10' },
  'config-only': { icon: SettingsIcon, label: 'Config', color: 'text-zinc-500 bg-zinc-800' },
};

function SkillCard({ skill, onClick, isSelected }: { skill: SkillInfo; onClick: () => void; isSelected: boolean }) {
  const loc = locationMeta[skill.location as keyof typeof locationMeta];
  const LocIcon = loc?.icon || SettingsIcon;

  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full rounded-xl border transition-all duration-200 text-left active:scale-[0.98]",
        skill.enabled 
          ? "bg-zinc-900/50 border-zinc-800 hover:border-zinc-700" 
          : "bg-zinc-950/50 border-zinc-900 opacity-60",
        isSelected && "ring-2 ring-emerald-500/50 border-emerald-500/50"
      )}
    >
      <div className="p-3 sm:p-4">
        <div className="flex items-center gap-3">
          {/* Icon */}
          <div className={cn(
            "p-1.5 sm:p-2 rounded-lg shrink-0",
            skill.enabled ? "bg-emerald-500/10" : "bg-zinc-800/50"
          )}>
            <WrenchIcon className={cn(
              "w-4 h-4 sm:w-5 sm:h-5",
              skill.enabled ? "text-emerald-400" : "text-zinc-600"
            )} />
          </div>

          {/* Name + description */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className={cn(
                "font-semibold text-sm sm:text-base truncate",
                skill.enabled ? "text-zinc-100" : "text-zinc-500"
              )}>
                {skill.name}
              </h3>
              {loc && (
                <span className={cn(
                  "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] sm:text-xs shrink-0",
                  loc.color
                )}>
                  <LocIcon className="w-3 h-3" />
                  <span className="hidden sm:inline">{loc.label}</span>
                </span>
              )}
            </div>
            {skill.description && (
              <p className="text-xs sm:text-sm text-zinc-500 mt-0.5 line-clamp-1 sm:line-clamp-2">
                {skill.description}
              </p>
            )}
          </div>
          
          {/* Status icons */}
          <div className="flex items-center gap-1.5 shrink-0">
            {skill.hasApiKey && (
              <KeyIcon className="w-3.5 h-3.5 text-amber-400" />
            )}
            {skill.enabled ? (
              <CheckCircle2Icon className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500" />
            ) : (
              <XCircleIcon className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-600" />
            )}
          </div>
        </div>
      </div>
    </button>
  );
}

function SkillDetailPanel({ skill, onClose }: { skill: SkillDetail; onClose: () => void }) {
  const loc = locationMeta[skill.location as keyof typeof locationMeta];
  const LocIcon = loc?.icon || SettingsIcon;
  const hasConfig = Object.keys(skill.config).length > 0;

  return (
    <div className="h-full flex flex-col bg-zinc-900/50 lg:border-l border-zinc-800">
      {/* Header — compact on mobile */}
      <div className="p-3 sm:p-4 border-b border-zinc-800 flex items-center gap-3 shrink-0">
        <button 
          onClick={onClose}
          className="lg:hidden p-2 -ml-1 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition-colors active:scale-95"
        >
          <ChevronLeftIcon className="w-5 h-5" />
        </button>
        <div className={cn(
          "p-1.5 sm:p-2 rounded-lg shrink-0",
          skill.enabled ? "bg-emerald-500/10" : "bg-zinc-800/50"
        )}>
          <WrenchIcon className={cn(
            "w-4 h-4 sm:w-5 sm:h-5",
            skill.enabled ? "text-emerald-400" : "text-zinc-600"
          )} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-base sm:text-lg text-zinc-100 truncate">{skill.name}</h3>
          {loc && (
            <div className={cn("inline-flex items-center gap-1 text-xs mt-0.5", loc.color)}>
              <LocIcon className="w-3 h-3" />
              {loc.label}
            </div>
          )}
        </div>
        <button 
          onClick={onClose}
          className="hidden lg:flex p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition-colors"
        >
          <XIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Status badges — horizontal scroll on mobile */}
      <div className="px-3 sm:px-4 py-2.5 border-b border-zinc-800 flex items-center gap-2 overflow-x-auto shrink-0 no-scrollbar">
        {skill.enabled ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs sm:text-sm bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 whitespace-nowrap">
            <CheckCircle2Icon className="w-3.5 h-3.5" />
            Actif
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs sm:text-sm bg-zinc-800 text-zinc-500 border border-zinc-700 whitespace-nowrap">
            <XCircleIcon className="w-3.5 h-3.5" />
            Désactivé
          </span>
        )}
        {skill.hasApiKey && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs sm:text-sm bg-amber-500/10 text-amber-400 border border-amber-500/20 whitespace-nowrap">
            <KeyIcon className="w-3.5 h-3.5" />
            API Key
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden">
        <div className="p-3 sm:p-4 space-y-4 sm:space-y-6 min-w-0">
          {/* Config section */}
          {hasConfig && (
            <div>
              <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Configuration</h4>
              <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-3 overflow-x-auto">
                <pre className="text-xs sm:text-sm text-zinc-300 font-mono whitespace-pre-wrap break-all">
                  {JSON.stringify(skill.config, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {/* SKILL.md content — mobile-optimized prose */}
          {skill.skillMd && (
            <div className="min-w-0">
              <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Documentation</h4>
              <div className="bg-zinc-950/50 rounded-lg border border-zinc-800 p-3 sm:p-5 overflow-x-auto break-words
                prose prose-invert prose-zinc prose-sm max-w-none
                [&>*]:max-w-full
                prose-headings:text-zinc-200 prose-headings:font-semibold
                prose-h1:text-lg sm:prose-h1:text-xl prose-h1:border-b prose-h1:border-zinc-800 prose-h1:pb-2
                prose-h2:text-base sm:prose-h2:text-lg prose-h2:mt-4 sm:prose-h2:mt-6
                prose-h3:text-sm sm:prose-h3:text-base
                prose-p:text-zinc-400 prose-p:text-xs sm:prose-p:text-sm prose-p:leading-relaxed prose-p:break-words
                prose-strong:text-zinc-200
                prose-code:text-emerald-300 prose-code:bg-emerald-950/50 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-[11px] sm:prose-code:text-xs prose-code:break-all
                prose-code:before:content-none prose-code:after:content-none
                [&_pre]:bg-zinc-900 [&_pre]:border [&_pre]:border-zinc-800 [&_pre]:rounded-lg [&_pre]:p-2 sm:[&_pre]:p-3 [&_pre]:overflow-x-auto [&_pre]:max-w-full [&_pre]:text-[11px] sm:[&_pre]:text-xs
                [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:break-normal [&_pre_code]:whitespace-pre [&_pre_code]:text-[11px] sm:[&_pre_code]:text-xs
                prose-ul:text-zinc-400 prose-ul:text-xs sm:prose-ul:text-sm prose-li:text-zinc-400 prose-li:marker:text-zinc-600
                prose-ol:text-zinc-400 prose-ol:text-xs sm:prose-ol:text-sm
                prose-a:text-emerald-400 prose-a:no-underline hover:prose-a:underline prose-a:break-all
                [&_table]:block [&_table]:overflow-x-auto [&_table]:text-xs sm:[&_table]:text-sm [&_table]:max-w-full
                [&_thead]:bg-zinc-900/80
                [&_th]:text-zinc-300 [&_th]:font-semibold [&_th]:px-2 sm:[&_th]:px-3 [&_th]:py-1.5 [&_th]:text-left [&_th]:border-b [&_th]:border-zinc-700 [&_th]:whitespace-nowrap
                [&_td]:text-zinc-400 [&_td]:px-2 sm:[&_td]:px-3 [&_td]:py-1.5 [&_td]:border-b [&_td]:border-zinc-800 [&_td]:whitespace-nowrap
                [&_tr]:hover:bg-zinc-900/30
                prose-img:rounded-lg prose-img:max-w-full prose-img:h-auto
              ">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{skill.skillMd}</ReactMarkdown>
              </div>
            </div>
          )}

          {!skill.skillMd && !hasConfig && (
            <div className="text-center py-8 text-zinc-500 text-sm">
              Aucune documentation disponible pour cette skill.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SkillsPage() {
  const [skills, setSkills] = useState<SkillInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'enabled' | 'disabled'>('all');
  const [search, setSearch] = useState('');
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [skillDetail, setSkillDetail] = useState<SkillDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    fetch('/api/skills')
      .then(res => res.json())
      .then(data => {
        setSkills(data.skills || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedSkill) {
      setLoadingDetail(true);
      fetch(`/api/skills/${selectedSkill}`)
        .then(res => res.json())
        .then(data => {
          setSkillDetail(data);
          setLoadingDetail(false);
        })
        .catch(() => setLoadingDetail(false));
    }
  }, [selectedSkill]);

  const filteredSkills = skills.filter(skill => {
    if (filter === 'enabled' && !skill.enabled) return false;
    if (filter === 'disabled' && skill.enabled) return false;
    if (search) {
      const q = search.toLowerCase();
      return skill.name.toLowerCase().includes(q) || 
             (skill.description || '').toLowerCase().includes(q);
    }
    return true;
  });

  const enabledCount = skills.filter(s => s.enabled).length;
  const disabledCount = skills.filter(s => !s.enabled).length;

  return (
    <div className="h-screen bg-zinc-950 text-zinc-100 flex flex-col overflow-hidden">
      <Navbar />
      <main className="flex-1 max-w-[1800px] mx-auto w-full h-[calc(100vh-65px)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-3 sm:p-6 pb-0 space-y-3">
          {/* Title + filter row */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 sm:p-2 bg-emerald-500/10 rounded-lg">
                <WrenchIcon className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" />
              </div>
              <div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-tight">Skills</h2>
                <p className="text-xs sm:text-sm text-zinc-500">
                  {enabledCount} actifs · {disabledCount} désactivés
                </p>
              </div>
            </div>
            
            {/* Filter pills */}
            <div className="flex items-center gap-1 bg-zinc-900/50 rounded-lg p-0.5 sm:p-1 border border-zinc-800">
              {(['all', 'enabled', 'disabled'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn(
                    "px-2 sm:px-3 py-1 sm:py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors",
                    filter === f
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "text-zinc-500 hover:text-zinc-300"
                  )}
                >
                  {f === 'all' ? 'Tous' : f === 'enabled' ? 'Actifs' : 'Off'}
                </button>
              ))}
            </div>
          </div>

          {/* Search bar */}
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Rechercher un skill..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-zinc-900/50 border border-zinc-800 rounded-lg text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500/50"
            />
          </div>
        </div>
        
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
          </div>
        ) : (
          <div className="flex-1 flex min-h-0 overflow-hidden">
            {/* Skills list — full width on mobile, sidebar on desktop */}
            <div className={cn(
              "flex-1 lg:flex-none lg:w-[400px] xl:w-[450px] p-3 sm:p-6 pt-3 overflow-hidden",
              selectedSkill && "hidden lg:block"
            )}>
              <ScrollArea className="h-full">
                <div className="space-y-2 sm:space-y-3 pr-1">
                  {filteredSkills.map((skill) => (
                    <SkillCard 
                      key={skill.name} 
                      skill={skill} 
                      onClick={() => setSelectedSkill(skill.name)}
                      isSelected={selectedSkill === skill.name}
                    />
                  ))}
                </div>
                {filteredSkills.length === 0 && (
                  <div className="text-center py-12 text-zinc-500 text-sm">
                    {search ? `Aucun skill pour "${search}"` : 'Aucun skill trouvé'}
                  </div>
                )}
              </ScrollArea>
            </div>

            {/* Detail panel — full screen on mobile */}
            {selectedSkill && (
              <div className="flex-1 min-h-0">
                {loadingDetail ? (
                  <div className="h-full flex items-center justify-center bg-zinc-900/50 lg:border-l border-zinc-800">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
                  </div>
                ) : skillDetail ? (
                  <SkillDetailPanel 
                    skill={skillDetail} 
                    onClose={() => {
                      setSelectedSkill(null);
                      setSkillDetail(null);
                    }} 
                  />
                ) : (
                  <div className="h-full flex items-center justify-center bg-zinc-900/50 lg:border-l border-zinc-800 text-zinc-500 text-sm">
                    Erreur de chargement
                  </div>
                )}
              </div>
            )}

            {/* Empty state desktop */}
            {!selectedSkill && (
              <div className="hidden lg:flex flex-1 items-center justify-center bg-zinc-900/30 border-l border-zinc-800 text-zinc-600">
                <div className="text-center">
                  <WrenchIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Sélectionnez un skill pour voir les détails</p>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Utility style for hiding scrollbar on mobile badges */}
      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
