import { NextResponse } from 'next/server';
import { getHealth, getSessions, getSessionPreview } from '@/lib/gateway';

export const dynamic = 'force-dynamic';

interface SessionTask {
  id: string;
  title: string;
  status: 'thinking' | 'responding' | 'idle' | 'completed';
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  durationMs: number;
  model: string;
  tokensUsed: number;
  sessionKey: string;
  lastActivity?: string;
  isSubAgent: boolean;
  label?: string;
  parentSession?: string;
}

function extractTitleFromPreview(items: any[]): string {
  if (!items || items.length === 0) return '';
  // Find the last user message in preview items
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    if (item.role === 'user' && item.text) {
      // Clean up: remove system prefixes, trim
      let text = item.text.trim();
      // Remove Telegram prefix like "[Telegram David..."
      text = text.replace(/^\[Telegram[^\]]*\]\s*/i, '');
      // Remove message_id tags
      text = text.replace(/\[message_id:[^\]]*\]\s*/g, '');
      if (text.length > 0) return text.slice(0, 120);
    }
  }
  return '';
}

function extractLastActivity(items: any[]): string {
  if (!items || items.length === 0) return '';
  const last = items[items.length - 1];
  
  if (last.call) {
    const call = Array.isArray(last.call) ? last.call[0] : last.call;
    return `🔧 [Tool] ${call.name || 'calling tool...'}`;
  }

  if (!last?.text) {
    if (last.role === 'user') return 'User is typing...';
    return '';
  }
  
  const text = last.text.trim();
  // Remove Telegram prefix for last activity too
  const cleanText = text.replace(/^\[Telegram[^\]]*\]\s*/i, '').replace(/\[message_id:[^\]]*\]\s*/g, '');
  return cleanText.slice(0, 100);
}

function determineStatus(session: any): SessionTask['status'] {
  const now = Date.now();
  const updatedAt = session.updatedAt ? new Date(session.updatedAt).getTime() : 0;
  const age = now - updatedAt;

  // If session is marked done/closed
  if (session.status === 'completed' || session.status === 'closed' || session.status === 'done') {
    return 'completed';
  }

  // Active within last 10 seconds = likely responding
  if (age < 10_000) {
    // Check if last message is from assistant (responding) or user (thinking)
    const messages = session.messages || session.recentMessages || [];
    const last = messages[messages.length - 1];
    if (last && (last.role === 'assistant' || last.type === 'ai')) {
      return 'responding';
    }
    return 'thinking';
  }

  // Active within last 60 seconds = idle but alive
  if (age < 60_000) {
    return 'idle';
  }

  return 'completed';
}

export async function GET() {
  try {
    const [health, sessionsData] = await Promise.all([
      getHealth(),
      getSessions(),
    ]);

    if (!health && !sessionsData) throw new Error('Gateway unreachable');

    const sessions = sessionsData?.sessions || sessionsData?.data || [];
    const now = Date.now();

    // Get previews for all sessions to extract titles
    const sessionKeys = Array.isArray(sessions) ? sessions.map((s: any) => s.key).filter(Boolean) : [];
    const previews: Record<string, any[]> = {};
    if (sessionKeys.length > 0) {
      const previewData = await getSessionPreview(sessionKeys);
      if (previewData?.previews) {
        for (const p of previewData.previews) {
          if (p.key && p.items) previews[p.key] = p.items;
        }
      }
    }

    const allTasks: SessionTask[] = [];

    // Build tasks from sessions.list data + previews
    if (Array.isArray(sessions)) {
      for (const s of sessions) {
        const status = determineStatus(s);
        const previewItems = previews[s.key] || [];
        const title = extractTitleFromPreview(previewItems) || s.displayName || `Session ${s.key}`;
        const lastActivity = extractLastActivity(previewItems);
        const startedAt = s.createdAt || s.startedAt || s.updatedAt || new Date().toISOString();
        const updatedAt = s.updatedAt || startedAt;
        const startMs = new Date(startedAt).getTime();
        const endMs = status === 'completed' ? new Date(updatedAt).getTime() : now;

        const sessionKey = s.key || s.id || '';
        const isSubAgent = sessionKey.includes('subagent:');
        const label = s.label || s.displayName || undefined;
        // Extract parent session from subagent key pattern: agent:main:subagent:UUID
        const parentSession = isSubAgent ? sessionKey.split(':subagent:')[0] : undefined;

        allTasks.push({
          id: sessionKey || `session-${allTasks.length}`,
          title: isSubAgent ? (label || title || `Sous-agent ${sessionKey.slice(-8)}`) : title,
          status,
          startedAt,
          updatedAt,
          completedAt: status === 'completed' ? updatedAt : undefined,
          durationMs: endMs - startMs,
          model: s.model || s.config?.model || 'unknown',
          tokensUsed: s.totalTokens || s.tokens?.total || 0,
          sessionKey,
          lastActivity,
          isSubAgent,
          label,
          parentSession,
        });
      }
    }

    // Fallback: also include agents from health if no sessions
    if (allTasks.length === 0 && health?.agents) {
      for (const agent of health.agents) {
        const recent = agent.sessions?.recent || [];
        for (const s of recent) {
          const sk = s.key || '';
          allTasks.push({
            id: sk || `agent-${allTasks.length}`,
            title: `Session ${sk}`,
            status: 'idle',
            startedAt: s.updatedAt ? new Date(s.updatedAt).toISOString() : new Date().toISOString(),
            updatedAt: s.updatedAt ? new Date(s.updatedAt).toISOString() : new Date().toISOString(),
            durationMs: 0,
            model: s.model || agent?.model || 'unknown',
            tokensUsed: 0,
            sessionKey: sk,
            isSubAgent: sk.includes('subagent:'),
          });
        }
      }
    }

    // Sort: active first, then by updatedAt desc
    const statusOrder = { thinking: 0, responding: 1, idle: 2, completed: 3 };
    allTasks.sort((a, b) => {
      const oa = statusOrder[a.status];
      const ob = statusOrder[b.status];
      if (oa !== ob) return oa - ob;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

    const activeTasks = allTasks.filter(t => t.status !== 'completed' && !t.isSubAgent);
    const activeSubAgents = allTasks.filter(t => t.status !== 'completed' && t.isSubAgent);
    const recentSubAgents = allTasks.filter(t => t.status === 'completed' && t.isSubAgent).slice(0, 5);
    const recentTasks = allTasks.filter(t => t.status === 'completed' && !t.isSubAgent).slice(0, 10);

    // Determine global state
    let globalStatus: 'idle' | 'thinking' | 'responding' | 'tools' = 'idle';
    if (activeTasks.some(t => t.status === 'responding')) globalStatus = 'responding';
    else if (activeTasks.some(t => t.status === 'thinking')) globalStatus = 'thinking';

    return NextResponse.json({
      activeTasks,
      activeSubAgents,
      recentSubAgents,
      recentTasks,
      globalStatus,
      summary: {
        active: activeTasks.length,
        activeSubAgents: activeSubAgents.length,
        completed: recentTasks.length,
        totalTokens: allTasks.reduce((sum, t) => sum + t.tokensUsed, 0),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Activity API error:', error);
    return NextResponse.json({
      activeTasks: [],
      recentTasks: [],
      globalStatus: 'idle',
      summary: { active: 0, completed: 0, totalTokens: 0 },
      timestamp: new Date().toISOString(),
      error: 'Gateway unreachable',
    });
  }
}
