import { NextRequest, NextResponse } from 'next/server';
import { getHealth, getStatus, getClaudeStats, getClaudeSessions } from '@/lib/gateway';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest) {
  try {
    const health = await getHealth();
    const status = await getStatus();
    const claudeStats = await getClaudeStats();
    const claudeSessions = await getClaudeSessions();

    if (!health && !status) {
      throw new Error('Gateway unreachable');
    }

    const sessionCount = health?.sessions?.count ?? status?.sessions?.count ?? 0;
    const agents = health?.agents || status?.agents || [];

    const channels = health?.channels || {};
    const channelList = Object.entries(channels).map(([name, val]: [string, any]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      enabled: val.configured ?? true,
      status: val.probe?.ok ? 'OK' : (val.connected ? 'OK' : (val.linked ? 'WARN' : 'OFF')),
    }));

    // Merge quotas
    let finalQuotas = health?.quotas || status?.quotas || null;
    
    if (claudeStats) {
      if (!finalQuotas) finalQuotas = {};
      const today = new Date().toISOString().split('T')[0];
      const todayActivity = claudeStats.dailyActivity?.find((a: any) => a.date === today);
      
      // Combined Claude Code quota with dual stats
      finalQuotas['claude-code'] = {
        name: 'Claude Code',
        variant: 'dual',
        daily: {
          usage: todayActivity?.messageCount || 0,
          limit: 2000,
          label: 'Today'
        },
        total: {
          usage: claudeStats.totalMessages || 0,
          limit: 50000,
          label: 'Total'
        },
        unit: 'msg'
      };
    }

    const result = {
      gateway: {
        status: health?.ok ? 'active' : 'inactive',
        version: '2026.1.29',
        uptime: 'live',
        agents: agents.length,
        sessions: sessionCount,
      },
      quotas: finalQuotas,
      claudeSessions: claudeSessions,
      agents: agents.map((a: any) => ({
        id: a.agentId || 'unknown',
        name: a.agentId === 'main' ? 'Léon' : a.agentId,
        status: 'active',
        lastActive: a.sessions?.recent?.[0]?.updatedAt
          ? new Date(a.sessions.recent[0].updatedAt).toISOString()
          : new Date().toISOString(),
      })),
      memory: {
        usage: 'live',
        cached: 0,
        files: 0,
      },
      channels: channelList,
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error('Status API error:', error);
    return NextResponse.json({
      gateway: { status: 'unreachable', version: 'n/a', uptime: 'n/a', agents: 0, sessions: 0 },
      agents: [],
      memory: { usage: 'n/a', cached: 0, files: 0 },
      channels: [],
    });
  }
}
