import { SkipForward } from 'lucide-react';
import { CircularTimer } from '../components/CircularTimer';
import { ExerciseVisual } from '../components/ExerciseVisual';
import { TopBar } from '../components/TopBar';
import { formatPhaseLabel, type SessionCursor } from '../engine/sessionMachine';
import type { ExerciseItem, ExerciseStep, WorkoutDay } from '../types/workout';

interface GetReadyScreenProps {
  day: WorkoutDay;
  cursor: SessionCursor;
  exercise: ExerciseItem;
  step: ExerciseStep;
  remainingSec: number;
  totalSec: number;
  isMuted: boolean;
  onBack: () => void;
  onToggleMute: () => void;
  onSkip: () => void;
}

export function GetReadyScreen({
  day,
  cursor,
  exercise,
  step,
  remainingSec,
  totalSec,
  isMuted,
  onBack,
  onToggleMute,
  onSkip,
}: GetReadyScreenProps) {
  const isSwitchSide = cursor.stage === 'switch_side';
  const bannerLabel = isSwitchSide ? 'Switch to Right Side' : 'Get Ready';
  const displayName = step.label ? step.label.replace(/^Part \d+:\s*/i, '') : exercise.name;

  return (
    <div className="w-full h-[100dvh] max-h-[100dvh] overflow-hidden bg-teal-50 text-slate-900">
      <main className="h-full flex flex-col max-w-md mx-auto w-full px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <TopBar
        label={`${formatPhaseLabel(exercise.phase)} • ${cursor.exerciseIndex + 1} of ${day.exercises.length}`}
        isMuted={isMuted}
        onBack={onBack}
        onToggleMute={onToggleMute}
      />

      <div className="text-center py-1 shrink-0">
        <span className="inline-block whitespace-nowrap px-4 py-1 rounded-full bg-teal-700 text-white text-sm font-extrabold uppercase tracking-wider mb-1.5">
          {bannerLabel}
        </span>
        <h1 className="text-[24px] sm:text-[26px] font-extrabold leading-tight text-slate-900">
          {displayName}
        </h1>
        {step.perSide && (
          <p className="text-base font-bold text-teal-800 mt-0.5">
            {isSwitchSide ? 'Prepare Right Side' : 'Left Side First'}
          </p>
        )}
      </div>

      <div className="flex-1 min-h-0 flex flex-col py-2">
        <ExerciseVisual
          name={exercise.name}
          position={exercise.position}
          images={exercise.images}
          compact
        />
      </div>

      <div className="shrink-0 pt-2 flex items-center justify-between gap-4">
        <CircularTimer remainingSec={remainingSec} totalSec={totalSec} size="md" />

        <button
          type="button"
          onClick={onSkip}
          className="flex-1 min-h-[64px] px-5 py-3 rounded-2xl bg-white border-2 border-teal-700 text-teal-800 hover:bg-teal-100 active:bg-teal-200 font-bold text-xl flex items-center justify-center gap-2 shadow-xs transition-colors"
        >
          <span>Skip</span>
          <SkipForward className="w-5 h-5" />
        </button>
      </div>
      </main>
    </div>
  );
}
