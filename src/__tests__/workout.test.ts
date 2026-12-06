import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import workoutsJson from '../data/workouts.json';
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
import type { WorkoutProgram } from '../types/workout';
import { extractYouTubeId } from '../utils/assets';

const program = workoutsJson as WorkoutProgram;

describe('workouts.json schema & exercise assets', () => {
  it('validates all days, steps, YouTube URLs, and verifies all referenced images exist in public/', () => {
    expect(program.days).toHaveLength(2);

    for (const day of program.days) {
      expect(day.exercises.length).toBe(7);

      for (const ex of day.exercises) {
        expect(ex.sets).toBeGreaterThanOrEqual(1);
        expect(ex.steps.length).toBeGreaterThanOrEqual(1);

        for (const step of ex.steps) {
          if (step.type === 'time') {
            expect(step.durationSec).toBeGreaterThan(0);
          } else {
            expect(step.repsLabel).toBeTruthy();
          }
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
  it('walks Day 1 completely, including compound #5, bilateral stretch #6, and final #7 direct completion', () => {
    const day1 = program.days[0];
    let cursor = createInitialCursor(day1);
    const trace: string[] = [];

    let guard = 0;
    while (cursor.stage !== 'complete' && guard < 200) {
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
    expect(guard).toBeLessThan(200);

    // Compound exercise d1_5: 2 sets of (Reps -> Get Ready -> 15s Side 1 -> 5s Switch -> 15s Side 2 -> 90s Rest)
    const d1_5_Trace = trace.filter((entry) => entry.startsWith('d1_5|'));
    expect(d1_5_Trace).toEqual([
      'd1_5|set1|step0|both|active|dur=null|reps',
      'd1_5|set1|step1|side_1|get_ready|dur=5|time',
      'd1_5|set1|step1|side_1|active|dur=15|time',
      'd1_5|set1|step1|side_2|switch_side|dur=5|time',
      'd1_5|set1|step1|side_2|active|dur=15|time',
      'd1_5|set1|step1|side_2|rest|dur=90|time',
      'd1_5|set2|step0|both|active|dur=null|reps',
      'd1_5|set2|step1|side_1|get_ready|dur=5|time',
      'd1_5|set2|step1|side_1|active|dur=15|time',
      'd1_5|set2|step1|side_2|switch_side|dur=5|time',
      'd1_5|set2|step1|side_2|active|dur=15|time',
      'd1_5|set2|step1|side_2|rest|dur=90|time',
    ]);

    // Bilateral stretch d1_6: 5s Get Ready -> 25s Side 1 -> 5s Switch -> 25s Side 2 -> 15s Rest
    const d1_6_Trace = trace.filter((entry) => entry.startsWith('d1_6|'));
    expect(d1_6_Trace).toEqual([
      'd1_6|set1|step0|side_1|get_ready|dur=5|time',
      'd1_6|set1|step0|side_1|active|dur=25|time',
      'd1_6|set1|step0|side_2|switch_side|dur=5|time',
      'd1_6|set1|step0|side_2|active|dur=25|time',
      'd1_6|set1|step0|side_2|rest|dur=15|time',
    ]);

    // Final breathing d1_7 has no rest stage after it
    const d1_7_Trace = trace.filter((entry) => entry.startsWith('d1_7|'));
    expect(d1_7_Trace).toEqual(['d1_7|set1|step0|both|active|dur=null|reps']);
  });

  it('walks Day 2 completely including Firm Bed position transition preview during rest', () => {
    const day2 = program.days[1];
    let cursor = createInitialCursor(day2);
    let sawMoveToFirmBedPreview = false;

    let guard = 0;
    while (cursor.stage !== 'complete' && guard < 200) {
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

  it('stepBackCursor rewinds cleanly across stages without infinite loops and returns null at start', () => {
    const day1 = program.days[0];
    let cursor = createInitialCursor(day1);

    // At initial get_ready, stepping back returns null (back to Home)
    expect(stepBackCursor(day1, cursor)).toBeNull();

    // Advance to active and step back
    cursor = advanceCursor(day1, cursor); // active 60s
    expect(stepBackCursor(day1, cursor)).toBeNull();

    // Advance to rest after d1_1
    cursor = advanceCursor(day1, cursor); // rest 15s
    const rewoundFromRest = stepBackCursor(day1, cursor);
    expect(rewoundFromRest?.exerciseIndex).toBe(0);
    expect(rewoundFromRest?.stage).toBe('get_ready');

    // Test stepping back during switch_side / side_2 in d1_6
    let stretchCursor = createInitialCursor(day1);
    while (
      !(
        getCurrentExercise(day1, stretchCursor).id === 'd1_6' &&
        stretchCursor.stage === 'switch_side'
      )
    ) {
      stretchCursor = advanceCursor(day1, stretchCursor);
    }
    const backToSide1 = stepBackCursor(day1, stretchCursor);
    expect(backToSide1?.side).toBe('side_1');
    expect(backToSide1?.stage).toBe('active');
  });
});

describe('storage rotation and same-day checkpoint recovery', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('rotates Day 1 -> Day 2 -> Day 1 upon completion', () => {
    expect(getScheduledDayId(program.days)).toBe('day_1');
    const afterDay1 = rotateToNextDay(program.days, 'day_1');
    expect(afterDay1).toBe('day_2');
    expect(getScheduledDayId(program.days)).toBe('day_2');

    const afterDay2 = rotateToNextDay(program.days, 'day_2');
    expect(afterDay2).toBe('day_1');
    expect(getScheduledDayId(program.days)).toBe('day_1');
  });

  it('loads same-day checkpoints and discards stale checkpoints from previous days', () => {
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

    saveCheckpoint({ cursor, remainingSec: null, elapsedSec: 320 }, today);
    expect(loadSameDayCheckpoint(program.days, today)?.cursor.exerciseIndex).toBe(2);

    // Loading on the next day clears stale checkpoint
    const tomorrow = new Date(2026, 11, 8, 9, 0, 0);
    expect(loadSameDayCheckpoint(program.days, tomorrow)).toBeNull();

    // Saving yesterday and loading today returns null
    saveCheckpoint({ cursor, remainingSec: null, elapsedSec: 120 }, yesterday);
    expect(loadSameDayCheckpoint(program.days, today)).toBeNull();

    clearCheckpoint();
  });
});
