import { Navbar } from '@/components/layout/Navbar';
import { ConversationsView } from '@/components/ConversationsView';
import { getJournals } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function ConversationsPage() {
  const journals = await getJournals();

  return (
    <div className="h-screen bg-zinc-950 text-zinc-100 flex flex-col overflow-hidden">
      <Navbar />
      <main className="flex-1 px-2 py-3 sm:p-6 max-w-[1600px] mx-auto w-full h-[calc(100vh-65px)] flex flex-col">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-3 sm:mb-6 flex-shrink-0 px-1 sm:px-0">Journal</h2>
        <div className="flex-1 min-h-0">
          <ConversationsView journals={journals} />
        </div>
      </main>
    </div>
  );
}
