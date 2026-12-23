import type { SessionCursor } from '../engine/sessionMachine';
import type { ExerciseItem, RoutineMode, Weekday, WorkoutDay, WorkoutProfile } from '../types/workout';

const KEYS = {
  ACTIVE_PROFILE_ID: 'ghf_active_profile_id',
  VOICE_MUTED: 'ghf_voice_muted',
} as const;

function nextDayKey(profileId: string): string {
  return `ghf_profile_${profileId}_next_day_id`;
}

function activeSessionKey(profileId: string): string {
  return `ghf_profile_${profileId}_active_session`;
}

function exerciseOrderKey(profileId: string, dayId: string): string {
  return `ghf_profile_${profileId}_order_${dayId}`;
}

function routineModeKey(profileId: string): string {
  return `ghf_profile_${profileId}_routine_mode`;
}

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

export function getSavedProfileId(): string | null {
  return safeGetItem(KEYS.ACTIVE_PROFILE_ID);
}

export function setSavedProfileId(profileId: string | null): void {
  if (profileId) {
    safeSetItem(KEYS.ACTIVE_PROFILE_ID, profileId);
  } else {
    safeRemoveItem(KEYS.ACTIVE_PROFILE_ID);
  }
}

/**
 * Updates the browser URL `?profile=<id>` parameter without reloading,
 * so each user can bookmark their own workout page.
 */
export function setUrlProfileParam(profileId: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (profileId) {
      url.searchParams.set('profile', profileId);
    } else {
      url.searchParams.delete('profile');
    }
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState(null, '', nextUrl);
  } catch {
    // Ignore history API errors
  }
}

/**
 * Checks for `?profile=<id>` on initial launch, validates against known profiles,
 * persists it, and keeps the valid parameter in the URL for bookmarking.
 */
export function consumeUrlProfileParam(validIds: string[]): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const url = new URL(window.location.href);
    const param = url.searchParams.get('profile');
    if (!param) return null;

    const normalized = param.trim().toLowerCase();
    const matched = validIds.find((id) => id.toLowerCase() === normalized) ?? null;

    if (matched) {
      setUrlProfileParam(matched);
      setSavedProfileId(matched);
    } else {
      setUrlProfileParam(null);
    }
    return matched;
  } catch {
    return null;
  }
}

const WEEKDAYS: Weekday[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

export function getWeekdayKey(date: Date = new Date()): Weekday {
  return WEEKDAYS[date.getDay()];
}

export function getWeekdayScheduledDayId(
  profile: WorkoutProfile,
  date: Date = new Date()
): string | null {
  if (profile.scheduleMode !== 'weekday' || !profile.weeklySchedule) {
    return null;
  }
  return profile.weeklySchedule[getWeekdayKey(date)] ?? null;
}

export function getScheduledDayId(profileId: string, days: WorkoutDay[]): string {
  const stored = safeGetItem(nextDayKey(profileId));
  if (stored && days.some((d) => d.id === stored)) {
    return stored;
  }
  return days[0]?.id ?? 'day_1';
}

export function setScheduledDayId(profileId: string, dayId: string): void {
  safeSetItem(nextDayKey(profileId), dayId);
}

export function rotateToNextDay(
  profileId: string,
  days: WorkoutDay[],
  completedDayId: string
): string {
  if (days.length === 0) return completedDayId;
  const idx = days.findIndex((d) => d.id === completedDayId);
  const nextIndex = idx === -1 ? 0 : (idx + 1) % days.length;
  const nextId = days[nextIndex].id;
  setScheduledDayId(profileId, nextId);
  return nextId;
}

export function getSavedExerciseOrder(profileId: string, dayId: string): string[] | null {
  const raw = safeGetItem(exerciseOrderKey(profileId, dayId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string')) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setSavedExerciseOrder(
  profileId: string,
  dayId: string,
  order: string[] | null
): void {
  const key = exerciseOrderKey(profileId, dayId);
  if (order && order.length > 0) {
    safeSetItem(key, JSON.stringify(order));
  } else {
    safeRemoveItem(key);
  }
}

export function getSavedRoutineMode(profileId: string): RoutineMode {
  const raw = safeGetItem(routineModeKey(profileId));
  return raw === 'quick' ? 'quick' : 'full';
}

export function setSavedRoutineMode(profileId: string, mode: RoutineMode): void {
  safeSetItem(routineModeKey(profileId), mode);
}

export function applyExerciseOrder(
  exercises: ExerciseItem[],
  savedOrder: string[] | null
): ExerciseItem[] {
  if (!savedOrder || savedOrder.length === 0) {
    return exercises;
  }
  const byId = new Map(exercises.map((ex) => [ex.id, ex]));
  const ordered: ExerciseItem[] = [];
  const seen = new Set<string>();

  for (const id of savedOrder) {
    if (seen.has(id)) continue;
    const found = byId.get(id);
    if (found) {
      ordered.push(found);
      seen.add(id);
    }
  }

  for (const ex of exercises) {
    if (!seen.has(ex.id)) {
      ordered.push(ex);
    }
  }

  return ordered;
}

export function resolveDayExercises(
  day: WorkoutDay,
  savedOrder: string[] | null,
  mode: RoutineMode
): WorkoutDay {
  const reordered = applyExerciseOrder(day.exercises, savedOrder);
  if (mode === 'quick') {
    const coreOnly = reordered.filter((ex) => !ex.optional);
    if (coreOnly.length > 0) {
      return {
        ...day,
        exercises: coreOnly,
      };
    }
  }
  return {
    ...day,
    exercises: reordered,
  };
}

export function saveCheckpoint(
  profileId: string,
  checkpoint: Omit<ActiveSessionCheckpoint, 'savedDate'>,
  date: Date = new Date()
): void {
  if (checkpoint.cursor.stage === 'complete') {
    clearCheckpoint(profileId);
    return;
  }
  const payload: ActiveSessionCheckpoint = {
    ...checkpoint,
    savedDate: getLocalDateKey(date),
  };
  safeSetItem(activeSessionKey(profileId), JSON.stringify(payload));
}

export function loadSameDayCheckpoint(
  profileId: string,
  days: WorkoutDay[],
  date: Date = new Date()
): ActiveSessionCheckpoint | null {
  const raw = safeGetItem(activeSessionKey(profileId));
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
      clearCheckpoint(profileId);
      return null;
    }

    return parsed;
  } catch {
    clearCheckpoint(profileId);
    return null;
  }
}

export function clearCheckpoint(profileId: string): void {
  safeRemoveItem(activeSessionKey(profileId));
}

export function getSavedMuted(): boolean {
  return safeGetItem(KEYS.VOICE_MUTED) === 'true';
}

export function setSavedMuted(muted: boolean): void {
  safeSetItem(KEYS.VOICE_MUTED, muted ? 'true' : 'false');
}
