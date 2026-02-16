import { NextResponse } from 'next/server';
import { updateTaskStatus, TaskStatus } from '@/lib/data';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    const { status } = body;

    if (!status) {
      return NextResponse.json({ error: 'Status is required' }, { status: 400 });
    }

    await updateTaskStatus(id, status as TaskStatus);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('API Tasks PATCH error:', error);
    return NextResponse.json({ error: 'Failed to update task' }, { status: 500 });
  }
}
