import { callGateway, ensureAndGetSnapshot } from './gateway-ws';

const cache: Record<string, { data: any; ts: number }> = {};
const CACHE_TTL = 5000;

async function callGatewayMethod(method: string, params: any = {}): Promise<any> {
  const cacheKey = `${method}:${JSON.stringify(params)}`;
  const now = Date.now();
  if (cache[cacheKey] && (now - cache[cacheKey].ts) < CACHE_TTL) {
    return cache[cacheKey].data;
  }
  try {
    const data = await callGateway({ method, params, timeoutMs: 5000 });
    cache[cacheKey] = { data, ts: now };
    return data;
  } catch (error: any) {
    if (cache[cacheKey]) return cache[cacheKey].data;
    console.error(`Gateway ${method} failed:`, error?.message || error);
    return null;
  }
}

/**
 * Get health data from the connect snapshot (no separate API call needed).
 * The snapshot is kept up-to-date via real-time health events.
 */
export async function getHealth() {
  try {
    const snapshot = await ensureAndGetSnapshot();
    return snapshot?.health || null;
  } catch (error: any) {
    console.error('Gateway health failed:', error?.message || error);
    return null;
  }
}

export async function getStatus() {
  return callGatewayMethod('status');
}

/**
 * Get presence data from the connect snapshot.
 */
export async function getSystemPresence() {
  try {
    const snapshot = await ensureAndGetSnapshot();
    return snapshot?.presence || null;
  } catch (error: any) {
    console.error('Gateway presence failed:', error?.message || error);
    return null;
  }
}

/**
 * Get sessions from the health snapshot (agents[].sessions.recent).
 * Falls back to API call if snapshot doesn't have enough data.
 */
export async function getSessions() {
  try {
    const snapshot = await ensureAndGetSnapshot();
    if (snapshot?.health?.agents) {
      // Build sessions list from health data
      const sessions: any[] = [];
      for (const agent of snapshot.health.agents) {
        if (agent.sessions?.recent) {
          for (const s of agent.sessions.recent) {
            sessions.push({
              ...s,
              agentId: agent.agentId,
              agentName: agent.name,
              model: agent.model,
            });
          }
        }
      }
      return { sessions };
    }
    // Fallback to API call (may fail with scope error)
    return await callGatewayMethod('sessions.list', { limit: 20 });
  } catch (error: any) {
    console.error('Gateway sessions failed:', error?.message || error);
    return null;
  }
}

export async function getSessionPreview(keys: string[]) {
  try {
    const data = await callGateway({
      method: 'sessions.preview',
      params: { keys },
      timeoutMs: 5000,
    });
    return data;
  } catch (error: any) {
    // sessions.preview may also require operator.read scope
    console.error('Gateway sessions.preview failed:', error?.message || error);
    return null;
  }
}

// NOTE: sessions.history is NOT a valid OpenClaw gateway method.
// Use sessions.preview instead.

export async function getClaudeStats() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('fs');
    const path = '/Users/davidberkowicz/.claude/stats-cache.json';
    if (fs.existsSync(path)) {
      const data = JSON.parse(fs.readFileSync(path, 'utf8'));
      return data;
    }
  } catch (e) {
    console.error('Failed to read Claude stats:', e);
  }
  return null;
}

export async function getClaudeSessions() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { execSync } = require('child_process');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('fs');

    let psOutput = '';
    try {
      psOutput = execSync("ps aux | grep -E '/claude[^/]*$|^claude ' | grep -v grep | grep -v '\\-\\-ripgrep' | grep -v '\\-\\-chrome' | grep -v '\\-\\-mcp' | grep -v 'shell-snapshots'").toString().trim();
    } catch {
      return [];
    }

    if (!psOutput) return [];

    const lines = psOutput.split('\n').filter(Boolean);
    const sessions: any[] = [];
    const seenSessionIds = new Set<string>();

    for (const line of lines) {
      try {
        const parts = line.split(/\s+/);
        const pid = parseInt(parts[1]);
        if (isNaN(pid)) continue;

        const command = parts.slice(10).join(' ');
        if (command.includes('--ripgrep') || command.includes('--chrome') || command.includes('--mcp') || command.includes('shell-snapshots') || command.includes('/versions/')) {
          continue;
        }

        let logFile = '';
        try {
          logFile = execSync('ls -t /Users/davidberkowicz/.claude/debug/*.txt 2>/dev/null | head -n 1').toString().trim();
        } catch { continue; }
        if (!logFile) continue;

        const sessionId = logFile.split('/').pop()?.replace('.txt', '') || '';
        if (seenSessionIds.has(sessionId)) continue;
        seenSessionIds.add(sessionId);

        let lastPrompt = 'Claude Code';
        let activity = 'Idle';

        try {
          const tail = execSync(`tail -n 50 "${logFile}" 2>/dev/null`).toString();
          const taskMatch = tail.match(/ConversationTurn.*?"display":"([^"]+)"/);
          if (taskMatch) {
            lastPrompt = taskMatch[1].slice(0, 80);
            if (taskMatch[1].length > 80) lastPrompt += '...';
          }
          if (tail.includes('Calling tool') || tail.includes('executePreToolHooks') || tail.includes('Tool call')) {
            activity = 'Working';
          } else if (tail.includes('ThinkingStart') || tail.includes('AssistantResponseStart')) {
            activity = 'Thinking';
          } else if (tail.includes('TurnComplete') || tail.includes('ConversationTurnEnd')) {
            activity = 'Idle';
          }
        } catch {}

        if (lastPrompt === 'Claude Code') {
          try {
            const historyPath = '/Users/davidberkowicz/.claude/history.jsonl';
            if (fs.existsSync(historyPath)) {
              const lastLine = execSync(`tail -n 1 "${historyPath}"`).toString().trim();
              if (lastLine) {
                const entry = JSON.parse(lastLine);
                if (entry.display) {
                  lastPrompt = entry.display.trim().split('\n')[0];
                  if (lastPrompt.length > 80) lastPrompt = lastPrompt.slice(0, 77) + '...';
                }
              }
            }
          } catch {}
        }

        sessions.push({ id: sessionId, pid, startTime: parts[8] || '', cpuTime: parts[9] || '', command: 'claude', lastPrompt, activity, status: 'active' });
      } catch (e) { console.error('Failed to process Claude session:', e); }
    }
    return sessions;
  } catch (e) {
    console.error('Failed to get Claude sessions:', e);
    return [];
  }
}
