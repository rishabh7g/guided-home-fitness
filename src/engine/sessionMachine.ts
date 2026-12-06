import type { ExerciseItem, ExerciseStep, Phase, WorkoutDay } from '../types/workout';

export type SideState = 'both' | 'side_1' | 'side_2';
export type StageState = 'get_ready' | 'active' | 'switch_side' | 'rest' | 'complete';

export interface SessionCursor {
  dayId: string;
  exerciseIndex: number;
  setIndex: number;
  stepIndex: number;
  side: SideState;
  stage: StageState;
}

export interface UpNextPreview {
  exercise: ExerciseItem;
  setNumber: number;
  totalSets: number;
  isPositionChange: boolean;
}

export function formatPhaseLabel(phase: Phase): string {
  switch (phase) {
    case 'warmup':
      return 'Warm-Up';
    case 'main':
      return 'Main';
    case 'cooldown':
      return 'Cooldown';
  }
}

function enterStep(
  day: WorkoutDay,
  exerciseIndex: number,
  setIndex: number,
  stepIndex: number
): SessionCursor {
  const exercise = day.exercises[exerciseIndex];
  const step = exercise.steps[stepIndex];
  const isTimed = step.type === 'time';
  const getReadySec = exercise.getReadySec ?? 5;
  const side: SideState = isTimed && step.perSide ? 'side_1' : 'both';
  const stage: StageState = isTimed && getReadySec > 0 ? 'get_ready' : 'active';

  return {
    dayId: day.id,
    exerciseIndex,
    setIndex,
    stepIndex,
    side,
    stage,
  };
}

export function createInitialCursor(day: WorkoutDay): SessionCursor {
  return enterStep(day, 0, 0, 0);
}

export function getCurrentExercise(day: WorkoutDay, cursor: SessionCursor): ExerciseItem {
  return day.exercises[cursor.exerciseIndex];
}

export function getCurrentStep(day: WorkoutDay, cursor: SessionCursor): ExerciseStep {
  return day.exercises[cursor.exerciseIndex].steps[cursor.stepIndex];
}

export function getStageDurationSec(day: WorkoutDay, cursor: SessionCursor): number | null {
  const exercise = getCurrentExercise(day, cursor);
  const step = getCurrentStep(day, cursor);

  switch (cursor.stage) {
    case 'get_ready':
      return exercise.getReadySec ?? 5;
    case 'switch_side':
      return step.switchBufferSec ?? 5;
    case 'rest':
      return exercise.restSec;
    case 'active':
      return step.type === 'time' ? (step.durationSec ?? 30) : null;
    case 'complete':
      return null;
  }
}

function advanceAfterSet(day: WorkoutDay, cursor: SessionCursor): SessionCursor {
  const exercise = getCurrentExercise(day, cursor);
  const hasMoreSets = cursor.setIndex + 1 < exercise.sets;
  if (hasMoreSets) {
    return enterStep(day, cursor.exerciseIndex, cursor.setIndex + 1, 0);
  }

  const hasMoreExercises = cursor.exerciseIndex + 1 < day.exercises.length;
  if (hasMoreExercises) {
    return enterStep(day, cursor.exerciseIndex + 1, 0, 0);
  }

  return {
    ...cursor,
    stage: 'complete',
  };
}

export function advanceCursor(day: WorkoutDay, cursor: SessionCursor): SessionCursor {
  const exercise = getCurrentExercise(day, cursor);
  const step = getCurrentStep(day, cursor);

  if (cursor.stage === 'complete') {
    return cursor;
  }

  if (cursor.stage === 'get_ready') {
    return {
      ...cursor,
      stage: 'active',
    };
  }

  if (cursor.stage === 'switch_side') {
    return {
      ...cursor,
      side: 'side_2',
      stage: 'active',
    };
  }

  if (cursor.stage === 'rest') {
    return advanceAfterSet(day, cursor);
  }

  // Active stage completed:
  if (step.type === 'time' && step.perSide && cursor.side === 'side_1') {
    return {
      ...cursor,
      side: 'side_2',
      stage: 'switch_side',
    };
  }

  if (cursor.stepIndex + 1 < exercise.steps.length) {
    return enterStep(day, cursor.exerciseIndex, cursor.setIndex, cursor.stepIndex + 1);
  }

  const isFinalExercise = cursor.exerciseIndex === day.exercises.length - 1;
  const isFinalSet = cursor.setIndex === exercise.sets - 1;

  if (isFinalExercise && isFinalSet) {
    return {
      ...cursor,
      stage: 'complete',
    };
  }

  if (exercise.restSec > 0) {
    return {
      ...cursor,
      stage: 'rest',
    };
  }

  return advanceAfterSet(day, cursor);
}

export function getUpNextPreview(day: WorkoutDay, cursor: SessionCursor): UpNextPreview | null {
  if (cursor.stage !== 'rest') return null;

  const currentExercise = getCurrentExercise(day, cursor);
  const nextCursor = advanceAfterSet(day, cursor);
  if (nextCursor.stage === 'complete') return null;

  const nextExercise = getCurrentExercise(day, nextCursor);
  return {
    exercise: nextExercise,
    setNumber: nextCursor.setIndex + 1,
    totalSets: nextExercise.sets,
    isPositionChange: nextExercise.position !== currentExercise.position,
  };
}

export function stepBackCursor(day: WorkoutDay, cursor: SessionCursor): SessionCursor | null {
  if (cursor.stage === 'complete') {
    const lastIdx = day.exercises.length - 1;
    const lastExercise = day.exercises[lastIdx];
    return enterStep(day, lastIdx, lastExercise.sets - 1, 0);
  }

  if (cursor.stage === 'rest') {
    return enterStep(day, cursor.exerciseIndex, cursor.setIndex, 0);
  }

  if (cursor.stage === 'switch_side' || (cursor.stage === 'active' && cursor.side === 'side_2')) {
    return {
      ...cursor,
      side: 'side_1',
      stage: 'active',
    };
  }

  if (cursor.stepIndex > 0) {
    return enterStep(day, cursor.exerciseIndex, cursor.setIndex, cursor.stepIndex - 1);
  }

  if (cursor.setIndex > 0) {
    return enterStep(day, cursor.exerciseIndex, cursor.setIndex - 1, 0);
  }

  if (cursor.exerciseIndex > 0) {
    const prevExercise = day.exercises[cursor.exerciseIndex - 1];
    return enterStep(day, cursor.exerciseIndex - 1, prevExercise.sets - 1, 0);
  }

  return null;
}
