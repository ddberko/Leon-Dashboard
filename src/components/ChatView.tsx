'use client';

import { useState, useEffect, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  UserIcon, 
  BotIcon, 
  TerminalIcon, 
  FileCodeIcon, 
  SearchIcon, 
  GlobeIcon, 
  WrenchIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  AlertCircleIcon
} from 'lucide-react';
import { useData, ChatMessage } from '@/contexts/DataContext';
import { cn } from '@/lib/utils';

function getToolIcon(toolName?: string) {
  if (!toolName) return WrenchIcon;
  const name = toolName.toLowerCase();
  if (['exec', 'shell'].some(t => name.includes(t))) return TerminalIcon;
  if (['read', 'write', 'edit'].some(t => name.includes(t))) return FileCodeIcon;
  if (['web_search', 'search'].some(t => name.includes(t))) return SearchIcon;
  if (['web_fetch', 'browser', 'navigate'].some(t => name.includes(t))) return GlobeIcon;
  if (['sessions_spawn', 'spawn'].some(t => name.includes(t))) return BotIcon;
  return WrenchIcon;
}

function getToolLabel(toolName?: string): string {
  if (!toolName) return 'Tool';
  const name = toolName.toLowerCase();
  if (name.includes('exec')) return 'Terminal';
  if (name.includes('read')) return 'Read';
  if (name.includes('write')) return 'Write';
  if (name.includes('edit')) return 'Edit';
  if (name.includes('web_search')) return 'Search';
  if (name.includes('web_fetch')) return 'Fetch';
  if (name.includes('browser')) return 'Browser';
  if (name.includes('spawn')) return 'Sub-agent';
  if (name.includes('message')) return 'Message';
  if (name.includes('tts')) return 'TTS';
  return toolName;
}

function ToolCallBubble({ msg }: { msg: ChatMessage }) {
  const [expanded, setExpanded] = useState(false);
  const Icon = getToolIcon(msg.toolName);
  const label = getToolLabel(msg.toolName);

  return (
    <div className="flex flex-col items-start w-full">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-800/30 border border-zinc-800/40 hover:border-zinc-700/50 transition-all text-left w-full max-w-[90%] group"
      >
        <Icon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span className="text-xs text-zinc-400 font-mono truncate flex-1">
          {msg.content || label}
        </span>
        <span className="text-[10px] sm:text-xs text-zinc-600 bg-zinc-800/50 px-1.5 py-0.5 rounded font-medium shrink-0">
          {label}
        </span>
        {expanded ? (
          <ChevronDownIcon className="w-3 h-3 text-zinc-600 shrink-0" />
        ) : (
          <ChevronRightIcon className="w-3 h-3 text-zinc-600 shrink-0" />
        )}
      </button>
      {expanded && msg.toolArgs && (
        <div className="mt-1 ml-2 px-3 py-2 rounded-md bg-zinc-900/50 border border-zinc-800/30 max-w-[90%] overflow-hidden">
          <pre className="text-xs text-zinc-500 font-mono whitespace-pre-wrap break-words max-h-[200px] overflow-y-auto custom-scrollbar">
            {JSON.stringify(msg.toolArgs, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

function ToolResultBubble({ msg }: { msg: ChatMessage }) {
  const [expanded, setExpanded] = useState(false);
  const hasContent = msg.content && msg.content.length > 0;

  return (
    <div className="flex flex-col items-start w-full">
      <button
        onClick={() => hasContent && setExpanded(!expanded)}
        className={cn(
          "flex items-center gap-2 px-3 py-1 rounded-lg transition-all text-left w-full max-w-[90%]",
          msg.isError
            ? "bg-red-950/20 border border-red-900/30"
            : "bg-zinc-800/15 border border-zinc-800/20",
          hasContent && "hover:border-zinc-700/40 cursor-pointer"
        )}
      >
        {msg.isError ? (
          <AlertCircleIcon className="w-3 h-3 text-red-400 shrink-0" />
        ) : (
          <div className="w-1.5 h-1.5 rounded-full bg-zinc-600 shrink-0" />
        )}
        <span className={cn(
          "text-xs truncate flex-1",
          msg.isError ? "text-red-400" : "text-zinc-500"
        )}>
          {msg.isError ? 'Error' : 'Result'}{msg.toolName ? `: ${msg.toolName}` : ''}
        </span>
        {hasContent && (
          expanded ? (
            <ChevronDownIcon className="w-3 h-3 text-zinc-600 shrink-0" />
          ) : (
            <ChevronRightIcon className="w-3 h-3 text-zinc-600 shrink-0" />
          )
        )}
      </button>
      {expanded && hasContent && (
        <div className="mt-1 ml-2 px-3 py-2 rounded-md bg-zinc-900/50 border border-zinc-800/30 max-w-[90%] overflow-hidden">
          <pre className="text-[10px] text-zinc-500 font-mono whitespace-pre-wrap break-words max-h-[200px] overflow-y-auto custom-scrollbar">
            {msg.content.slice(0, 3000)}
          </pre>
        </div>
      )}
    </div>
  );
}

export function ChatView() {
  const { chatMessages } = useData();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages]);

  return (
    <div className="flex flex-col h-full border border-zinc-800 rounded-xl bg-zinc-950 overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between">
        <h3 className="text-sm font-medium text-zinc-100 flex items-center gap-2">
          <BotIcon className="w-4 h-4 text-zinc-400" />
          Chat Session
        </h3>
        <Badge variant="outline" className="text-[10px] bg-green-500/10 text-green-500 border-green-500/20">
          Live
        </Badge>
      </div>
      
      <ScrollArea ref={scrollRef} className="flex-1 p-4">
        <div className="space-y-3">
          {chatMessages.length === 0 ? (
            <div className="text-center py-12 text-zinc-600 text-sm">
              Chargement de l&apos;historique...
            </div>
          ) : (
            chatMessages.map((msg) => {
              // Tool call bubble
              if (msg.type === 'tool_call') {
                return <ToolCallBubble key={msg.id} msg={msg} />;
              }

              // Tool result bubble
              if (msg.type === 'tool_result') {
                return <ToolResultBubble key={msg.id} msg={msg} />;
              }

              // Regular message
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div className={`flex items-center gap-2 mb-1 text-[10px] text-zinc-500 ${
                    msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                  }`}>
                    {msg.role === 'user' ? <UserIcon className="w-3 h-3" /> : <BotIcon className="w-3 h-3" />}
                    <span>{msg.role === 'user' ? 'Vous' : 'Jean-Claude'}</span>
                    <span className="opacity-50">
                      {new Date(msg.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${
                      msg.role === 'user'
                        ? 'bg-zinc-100 text-zinc-950 rounded-tr-none'
                        : 'bg-zinc-800 text-zinc-100 rounded-tl-none border border-zinc-700'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
