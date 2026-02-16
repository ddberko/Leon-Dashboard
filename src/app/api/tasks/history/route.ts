import { NextResponse } from 'next/server';
import { getTaskHistory } from '@/lib/data';

export async function GET() {
  try {
    const history = await getTaskHistory();
    return NextResponse.json(history);
  } catch (error) {
    console.error('API History GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch history' }, { status: 500 });
  }
}
