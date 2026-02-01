import { NextRequest, NextResponse } from 'next/server';
import { writeFile, readFile, unlink } from 'fs/promises';
import { exec } from 'child_process';
import { promisify } from 'util';
import { join } from 'path';
import { tmpdir } from 'os';

const execAsync = promisify(exec);

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('audio') as File;

    if (!file) {
      return NextResponse.json({ error: 'No audio file provided' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    // Create unique ID for this request
    const tempId = Math.random().toString(36).substring(2, 15);
    const tempDir = tmpdir();
    
    // WebM is the typical output from MediaRecorder in Chrome/Firefox
    const inputPath = join(tempDir, `voice-${tempId}.webm`);
    
    await writeFile(inputPath, buffer);

    // Construct Whisper command
    // Using --model base for speed balance (turbo is default but might be slower on CPU?)
    // Actually prompt says "whisper local configured". I'll try without specifying model first to use default, 
    // or specify 'base' to be safe for "Real Time" latency. 
    // --fp16 False is often needed on CPU to avoid warnings/errors.
    const command = `/opt/homebrew/bin/whisper "${inputPath}" --output_format txt --output_dir "${tempDir}" --model base --language fr --fp16 False`;

    console.log(`[Voice API] Processing audio: ${inputPath}`);
    const { stdout, stderr } = await execAsync(command);
    
    // Expected output file
    const outputPath = join(tempDir, `voice-${tempId}.txt`);
    
    let text = '';
    try {
      text = await readFile(outputPath, 'utf-8');
    } catch (readError) {
      console.error('[Voice API] Failed to read output file:', readError);
      console.error('[Voice API] Stdout:', stdout);
      console.error('[Voice API] Stderr:', stderr);
      throw new Error('Transcription failed to produce output');
    }

    // Cleanup
    try {
      await unlink(inputPath);
      await unlink(outputPath);
    } catch (cleanupError) {
      console.warn('[Voice API] Cleanup failed:', cleanupError);
    }

    console.log(`[Voice API] Transcription: "${text.trim()}"`);

    return NextResponse.json({ 
      text: text.trim(),
      // Mock response logic for now as requested
      response: `J'ai bien reçu votre message : "${text.trim()}". Comment puis-je vous aider ?` 
    });

  } catch (error: any) {
    console.error('[Voice API] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
