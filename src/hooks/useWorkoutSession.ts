import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  advanceCursor,
  createInitialCursor,
  getCurrentExercise,
  getCurrentStep,
  getStageDurationSec,
  getUpNextPreview,
  stepBackCursor,
  type SessionCursor,
  type UpNextPreview,
} from '../engine/sessionMachine';
import {
  cancelSpeech,
  isMuted as getAudioMuted,
  playTickBeep,
  playTransitionChime,
  setMuted as setAudioMuted,
  speak,
  unlockAudio,
} from '../services/audio';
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
  setScheduledDayId,
  type ActiveSessionCheckpoint,
} from '../services/storage';
import { acquireWakeLock, releaseWakeLock } from '../services/wakeLock';
import type {
  ExerciseItem,
  ExerciseStep,
  RoutineMode,
  WorkoutDay,
  WorkoutProfile,
} from '../types/workout';
import { useAccurateTimer } from './useAccurateTimer';

export interface WorkoutSessionController {
  days: WorkoutDay[];
  scheduledDay: WorkoutDay;
  activeDay: WorkoutDay;
  isWeekdayLocked: boolean;
  isDaily: boolean;
  isRestDay: boolean;
  hasOptionalExercises: boolean;
  routineMode: RoutineMode;
  orderedScheduledExercises: ExerciseItem[];
  isCustomOrder: boolean;
  isRunningQuickCooldown: boolean;
  cursor: SessionCursor | null;
  currentExercise: ExerciseItem | null;
  currentStep: ExerciseStep | null;
  upNextPreview: UpNextPreview | null;
  checkpoint: ActiveSessionCheckpoint | null;
  remainingSec: number;
  totalSec: number;
  isTimerRunning: boolean;
  isTimedStage: boolean;
  elapsedSec: number;
  isMuted: boolean;
  isVideoOpen: boolean;
  nextQueuedDay: WorkoutDay;
  startWorkout: () => void;
  startQuickCooldown: () => void;
  continueWorkout: () => void;
  startOver: () => void;
  switchScheduledDay: () => void;
  setRoutineMode: (mode: RoutineMode) => void;
  moveExercise: (exerciseId: string, direction: 'up' | 'down') => void;
  resetExerciseOrder: () => void;
  completeRepStep: () => void;
  skipBufferOrRest: () => void;
  addRestSeconds: (sec?: number) => void;
  togglePause: () => void;
  stepBack: () => void;
  backToHome: () => void;
  openVideoModal: () => void;
  closeVideoModal: () => void;
  toggleMute: () => void;
}

