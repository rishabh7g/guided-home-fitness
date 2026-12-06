import '@testing-library/jest-dom/vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { vi } from 'vitest';

class MockSpeechSynthesisUtterance {
  text: string;
  lang = 'en-US';
  rate = 1;
  pitch = 1;
  volume = 1;
  voice: SpeechSynthesisVoice | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

Object.defineProperty(window, 'SpeechSynthesisUtterance', {
  writable: true,
  value: MockSpeechSynthesisUtterance,
});

Object.defineProperty(window, 'speechSynthesis', {
  writable: true,
  value: {
    speak: vi.fn(),
    cancel: vi.fn(),
    getVoices: vi.fn(() => []),
  },
});

vi.stubGlobal('fetch', (input: RequestInfo | URL) => {
  const url = String(input).replace(/^\.\//, '').replace(/^\/+/, '');
  const fullPath = resolve(process.cwd(), 'public', url);
  const body = readFileSync(fullPath, 'utf8');
  return Promise.resolve(
    new Response(body, {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  );
});
