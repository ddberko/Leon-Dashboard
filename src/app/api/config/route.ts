import { NextRequest, NextResponse } from 'next/server';
import { getConfigFiles } from '@/lib/data';

export async function GET() {
  const files = await getConfigFiles();
  return NextResponse.json({ files });
}
