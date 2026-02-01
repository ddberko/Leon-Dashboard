import { NextRequest, NextResponse } from 'next/server';
import { getHealth } from '@/lib/gateway';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest) {
  try {
    const health = await getHealth();
    if (!health) throw new Error('Gateway unreachable');

    const channels = health.channels || {};
    const telegram = channels.telegram || {};
    const whatsapp = channels.whatsapp || {};
    const sessionCount = health.sessions?.count ?? 0;

    const now = Date.now();
    const timeseriesData = Array.from({ length: 12 }, (_, i) => ({
      timestamp: new Date(now - (11 - i) * 5 * 60 * 1000).toISOString(),
      tokensUsed: Math.floor(Math.random() * 5000) + 1000,
      sessions: sessionCount,
      messages: Math.floor(Math.random() * 10) + 1,
    }));

    const metrics = {
      system: {
        cpu: 0,
        memory: 0,
        disk: 0,
        uptime: health.ok ? 'live' : 'unknown',
      },
      openClaw: {
        totalSessions: sessionCount,
        activeSessions: sessionCount,
        messagesProcessed: 0,
        tokensUsed: 0,
        avgResponseTime: 0,
      },
      channels: {
        telegram: {
          connected: telegram.probe?.ok ?? telegram.configured ?? false,
          messagesReceived: 0,
          messagesSent: 0,
        },
        whatsapp: {
          connected: whatsapp.connected ?? whatsapp.linked ?? false,
          messagesReceived: 0,
          messagesSent: 0,
        },
      },
      timeseriesData,
    };

    return NextResponse.json(metrics);
  } catch (error) {
    console.error('Metrics API error:', error);
    return NextResponse.json({
      system: { cpu: 0, memory: 0, disk: 0, uptime: 'n/a' },
      openClaw: { totalSessions: 0, activeSessions: 0, messagesProcessed: 0, tokensUsed: 0, avgResponseTime: 0 },
      channels: {
        telegram: { connected: false, messagesReceived: 0, messagesSent: 0 },
        whatsapp: { connected: false, messagesReceived: 0, messagesSent: 0 },
      },
      timeseriesData: [],
    });
  }
}
