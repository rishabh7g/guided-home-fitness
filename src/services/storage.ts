import type { SessionCursor } from '../engine/sessionMachine';
import type { WorkoutDay } from '../types/workout';

const KEYS = {
  NEXT_DAY_ID: 'ghf_next_day_id',
  ACTIVE_SESSION: 'ghf_active_session',
  VOICE_MUTED: 'ghf_voice_muted',
} as const;

export interface ActiveSessionCheckpoint {
  cursor: SessionCursor;
  remainingSec: number | null;
  elapsedSec: number;
  savedDate: string;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function safeRemoveItem(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

export function getScheduledDayId(days: WorkoutDay[]): string {
  const stored = safeGetItem(KEYS.NEXT_DAY_ID);
  if (stored && days.some((d) => d.id === stored)) {
    return stored;
  }
  return days[0]?.id ?? 'day_1';
}

export function setScheduledDayId(dayId: string): void {
  safeSetItem(KEYS.NEXT_DAY_ID, dayId);
}

export function rotateToNextDay(days: WorkoutDay[], completedDayId: string): string {
  if (days.length === 0) return completedDayId;
  const idx = days.findIndex((d) => d.id === completedDayId);
  const nextIndex = idx === -1 ? 0 : (idx + 1) % days.length;
  const nextId = days[nextIndex].id;
  setScheduledDayId(nextId);
  return nextId;
}

export function saveCheckpoint(
  checkpoint: Omit<ActiveSessionCheckpoint, 'savedDate'>,
  date: Date = new Date()
): void {
  if (checkpoint.cursor.stage === 'complete') {
    clearCheckpoint();
    return;
  }
  const payload: ActiveSessionCheckpoint = {
    ...checkpoint,
    savedDate: getLocalDateKey(date),
  };
  safeSetItem(KEYS.ACTIVE_SESSION, JSON.stringify(payload));
}

export function loadSameDayCheckpoint(
  days: WorkoutDay[],
  date: Date = new Date()
): ActiveSessionCheckpoint | null {
  const raw = safeGetItem(KEYS.ACTIVE_SESSION);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as ActiveSessionCheckpoint;
    const today = getLocalDateKey(date);
    const validDay = days.find((d) => d.id === parsed.cursor?.dayId);

    if (
      !parsed ||
      parsed.savedDate !== today ||
      !parsed.cursor ||
      parsed.cursor.stage === 'complete' ||
      !['both', 'left', 'right'].includes(parsed.cursor.side) ||
      !validDay ||
      parsed.cursor.exerciseIndex < 0 ||
      parsed.cursor.exerciseIndex >= validDay.exercises.length
    ) {
      clearCheckpoint();
      return null;
    }

    return parsed;
  } catch {
    clearCheckpoint();
    return null;
  }
}

export function clearCheckpoint(): void {
  safeRemoveItem(KEYS.ACTIVE_SESSION);
}

export function getSavedMuted(): boolean {
  return safeGetItem(KEYS.VOICE_MUTED) === 'true';
}

export function setSavedMuted(muted: boolean): void {
  safeSetItem(KEYS.VOICE_MUTED, muted ? 'true' : 'false');
}
