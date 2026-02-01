const cache: Record<string, { data: any; ts: number }> = {};
const CACHE_TTL = 5000;

let _callGateway: ((opts: any) => Promise<any>) | null = null;
let _loadError: string | null = null;

function getCallGateway() {
  if (_callGateway) return _callGateway;
  if (_loadError) throw new Error(_loadError);
  try {
    // Dynamic import from globally installed openclaw
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require(/* webpackIgnore: true */ '/opt/homebrew/lib/node_modules/openclaw/dist/gateway/call.js');
    _callGateway = mod.callGateway;
    return _callGateway!;
  } catch (e: any) {
    _loadError = `Failed to load openclaw: ${e.message}`;
    throw new Error(_loadError);
  }
}

async function callGatewayMethod(method: string): Promise<any> {
  const now = Date.now();
  if (cache[method] && (now - cache[method].ts) < CACHE_TTL) {
    return cache[method].data;
  }
  try {
    const callFn = getCallGateway();
    const data = await callFn({ method, params: {}, timeoutMs: 5000 });
    cache[method] = { data, ts: now };
    return data;
  } catch (error: any) {
    if (cache[method]) return cache[method].data;
    console.error(`Gateway ${method} failed:`, error?.message || error);
    return null;
  }
}

export async function getHealth() {
  return callGatewayMethod('health');
}

export async function getStatus() {
  return callGatewayMethod('status');
}

export async function getSystemPresence() {
  return callGatewayMethod('system-presence');
}

export async function getSessions() {
  const now = Date.now();
  const method = 'sessions.list';
  if (cache[method] && (now - cache[method].ts) < CACHE_TTL) {
    return cache[method].data;
  }
  try {
    const callFn = getCallGateway();
    const data = await callFn({
      method,
      params: { limit: 20 },
      timeoutMs: 5000,
    });
    cache[method] = { data, ts: now };
    return data;
  } catch (error: any) {
    if (cache[method]) return cache[method].data;
    console.error('Gateway sessions.list failed:', error?.message || error);
    return null;
  }
}

export async function getSessionPreview(keys: string[]) {
  try {
    const callFn = getCallGateway();
    return await callFn({
      method: 'sessions.preview',
      params: { keys },
      timeoutMs: 5000,
    });
  } catch (error: any) {
    console.error('Gateway sessions.preview failed:', error?.message || error);
    return null;
  }
}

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
    // Find claude processes excluding greps
    const pidOutput = execSync("ps aux | grep claude | grep -v grep | awk '{print $2}'").toString().trim();
    if (!pidOutput) return [];

    const pids = pidOutput.split('\n');
    const sessions = pids.map((pid: string) => {
      try {
        // Find the log file associated with this PID
        let logFile = '';
        try {
          logFile = execSync(`grep -l "PID ${pid}" /Users/davidberkowicz/.claude/debug/*.txt | head -n 1`).toString().trim();
        } catch {
          // If grep fails, try to find the most recently modified file as fallback
          logFile = execSync('ls -t /Users/davidberkowicz/.claude/debug/*.txt | head -n 1').toString().trim();
        }

        if (!logFile) return null;

        const sessionId = logFile.split('/').pop()?.replace('.txt', '') || '';
        
        // Get last prompt from history
        let lastPrompt = 'Idle';
        try {
          const historyPath = '/Users/davidberkowicz/.claude/history.jsonl';
          if (fs.existsSync(historyPath)) {
            const lastLine = execSync(`grep "${sessionId}" ${historyPath} | tail -n 1`).toString().trim();
            if (lastLine) {
              const entry = JSON.parse(lastLine);
              lastPrompt = entry.display || lastPrompt;
            }
          }
        } catch (e) {
          console.error('History parse error:', e);
        }

        // Determine activity status from log
        let activity = 'Idle';
        try {
          const tail = execSync(`tail -n 20 ${logFile}`).toString();
          if (tail.includes('High write ratio') || tail.includes('Calling tool') || tail.includes('executePreToolHooks')) {
            activity = 'Working';
          } else if (tail.includes('AssistantResponseStart') || tail.includes('ThinkingStart')) {
            activity = 'Thinking';
          }
        } catch {}

        const detail = execSync(`ps -o start,time,command -p ${pid}`).toString().split('\n')[1].trim();
        const parts = detail.split(/\s+/);

        return {
          id: sessionId,
          pid: parseInt(pid),
          startTime: parts[0],
          cpuTime: parts[1],
          lastPrompt,
          activity,
          status: 'active'
        };
      } catch (e) {
        console.error(`Failed to process PID ${pid}:`, e);
        return null;
      }
    }).filter(Boolean);

    return sessions;
  } catch (e) {
    console.error('Failed to get Claude sessions:', e);
    return [];
  }
}
