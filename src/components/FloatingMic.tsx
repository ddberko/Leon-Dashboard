'use client';

import React, { useState, useRef } from 'react';
import { Mic, Square, Loader2, Volume2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function FloatingMic() {
  const [status, setStatus] = useState<'idle' | 'recording' | 'processing' | 'speaking'>('idle');
  const [error, setError] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Check for secure context (required for microphone on mobile)
  const isSecure = typeof window !== 'undefined' && 
    (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  const startRecording = async () => {
    setError(null);
    try {
      if (!isSecure && window.location.protocol !== 'https:') {
        throw new Error("L'accès micro nécessite HTTPS sur mobile (hors localhost).");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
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
    } catch (err: any) {
      console.error('Error accessing microphone:', err);
      setError(err.message || "Impossible d'accéder au micro");
      setStatus('idle');
      
      // Auto-clear error after 5s
      setTimeout(() => setError(null), 5000);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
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
      // Logic for Jean-Claude to process the text could go here
      // For now, we'll use the browser's TTS for feedback
      speakResponse(data.response);
    } catch (error: any) {
      console.error('Processing error:', error);
      setError("Erreur lors du traitement");
      setStatus('idle');
      setTimeout(() => setError(null), 3000);
    }
  };

  const speakResponse = (text: string) => {
    if (!text) {
      setStatus('idle');
      return;
    }
    
    setStatus('speaking');
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR';

    utterance.onend = () => {
      setStatus('idle');
    };

    window.speechSynthesis.speak(utterance);
  };

  const handleClick = () => {
    if (status === 'recording') {
      stopRecording();
    } else if (status === 'idle') {
      startRecording();
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {error && (
        <div className="bg-red-500 text-white text-xs py-2 px-3 rounded-lg shadow-lg flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <AlertCircle className="w-3 h-3" />
          {error}
        </div>
      )}
      
      {status === 'processing' && (
        <div className="bg-zinc-900 border border-zinc-800 text-zinc-400 text-[10px] py-1 px-2 rounded shadow-sm mb-1">
          Transcription...
        </div>
      )}

      <button
        onClick={handleClick}
        disabled={status === 'processing' || status === 'speaking'}
        className={cn(
          "h-14 w-14 rounded-full flex items-center justify-center transition-all shadow-2xl active:scale-95",
          status === 'idle' && "bg-zinc-100 hover:bg-white text-zinc-900",
          status === 'recording' && "bg-red-600 text-white animate-pulse shadow-red-900/40",
          status === 'processing' && "bg-zinc-800 text-zinc-500 cursor-not-allowed",
          status === 'speaking' && "bg-green-600 text-white animate-pulse"
        )}
      >
        {status === 'processing' ? (
          <Loader2 className="h-6 w-6 animate-spin" />
        ) : status === 'recording' ? (
          <Square className="h-6 w-6 fill-current" />
        ) : status === 'speaking' ? (
          <Volume2 className="h-6 w-6" />
        ) : (
          <Mic className="h-6 w-6" />
        )}
      </button>
    </div>
  );
}
