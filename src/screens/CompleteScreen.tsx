import { CheckCircle2, Home } from 'lucide-react';
import type { WorkoutDay } from '../types/workout';

interface CompleteScreenProps {
  completedDay: WorkoutDay;
  nextDay: WorkoutDay;
  isWeekdayLocked?: boolean;
  isDaily?: boolean;
  isQuickCooldown?: boolean;
  completeNote?: string;
  elapsedSec: number;
  onBackToHome: () => void;
}

function formatElapsedTime(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins} min`;
  return `${mins}m ${secs}s`;
}

export function CompleteScreen({
  completedDay,
  nextDay,
  isWeekdayLocked = false,
  isDaily = false,
  isQuickCooldown = false,
  completeNote,
  elapsedSec,
  onBackToHome,
}: CompleteScreenProps) {
  const heading = isQuickCooldown ? 'Cooldown Complete!' : 'Workout Complete!';
  const subtitle =
    isQuickCooldown || isWeekdayLocked || isDaily
      ? completedDay.title
      : `Day ${completedDay.dayNumber}: ${completedDay.title}`;
  const note = isQuickCooldown
    ? 'Blood flow is steady — safe to stand up slowly.'
    : isDaily
      ? (completeNote ?? 'Great job completing your daily warm-up.')
      : isWeekdayLocked
        ? 'Your next workout will load automatically tomorrow.'
        : `Queued for next time: Day ${nextDay.dayNumber} — ${nextDay.title}`;

  return (
    <div className="w-full h-[100dvh] max-h-[100dvh] overflow-hidden bg-teal-50 text-slate-900">
      <main className="h-full flex flex-col justify-between max-w-md mx-auto w-full px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="pt-4" />

      <section className="my-auto flex flex-col items-center text-center gap-5">
        <div className="w-24 h-24 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-lg">
          <CheckCircle2 className="w-14 h-14" />
        </div>

        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold text-slate-900">{heading}</h1>
          <p className="text-lg font-semibold text-teal-900">{subtitle}</p>
        </div>

        <div className="w-full bg-white rounded-3xl border border-teal-200 shadow-sm p-5 flex flex-col gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Total Time
          </span>
          <span className="text-3xl font-extrabold tabular-nums text-slate-900">
            {formatElapsedTime(elapsedSec)}
          </span>
          <p className="text-sm font-semibold text-teal-800 pt-1">{note}</p>
        </div>
      </section>

      <footer className="pb-2">
        <button
          type="button"
          onClick={onBackToHome}
          className="w-full min-h-[68px] px-6 py-4 rounded-2xl bg-teal-700 hover:bg-teal-800 active:bg-teal-900 text-white font-bold text-xl shadow-md flex items-center justify-center gap-3 transition-colors"
        >
          <Home className="w-6 h-6" />
          <span>Back to Home</span>
        </button>
      </footer>
      </main>
    </div>
  );
}
