import { Plus, SkipForward, Wind } from 'lucide-react';
import { CircularTimer } from '../components/CircularTimer';
import { TopBar } from '../components/TopBar';
import type { UpNextPreview } from '../engine/sessionMachine';
import { resolveAssetUrl } from '../utils/assets';

interface RestScreenProps {
  remainingSec: number;
  totalSec: number;
  upNext: UpNextPreview | null;
  isMuted: boolean;
  onBack: () => void;
  onToggleMute: () => void;
  onAddSeconds: () => void;
  onSkipRest: () => void;
}

export function RestScreen({
  remainingSec,
  totalSec,
  upNext,
  isMuted,
  onBack,
  onToggleMute,
  onAddSeconds,
  onSkipRest,
}: RestScreenProps) {
  const thumbSrc =
    upNext && upNext.exercise.images.length > 0
      ? resolveAssetUrl(upNext.exercise.images[0])
      : null;

  return (
    <div className="w-full h-[100dvh] max-h-[100dvh] overflow-hidden bg-amber-50 text-amber-950">
      <main className="h-full flex flex-col justify-between max-w-md mx-auto w-full px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
        <TopBar
          label="Rest"
          variant="amber"
          isMuted={isMuted}
          onBack={onBack}
          onToggleMute={onToggleMute}
        />

        <section className="flex-1 min-h-0 flex flex-col items-center justify-center gap-2.5 sm:gap-4 py-1">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-amber-950">Take a Rest</h1>
          <p className="text-base font-semibold text-amber-800 mt-0.5">
            Catch your breath &amp; sip water
          </p>
        </div>

        <CircularTimer
          remainingSec={remainingSec}
          totalSec={totalSec}
          variant="amber"
          size="lg"
        />

        <div className="w-full grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onAddSeconds}
            className="min-h-[64px] px-4 py-3 rounded-2xl bg-white border-2 border-amber-700 text-amber-950 hover:bg-amber-100 active:bg-amber-200 font-bold text-xl flex items-center justify-center gap-1.5 shadow-xs transition-colors"
          >
            <Plus className="w-5 h-5 stroke-[2.75]" />
            <span>15s</span>
          </button>

          <button
            type="button"
            onClick={onSkipRest}
            className="min-h-[64px] px-3 py-3 rounded-2xl bg-amber-800 hover:bg-amber-900 active:bg-amber-950 text-white font-bold text-lg sm:text-xl whitespace-nowrap flex items-center justify-center gap-2 shadow-md transition-colors"
          >
            <span>Skip Rest</span>
            <SkipForward className="w-5 h-5" />
          </button>
        </div>
      </section>

      {upNext && (
        <section
          aria-label="Up Next"
          className="shrink-0 bg-white rounded-2xl border border-amber-200 shadow-sm p-3.5 flex items-center gap-3.5"
        >
          <div className="w-16 h-16 rounded-xl bg-slate-50 border border-slate-200 shrink-0 flex items-center justify-center overflow-hidden p-1">
            {thumbSrc ? (
              <img
                src={thumbSrc}
                alt={upNext.exercise.name}
                className="w-full h-full object-contain"
              />
            ) : (
              <Wind className="w-8 h-8 text-teal-700" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                Up Next
              </span>
              {upNext.totalSets > 1 && (
                <span className="text-xs font-bold text-slate-600">
                  • Set {upNext.setNumber} of {upNext.totalSets}
                </span>
              )}
            </div>
            <p className="text-base sm:text-lg font-bold text-slate-900 leading-tight line-clamp-2">
              {upNext.exercise.name}
            </p>
            <span
              className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                upNext.isPositionChange
                  ? 'bg-amber-200 text-amber-950'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {upNext.isPositionChange
                ? `Move to ${upNext.exercise.position}`
                : upNext.exercise.position}
            </span>
          </div>
        </section>
      )}
      </main>
    </div>
  );
}
