import { NextRequest, NextResponse } from 'next/server';
import { getConfigContent } from '@/lib/data';

export async function GET(
  _request: NextRequest,
  { params }: { params: { filename: string } }
) {
  const { filename } = params;
  const content = await getConfigContent(filename);
  
  return NextResponse.json({ content });
}
