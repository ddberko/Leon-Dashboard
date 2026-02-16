import { Navbar } from '@/components/layout/Navbar';
import { getMemory } from '@/lib/data';
import { BrainCircuitIcon } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export const dynamic = 'force-dynamic';

export default async function MemoryPage() {
  const memoryContent = await getMemory();

  return (
    <div className="h-screen bg-zinc-950 text-zinc-100 flex flex-col overflow-hidden">
      <Navbar />
      <main className="flex-1 p-4 sm:p-6 max-w-[1600px] mx-auto w-full h-[calc(100vh-65px)] flex flex-col">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-purple-500/10 rounded-lg">
            <BrainCircuitIcon className="w-6 h-6 text-purple-400" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Long-Term Memory</h2>
        </div>
        
        <div className="flex-1 min-h-0 border border-zinc-800 rounded-lg bg-zinc-900/30 overflow-y-auto overflow-x-hidden">
            <div className="p-4 sm:p-8 max-w-4xl mx-auto prose prose-invert prose-zinc max-w-none
              break-words [&_*]:max-w-full
              prose-code:before:content-none prose-code:after:content-none
              prose-code:text-purple-300 prose-code:bg-purple-950/50 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:font-semibold prose-code:break-all
              prose-pre:bg-zinc-950 prose-pre:border prose-pre:border-zinc-800 prose-pre:p-4 sm:prose-pre:p-6 prose-pre:rounded-xl prose-pre:overflow-x-auto
              prose-pre:code:bg-transparent prose-pre:code:p-0 prose-pre:code:text-zinc-100 prose-pre:code:break-normal
            " style={{ overflowWrap: 'anywhere' }}>
              <ReactMarkdown>{memoryContent}</ReactMarkdown>
            </div>
        </div>
      </main>
    </div>
  );
}
