export interface SpeakOptions {
  onStart?: () => void;
  onEnd?: () => void;
}

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function recognitionSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)
  );
}

let cachedVoices: SpeechSynthesisVoice[] = [];

function pickVoice(): SpeechSynthesisVoice | null {
  const all = window.speechSynthesis.getVoices();
  if (all.length) cachedVoices = all;
  return (
    cachedVoices.find((v) => v.lang === 'en-CA') ||
    cachedVoices.find((v) => v.lang === 'en-US') ||
    cachedVoices.find((v) => v.lang.startsWith('en')) ||
    cachedVoices[0] ||
    null
  );
}

export function speak(text: string, opts: SpeakOptions = {}): void {
  if (!speechSupported()) {
    opts.onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-CA';
  utterance.rate = 1;
  utterance.pitch = 1;
  const voice = pickVoice();
  if (voice) utterance.voice = voice;
  utterance.onstart = () => opts.onStart?.();
  utterance.onend = () => opts.onEnd?.();
  utterance.onerror = () => opts.onEnd?.();
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (speechSupported()) window.speechSynthesis.cancel();
}

export interface RecognizerHandlers {
  onResult: (finalText: string) => void;
  onInterim: (text: string) => void;
  onEnd: () => void;
  onError: (code: string) => void;
}

export interface Recognizer {
  start: () => void;
  stop: () => void;
}

export function createRecognizer(handlers: RecognizerHandlers): Recognizer | null {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SR) return null;

  // Safari is unreliable with reused instances — a fresh one per turn.
  const rec = new SR();
  rec.lang = 'en-CA';
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;

  let finalText = '';

  rec.onresult = (event: any) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) {
        finalText += res[0].transcript;
      } else {
        interim += res[0].transcript;
      }
    }
    if (interim) handlers.onInterim(interim);
    if (finalText) handlers.onInterim('');
  };

  rec.onend = () => {
    if (finalText.trim()) handlers.onResult(finalText.trim());
    handlers.onEnd();
  };

  rec.onerror = (event: any) => {
    handlers.onError(event?.error ?? 'unknown');
  };

  return {
    start: () => rec.start(),
    stop: () => {
      try {
        rec.stop();
      } catch {
        /* already stopped */
      }
    },
  };
}
