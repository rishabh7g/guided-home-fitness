import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  advanceCursor,
  createInitialCursor,
  getCurrentExercise,
  getCurrentStep,
  getStageDurationSec,
  getUpNextPreview,
  stepBackCursor,
} from '../engine/sessionMachine';
import {
  clearCheckpoint,
  getScheduledDayId,
  loadSameDayCheckpoint,
  rotateToNextDay,
  saveCheckpoint,
} from '../services/storage';
import type { WorkoutProfile, WorkoutProfileSummary } from '../types/workout';
import { extractYouTubeId } from '../utils/assets';

const profilesIndex = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/data/profiles/index.json'), 'utf8')
) as WorkoutProfileSummary[];

const elenaProfile = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/data/profiles/elena.json'), 'utf8')
) as WorkoutProfile;

describe('synced profiles JSON & exercise assets', () => {
  it('validates index.json, elena.json 2/4/2 structure, timed schema, YouTube URLs, and public/ images', () => {
    expect(profilesIndex.length).toBeGreaterThanOrEqual(1);
    expect(profilesIndex.some((p) => p.id === 'elena')).toBe(true);
    expect(elenaProfile.days).toHaveLength(2);

    for (const day of elenaProfile.days) {
      expect(day.exercises.length).toBe(8);
      expect(day.exercises.filter((e) => e.phase === 'warmup')).toHaveLength(2);
      expect(day.exercises.filter((e) => e.phase === 'main')).toHaveLength(4);
      expect(day.exercises.filter((e) => e.phase === 'cooldown')).toHaveLength(2);

      for (const ex of day.exercises) {
        expect(ex.sets).toBeGreaterThanOrEqual(1);
        expect(ex.steps.length).toBeGreaterThanOrEqual(1);

        for (const step of ex.steps) {
          expect(step.type).toBe('time');
          expect(step.durationSec).toBeGreaterThan(0);
        }

        for (const imgPath of ex.images) {
          const fullPath = resolve(process.cwd(), 'public', imgPath);
          expect(existsSync(fullPath), `Missing image asset: ${fullPath}`).toBe(true);
        }

        if (ex.youtubeUrl) {
          expect(extractYouTubeId(ex.youtubeUrl)).toBeTruthy();
        }
      }
    }
  });
});

describe('sessionMachine state transitions', () => {
  it('walks Day 1 completely with 4 main exercises, Left/Right flow, compound #6, and final #8 completion', () => {
    const day1 = elenaProfile.days[0];
    let cursor = createInitialCursor(day1);
    const trace: string[] = [];

    let guard = 0;
    while (cursor.stage !== 'complete' && guard < 250) {
      guard += 1;
      const ex = getCurrentExercise(day1, cursor);
      const step = getCurrentStep(day1, cursor);
      const dur = getStageDurationSec(day1, cursor);
      trace.push(
        `${ex.id}|set${cursor.setIndex + 1}|step${cursor.stepIndex}|${cursor.side}|${cursor.stage}|dur=${dur}|${step.type}`
      );
      cursor = advanceCursor(day1, cursor);
    }

    expect(cursor.stage).toBe('complete');
    expect(guard).toBeLessThan(250);

    // Partial Wall Slides d1_4: 2 sets of 30s
    const d1_4_Trace = trace.filter((entry) => entry.startsWith('d1_4|'));
    expect(d1_4_Trace).toEqual([
      'd1_4|set1|step0|both|get_ready|dur=5|time',
      'd1_4|set1|step0|both|active|dur=30|time',
      'd1_4|set1|step0|both|rest|dur=90|time',
      'd1_4|set2|step0|both|get_ready|dur=5|time',
      'd1_4|set2|step0|both|active|dur=30|time',
      'd1_4|set2|step0|both|rest|dur=90|time',
    ]);

    // Standing Glute Kickbacks d1_5: 2 sets of 20s Left -> 5s switch -> 20s Right -> 90s Rest
    const d1_5_Trace = trace.filter((entry) => entry.startsWith('d1_5|'));
    expect(d1_5_Trace).toEqual([
      'd1_5|set1|step0|left|get_ready|dur=5|time',
      'd1_5|set1|step0|left|active|dur=20|time',
      'd1_5|set1|step0|right|switch_side|dur=5|time',
      'd1_5|set1|step0|right|active|dur=20|time',
      'd1_5|set1|step0|right|rest|dur=90|time',
      'd1_5|set2|step0|left|get_ready|dur=5|time',
      'd1_5|set2|step0|left|active|dur=20|time',
      'd1_5|set2|step0|right|switch_side|dur=5|time',
      'd1_5|set2|step0|right|active|dur=20|time',
      'd1_5|set2|step0|right|rest|dur=90|time',
    ]);

    // Compound exercise d1_6: 2 sets of (25s Calf Raises -> 5s Get Ready -> 15s Left -> 5s Switch -> 15s Right -> 90s Rest)
    const d1_6_Trace = trace.filter((entry) => entry.startsWith('d1_6|'));
    expect(d1_6_Trace).toEqual([
      'd1_6|set1|step0|both|get_ready|dur=5|time',
      'd1_6|set1|step0|both|active|dur=25|time',
      'd1_6|set1|step1|left|get_ready|dur=5|time',
      'd1_6|set1|step1|left|active|dur=15|time',
      'd1_6|set1|step1|right|switch_side|dur=5|time',
      'd1_6|set1|step1|right|active|dur=15|time',
      'd1_6|set1|step1|right|rest|dur=90|time',
      'd1_6|set2|step0|both|get_ready|dur=5|time',
      'd1_6|set2|step0|both|active|dur=25|time',
      'd1_6|set2|step1|left|get_ready|dur=5|time',
      'd1_6|set2|step1|left|active|dur=15|time',
      'd1_6|set2|step1|right|switch_side|dur=5|time',
      'd1_6|set2|step1|right|active|dur=15|time',
      'd1_6|set2|step1|right|rest|dur=90|time',
    ]);

    // Bilateral stretch d1_7: 5s Get Ready -> 25s Left -> 5s Switch -> 25s Right -> 15s Rest
    const d1_7_Trace = trace.filter((entry) => entry.startsWith('d1_7|'));
    expect(d1_7_Trace).toEqual([
      'd1_7|set1|step0|left|get_ready|dur=5|time',
      'd1_7|set1|step0|left|active|dur=25|time',
      'd1_7|set1|step0|right|switch_side|dur=5|time',
      'd1_7|set1|step0|right|active|dur=25|time',
      'd1_7|set1|step0|right|rest|dur=15|time',
    ]);

    // Final breathing d1_8 is timed 60s and finishes directly without rest
    const d1_8_Trace = trace.filter((entry) => entry.startsWith('d1_8|'));
    expect(d1_8_Trace).toEqual([
      'd1_8|set1|step0|both|get_ready|dur=5|time',
      'd1_8|set1|step0|both|active|dur=60|time',
    ]);
  });

  it('walks Day 2 completely including Firm Bed position transition preview during rest', () => {
    const day2 = elenaProfile.days[1];
    let cursor = createInitialCursor(day2);
    let sawMoveToFirmBedPreview = false;

    let guard = 0;
    while (cursor.stage !== 'complete' && guard < 250) {
      guard += 1;
      if (cursor.stage === 'rest') {
        const preview = getUpNextPreview(day2, cursor);
        if (preview?.isPositionChange && preview.exercise.position === 'Firm Bed') {
          sawMoveToFirmBedPreview = true;
        }
      }
      cursor = advanceCursor(day2, cursor);
    }

    expect(cursor.stage).toBe('complete');
    expect(sawMoveToFirmBedPreview).toBe(true);
  });

  it('stepBackCursor rewinds cleanly across Left/Right and timed stages and returns null at start', () => {
    const day1 = elenaProfile.days[0];
    let cursor = createInitialCursor(day1);

    expect(stepBackCursor(day1, cursor)).toBeNull();

    cursor = advanceCursor(day1, cursor);
    expect(stepBackCursor(day1, cursor)).toBeNull();

    cursor = advanceCursor(day1, cursor);
    const rewoundFromRest = stepBackCursor(day1, cursor);
    expect(rewoundFromRest?.exerciseIndex).toBe(0);
    expect(rewoundFromRest?.stage).toBe('get_ready');

    let stretchCursor = createInitialCursor(day1);
    while (
      !(
        getCurrentExercise(day1, stretchCursor).id === 'd1_7' &&
        stretchCursor.stage === 'switch_side'
      )
    ) {
      stretchCursor = advanceCursor(day1, stretchCursor);
    }
    const backToLeft = stepBackCursor(day1, stretchCursor);
    expect(backToLeft?.side).toBe('left');
    expect(backToLeft?.stage).toBe('active');
  });
});

