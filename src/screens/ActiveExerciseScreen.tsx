import { Check, Pause, Play } from 'lucide-react';
import { CircularTimer } from '../components/CircularTimer';
import { ExerciseVisual } from '../components/ExerciseVisual';
import { TopBar } from '../components/TopBar';
import { formatPhaseLabel, type SessionCursor } from '../engine/sessionMachine';
import type { ExerciseItem, ExerciseStep, WorkoutDay } from '../types/workout';

interface ActiveExerciseScreenProps {
  day: WorkoutDay;
  cursor: SessionCursor;
  exercise: ExerciseItem;
  step: ExerciseStep;
  remainingSec: number;
  totalSec: number;
  isTimerRunning: boolean;
  isMuted: boolean;
  onBack: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onDoneReps: () => void;
  onWatchVideo: () => void;
}

export function ActiveExerciseScreen({
  day,
  cursor,
  exercise,
  step,
  remainingSec,
  totalSec,
  isTimerRunning,
  isMuted,
  onBack,
  onToggleMute,
  onTogglePause,
  onDoneReps,
  onWatchVideo,
}: ActiveExerciseScreenProps) {
  const isTimed = step.type === 'time';
  const showSideBadge = isTimed && step.perSide && cursor.side !== 'both';
  const sideLabel = cursor.side === 'right' ? 'Right Side' : 'Left Side';

  const durationSec = step.durationSec ?? 30;
  let targetText: string;
  if (isTimed) {
    if (showSideBadge && step.targetHint) {
      targetText = `${durationSec}s • ${sideLabel} (${step.targetHint})`;
    } else if (showSideBadge) {
      targetText = `${durationSec} Seconds • ${sideLabel}`;
    } else if (step.targetHint) {
      targetText = `${durationSec} Seconds (${step.targetHint})`;
    } else {
      targetText = `${durationSec} Seconds`;
    }
  } else {
    targetText = step.repsLabel ?? 'Complete Reps';
  }

  return (
    <div className="w-full h-[100dvh] max-h-[100dvh] overflow-hidden bg-[#F8FAF9] text-slate-900">
      <main className="h-full flex flex-col max-w-md mx-auto w-full px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <TopBar
        label={`${formatPhaseLabel(exercise.phase)} • ${cursor.exerciseIndex + 1} of ${day.exercises.length}`}
        isMuted={isMuted}
        onBack={onBack}
        onToggleMute={onToggleMute}
      />

      <div className="flex-1 min-h-0 flex flex-col py-1">
        <ExerciseVisual
          name={exercise.name}
          position={exercise.position}
          images={exercise.images}
          youtubeUrl={exercise.youtubeUrl}
          onWatchVideo={exercise.youtubeUrl ? onWatchVideo : undefined}
        />
      </div>

      <section className="shrink-0 pt-2 pb-1.5 text-center">
        {(exercise.sets > 1 || step.label || showSideBadge) && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 mb-1">
            {exercise.sets > 1 && (
              <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-800 text-xs font-bold uppercase tracking-wider whitespace-nowrap">
                Set {cursor.setIndex + 1} of {exercise.sets}
              </span>
            )}
            {showSideBadge && (
              <span className="px-2.5 py-0.5 rounded-full bg-teal-700 text-white text-xs font-bold uppercase tracking-wider whitespace-nowrap">
                {sideLabel}
              </span>
            )}
            {step.label && (
              <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-900 text-xs font-bold uppercase tracking-wider whitespace-nowrap">
                {step.label}
              </span>
            )}
          </div>
        )}

        <h1 className="text-[24px] sm:text-[26px] font-extrabold leading-tight text-slate-900">
          {exercise.name}
        </h1>

        <p className="text-lg font-bold text-teal-800 mt-0.5">{targetText}</p>
      </section>

      <footer className="shrink-0 pt-1">
        {isTimed ? (
          <div className="flex items-center justify-between gap-4">
            <CircularTimer remainingSec={remainingSec} totalSec={totalSec} size="md" />

            <button
              type="button"
              onClick={onTogglePause}
              className={`flex-1 min-h-[64px] px-5 py-3 rounded-2xl font-bold text-xl shadow-md flex items-center justify-center gap-2.5 transition-colors ${
                isTimerRunning
                  ? 'bg-slate-900 hover:bg-slate-800 active:bg-slate-700 text-white'
                  : 'bg-teal-700 hover:bg-teal-800 active:bg-teal-900 text-white'
              }`}
            >
              {isTimerRunning ? (
                <>
                  <Pause className="w-6 h-6" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-6 h-6 fill-current" />
                  <span>Resume</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onDoneReps}
            className="w-full min-h-[68px] px-6 py-4 rounded-2xl bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white font-bold text-2xl shadow-md flex items-center justify-center gap-3 transition-colors"
          >
            <Check className="w-7 h-7 stroke-[3]" />
            <span>Done</span>
          </button>
        )}
      </footer>
      </main>
    </div>
  );
}
