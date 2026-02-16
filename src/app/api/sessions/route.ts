import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

function formatAge(ms: number): string {
  if (ms < 60000) return 'just now';
  if (ms < 3600000) return `${Math.floor(ms / 60000)}m ago`;
  if (ms < 86400000) return `${Math.floor(ms / 3600000)}h ago`;
  return `${Math.floor(ms / 86400000)}d ago`;
}

async function getLastLine(filePath: string): Promise<any> {
  // Simple approach: read file and get last non-empty line
  // For large files, seeking from end is better, but this is simpler for now
  // Given we are in a subagent, let's try to be efficient if possible, but reading whole file might be slow.
  
  // Optimization: Read only the last 4KB
  const stats = fs.statSync(filePath);
  const size = stats.size;
  const bufferSize = Math.min(4096, size);
  if (size === 0) return null;

  const buffer = Buffer.alloc(bufferSize);
  const fd = fs.openSync(filePath, 'r');
  fs.readSync(fd, buffer, 0, bufferSize, size - bufferSize);
  fs.closeSync(fd);

  const lines = buffer.toString().trim().split('\n');
  if (lines.length === 0) return null;
  
  try {
      return JSON.parse(lines[lines.length - 1]);
  } catch {
      return null;
  }
}

export async function GET(_request: NextRequest) {
  const sessionsDir = '/Users/davidberkowicz/.openclaw/agents/main/sessions';
  
  try {
    if (!fs.existsSync(sessionsDir)) {
       return NextResponse.json({ 
         sessions: [], 
         defaults: {},
         error: `Directory not found: ${sessionsDir}` 
       });
    }

    const files = fs.readdirSync(sessionsDir)
        .filter(f => f.endsWith('.jsonl'))
        .map(f => ({
            name: f,
            path: path.join(sessionsDir, f),
            stats: fs.statSync(path.join(sessionsDir, f))
        }))
        .sort((a, b) => b.stats.mtimeMs - a.stats.mtimeMs);

    const sessions = await Promise.all(files.map(async (file) => {
      const lastEntry = await getLastLine(file.path);
      const ageMs = Date.now() - file.stats.mtimeMs;
      
      // Infer details from last entry or filename
      const modelName = lastEntry?.model || 'unknown';
      const totalTokens = lastEntry?.usage?.total_tokens || 0;
      const contextTokens = 200000; // default assumption

      return {
        key: file.name.replace('.jsonl', ''),
        kind: 'direct', // assumption
        age: formatAge(ageMs),
        model: modelName,
        tokens: {
          used: totalTokens,
          limit: contextTokens,
          percentage: Math.round((totalTokens / contextTokens) * 100),
        },
        lastMessage: lastEntry?.content || lastEntry?.message || 'End of session',
        status: ageMs < 3600000 ? 'active' : 'idle', // simple heuristic
        updatedAt: file.stats.mtime
      };
    }));

    return NextResponse.json({ sessions, defaults: {} });
  } catch (error: any) {
    console.error('Sessions API error:', error);
    return NextResponse.json({ sessions: [], error: error.message });
  }
}
