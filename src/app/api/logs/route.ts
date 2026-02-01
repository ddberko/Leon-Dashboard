import { NextRequest, NextResponse } from 'next/server';
import { getSessionPreview } from '@/lib/gateway';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest) {
  try {
    const preview = await getSessionPreview(['agent:main:main']);
    const mainPreview = preview?.previews?.find((p: any) => p.key === 'agent:main:main');
    
    let messages = [];
    if (mainPreview && mainPreview.items) {
      messages = mainPreview.items.map((h: any, idx: number) => ({
        id: `msg-${idx}`,
        role: h.role === 'tool' ? 'assistant' : (h.role || (h.type === 'user' ? 'user' : 'assistant')),
        content: h.text || h.content || '',
        timestamp: new Date().toISOString(), // Fallback timestamp
      })).filter((m: any) => m.content && m.content.length < 5000); // Filter out too large logs/files
    }

    return NextResponse.json({ messages });
  } catch (error) {
    console.error('Logs API error:', error);
    return NextResponse.json({ messages: [], error: 'Gateway unreachable' });
  }
}
