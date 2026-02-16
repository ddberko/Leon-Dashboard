import { Navbar } from '@/components/layout/Navbar';
import { LogsList } from '@/components/LogsList';
import { getSystemLogs } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function LogsPage() {
  const logs = await getSystemLogs();

  return (
    <div className="h-screen bg-zinc-950 text-zinc-100 flex flex-col overflow-hidden">
      <Navbar />
      <main className="flex-1 p-4 sm:p-6 max-w-[1600px] mx-auto w-full h-[calc(100vh-65px)] flex flex-col">
        <h2 className="text-2xl font-bold tracking-tight mb-6">System Logs</h2>
        <div className="flex-1 min-h-0 border border-zinc-800 rounded-lg bg-zinc-900/30 overflow-hidden p-4">
          <LogsList logs={logs} />
        </div>
      </main>
    </div>
  );
}
