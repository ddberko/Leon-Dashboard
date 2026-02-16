import { Navbar } from '@/components/layout/Navbar';
import { TaskBoard } from '@/components/TaskBoard';
import { getTasks, getTaskHistory } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function TasksPage() {
  const [tasks, history] = await Promise.all([
    getTasks(),
    getTaskHistory()
  ]);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-emerald-500/30">
      <Navbar />
      <main className="h-[calc(100vh-65px)] p-4 sm:p-6 max-w-[1600px] mx-auto w-full overflow-hidden">
        <TaskBoard initialTasks={tasks} initialHistory={history} />
      </main>
    </div>
  );
}
