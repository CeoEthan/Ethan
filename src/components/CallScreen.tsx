import { useState, useRef, useEffect } from 'react';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Send,
  PhoneCall,
  Volume2,
  VolumeX,
  MessageSquare,
  Radio,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { createContext, respond, type ReceptionistContext } from '@/lib/receptionist';
import { speak, stopSpeaking, createRecognizer, speechSupported, recognitionSupported } from '@/lib/speech';
import type { Business, TranscriptMessage, LeadDraft } from '@/lib/types';

interface CallScreenProps {
  business: Business;
  userId: string;
  onCallSaved: () => void;
}

type Mode = 'choice' | 'voice' | 'text';

export default function CallScreen({ business, userId, onCallSaved }: CallScreenProps) {
  const [mode, setMode] = useState<Mode>('choice');
  const [active, setActive] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [saved, setSaved] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [interim, setInterim] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const ctxRef = useRef<ReceptionistContext | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognizerRef = useRef<ReturnType<typeof createRecognizer>>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [transcript]);

  useEffect(() => {
    return () => {
      recognizerRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  function push(role: 'caller' | 'receptionist', text: string) {
    setTranscript((t) => [...t, { role, text, at: new Date().toISOString() }]);
  }

  function startCall() {
    setTranscript([]);
    setSaved(false);
    setMicError(null);
    ctxRef.current = createContext(business);
    setActive(true);
    const greeting = business.greeting;
    if (mode === 'voice') {
      // Safari only allows speech to start inside the user's tap — speak now,
      // then listen for the reply when the greeting finishes.
      setSpeaking(true);
      push('receptionist', greeting);
      speak(greeting, {
        onStart: () => setSpeaking(true),
        onEnd: () => {
          setSpeaking(false);
          startListening();
        },
      });
    } else {
      setThinking(true);
      setTimeout(() => {
        push('receptionist', greeting);
        setThinking(false);
      }, 700);
    }
  }

  function startListening() {
    if (mode !== 'voice' || !active) return;
    setInterim('');
    setMicError(null);
    const recognizer = createRecognizer({
      onInterim: (text) => setInterim(text),
      onResult: (finalText) => {
        setInterim('');
        processCallerTurn(finalText);
      },
      onEnd: () => setListening(false),
      onError: (code) => {
        setListening(false);
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setMicError('Microphone access was blocked. Allow it in your browser settings, or use text mode.');
        } else if (code === 'no-speech') {
          // Harmless — caller just didn't speak in time.
        } else if (code !== 'aborted') {
          setMicError('Voice input hiccup — tap the mic to try again, or type instead.');
        }
      },
    });
    if (!recognizer) return;
    recognizerRef.current = recognizer;
    try {
      recognizer.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }

  function stopListening() {
    recognizerRef.current?.stop();
    setListening(false);
  }

  function processCallerTurn(text: string) {
    if (!ctxRef.current || thinking || speaking) return;
    push('caller', text);
    setThinking(true);

    setTimeout(() => {
      if (!ctxRef.current) return;
      const reply = respond(text, ctxRef.current);
      push('receptionist', reply.text);
      setThinking(false);
      if (mode === 'voice' && voiceOn) {
        speak(reply.text, { onStart: () => setSpeaking(true), onEnd: () => {
          setSpeaking(false);
          startListening();
        } });
      }
    }, 600 + Math.random() * 500);
  }

  function handleSend(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || thinking || !active) return;
    setInput('');
    processCallerTurn(text);
  }

  async function endCall() {
    setActive(false);
    stopListening();
    stopSpeaking();
    setSpeaking(false);
    setListening(false);

    // A call only counts as saved if the caller confirmed their details
    const ctx = ctxRef.current;
    if (ctx && ctx.confirmed && transcript.length > 2 && !saved) {
      const draft: LeadDraft = ctx.lead;
      const { data: callData } = await supabase
        .from('calls')
        .insert({ user_id: userId, business_id: business.id, transcript })
        .select()
        .maybeSingle();

      await supabase.from('leads').insert({
        user_id: userId,
        call_id: callData?.id ?? null,
        ...draft,
      });

      setSaved(true);
      onCallSaved();
    }
    setTranscript([]);
    setInterim('');
    ctxRef.current = null;
  }

  function backToChoice() {
    endCall();
    setMode('choice');
  }

  const canRecognize = recognitionSupported();
  const canSpeak = speechSupported();

  return (
    <div className="flex flex-col h-full">
      {/* Mode chooser */}
      {!active && mode === 'choice' && (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <div className="relative mb-8">
            <div className="w-24 h-24 rounded-full bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
              <PhoneCall className="w-10 h-10 text-teal-400" />
            </div>
            <span className="absolute -bottom-1 -right-1 bg-amber-500/90 text-amber-950 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide">
              Simulated
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Call {business.name}</h2>
          <p className="text-slate-400 mb-8 max-w-sm">
            Practice a phone call with your AI receptionist. It answers questions and
            captures the caller's name, phone, service, details and urgency.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
            <button
              onClick={() => {
                setMode('voice');
                startCall();
              }}
              disabled={!canRecognize || !canSpeak}
              title={canRecognize ? 'Talk out loud, hear replies' : 'Voice not supported in this browser — use text mode'}
              className="flex-1 bg-teal-500 hover:bg-teal-400 disabled:opacity-40 disabled:hover:scale-100 text-slate-950 font-semibold px-6 py-3.5 rounded-full transition-all hover:scale-105 flex items-center justify-center gap-2"
            >
              <Phone className="w-5 h-5" />
              Voice Call
            </button>
            <button
              onClick={() => {
                setMode('text');
                startCall();
              }}
              className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold px-6 py-3.5 rounded-full transition-all flex items-center justify-center gap-2"
            >
              <MessageSquare className="w-5 h-5" />
              Text Call
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-6 max-w-sm">
            Voice mode speaks out loud and listens automatically — like a real call. Text mode
            is the backup. Neither connects to a real phone number.
          </p>
        </div>
      )}

      {saved && !active && mode !== 'choice' && (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <div className="w-20 h-20 rounded-full bg-teal-500/10 border border-teal-500/20 flex items-center justify-center mb-6">
            <PhoneCall className="w-9 h-9 text-teal-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Lead saved</h2>
          <p className="text-slate-400 mb-8">
            The caller's information is in your Leads list and the owner notification is
            in the demo inbox.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => {
                setMode('voice');
                setSaved(false);
                startCall();
              }}
              className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold px-6 py-3 rounded-full transition-all hover:scale-105 flex items-center gap-2"
            >
              <Phone className="w-5 h-5" />
              Another Voice Call
            </button>
            <button
              onClick={() => {
                setMode('choice');
                setSaved(false);
              }}
              className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold px-6 py-3 rounded-full transition-all flex items-center gap-2"
            >
              Back to Call Options
            </button>
          </div>
        </div>
      )}

      {active && mode === 'voice' && (
        <div className="flex flex-col h-full bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-slate-800/50 border-b border-slate-700">
            <div>
              <p className="text-sm font-semibold text-white">{business.name}</p>
              <p className="text-xs text-slate-400">{business.phone}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setVoiceOn(!voiceOn);
                  if (voiceOn) stopSpeaking();
                }}
                title={voiceOn ? 'Mute receptionist voice' : 'Unmute receptionist voice'}
                className="p-2 rounded-full bg-slate-700 text-slate-300 hover:bg-slate-600 transition-colors"
              >
                {voiceOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <span className="bg-amber-500/20 text-amber-400 text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wide border border-amber-500/30">
                Simulated
              </span>
            </div>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center p-6 relative overflow-hidden">
            {/* Pulsing orb — the "voice" of the receptionist */}
            <div className="relative flex items-center justify-center mb-10">
              {(listening || speaking || thinking) && (
                <>
                  <span
                    className={`absolute rounded-full animate-ping ${
                      speaking ? 'bg-teal-500/30' : 'bg-teal-500/20'
                    }`}
                    style={{ width: 160, height: 160, animationDuration: speaking ? '1s' : '1.6s' }}
                  />
                  <span
                    className={`absolute rounded-full animate-ping ${
                      speaking ? 'bg-teal-500/20' : 'bg-teal-500/10'
                    }`}
                    style={{ width: 160, height: 160, animationDuration: speaking ? '1.6s' : '2.4s' }}
                  />
                </>
              )}
              <div
                className={`w-28 h-28 rounded-full flex items-center justify-center transition-all duration-300 ${
                  speaking
                    ? 'bg-teal-500/25 border-2 border-teal-400 scale-105'
                    : listening
                      ? 'bg-red-500/15 border-2 border-red-400'
                      : thinking
                        ? 'bg-slate-700/40 border-2 border-slate-500'
                        : 'bg-slate-800 border-2 border-slate-600'
                }`}
              >
                {speaking ? (
                  <Volume2 className="w-12 h-12 text-teal-300" />
                ) : listening ? (
                  <Mic className="w-12 h-12 text-red-400" />
                ) : (
                  <PhoneCall className="w-12 h-12 text-slate-400" />
                )}
              </div>
            </div>

            <p className="text-lg text-white font-medium text-center min-h-[3.5rem] px-4 max-w-md">
              {speaking
                ? 'Receptionist is speaking...'
                : listening
                  ? interim || 'Listening... speak now'
                  : thinking
                    ? 'Thinking...'
                    : micError ?? 'Say something'}
            </p>
            {micError && (
              <button
                onClick={() => {
                  setMicError(null);
                  startListening();
                }}
                className="mt-3 text-sm text-teal-400 hover:text-teal-300 font-medium"
              >
                Try again
              </button>
            )}
          </div>

          <div className="px-4 pb-2">
            <button
              onClick={() => {
                stopListening();
                stopSpeaking();
                setSpeaking(false);
                setMode('text');
              }}
              className="w-full flex items-center justify-center gap-2 text-xs text-slate-400 hover:text-slate-200 py-2 transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Switch to text mode
            </button>
          </div>

          <button
            onClick={endCall}
            className="w-full bg-red-600 hover:bg-red-500 text-white font-semibold py-3.5 flex items-center justify-center gap-2 transition-colors"
          >
            <PhoneOff className="w-4 h-4" />
            End Call
          </button>
        </div>
      )}

      {active && mode === 'text' && (
        <div className="flex flex-col h-full bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-slate-800/50 border-b border-slate-700">
            <div>
              <p className="text-sm font-semibold text-white">{business.name}</p>
              <p className="text-xs text-slate-400">{business.phone}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setVoiceOn(!voiceOn);
                  if (voiceOn) stopSpeaking();
                }}
                title={voiceOn ? 'Mute spoken replies' : 'Unmute spoken replies'}
                className="p-2 rounded-full bg-slate-700 text-slate-300 hover:bg-slate-600 transition-colors"
              >
                {voiceOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                onClick={() => {
                  setMode('voice');
                  setInterim('');
                }}
                title="Switch to voice call"
                className="p-2 rounded-full bg-slate-700 text-slate-300 hover:bg-slate-600 transition-colors"
              >
                <Radio className="w-4 h-4" />
              </button>
              <span className="bg-amber-500/20 text-amber-400 text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wide border border-amber-500/30">
                Simulated
              </span>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {transcript.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'caller' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'caller'
                      ? 'bg-teal-500 text-slate-950 rounded-br-md'
                      : 'bg-slate-800 text-slate-100 rounded-bl-md'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {thinking && (
              <div className="flex justify-start">
                <div className="bg-slate-800 px-4 py-3 rounded-2xl rounded-bl-md">
                  <div className="flex gap-1">
                    {[0, 1, 2].map((d) => (
                      <span
                        key={d}
                        className="w-2 h-2 rounded-full bg-slate-500 animate-bounce"
                        style={{ animationDelay: `${d * 0.15}s` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="border-t border-slate-700 p-3 flex items-center gap-2 bg-slate-800/50">
            {canRecognize && (
              <button
                type="button"
                onClick={() => {
                  if (listening) {
                    stopListening();
                  } else {
                    setMode('voice');
                    setInterim('');
                  }
                }}
                title={listening ? 'Stop listening' : 'Switch to voice mode'}
                className={`p-2.5 rounded-full transition-colors ${
                  listening
                    ? 'bg-red-500 text-white animate-pulse'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
            )}
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? 'Listening...' : 'Type your answer...'}
              className="flex-1 bg-slate-800 border border-slate-700 rounded-full px-4 py-2.5 text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || thinking}
              className="bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 p-2.5 rounded-full transition-colors"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>

          <button
            onClick={backToChoice}
            className="w-full bg-red-600 hover:bg-red-500 text-white font-semibold py-3 flex items-center justify-center gap-2 transition-colors"
          >
            <PhoneOff className="w-4 h-4" />
            End Call
          </button>
        </div>
      )}
    </div>
  );
}
