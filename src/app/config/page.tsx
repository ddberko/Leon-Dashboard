'use client';

import { Navbar } from '@/components/layout/Navbar';
import { Settings2Icon, FileTextIcon, ChevronRightIcon, ChevronLeftIcon } from 'lucide-react';
import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { cn } from '@/lib/utils';

interface ConfigFile {
  filename: string;
  mtime: string;
}

export default function ConfigPage() {
  const [files, setFiles] = useState<ConfigFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'content'>('list');

  useEffect(() => {
    fetch('/api/config')
      .then(res => res.json())
      .then(data => {
        setFiles(data.files);
        if (data.files.length > 0) {
          setSelectedFile(data.files[0].filename);
        }
      });
  }, []);

  useEffect(() => {
    if (selectedFile) {
      setLoading(true);
      fetch(`/api/config/${selectedFile}`)
        .then(res => res.json())
        .then(data => {
          setContent(data.content);
          setLoading(false);
        });
    }
  }, [selectedFile]);

  const handleFileSelect = (filename: string) => {
    setSelectedFile(filename);
    setMobileView('content');
  };

  return (
    <div className="h-screen bg-zinc-950 text-zinc-100 flex flex-col overflow-hidden">
      <Navbar />
      <main className="flex-1 p-4 sm:p-6 max-w-[1800px] mx-auto w-full h-[calc(100vh-65px)] flex flex-col">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-emerald-500/10 rounded-lg">
            <Settings2Icon className="w-6 h-6 text-emerald-400" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight">System Configuration</h2>
        </div>
        
        <div className="flex-1 flex flex-col sm:flex-row gap-6 min-h-0 overflow-hidden">
          {/* Sidebar */}
          <div className={cn(
            "w-full sm:w-64 flex flex-col gap-2 overflow-y-auto pr-2",
            mobileView === 'content' ? "hidden sm:flex" : "flex"
          )}>
            {files.map((file) => (
              <button
                key={file.filename}
                onClick={() => handleFileSelect(file.filename)}
                className={cn(
                  "flex items-center justify-between p-3 rounded-lg border transition-all text-left group shrink-0",
                  selectedFile === file.filename
                    ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-400"
                    : "bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                )}
              >
                <div className="flex items-center gap-3">
                  <FileTextIcon className="w-4 h-4" />
                  <span className="text-sm font-medium">{file.filename}</span>
                </div>
                <ChevronRightIcon className={cn(
                  "w-4 h-4 transition-transform",
                  selectedFile === file.filename ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                )} />
              </button>
            ))}
          </div>

          {/* Content */}
          <div className={cn(
            "flex-1 min-h-0 border border-zinc-800 rounded-lg bg-zinc-900/30 overflow-hidden relative flex flex-col",
            mobileView === 'list' ? "hidden sm:flex" : "flex"
          )}>
            {/* Mobile Header with Back Button */}
            <div className="sm:hidden flex items-center p-4 border-b border-zinc-800 bg-zinc-900/50 shrink-0">
              <button 
                onClick={() => setMobileView('list')}
                className="flex items-center gap-2 text-zinc-400 hover:text-emerald-400 transition-colors"
              >
                <ChevronLeftIcon className="w-5 h-5" />
                <span className="font-medium text-sm">Back to files</span>
              </button>
              <div className="ml-auto text-xs font-mono text-zinc-500 truncate max-w-[150px]">
                {selectedFile}
              </div>
            </div>

            {loading && (
              <div className="absolute inset-0 bg-zinc-950/50 backdrop-blur-sm flex items-center justify-center z-10">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
              </div>
            )}
            
            <div className="flex-1 overflow-y-auto overflow-x-hidden">
              <div className="p-4 sm:p-8 max-w-4xl prose prose-invert prose-zinc max-w-none break-words
                prose-sm sm:prose-base
                [&_*]:max-w-full
                prose-code:before:content-none prose-code:after:content-none
                prose-code:text-emerald-300 prose-code:bg-emerald-950/50 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:font-semibold prose-code:break-all
                prose-pre:bg-zinc-950 prose-pre:border prose-pre:border-zinc-800 prose-pre:p-3 sm:prose-pre:p-6 prose-pre:rounded-xl prose-pre:overflow-x-auto
                prose-pre:code:bg-transparent prose-pre:code:p-0 prose-pre:code:text-zinc-100 prose-pre:code:break-normal
              " style={{ overflowWrap: 'anywhere' }}>
                <ReactMarkdown>{content}</ReactMarkdown>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
