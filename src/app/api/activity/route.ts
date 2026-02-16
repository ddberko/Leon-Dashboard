import { NextResponse } from 'next/server';
import { getHealth, getSessions, getSessionPreview, getClaudeSessions } from '@/lib/gateway';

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
      let text = item.text.trim();
      
      // Handle OpenClaw Audio transcripts
      if (text.includes('Transcript:')) {
        const parts = text.split('Transcript:');
        text = parts[parts.length - 1].trim();
        // Remove quotes if any
        text = text.replace(/^["'«](.*)["'»]$/, '$1');
        // Remove "Voici une transcription de l'audio :"
        text = text.replace(/^Voici une transcription de l'audio\s*:\s*/i, '');
      }

      // Remove OpenClaw prefixes/metadata
      text = text.replace(/^\[Audio\]\s*User text:\s*/i, '');
      text = text.replace(/^\[Telegram[^\]]*\]\s*/i, '');
      text = text.replace(/^\[iMessage[^\]]*\]\s*/i, '');
      text = text.replace(/^\[Signal[^\]]*\]\s*/i, '');
      text = text.replace(/^\[WhatsApp[^\]]*\]\s*/i, '');
      text = text.replace(/\[message_id:[^\]]*\]\s*/g, '');
      
      text = text.trim();
      
      // If the message is very long (likely a sub-agent task or long prompt), 
      // extract the first meaningful part.
      if (text.length > 150 || text.includes('\n')) {
        const firstLine = text.split('\n')[0].trim();
        const firstSentence = firstLine.split(/[.!?]\s/)[0].trim();
        text = firstSentence || firstLine;
      }

      if (text.length > 0) {
        // Ensure it doesn't end with a colon or random char if truncated
        if (text.length > 120) text = text.slice(0, 117) + '...';
        return text;
      }
    }
  }
  return '';
}

function extractLastActivity(items: any[]): string {
  if (!items || items.length === 0) return '';
  const last = items[items.length - 1];
  
  if (last.call) {
    const call = Array.isArray(last.call) ? last.call[0] : last.call;
    const name = call.name || 'calling tool...';
    let details = '';
    
    if (call.arguments) {
      const args = call.arguments;
      if (name === 'exec') {
        details = args.command ? `: ${args.command}` : '';
      } else if (name === 'read' || name === 'write' || name === 'edit') {
        details = args.path ? `: ${args.path.split('/').pop()}` : '';
      } else if (name === 'web_search') {
        details = args.query ? `: ${args.query}` : '';
      } else if (name === 'web_fetch') {
        details = args.url ? `: ${args.url}` : '';
      }
    }
    
    return `🔧 ${name}${details}`.slice(0, 100);
  }

  if (!last?.text) {
    if (last.role === 'user') return 'User is typing...';
    return '';
  }
  
  let text = last.text.trim();
  
  // Clean up transcripts for activity too
  if (text.includes('Transcript:')) {
    const parts = text.split('Transcript:');
    text = parts[parts.length - 1].trim();
    text = text.replace(/^["'«](.*)["'»]$/, '$1');
    text = text.replace(/^Voici une transcription de l'audio\s*:\s*/i, '');
  }

  const cleanText = text
    .replace(/^\[Audio\]\s*User text:\s*/i, '')
    .replace(/^\[Telegram[^\]]*\]\s*/i, '')
    .replace(/^\[iMessage[^\]]*\]\s*/i, '')
    .replace(/^\[Signal[^\]]*\]\s*/i, '')
    .replace(/^\[WhatsApp[^\]]*\]\s*/i, '')
    .replace(/\[message_id:[^\]]*\]\s*/g, '')
    .trim();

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
    const [health, sessionsData, claudeSessions] = await Promise.all([
      getHealth(),
      getSessions(),
      getClaudeSessions(),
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

    // Add Claude Standalone Sessions
    if (Array.isArray(claudeSessions)) {
      for (const cs of claudeSessions) {
        if (!cs) continue;
        allTasks.push({
          id: `claude-${cs.pid}`,
          title: cs.lastPrompt || 'Claude CLI',
          status: cs.activity === 'Working' ? 'responding' : (cs.activity === 'Thinking' ? 'thinking' : 'idle'),
          startedAt: new Date().toISOString(), // Fallback
          updatedAt: new Date().toISOString(),
          durationMs: 0,
          model: 'Claude Code',
          tokensUsed: 0,
          sessionKey: cs.id,
          lastActivity: `💻 Terminal [PID ${cs.pid}]`,
          isSubAgent: false,
          label: 'Claude Code',
        });
      }
    }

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

    // Calculate total tokens only for active tasks and sub-agents
    const activeTokens = allTasks
      .filter(t => t.status !== 'completed')
      .reduce((sum, t) => sum + t.tokensUsed, 0);

    // Determine global state
    let globalStatus: 'idle' | 'thinking' | 'responding' | 'tools' = 'idle';
    if (activeTasks.some(t => t.status === 'responding')) globalStatus = 'responding';
    else if (activeTasks.some(t => t.status === 'thinking')) globalStatus = 'thinking';

    // Simplified status for navbar indicator
    const isWorking = activeTasks.length > 0 || activeSubAgents.length > 0;
    const currentTask = activeTasks[0]?.title || activeSubAgents[0]?.label || activeSubAgents[0]?.title || null;

    return NextResponse.json({
      // Simplified fields for navbar
      isWorking,
      activeSubagents: activeSubAgents.length,
      currentTask,
      gatewayStatus: health?.ok ? 'active' : 'inactive',
      
      // Detailed fields for dashboard
      activeTasks,
      activeSubAgents,
      recentSubAgents,
      recentTasks,
      globalStatus,
      summary: {
        active: activeTasks.length,
        activeSubAgents: activeSubAgents.length,
        completed: recentTasks.length,
        totalTokens: activeTokens,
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
