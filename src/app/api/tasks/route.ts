import { NextResponse } from 'next/server';
import { getTasks, addTask, TaskStatus, TaskPriority } from '@/lib/data';

export async function GET() {
  try {
    const tasks = await getTasks();
    return NextResponse.json(tasks);
  } catch (error) {
    console.error('API Tasks GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch tasks' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { title, status, description, owner, tags, priority } = body;

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const newTask = await addTask(
      title,
      status as TaskStatus,
      description,
      owner,
      tags,
      priority as TaskPriority
    );

    return NextResponse.json(newTask, { status: 201 });
  } catch (error) {
    console.error('API Tasks POST error:', error);
    return NextResponse.json({ error: 'Failed to create task' }, { status: 500 });
  }
}
