import { getSavedMuted, setSavedMuted } from './storage';

let audioCtx: AudioContext | null = null;
let mutedState = typeof window !== 'undefined' ? getSavedMuted() : false;
let audioUnlocked = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  return audioCtx;
}

function selectEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredNames = ['Samantha', 'Karen', 'Daniel', 'Moira', 'Tessa', 'Serena', 'Alex'];
  for (const name of preferredNames) {
    const found = voices.find((v) => v.name.includes(name) && v.lang.startsWith('en'));
    if (found) return found;
  }

  const preferredLangs = ['en-AU', 'en-GB', 'en-IN', 'en-US'];
  for (const lang of preferredLangs) {
    const found = voices.find((v) => v.lang === lang && v.localService) || voices.find((v) => v.lang === lang);
    if (found) return found;
  }

  return voices.find((v) => v.lang.startsWith('en')) ?? null;
}

/**
 * Unlocks both Web Audio API and iOS Safari speechSynthesis from inside a direct tap handler.
 */
export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (ctx) {
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // Ignore Web Audio unlock issues on restricted platforms
    }
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window && !audioUnlocked) {
    try {
      const prime = new SpeechSynthesisUtterance('');
      prime.volume = 0;
      window.speechSynthesis.speak(prime);
    } catch {
      // Ignore speechSynthesis unlock errors
    }
  }

  audioUnlocked = true;
}

export function isMuted(): boolean {
  return mutedState;
}

export function setMuted(muted: boolean): void {
  mutedState = muted;
  setSavedMuted(muted);
  if (muted) {
    cancelSpeech();
  }
}

export function cancelSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export function speak(text: string, interrupt = true): void {
  if (mutedState || !text.trim()) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  try {
    if (interrupt) {
      window.speechSynthesis.cancel();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = selectEnglishVoice();
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'en-US';
    }
    utterance.rate = 0.92;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors
  }
}

function playTone(freqHz: number, durationSec: number, delaySec = 0, peakGain = 0.2): void {
  if (mutedState) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const startAt = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqHz, startAt);

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(peakGain, startAt + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + durationSec + 0.02);
  } catch {
    // Ignore audio oscillator errors
  }
}

export function playTickBeep(): void {
  playTone(660, 0.085, 0, 0.22);
}

export function playTransitionChime(isComplete = false): void {
  if (isComplete) {
    playTone(523.25, 0.16, 0, 0.22);
    playTone(659.25, 0.16, 0.14, 0.22);
    playTone(783.99, 0.28, 0.28, 0.24);
  } else {
    playTone(523.25, 0.14, 0, 0.2);
    playTone(659.25, 0.22, 0.12, 0.22);
  }
}
