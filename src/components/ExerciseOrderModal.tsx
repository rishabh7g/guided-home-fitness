import { ArrowDown, ArrowUp, RotateCcw, X } from 'lucide-react';
import type { ExerciseItem, RoutineMode } from '../types/workout';

interface ExerciseOrderModalProps {
  exercises: ExerciseItem[];
  routineMode: RoutineMode;
  isCustomOrder: boolean;
  onMove: (exerciseId: string, direction: 'up' | 'down') => void;
  onReset: () => void;
  onClose: () => void;
}

function formatDuration(exercise: ExerciseItem): string {
  const totalSec = exercise.steps.reduce((sum, step) => {
    if (step.type !== 'time' || !step.durationSec) return sum;
    return sum + step.durationSec * (step.perSide ? 2 : 1);
  }, 0);
  if (totalSec <= 0) return '';
  return `${totalSec}s`;
}

export function ExerciseOrderModal({
  exercises,
  routineMode,
  isCustomOrder,
  onMove,
  onReset,
  onClose,
}: ExerciseOrderModalProps) {
  const anklePumpsIndex = exercises.findIndex((ex) =>
    ex.name.toLowerCase().includes('ankle pumps')
  );
  const showAnklePumpsTip = anklePumpsIndex > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Reorder Exercises"
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-md h-[100dvh] sm:h-auto sm:max-h-[85dvh] bg-[#F8FAF9] sm:rounded-3xl border border-slate-200 shadow-xl flex flex-col overflow-hidden">
        <header className="shrink-0 bg-white border-b border-slate-200 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-3.5 pb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 leading-tight">
              Reorder Exercises
            </h2>
            <p className="text-xs font-semibold text-slate-600 mt-0.5">
              Tap arrows to adjust your daily order
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reorder menu"
            className="min-w-[44px] min-h-[44px] rounded-full bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-800 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {showAnklePumpsTip && (
          <div className="shrink-0 mx-4 mt-3 px-3.5 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-semibold leading-snug">
            Tip: Starting with Seated Ankle Pumps helps keep morning blood pressure steady.
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 flex flex-col gap-2.5">
          {exercises.map((exercise, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === exercises.length - 1;
            const duration = formatDuration(exercise);
            const isSkippedInQuick = routineMode === 'quick' && Boolean(exercise.optional);

            return (
              <div
                key={exercise.id}
                className={`rounded-2xl border p-3 flex items-center gap-2.5 transition-colors ${
                  isSkippedInQuick
                    ? 'bg-slate-50 border-slate-200 opacity-80'
                    : 'bg-white border-slate-200 shadow-xs'
                }`}
              >
                <span className="w-7 h-7 rounded-full bg-teal-100 text-teal-900 text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                  {idx + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 leading-snug">
                    {exercise.name}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    {duration && (
                      <span className="text-xs font-semibold text-slate-600 tabular-nums">
                        {duration}
                      </span>
                    )}
                    {exercise.optional && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          isSkippedInQuick
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-teal-50 text-teal-800 border border-teal-200'
                        }`}
                      >
                        {isSkippedInQuick ? 'Skipped in Quick' : 'Optional'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onMove(exercise.id, 'up')}
                    disabled={isFirst}
                    aria-label={`Move ${exercise.name} up`}
                    className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-teal-50 hover:border-teal-600 active:bg-teal-100 disabled:opacity-35 disabled:hover:bg-white disabled:hover:border-slate-200 text-slate-800 flex items-center justify-center transition-colors"
                  >
                    <ArrowUp className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMove(exercise.id, 'down')}
                    disabled={isLast}
                    aria-label={`Move ${exercise.name} down`}
                    className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-teal-50 hover:border-teal-600 active:bg-teal-100 disabled:opacity-35 disabled:hover:bg-white disabled:hover:border-slate-200 text-slate-800 flex items-center justify-center transition-colors"
                  >
                    <ArrowDown className="w-5 h-5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <footer className="shrink-0 bg-white border-t border-slate-200 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-3.5 flex items-center gap-3">
          <button
            type="button"
            onClick={onReset}
            disabled={!isCustomOrder}
            className="min-h-[48px] px-4 py-2 rounded-2xl border border-slate-200 text-slate-700 hover:bg-slate-100 active:bg-slate-200 disabled:opacity-40 disabled:hover:bg-transparent font-bold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Default</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] px-5 py-2 rounded-2xl bg-teal-700 hover:bg-teal-800 active:bg-teal-900 text-white font-bold text-base shadow-sm flex items-center justify-center transition-colors"
          >
            Done
          </button>
        </footer>
      </div>
    </div>
  );
}