describe('per-profile storage rotation and same-day checkpoint recovery', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('isolates scheduled day rotation and checkpoints across profiles', () => {
    expect(getScheduledDayId('elena', elenaProfile.days)).toBe('day_1');
    expect(getScheduledDayId('other', elenaProfile.days)).toBe('day_1');

    rotateToNextDay('elena', elenaProfile.days, 'day_1');
    expect(getScheduledDayId('elena', elenaProfile.days)).toBe('day_2');
    expect(getScheduledDayId('other', elenaProfile.days)).toBe('day_1');

    const afterDay2 = rotateToNextDay('elena', elenaProfile.days, 'day_2');
    expect(afterDay2).toBe('day_1');
  });

  it('loads same-day checkpoints, discards stale checkpoints, and discards legacy side_1 values', () => {
    const today = new Date(2026, 11, 7, 10, 0, 0);
    const yesterday = new Date(2026, 11, 6, 18, 0, 0);

    const cursor = {
      dayId: 'day_1',
      exerciseIndex: 2,
      setIndex: 1,
      stepIndex: 0,
      side: 'both' as const,
      stage: 'active' as const,
    };

    saveCheckpoint('elena', { cursor, remainingSec: 32, elapsedSec: 320 }, today);
    expect(loadSameDayCheckpoint('elena', elenaProfile.days, today)?.cursor.exerciseIndex).toBe(2);
    expect(loadSameDayCheckpoint('other', elenaProfile.days, today)).toBeNull();

    const tomorrow = new Date(2026, 11, 8, 9, 0, 0);
    expect(loadSameDayCheckpoint('elena', elenaProfile.days, tomorrow)).toBeNull();

    saveCheckpoint('elena', { cursor, remainingSec: 30, elapsedSec: 120 }, yesterday);
    expect(loadSameDayCheckpoint('elena', elenaProfile.days, today)).toBeNull();

    window.localStorage.setItem(
      'ghf_profile_elena_active_session',
      JSON.stringify({
        cursor: { ...cursor, side: 'side_1' },
        remainingSec: 20,
        elapsedSec: 100,
        savedDate: '2026-12-07',
      })
    );
    expect(loadSameDayCheckpoint('elena', elenaProfile.days, today)).toBeNull();

    clearCheckpoint('elena');
  });
});
