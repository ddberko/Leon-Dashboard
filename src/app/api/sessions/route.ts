import { NextRequest, NextResponse } from 'next/server';
import { getSessions } from '@/lib/gateway';

export const dynamic = 'force-dynamic';

function formatAge(ms: number): string {
  if (ms < 60000) return 'just now';
  if (ms < 3600000) return `${Math.floor(ms / 60000)}m ago`;
  if (ms < 86400000) return `${Math.floor(ms / 3600000)}h ago`;
  return `${Math.floor(ms / 86400000)}d ago`;
}

export async function GET(_request: NextRequest) {
  try {
    const data = await getSessions();
    if (!data) throw new Error('Gateway unreachable');

    const defaults = data.defaults || {};
    const rawSessions = data.sessions || data.data || [];

    const sessions = rawSessions.map((s: any) => {
      const updatedAt = s.updatedAt ? new Date(s.updatedAt).getTime() : Date.now();
      const ageMs = Date.now() - updatedAt;
      const modelName = s.model || defaults.model || 'unknown';
      const contextTokens = s.contextTokens || defaults.contextTokens || 200000;
      const totalTokens = s.totalTokens || 0;

      return {
        key: s.key,
        kind: s.chatType || s.kind || 'direct',
        age: formatAge(ageMs),
        model: modelName,
        tokens: {
          used: totalTokens,
          limit: contextTokens,
          percentage: Math.round((totalTokens / contextTokens) * 100),
        },
        lastMessage: s.displayName || '',
        status: 'active' as const,
      };
    });

    return NextResponse.json({ sessions, defaults });
  } catch (error) {
    console.error('Sessions API error:', error);
    return NextResponse.json({ sessions: [], error: 'Gateway unreachable' });
  }
}
