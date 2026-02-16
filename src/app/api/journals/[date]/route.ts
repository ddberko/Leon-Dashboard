import { NextRequest, NextResponse } from 'next/server';
import { getJournalContent } from '@/lib/data';

export async function GET(
  _request: NextRequest,
  { params }: { params: { date: string } }
) {
  const { date } = params;
  const content = await getJournalContent(`${date}.md`);
  
  return NextResponse.json({ content });
}
