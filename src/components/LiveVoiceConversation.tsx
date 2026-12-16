import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Mic, PhoneOff, Send } from 'lucide-react';
import type { ExtractedCropData } from '../types/crop';
import { base64Pcm16ToFloat32, pcmFloat32ToBase64 } from '../utils/audioPcm';

interface LiveVoiceConversationProps {
  onExtracted: (data: ExtractedCropData) => void;
}

interface TranscriptTurn {
  id: string;
  speaker: 'farmer' | 'assistant';
  text: string;
}

type ConnectionState = 'idle' | 'connecting' | 'connected' | 'error';

export function LiveVoiceConversation({
  onExtracted,
}: LiveVoiceConversationProps) {
  const [status, setStatus] = useState<ConnectionState>('idle');
  const [statusMessage, setStatusMessage] = useState<string>(
    'Start a real-time voice conversation to describe your crop and hear confirmation aloud.'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [micActive, setMicActive] = useState(false);
  const [turns, setTurns] = useState<TranscriptTurn[]>([]);
  const [textTurn, setTextTurn] = useState('');

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const onExtractedRef = useRef(onExtracted);
  onExtractedRef.current = onExtracted;

  function stopScheduledPlayback() {
    for (const source of activeSourcesRef.current) {
      try {
        source.stop();
      } catch {
        // Source already ended
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  }

  function cleanupSession() {
    stopScheduledPlayback();

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore disconnect error
      }
      processorRef.current = null;
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore close error
      }
      wsRef.current = null;
    }

    setMicActive(false);
  }

  useEffect(() => {
    return () => {
      cleanupSession();
    };
  }, []);

  function playPcmChunk(base64Audio: string) {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const float32 = base64Pcm16ToFloat32(base64Audio);
    if (float32.length === 0) return;

    const audioBuffer = ctx.createBuffer(1, float32.length, 24000);
    audioBuffer.copyToChannel(float32, 0);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + audioBuffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
    };
  }

  function appendTranscript(speaker: 'farmer' | 'assistant', chunk: string) {
    const text = chunk;
    if (!text) return;
    setTurns((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker) {
        return [
          ...prev.slice(0, -1),
          { ...last, text: `${last.text}${text}` },
        ];
      }
      return [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          speaker,
          text,
        },
      ];
    });
  }

  async function startConversation() {
    cleanupSession();
    setErrorMessage(null);
    setTurns([]);
    setStatus('connecting');
    setStatusMessage('Connecting to Gemini Live voice assistant...');

    const outputAudioCtx = new AudioContext({ sampleRate: 24000 });
    outputCtxRef.current = outputAudioCtx;

    let micStream: MediaStream | null = null;
    let micErrorNote = '';
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = micStream;
      } catch {
        micErrorNote =
          ' Microphone unavailable—you can still type messages into the live session.';
      }
    } else {
      micErrorNote =
        ' Microphone capture unsupported in this browser—you can type messages into the live session.';
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const referenceDate = new Date().toLocaleDateString('en-CA');
    const ws = new WebSocket(
      `${protocol}//${window.location.host}/live?referenceDate=${encodeURIComponent(referenceDate)}`
    );
    wsRef.current = ws;

    ws.onopen = () => {
      if (micStream) {
        try {
          const inputAudioCtx = new AudioContext({ sampleRate: 16000 });
          inputCtxRef.current = inputAudioCtx;
          const source = inputAudioCtx.createMediaStreamSource(micStream);
          const processor = inputAudioCtx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;

          source.connect(processor);
          processor.connect(inputAudioCtx.destination);

          processor.onaudioprocess = (event) => {
            const socket = wsRef.current;
            if (!socket || socket.readyState !== WebSocket.OPEN) return;
            const channelData = event.inputBuffer.getChannelData(0);
            const base64 = pcmFloat32ToBase64(channelData);
            socket.send(JSON.stringify({ audio: base64 }));
          };

          setMicActive(true);
        } catch {
          setMicActive(false);
        }
      }
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data as string) as {
          type?: string;
          audio?: string;
          text?: string;
          extracted?: ExtractedCropData;
          error?: string;
        };

        if (msg.type === 'ready') {
          setStatus('connected');
          setStatusMessage(
            micStream
              ? 'Live voice conversation active. Describe your crop, quantity, location, harvest date, and price.'
              : `Live session connected.${micErrorNote}`
          );
        } else if (msg.type === 'audio' && msg.audio) {
          playPcmChunk(msg.audio);
        } else if (msg.type === 'inputTranscript' && msg.text) {
          appendTranscript('farmer', msg.text);
        } else if (msg.type === 'outputTranscript' && msg.text) {
          appendTranscript('assistant', msg.text);
        } else if (msg.type === 'interrupted') {
          stopScheduledPlayback();
        } else if (msg.type === 'extracted' && msg.extracted) {
          onExtractedRef.current(msg.extracted);
        } else if (msg.type === 'error') {
          setErrorMessage(msg.error || 'Live voice session error.');
          setStatus('error');
        } else if (msg.type === 'closed') {
          setStatus((prev) => (prev === 'error' ? prev : 'idle'));
          setStatusMessage('Voice conversation ended.');
          cleanupSession();
        }
      } catch {
        // Ignore malformed messages
      }
    };

    ws.onerror = () => {
      setErrorMessage('Could not connect to the Live API WebSocket server.');
      setStatus('error');
      cleanupSession();
    };

    ws.onclose = () => {
      setStatus((prev) => (prev === 'error' ? prev : 'idle'));
      setMicActive(false);
    };
  }

  function stopConversation() {
    cleanupSession();
    setStatus('idle');
    setStatusMessage('Voice conversation ended. Start again anytime.');
  }

  function handleSendTextTurn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = textTurn.trim();
    if (!trimmed) return;
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;

    ws.send(JSON.stringify({ text: trimmed }));
    appendTranscript('farmer', `${trimmed}\n`);
    setTextTurn('');
  }

  const isLive = status === 'connecting' || status === 'connected';

  return (
    <div data-testid="live-voice-panel" className="mt-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-slate-900">
            {status === 'connected'
              ? micActive
                ? 'Microphone streaming to Gemini Live'
                : 'Live session connected (text fallback ready)'
              : status === 'connecting'
                ? 'Connecting live audio...'
                : 'Real-time voice conversation (gemini-4-live)'}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">{statusMessage}</p>
        </div>

        {isLive ? (
          <button
            type="button"
            onClick={stopConversation}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-red-600 px-3.5 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
            <span>End Voice Chat</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={startConversation}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-emerald-700 px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <Mic className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Start Voice Chat</span>
          </button>
        )}
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
        >
          {errorMessage}
        </p>
      )}

      {turns.length > 0 && (
        <div
          aria-live="polite"
          className="max-h-44 space-y-2 overflow-y-auto rounded-md border border-slate-200 bg-white p-3 text-xs"
        >
          {turns.map((turn) => (
            <div key={turn.id} className="leading-relaxed">
              <span
                className={`font-semibold ${
                  turn.speaker === 'farmer' ? 'text-slate-900' : 'text-emerald-800'
                }`}
              >
                {turn.speaker === 'farmer' ? 'Farmer: ' : 'Assistant: '}
              </span>
              <span className="text-slate-700">{turn.text}</span>
            </div>
          ))}
        </div>
      )}

      {status === 'connected' && (
        <form onSubmit={handleSendTextTurn} className="flex gap-2">
          <label htmlFor="live-text-turn" className="sr-only">
            Send text message to live voice session
          </label>
          <input
            id="live-text-turn"
            type="text"
            value={textTurn}
            onChange={(e) => setTextTurn(e.target.value)}
            placeholder="Or type a message during live session..."
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 focus:outline-emerald-700"
          />
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            <Send className="h-3 w-3" aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>
      )}
    </div>
  );
}