export function useWorkoutSession(profile: WorkoutProfile): WorkoutSessionController {
  const profileId = profile.id;
  const days = profile.days;
  const quickCooldownDay = profile.quickCooldownDay ?? null;
  const isWeekdayLocked = profile.scheduleMode === 'weekday' && Boolean(profile.weeklySchedule);
  const isDaily = profile.scheduleMode === 'daily';
  const weekdayTarget = getWeekdayScheduledDayId(profile);
  const isRestDay = isWeekdayLocked && weekdayTarget === 'rest';

  const [scheduledDayId, setScheduledDayIdState] = useState<string>(() => {
    if (isWeekdayLocked && weekdayTarget && weekdayTarget !== 'rest') {
      return weekdayTarget;
    }
    return getScheduledDayId(profileId, days);
  });
  const [routineMode, setRoutineModeState] = useState<RoutineMode>(() =>
    getSavedRoutineMode(profileId)
  );
  const [exerciseOrder, setExerciseOrderState] = useState<string[] | null>(() => {
    const initialDayId =
      isWeekdayLocked && weekdayTarget && weekdayTarget !== 'rest'
        ? weekdayTarget
        : getScheduledDayId(profileId, days);
    return getSavedExerciseOrder(profileId, initialDayId);
  });

  const baseScheduledDay = useMemo(
    () => days.find((d) => d.id === scheduledDayId) ?? days[0],
    [days, scheduledDayId]
  );

  const hasOptionalExercises = useMemo(
    () => baseScheduledDay.exercises.some((ex) => Boolean(ex.optional)),
    [baseScheduledDay]
  );

  const effectiveRoutineMode: RoutineMode = hasOptionalExercises ? routineMode : 'full';

  const orderedScheduledExercises = useMemo(
    () =>
      profile.allowReorder
        ? applyExerciseOrder(baseScheduledDay.exercises, exerciseOrder)
        : baseScheduledDay.exercises,
    [baseScheduledDay, exerciseOrder, profile.allowReorder]
  );

  const isCustomOrder = useMemo(() => {
    if (!profile.allowReorder) return false;
    const defaultIds = baseScheduledDay.exercises.map((ex) => ex.id);
    const currentIds = orderedScheduledExercises.map((ex) => ex.id);
    return (
      defaultIds.length === currentIds.length &&
      defaultIds.some((id, idx) => id !== currentIds[idx])
    );
  }, [baseScheduledDay, orderedScheduledExercises, profile.allowReorder]);

  const scheduledDay = useMemo(
    () =>
      resolveDayExercises(
        baseScheduledDay,
        profile.allowReorder ? exerciseOrder : null,
        effectiveRoutineMode
      ),
    [baseScheduledDay, effectiveRoutineMode, exerciseOrder, profile.allowReorder]
  );

  const [checkpoint, setCheckpoint] = useState<ActiveSessionCheckpoint | null>(() =>
    loadSameDayCheckpoint(profileId, [scheduledDay, ...days.filter((d) => d.id !== scheduledDay.id)])
  );
  const [cursor, setCursor] = useState<SessionCursor | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [muted, setMutedState] = useState<boolean>(() => getAudioMuted());
  const [isVideoOpen, setIsVideoOpen] = useState(false);

  const cursorRef = useRef<SessionCursor | null>(cursor);
  cursorRef.current = cursor;
  const elapsedSecRef = useRef(elapsedSec);
  elapsedSecRef.current = elapsedSec;
  const wasRunningBeforeVideoRef = useRef(false);
  const stageTotalDurationRef = useRef<number>(0);

  const isRunningQuickCooldown = Boolean(
    cursor && quickCooldownDay && cursor.dayId === quickCooldownDay.id
  );

  const activeDay = useMemo(() => {
    if (!cursor) return scheduledDay;
    if (quickCooldownDay && cursor.dayId === quickCooldownDay.id) {
      return quickCooldownDay;
    }
    if (cursor.dayId === scheduledDay.id) {
      return scheduledDay;
    }
    return days.find((d) => d.id === cursor.dayId) ?? scheduledDay;
  }, [cursor, days, quickCooldownDay, scheduledDay]);

  const activeDayRef = useRef(activeDay);
  activeDayRef.current = activeDay;

  const isQuickCooldownDay = useCallback(
    (dayId: string) => Boolean(quickCooldownDay && dayId === quickCooldownDay.id),
    [quickCooldownDay]
  );

  const announceStage = useCallback(
    (day: WorkoutDay, nextCursor: SessionCursor, isResuming = false) => {
      if (nextCursor.stage === 'complete') {
        playTransitionChime(true);
        if (isQuickCooldownDay(day.id)) {
          speak('Cooldown complete! Blood flow is steady. Safe to stand up slowly.', true);
        } else {
          speak('Workout complete! Wonderful job today.', true);
        }
        return;
      }

      const exercise = getCurrentExercise(day, nextCursor);
      const step = getCurrentStep(day, nextCursor);
      const spokenName = step.label ? step.label.replace(/^Part \d+:\s*/i, '') : exercise.name;

      if (nextCursor.stage === 'get_ready') {
        const sideHint = step.perSide ? ', left side' : '';
        speak(`Get ready for ${spokenName}${sideHint}`, true);
        return;
      }

      if (nextCursor.stage === 'switch_side') {
        playTransitionChime(false);
        speak('Switch to right side', true);
        return;
      }

      if (nextCursor.stage === 'rest') {
        playTransitionChime(false);
        const duration = getStageDurationSec(day, nextCursor) ?? exercise.restSec;
        speak(`Rest for ${duration} seconds`, true);
        return;
      }

      if (nextCursor.stage === 'active') {
        if (step.type === 'time') {
          if (isResuming) return;
          if (nextCursor.side === 'left') {
            speak('Start left side!', true);
          } else if (nextCursor.side === 'right') {
            speak('Start right side!', true);
          } else {
            speak('Start!', true);
          }
        } else {
          const target = step.repsLabel ? `. ${step.repsLabel}` : '';
          speak(`${spokenName}${target}`, true);
        }
      }
    },
    [isQuickCooldownDay]
  );

  const handleTimerSecondTick = useCallback((wholeSec: number) => {
    const cur = cursorRef.current;
    if (!cur) return;
    const day = activeDayRef.current;

    if (wholeSec >= 1 && wholeSec <= 3) {
      playTickBeep();
    }

    if (cur.stage === 'active') {
      const total = stageTotalDurationRef.current;
      if (total >= 30 && wholeSec === Math.floor(total / 2)) {
        speak('Halfway', false);
      }
    }

    if (cur.stage === 'rest' && wholeSec === 10 && stageTotalDurationRef.current >= 20) {
      const preview = getUpNextPreview(day, cur);
      if (preview) {
        const positionNote = preview.isPositionChange ? ` on the ${preview.exercise.position}` : '';
        speak(`10 seconds left. Next up: ${preview.exercise.name}${positionNote}`, false);
      } else {
        speak('10 seconds left', false);
      }
    }
  }, []);

  const timerRef = useRef<ReturnType<typeof useAccurateTimer> | null>(null);

  const transitionToCursor = useCallback(
    (day: WorkoutDay, nextCursor: SessionCursor, overrideDurationSec?: number | null) => {
      const quickSession = isQuickCooldownDay(day.id);
      setCursor(nextCursor);
      cursorRef.current = nextCursor;

      if (nextCursor.stage === 'complete') {
        timerRef.current?.stop();
        releaseWakeLock();
        if (!quickSession) {
          clearCheckpoint(profileId);
          setCheckpoint(null);
          if (!isWeekdayLocked && !isDaily) {
            const nextId = rotateToNextDay(profileId, days, day.id);
            setScheduledDayIdState(nextId);
            setExerciseOrderState(getSavedExerciseOrder(profileId, nextId));
          }
        }
        announceStage(day, nextCursor);
        return;
      }

      const stageDuration = getStageDurationSec(day, nextCursor);
      const startDuration =
        typeof overrideDurationSec === 'number' && overrideDurationSec > 0
          ? overrideDurationSec
          : stageDuration;

      if (startDuration !== null && startDuration > 0) {
        stageTotalDurationRef.current = stageDuration ?? startDuration;
        timerRef.current?.start(startDuration);
      } else {
        stageTotalDurationRef.current = 0;
        timerRef.current?.stop();
      }

      if (!quickSession) {
        saveCheckpoint(profileId, {
          cursor: nextCursor,
          remainingSec: startDuration,
          elapsedSec: elapsedSecRef.current,
        });
      }

      announceStage(day, nextCursor, overrideDurationSec !== undefined);
    },
    [announceStage, days, isDaily, isQuickCooldownDay, isWeekdayLocked, profileId]
  );

  const handleTimerComplete = useCallback(() => {
    const cur = cursorRef.current;
    if (!cur) return;
    const day = activeDayRef.current;
    const next = advanceCursor(day, cur);
    transitionToCursor(day, next);
  }, [transitionToCursor]);

  const timer = useAccurateTimer({
    onSecondTick: handleTimerSecondTick,
    onComplete: handleTimerComplete,
  });
  timerRef.current = timer;

  const isTimedStage = cursor ? getStageDurationSec(activeDay, cursor) !== null : false;

  // Elapsed active-workout duration counter (pauses during video modal or manual timer pause)
  useEffect(() => {
    if (!cursor || cursor.stage === 'complete') return;
    if (isVideoOpen) return;
    if (isTimedStage && !timer.isRunning) return;

    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [cursor, isTimedStage, isVideoOpen, timer.isRunning]);

  // Persist remaining seconds & elapsed time periodically and on pause
  useEffect(() => {
    if (!cursor || cursor.stage === 'complete') return;
    if (isQuickCooldownDay(activeDay.id)) return;
    const stageDur = getStageDurationSec(activeDay, cursor);
    saveCheckpoint(profileId, {
      cursor,
      remainingSec: stageDur !== null ? timer.remainingSec : null,
      elapsedSec,
    });
  }, [activeDay, cursor, elapsedSec, isQuickCooldownDay, profileId, timer.isRunning, timer.remainingSec]);

  useEffect(() => {
    return () => {
      releaseWakeLock();
    };
  }, []);

  const startWorkout = useCallback(() => {
    unlockAudio();
    acquireWakeLock();
    setElapsedSec(0);
    elapsedSecRef.current = 0;
    const initial = createInitialCursor(scheduledDay);
    transitionToCursor(scheduledDay, initial);
  }, [scheduledDay, transitionToCursor]);

  const startQuickCooldown = useCallback(() => {
    if (!quickCooldownDay) return;
    unlockAudio();
    acquireWakeLock();
    setElapsedSec(0);
    elapsedSecRef.current = 0;
    const initial = createInitialCursor(quickCooldownDay);
    transitionToCursor(quickCooldownDay, initial);
  }, [quickCooldownDay, transitionToCursor]);

  const continueWorkout = useCallback(() => {
    if (!checkpoint) {
      startWorkout();
      return;
    }
    unlockAudio();
    acquireWakeLock();
    const targetDay =
      checkpoint.cursor.dayId === scheduledDay.id
        ? scheduledDay
        : (days.find((d) => d.id === checkpoint.cursor.dayId) ?? scheduledDay);
    setElapsedSec(checkpoint.elapsedSec ?? 0);
    elapsedSecRef.current = checkpoint.elapsedSec ?? 0;
    transitionToCursor(targetDay, checkpoint.cursor, checkpoint.remainingSec);
  }, [checkpoint, days, scheduledDay, startWorkout, transitionToCursor]);

  const startOver = useCallback(() => {
    clearCheckpoint(profileId);
    setCheckpoint(null);
    startWorkout();
  }, [profileId, startWorkout]);

  const switchScheduledDay = useCallback(() => {
    if (isWeekdayLocked || isDaily || days.length < 2) return;
    const idx = days.findIndex((d) => d.id === scheduledDay.id);
    const nextDay = days[(idx + 1) % days.length];
    setScheduledDayId(profileId, nextDay.id);
    setScheduledDayIdState(nextDay.id);
    setExerciseOrderState(getSavedExerciseOrder(profileId, nextDay.id));
    clearCheckpoint(profileId);
    setCheckpoint(null);
  }, [days, isDaily, isWeekdayLocked, profileId, scheduledDay.id]);

  const setRoutineMode = useCallback(
    (mode: RoutineMode) => {
      if (mode === routineMode) return;
      setSavedRoutineMode(profileId, mode);
      setRoutineModeState(mode);
      clearCheckpoint(profileId);
      setCheckpoint(null);
    },
    [profileId, routineMode]
  );

  const moveExercise = useCallback(
    (exerciseId: string, direction: 'up' | 'down') => {
      if (!profile.allowReorder) return;
      const ids = orderedScheduledExercises.map((ex) => ex.id);
      const idx = ids.indexOf(exerciseId);
      if (idx === -1) return;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= ids.length) return;
      const nextIds = [...ids];
      [nextIds[idx], nextIds[swapIdx]] = [nextIds[swapIdx], nextIds[idx]];
      setSavedExerciseOrder(profileId, baseScheduledDay.id, nextIds);
      setExerciseOrderState(nextIds);
      clearCheckpoint(profileId);
      setCheckpoint(null);
    },
    [baseScheduledDay.id, orderedScheduledExercises, profile.allowReorder, profileId]
  );

  const resetExerciseOrder = useCallback(() => {
    setSavedExerciseOrder(profileId, baseScheduledDay.id, null);
    setExerciseOrderState(null);
    clearCheckpoint(profileId);
    setCheckpoint(null);
  }, [baseScheduledDay.id, profileId]);

  const completeRepStep = useCallback(() => {
    unlockAudio();
    const cur = cursorRef.current;
    if (!cur) return;
    const next = advanceCursor(activeDay, cur);
    transitionToCursor(activeDay, next);
  }, [activeDay, transitionToCursor]);

  const skipBufferOrRest = useCallback(() => {
    unlockAudio();
    const cur = cursorRef.current;
    if (!cur) return;
    cancelSpeech();
    const next = advanceCursor(activeDay, cur);
    transitionToCursor(activeDay, next);
  }, [activeDay, transitionToCursor]);

  const addRestSeconds = useCallback(
    (sec = 15) => {
      unlockAudio();
      timer.addSeconds(sec);
    },
    [timer]
  );

  const togglePause = useCallback(() => {
    unlockAudio();
    if (timer.isRunning) {
      timer.pause();
      cancelSpeech();
    } else {
      timer.resume();
    }
  }, [timer]);

  const stepBack = useCallback(() => {
    unlockAudio();
    const cur = cursorRef.current;
    if (!cur) return;
    cancelSpeech();
    const prev = stepBackCursor(activeDay, cur);
    if (!prev) {
      timer.stop();
      releaseWakeLock();
      if (!isQuickCooldownDay(activeDay.id)) {
        clearCheckpoint(profileId);
        setCheckpoint(null);
      }
      setCursor(null);
      return;
    }
    transitionToCursor(activeDay, prev);
  }, [activeDay, isQuickCooldownDay, profileId, timer, transitionToCursor]);

  const backToHome = useCallback(() => {
    cancelSpeech();
    timer.stop();
    releaseWakeLock();
    setIsVideoOpen(false);
    setCursor(null);
    setCheckpoint(
      loadSameDayCheckpoint(profileId, [scheduledDay, ...days.filter((d) => d.id !== scheduledDay.id)])
    );
  }, [days, profileId, scheduledDay, timer]);

  const openVideoModal = useCallback(() => {
    wasRunningBeforeVideoRef.current = timer.isRunning;
    if (timer.isRunning) {
      timer.pause();
    }
    cancelSpeech();
    setIsVideoOpen(true);
  }, [timer]);

  const closeVideoModal = useCallback(() => {
    setIsVideoOpen(false);
    if (wasRunningBeforeVideoRef.current) {
      timer.resume();
    }
    wasRunningBeforeVideoRef.current = false;
  }, [timer]);

  const toggleMute = useCallback(() => {
    const nextMuted = !muted;
    setAudioMuted(nextMuted);
    setMutedState(nextMuted);
  }, [muted]);

  const currentExercise = cursor ? getCurrentExercise(activeDay, cursor) : null;
  const currentStep = cursor ? getCurrentStep(activeDay, cursor) : null;
  const upNextPreview = cursor ? getUpNextPreview(activeDay, cursor) : null;

  const nextQueuedDay = useMemo(() => {
    if (isDaily) return scheduledDay;
    if (isWeekdayLocked) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowId = getWeekdayScheduledDayId(profile, tomorrow);
      if (tomorrowId && tomorrowId !== 'rest') {
        return days.find((d) => d.id === tomorrowId) ?? scheduledDay;
      }
      return scheduledDay;
    }
    const idx = days.findIndex((d) => d.id === scheduledDay.id);
    return days[(idx + 1) % days.length] ?? days[0];
  }, [days, isDaily, isWeekdayLocked, profile, scheduledDay]);

  return {
    days,
    scheduledDay,
    activeDay,
    isWeekdayLocked,
    isDaily,
    isRestDay,
    hasOptionalExercises,
    routineMode: effectiveRoutineMode,
    orderedScheduledExercises,
    isCustomOrder,
    isRunningQuickCooldown,
    cursor,
    currentExercise,
    currentStep,
    upNextPreview,
    checkpoint,
    remainingSec: timer.remainingSec,
    totalSec: timer.totalSec,
    isTimerRunning: timer.isRunning,
    isTimedStage,
    elapsedSec,
    isMuted: muted,
    isVideoOpen,
    nextQueuedDay,
    startWorkout,
    startQuickCooldown,
    continueWorkout,
    startOver,
    switchScheduledDay,
    setRoutineMode,
    moveExercise,
    resetExerciseOrder,
    completeRepStep,
    skipBufferOrRest,
    addRestSeconds,
    togglePause,
    stepBack,
    backToHome,
    openVideoModal,
    closeVideoModal,
    toggleMute,
  };
}
