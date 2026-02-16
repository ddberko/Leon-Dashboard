import { NextRequest, NextResponse } from 'next/server';
import { getSessionPreview } from '@/lib/gateway';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  context: any
) {
  const id = context.params?.id;

  if (!id) {
    return NextResponse.json({ error: 'Missing session ID' }, { status: 400 });
  }

  try {
    const sessionKey = id.includes(':') ? id : `agent:main:subagent:${id}`;

    const data = await getSessionPreview([sessionKey]);
    if (!data?.previews || data.previews.length === 0) {
      return NextResponse.json({ error: 'No preview found' }, { status: 404 });
    }

    const preview = data.previews[0];
    const items = (preview.items || []).map((item: any, idx: number) => {
      const role = item.role || (item.type === 'user' ? 'user' : 'assistant');
      let type = 'text';
      let toolName = '';
      let toolArgs: any = {};

      if (item.call) {
        const call = Array.isArray(item.call) ? item.call[0] : item.call;
        type = 'tool_call';
        toolName = call?.name || 'unknown';
        toolArgs = call?.arguments || {};
      }

      return {
        id: `preview-${idx}`,
        role,
        content: item.text || item.content || '',
        timestamp: item.ts ? new Date(item.ts).toISOString() : new Date().toISOString(),
        type,
        toolName,
        toolArgs,
      };
    });

    return NextResponse.json({ sessionKey, items });
  } catch (error) {
    console.error('Session preview API error:', error);
    return NextResponse.json({ error: 'Failed to fetch preview' }, { status: 500 });
  }
}
