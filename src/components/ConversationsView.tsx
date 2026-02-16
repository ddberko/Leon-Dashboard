'use client';

import { useState, useRef, useEffect } from 'react';
import { JournalEntry } from '@/lib/data';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { FileTextIcon, CalendarIcon, Loader2, ArrowLeftIcon } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export function ConversationsView({ journals }: { journals: JournalEntry[] }) {
  const [selectedJournal, setSelectedJournal] = useState<string | null>(null);
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [mobileShowContent, setMobileShowContent] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setMounted(true); }, []);

  // Auto-select first journal
  useEffect(() => {
    if (journals.length > 0 && !selectedJournal) {
      handleSelect(journals[0].date);
    }
  }, [journals]);

  const handleSelect = async (date: string) => {
    if (date === selectedJournal && !mobileShowContent) {
      setMobileShowContent(true);
      return;
    }
    if (date === selectedJournal) return;
    setSelectedJournal(date);
    setMobileShowContent(true);
    setLoading(true);
    setContent('');
    
    try {
      const res = await fetch(`/api/journals/${date}`);
      if (!res.ok) throw new Error('Failed to load');
      const data = await res.json();
      setContent(data.content || '');
    } catch (err) {
      console.error(err);
      setContent('# Error\nFailed to load journal content.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string) => {
    const d = new Date(date);
    return new Intl.DateTimeFormat('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    }).format(d);
  };

  const getRelativeLabel = (date: string) => {
    if (!mounted) return null;
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (date === today) return 'Aujourd\'hui';
    if (date === yesterday) return 'Hier';
    return null;
  };

  return (
    <div className="flex h-full border border-zinc-800 rounded-lg overflow-hidden bg-zinc-900/50">
      {/* Sidebar List */}
      <div className={cn(
        "border-r border-zinc-800 flex flex-col bg-zinc-950/50 flex-shrink-0",
        "w-full sm:w-64",
        mobileShowContent && "hidden sm:flex"
      )}>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {journals.length === 0 && (
              <div className="text-center p-4 text-zinc-500 text-sm">
                Aucun journal trouvé.
              </div>
            )}
            {journals.map((journal) => {
               const relative = getRelativeLabel(journal.date);
               return (
                  <button
                    key={journal.filename}
                    onClick={() => handleSelect(journal.date)}
                    className={cn(
                      "w-full text-left px-3 py-3 rounded-md text-sm transition-colors flex flex-col gap-1 group",
                      selectedJournal === journal.date
                        ? "bg-emerald-950/30 text-emerald-400 border border-emerald-900/50"
                        : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
                    )}
                  >
                    <div className="flex items-center gap-2 font-medium">
                      <FileTextIcon className={cn("w-3.5 h-3.5 flex-shrink-0", selectedJournal === journal.date ? "text-emerald-500" : "text-zinc-600 group-hover:text-zinc-400")} />
                      <span className="truncate">{journal.date}</span>
                      {relative && (
                          <span className="ml-auto text-[10px] uppercase tracking-wider font-bold bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-300">
                              {relative}
                          </span>
                      )}
                    </div>
                  </button>
               );
            })}
          </div>
        </ScrollArea>
      </div>

      {/* Main Content (Markdown Viewer) */}
      <div className={cn(
        "flex-1 flex flex-col bg-zinc-950 relative",
        !mobileShowContent && "hidden sm:flex"
      )}>
        {selectedJournal ? (
          <>
            <div className="p-4 border-b border-zinc-800 bg-zinc-900/30 flex justify-between items-center sticky top-0 z-10 backdrop-blur-sm">
              <h3 className="font-medium text-zinc-200 flex items-center gap-2 capitalize">
                <button
                  className="sm:hidden p-1 -ml-1 mr-1 rounded hover:bg-zinc-800 text-zinc-400"
                  onClick={() => setMobileShowContent(false)}
                >
                  <ArrowLeftIcon className="w-4 h-4" />
                </button>
                <CalendarIcon className="w-4 h-4 text-emerald-500" />
                <span className="text-sm sm:text-base">{mounted ? formatDate(selectedJournal) : selectedJournal}</span>
              </h3>
            </div>
            <ScrollArea className="flex-1 p-4 sm:p-8" ref={scrollRef}>
              {loading ? (
                <div className="flex items-center justify-center h-full text-zinc-500 gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Chargement...
                </div>
              ) : (
                <div className="max-w-3xl mx-auto pb-20">
                    <article className="prose prose-invert prose-emerald max-w-none
                        prose-headings:font-semibold prose-h1:text-3xl prose-h2:text-xl prose-h2:mt-8 prose-h2:mb-4 prose-h2:border-b prose-h2:border-zinc-800 prose-h2:pb-2
                        prose-p:leading-7 prose-p:text-zinc-300
                        prose-li:text-zinc-300
                        prose-strong:text-white
                        prose-code:before:content-none prose-code:after:content-none
                        prose-code:text-emerald-300 prose-code:bg-emerald-950/50 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:font-semibold
                        prose-pre:bg-zinc-950 prose-pre:border prose-pre:border-zinc-800 prose-pre:p-6 prose-pre:rounded-xl
                        prose-pre:code:bg-transparent prose-pre:code:p-0 prose-pre:code:text-zinc-100
                    ">
                        <ReactMarkdown>{content}</ReactMarkdown>
                    </article>
                </div>
              )}
            </ScrollArea>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-zinc-500 flex-col gap-4">
            <FileTextIcon className="w-16 h-16 opacity-10" />
            <p>Sélectionnez une entrée du journal</p>
          </div>
        )}
      </div>
    </div>
  );
}
