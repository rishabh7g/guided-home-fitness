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
  applyExerciseOrder,
  clearCheckpoint,
  getSavedExerciseOrder,
  getSavedRoutineMode,
  getScheduledDayId,
  getWeekdayScheduledDayId,
  loadSameDayCheckpoint,
  resolveDayExercises,
  rotateToNextDay,
  saveCheckpoint,
  setSavedExerciseOrder,
  setSavedRoutineMode,
} from '../services/storage';
import type { WorkoutProfile, WorkoutProfileSummary } from '../types/workout';
import { extractYouTubeId } from '../utils/assets';

const profilesIndex = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/data/profiles/index.json'), 'utf8')
) as WorkoutProfileSummary[];

const rekhaProfile = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/data/profiles/rekha.json'), 'utf8')
) as WorkoutProfile;

const bharatProfile = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/data/profiles/bharat.json'), 'utf8')
) as WorkoutProfile;

describe('synced profiles JSON & exercise assets', () => {
  it('validates index.json, rekha.json 4/4/3 structure, timed schema, YouTube URLs, and public/ images', () => {
    expect(profilesIndex.length).toBeGreaterThanOrEqual(1);
    expect(profilesIndex.some((p) => p.id === 'rekha')).toBe(true);
    expect(rekhaProfile.days).toHaveLength(4);
    expect(rekhaProfile.scheduleMode).toBe('weekday');

    for (const day of rekhaProfile.days) {
      expect(day.exercises.length).toBe(11);
      expect(day.exercises.filter((e) => e.phase === 'warmup')).toHaveLength(4);
      expect(day.exercises.filter((e) => e.phase === 'main')).toHaveLength(4);
      expect(day.exercises.filter((e) => e.phase === 'cooldown')).toHaveLength(3);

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

  it('validates bharat.json daily profile, quickCooldownDay, timed schema, and public/ images', () => {
    expect(profilesIndex.some((p) => p.id === 'bharat')).toBe(true);
    expect(bharatProfile.name).toBe('Bharat');
    expect(bharatProfile.scheduleMode).toBe('daily');
    expect(bharatProfile.allowReorder).toBe(true);
    expect(bharatProfile.days).toHaveLength(1);
    expect(bharatProfile.quickCooldownDay).toBeDefined();

    const warmupDay = bharatProfile.days[0];
    expect(warmupDay.exercises).toHaveLength(7);
    expect(warmupDay.exercises.filter((e) => e.optional)).toHaveLength(2);
    expect(warmupDay.exercises.filter((e) => !e.optional)).toHaveLength(5);

    for (const day of [warmupDay, bharatProfile.quickCooldownDay!]) {
      for (const ex of day.exercises) {
        expect(ex.restSec).toBe(0);
        expect(ex.sets).toBe(1);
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
  it('walks Day 1 completely with 3x90s main sets, Left/Right flow, compound #8, and final #11 completion', () => {
    const day1 = rekhaProfile.days[0];
    let cursor = createInitialCursor(day1);
    const trace: string[] = [];

    let guard = 0;
    while (cursor.stage !== 'complete' && guard < 350) {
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
    expect(guard).toBeLessThan(350);

    // Seated Knee Extensions d1_3b: 3 sets of 25s Left -> 5s switch -> 25s Right -> 90s Rest
    const d1_3b_Trace = trace.filter((entry) => entry.startsWith('d1_3b|'));
    expect(d1_3b_Trace).toEqual([
      'd1_3b|set1|step0|left|get_ready|dur=5|time',
      'd1_3b|set1|step0|left|active|dur=25|time',
      'd1_3b|set1|step0|right|switch_side|dur=5|time',
      'd1_3b|set1|step0|right|active|dur=25|time',
      'd1_3b|set1|step0|right|rest|dur=90|time',
      'd1_3b|set2|step0|left|get_ready|dur=5|time',
      'd1_3b|set2|step0|left|active|dur=25|time',
      'd1_3b|set2|step0|right|switch_side|dur=5|time',
      'd1_3b|set2|step0|right|active|dur=25|time',
      'd1_3b|set2|step0|right|rest|dur=90|time',
      'd1_3b|set3|step0|left|get_ready|dur=5|time',
      'd1_3b|set3|step0|left|active|dur=25|time',
      'd1_3b|set3|step0|right|switch_side|dur=5|time',
      'd1_3b|set3|step0|right|active|dur=25|time',
      'd1_3b|set3|step0|right|rest|dur=90|time',
    ]);

    // Compound exercise d1_5: 3 sets of (25s Calf Raises -> 5s Get Ready -> 15s Left -> 5s Switch -> 15s Right -> 90s Rest)
    const d1_5_Trace = trace.filter((entry) => entry.startsWith('d1_5|'));
    expect(d1_5_Trace).toHaveLength(21);
    expect(d1_5_Trace.slice(0, 7)).toEqual([
      'd1_5|set1|step0|both|get_ready|dur=5|time',
      'd1_5|set1|step0|both|active|dur=25|time',
      'd1_5|set1|step1|left|get_ready|dur=5|time',
      'd1_5|set1|step1|left|active|dur=15|time',
      'd1_5|set1|step1|right|switch_side|dur=5|time',
      'd1_5|set1|step1|right|active|dur=15|time',
      'd1_5|set1|step1|right|rest|dur=90|time',
    ]);

    // Bilateral stretch d1_6: 5s Get Ready -> 25s Left -> 5s Switch -> 25s Right -> 15s Rest
    const d1_6_Trace = trace.filter((entry) => entry.startsWith('d1_6|'));
    expect(d1_6_Trace).toEqual([
      'd1_6|set1|step0|left|get_ready|dur=5|time',
      'd1_6|set1|step0|left|active|dur=25|time',
      'd1_6|set1|step0|right|switch_side|dur=5|time',
      'd1_6|set1|step0|right|active|dur=25|time',
      'd1_6|set1|step0|right|rest|dur=15|time',
    ]);

    // Final breathing d1_7 is timed 60s and finishes directly without rest
    const d1_7_Trace = trace.filter((entry) => entry.startsWith('d1_7|'));
    expect(d1_7_Trace).toEqual([
      'd1_7|set1|step0|both|get_ready|dur=5|time',
      'd1_7|set1|step0|both|active|dur=60|time',
    ]);
  });

  it('walks Day 2 completely including Firm Bed position transition preview during rest', () => {
    const day2 = rekhaProfile.days[1];
    let cursor = createInitialCursor(day2);
    let sawMoveToFirmBedPreview = false;

    let guard = 0;
    while (cursor.stage !== 'complete' && guard < 350) {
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
    const day1 = rekhaProfile.days[0];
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
        getCurrentExercise(day1, stretchCursor).id === 'd1_6' &&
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

describe('per-profile storage rotation, weekday mapping, and same-day checkpoint recovery', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('maps Rekha weekday schedule accurately across all 7 days of the week', () => {
    expect(getWeekdayScheduledDayId(rekhaProfile, new Date(2026, 11, 7))).toBe('day_1'); // Mon
    expect(getWeekdayScheduledDayId(rekhaProfile, new Date(2026, 11, 8))).toBe('recovery'); // Tue
    expect(getWeekdayScheduledDayId(rekhaProfile, new Date(2026, 11, 9))).toBe('day_2'); // Wed
    expect(getWeekdayScheduledDayId(rekhaProfile, new Date(2026, 11, 10))).toBe('recovery'); // Thu
    expect(getWeekdayScheduledDayId(rekhaProfile, new Date(2026, 11, 11))).toBe('day_3'); // Fri
    expect(getWeekdayScheduledDayId(rekhaProfile, new Date(2026, 11, 12))).toBe('recovery'); // Sat
    expect(getWeekdayScheduledDayId(rekhaProfile, new Date(2026, 11, 13))).toBe('rest'); // Sun
  });

  it('isolates scheduled day rotation and checkpoints across profiles', () => {
    expect(getScheduledDayId('rekha', rekhaProfile.days)).toBe('day_1');
    expect(getScheduledDayId('other', rekhaProfile.days)).toBe('day_1');

    rotateToNextDay('rekha', rekhaProfile.days, 'day_1');
    expect(getScheduledDayId('rekha', rekhaProfile.days)).toBe('day_2');
    expect(getScheduledDayId('other', rekhaProfile.days)).toBe('day_1');

    const afterRecovery = rotateToNextDay('rekha', rekhaProfile.days, 'recovery');
    expect(afterRecovery).toBe('day_1');
  });

  it('loads same-day checkpoints, discards stale checkpoints, and discards legacy side_1 values', () => {
    const today = new Date(2026, 11, 7, 10, 0, 0);
    const yesterday = new Date(2026, 11, 6, 18, 0, 0);

    const cursor = {
      dayId: 'day_1',
      exerciseIndex: 4,
      setIndex: 1,
      stepIndex: 0,
      side: 'both' as const,
      stage: 'active' as const,
    };

    saveCheckpoint('rekha', { cursor, remainingSec: 22, elapsedSec: 320 }, today);
    expect(loadSameDayCheckpoint('rekha', rekhaProfile.days, today)?.cursor.exerciseIndex).toBe(4);
    expect(loadSameDayCheckpoint('other', rekhaProfile.days, today)).toBeNull();

    const tomorrow = new Date(2026, 11, 8, 9, 0, 0);
    expect(loadSameDayCheckpoint('rekha', rekhaProfile.days, tomorrow)).toBeNull();

    saveCheckpoint('rekha', { cursor, remainingSec: 30, elapsedSec: 120 }, yesterday);
    expect(loadSameDayCheckpoint('rekha', rekhaProfile.days, today)).toBeNull();

    window.localStorage.setItem(
      'ghf_profile_rekha_active_session',
      JSON.stringify({
        cursor: { ...cursor, side: 'side_1' },
        remainingSec: 20,
        elapsedSec: 100,
        savedDate: '2026-12-07',
      })
    );
    expect(loadSameDayCheckpoint('rekha', rekhaProfile.days, today)).toBeNull();

    clearCheckpoint('rekha');
  });

  it('walks Bharat full daily warm-up with Get Ready only (no rest) and post-sarangi cooldown', () => {
    const warmup = bharatProfile.days[0];
    let cursor = createInitialCursor(warmup);
    const stages: string[] = [];

    let guard = 0;
    while (cursor.stage !== 'complete' && guard < 40) {
      guard += 1;
      const ex = getCurrentExercise(warmup, cursor);
      const dur = getStageDurationSec(warmup, cursor);
      expect(cursor.stage).not.toBe('rest');
      stages.push(`${ex.id}|${cursor.stage}|${dur}`);
      cursor = advanceCursor(warmup, cursor);
    }

    expect(cursor.stage).toBe('complete');
    expect(stages).toHaveLength(14);
    expect(stages[0]).toBe('b_1|get_ready|8');
    expect(stages[1]).toBe('b_1|active|40');
    expect(stages[12]).toBe('b_7|get_ready|8');
    expect(stages[13]).toBe('b_7|active|40');

    const cooldown = bharatProfile.quickCooldownDay!;
    let cdCursor = createInitialCursor(cooldown);
    expect(cdCursor.stage).toBe('get_ready');
    expect(getStageDurationSec(cooldown, cdCursor)).toBe(5);
    cdCursor = advanceCursor(cooldown, cdCursor);
    expect(cdCursor.stage).toBe('active');
    expect(getStageDurationSec(cooldown, cdCursor)).toBe(30);
    cdCursor = advanceCursor(cooldown, cdCursor);
    expect(cdCursor.stage).toBe('complete');
  });

  it('persists custom exercise order and routine mode, handling unknown/new IDs safely', () => {
    const warmup = bharatProfile.days[0];
    expect(getSavedRoutineMode('bharat')).toBe('full');
    setSavedRoutineMode('bharat', 'quick');
    expect(getSavedRoutineMode('bharat')).toBe('quick');

    const customOrder = ['b_7', 'deleted_id', 'b_1', 'b_2'];
    setSavedExerciseOrder('bharat', warmup.id, customOrder);
    expect(getSavedExerciseOrder('bharat', warmup.id)).toEqual(customOrder);

    const reordered = applyExerciseOrder(warmup.exercises, customOrder);
    expect(reordered.map((e) => e.id)).toEqual(['b_7', 'b_1', 'b_2', 'b_3', 'b_4', 'b_5', 'b_6']);

    const quickDay = resolveDayExercises(warmup, customOrder, 'quick');
    expect(quickDay.exercises.map((e) => e.id)).toEqual(['b_7', 'b_1', 'b_2', 'b_5', 'b_6']);

    setSavedExerciseOrder('bharat', warmup.id, null);
    expect(getSavedExerciseOrder('bharat', warmup.id)).toBeNull();
  });
});
