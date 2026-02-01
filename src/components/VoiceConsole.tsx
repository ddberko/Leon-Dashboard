'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Loader2, Volume2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function VoiceConsole() {
  const [status, setStatus] = useState<'idle' | 'recording' | 'processing' | 'speaking'>('idle');
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationFrameRef = useRef<number>();

  useEffect(() => {
    return () => {
      cancelAnimationFrame(animationFrameRef.current!);
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
    };
  }, []);

  const startVisualizer = (stream: MediaStream) => {
    if (!canvasRef.current) return;

    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    const ctx = audioContextRef.current!;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    const source = ctx.createMediaStreamSource(stream);
    source.connect(analyser);
    
    analyserRef.current = analyser;
    sourceRef.current = source;

    const canvas = canvasRef.current;
    const canvasCtx = canvas.getContext('2d')!;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationFrameRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      canvasCtx.fillStyle = 'rgb(20, 20, 20)'; // Dark background
      canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 2.5;
      let barHeight;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        barHeight = dataArray[i] / 2;
        
        // Gradient color based on height
        const r = barHeight + 25 * (i / bufferLength);
        const g = 250 * (i / bufferLength);
        const b = 50;

        canvasCtx.fillStyle = `rgb(${r},${g},${b})`;
        canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

        x += barWidth + 1;
      }
    };

    draw();
  };

  const stopVisualizer = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    // Clear canvas
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      startVisualizer(stream);
      
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = handleStop;
      mediaRecorder.start();
      setStatus('recording');
      setTranscript('');
      setResponse('');
    } catch (err) {
      console.error('Error accessing microphone:', err);
      alert('Could not access microphone');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      stopVisualizer();
      
      // Stop all tracks
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const handleStop = async () => {
    setStatus('processing');
    const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
    
    const formData = new FormData();
    formData.append('audio', audioBlob);

    try {
      const res = await fetch('/api/voice', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error('API request failed');

      const data = await res.json();
      setTranscript(data.text);
      setResponse(data.response);
      
      speakResponse(data.response);
    } catch (error) {
      console.error('Processing error:', error);
      setStatus('idle');
    }
  };

  const speakResponse = (text: string) => {
    if (!text) {
      setStatus('idle');
      return;
    }
    
    setStatus('speaking');
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR'; // Default to French
    
    // Attempt to select a better voice if available
    const voices = window.speechSynthesis.getVoices();
    const frenchVoice = voices.find(v => v.lang.includes('fr') && v.name.includes('Google')) || 
                        voices.find(v => v.lang.includes('fr'));
    if (frenchVoice) utterance.voice = frenchVoice;

    utterance.onend = () => {
      setStatus('idle');
    };

    window.speechSynthesis.speak(utterance);
  };

  return (
    <Card className="w-full max-w-md mx-auto mt-4 border-2 border-slate-800 shadow-xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Volume2 className="h-6 w-6" />
          Voice Console
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        
        {/* Visualizer Area */}
        <div className="h-32 bg-slate-950 rounded-md overflow-hidden relative flex items-center justify-center border border-slate-800">
          <canvas 
            ref={canvasRef} 
            width={400} 
            height={128} 
            className="w-full h-full absolute inset-0"
          />
          {status === 'idle' && (
            <p className="text-slate-500 z-10 relative">Ready to listen</p>
          )}
          {status === 'processing' && (
            <div className="z-10 relative flex flex-col items-center gap-2 text-blue-400">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span>Processing...</span>
            </div>
          )}
          {status === 'speaking' && (
            <div className="z-10 relative flex flex-col items-center gap-2 text-green-400">
              <Volume2 className="h-8 w-8 animate-pulse" />
              <span>Speaking...</span>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex justify-center">
          {status === 'recording' ? (
            <button
              onClick={stopRecording}
              className="h-16 w-16 rounded-full bg-red-600 hover:bg-red-700 flex items-center justify-center transition-all animate-pulse shadow-lg shadow-red-900/50"
            >
              <Square className="h-8 w-8 text-white fill-current" />
            </button>
          ) : (
            <button
              onClick={startRecording}
              disabled={status === 'processing' || status === 'speaking'}
              className={cn(
                "h-16 w-16 rounded-full bg-slate-100 hover:bg-white flex items-center justify-center transition-all shadow-lg",
                (status === 'processing' || status === 'speaking') ? "opacity-50 cursor-not-allowed" : "hover:scale-105"
              )}
            >
              <Mic className="h-8 w-8 text-slate-900" />
            </button>
          )}
        </div>

        {/* Transcript Log */}
        <div className="space-y-2 max-h-48 overflow-y-auto p-2 bg-slate-900/50 rounded-md text-sm">
          {transcript && (
            <div className="text-right text-slate-300">
              <span className="bg-slate-800 px-2 py-1 rounded inline-block">
                {transcript}
              </span>
            </div>
          )}
          {response && (
            <div className="text-left text-green-400">
              <span className="bg-slate-950 border border-green-900/30 px-2 py-1 rounded inline-block">
                {response}
              </span>
            </div>
          )}
        </div>

      </CardContent>
    </Card>
  );
}
