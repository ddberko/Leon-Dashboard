import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import readline from 'readline';

export const dynamic = 'force-dynamic';

const SESSIONS_DIR = '/Users/davidberkowicz/.openclaw/agents/main/sessions';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  
  // Security: Ensure ID is just a filename/UUID
  if (!id || id.includes('/') || id.includes('\\')) {
    return NextResponse.json({ error: 'Invalid session ID' }, { status: 400 });
  }

  // Try finding the file. It might be .jsonl, or .jsonl.deleted...
  // The list endpoint returns keys without extension.
  // We'll search for a file starting with the ID.
  let filename = `${id}.jsonl`;
  let filePath = path.join(SESSIONS_DIR, filename);

  if (!fs.existsSync(filePath)) {
      // Try to find it if it has a suffix (e.g. .deleted...)
      try {
          const files = fs.readdirSync(SESSIONS_DIR);
          const found = files.find(f => f.startsWith(id) && f.includes('.jsonl'));
          if (found) {
              filename = found;
              filePath = path.join(SESSIONS_DIR, found);
          } else {
              return NextResponse.json({ error: 'Session not found' }, { status: 404 });
          }
      } catch {
          return NextResponse.json({ error: 'Session not found' }, { status: 404 });
      }
  }

  const messages: any[] = [];
  
  try {
    const fileStream = fs.createReadStream(filePath);
    const rl = readline.createInterface({
      input: fileStream,
      crlfDelay: Infinity
    });

    for await (const line of rl) {
      if (!line.trim()) continue;
      try {
        const event = JSON.parse(line);
        
        // We only care about messages
        if (event.type !== 'message') continue;
        
        const msg = event.message;
        if (!msg) continue;

        const role = msg.role;
        const timestamp = event.timestamp;
        
        // Process content
        if (Array.isArray(msg.content)) {
            for (const block of msg.content) {
                if (block.type === 'text') {
                    if (block.text && block.text.trim()) {
                        messages.push({
                            role: role,
                            text: block.text,
                            timestamp: timestamp,
                            type: 'text'
                        });
                    }
                } else if (block.type === 'toolCall') {
                    messages.push({
                        role: role, // assistant usually
                        text: `Tool Call: ${block.name}`,
                        timestamp: timestamp,
                        type: 'tool',
                        toolName: block.name,
                        toolArgs: block.arguments,
                        toolId: block.id
                    });
                } else if (block.type === 'thinking') {
                     // Optionally include thinking, maybe as a special type
                     // For now, let's skip or include if meaningful?
                     // User didn't ask for thinking, but it's part of the transcript.
                     // Let's include it as 'thinking' type so UI can decide to show/hide.
                     messages.push({
                         role: role,
                         text: block.thinking,
                         timestamp: timestamp,
                         type: 'thinking'
                     });
                }
            }
        }
        
        // Handle toolResult
        if (role === 'toolResult') {
             // For tool results, the content is usually text or data
             // We want to link it to the tool call if possible, but linear is fine for now
             let output = '';
             if (Array.isArray(msg.content)) {
                 output = msg.content.map((c: any) => c.text || JSON.stringify(c)).join('\n');
             } else {
                 output = JSON.stringify(msg.content);
             }
             
             messages.push({
                 role: 'tool', // internal role for UI
                 text: output,
                 timestamp: timestamp,
                 type: 'toolResult',
                 toolName: msg.toolName,
                 toolCallId: msg.toolCallId,
                 isError: msg.isError
             });
        }

      } catch {
        // ignore parse errors
      }
    }

    return NextResponse.json({ messages });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
