import { NextRequest, NextResponse } from 'next/server';
import { getHealth, getClaudeStats, getClaudeSessions } from '@/lib/gateway';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest) {
  try {
    const health = await getHealth();
    const claudeStats = await getClaudeStats();
    const claudeSessions = await getClaudeSessions();

    if (!health) {
      throw new Error('Gateway unreachable');
    }

    const sessionCount = health?.sessions?.count ?? 0;
    const agents = health?.agents || [];

    const channels = health?.channels || {};
    const channelList = Object.entries(channels).map(([name, val]: [string, any]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      enabled: val.configured ?? true,
      status: val.probe?.ok ? 'OK' : (val.connected ? 'OK' : (val.linked ? 'WARN' : 'OFF')),
    }));

    // Merge quotas
    let finalQuotas = health?.quotas || null;
    
    if (claudeStats) {
      if (!finalQuotas) finalQuotas = {};
      const today = new Date().toISOString().split('T')[0];
      
      // Improve daily activity detection
      let todayActivity = claudeStats.dailyActivity?.find((a: any) => a.date === today);
      
      // Fallback: if cache is slightly stale (from yesterday), try to estimate from history file
      if (!todayActivity) {
        try {
          const { execSync } = require('child_process');
          // Approximate message count by counting entries in history.jsonl for today
          const startOfDay = new Date();
          startOfDay.setHours(0, 0, 0, 0);
          const startTs = startOfDay.getTime();
          
          // Count lines in history file that match today's timestamp
          const historyPath = '/Users/davidberkowicz/.claude/history.jsonl';
          const count = parseInt(execSync(`grep -c '"timestamp":${startTs.toString().slice(0, 5)}' ${historyPath} 2>/dev/null || echo "0"`).toString().trim());
          
          if (count > 0) {
            todayActivity = { messageCount: count };
          }
        } catch (e) {
          console.error('Failed to estimate today activity:', e);
        }
      }
      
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
        name: a.agentId === 'main' ? 'Jean-Claude' : a.agentId,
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
