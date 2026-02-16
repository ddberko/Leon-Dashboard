import { NextRequest, NextResponse } from 'next/server';
import { getSessionPreview } from '@/lib/gateway';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest) {
  try {
    let messages: any[] = [];

    const preview = await getSessionPreview(['agent:main:main']);
    const mainPreview = preview?.previews?.find((p: any) => p.key === 'agent:main:main');

    if (mainPreview && mainPreview.items) {
      messages = processPreviewItems(mainPreview.items);
    }

    return NextResponse.json({ messages });
  } catch (error) {
    console.error('Logs API error:', error);
    return NextResponse.json({ messages: [], error: 'Gateway unreachable' });
  }
}

function processPreviewItems(items: any[]): any[] {
  const messages: any[] = [];
  let idx = 0;

  for (const h of items) {
    // Tool calls from preview
    if (h.call) {
      const call = Array.isArray(h.call) ? h.call[0] : h.call;
      if (call) {
        const toolName = call.name || 'unknown';
        const toolArgs = call.arguments || {};
        messages.push({
          id: `tool-${idx++}`,
          role: 'tool',
          content: formatToolCallSummary(toolName, toolArgs),
          timestamp: h.ts ? new Date(h.ts).toISOString() : new Date().toISOString(),
          type: 'tool_call',
          toolName,
          toolArgs,
        });
        continue;
      }
    }

    const role = h.role === 'tool' ? 'assistant' : (h.role || (h.type === 'user' ? 'user' : 'assistant'));
    const content = h.text || h.content || '';
    if (content && content.length < 8000) {
      messages.push({
        id: `msg-${idx++}`,
        role,
        content,
        timestamp: h.ts ? new Date(h.ts).toISOString() : new Date().toISOString(),
        type: 'text',
      });
    }
  }

  return messages;
}

function formatToolCallSummary(toolName: string, args: any): string {
  if (!args) return toolName;

  switch (toolName) {
    case 'exec':
      return args.command ? `$ ${args.command}` : 'exec';
    case 'Read':
    case 'read':
      return args.path || args.file_path || 'read file';
    case 'Write':
    case 'write':
      return args.path || args.file_path || 'write file';
    case 'Edit':
    case 'edit':
      return args.path || args.file_path || 'edit file';
    case 'web_search':
      return args.query || 'web search';
    case 'web_fetch':
      return args.url || 'fetch URL';
    case 'browser':
      return `browser ${args.action || ''}`.trim();
    case 'message':
      return `message ${args.action || ''}`.trim();
    case 'tts':
      return 'text-to-speech';
    default:
      return toolName;
  }
}
