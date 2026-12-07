import { ArrowRightLeft, Play, RotateCcw, Sparkles, Sun, UserRound } from 'lucide-react';
import type { ActiveSessionCheckpoint } from '../services/storage';
import type { WorkoutDay, WorkoutProfile } from '../types/workout';

interface HomeScreenProps {
  profile: WorkoutProfile;
  scheduledDay: WorkoutDay;
  nextOtherDay: WorkoutDay;
  isWeekdayLocked?: boolean;
  isRestDay?: boolean;
  checkpoint: ActiveSessionCheckpoint | null;
  onStart: () => void;
  onContinue: () => void;
  onStartOver: () => void;
  onSwitchDay: () => void;
  onSwitchProfile: () => void;
}

export function HomeScreen({
  profile,
  scheduledDay,
  nextOtherDay,
  isWeekdayLocked = false,
  isRestDay = false,
  checkpoint,
  onStart,
  onContinue,
  onStartOver,
  onSwitchDay,
  onSwitchProfile,
}: HomeScreenProps) {
  const checkpointDayMatches = checkpoint && checkpoint.cursor.dayId === scheduledDay.id;

  return (
    <div className="w-full h-[100dvh] max-h-[100dvh] overflow-hidden bg-[#F8FAF9] text-slate-900">
      <main className="h-full flex flex-col justify-between max-w-md mx-auto w-full px-4 sm:px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <header className="pt-1">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="inline-flex items-center gap-1.5 min-w-0 px-2.5 sm:px-3 py-1 rounded-full bg-teal-100 text-teal-900 text-[11px] sm:text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Home Fitness</span>
            </div>

            <button
              type="button"
              onClick={onSwitchProfile}
              aria-label="Switch profile"
              className="inline-flex items-center gap-1.5 min-h-[44px] px-2.5 sm:px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:border-teal-600 active:bg-slate-100 text-slate-800 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 shadow-xs transition-colors"
            >
              <UserRound className="w-4 h-4 text-teal-700 shrink-0" />
              <span>{profile.name} • Switch</span>
            </button>
          </div>

          <h1 className="text-[28px] sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Ready to Move, {profile.name}?
          </h1>
        </header>

        {isRestDay ? (
          <section className="my-auto py-4 flex flex-col gap-5">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 flex flex-col gap-3">
              <div className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-teal-700">
                <Sun className="w-4 h-4" />
                <span>Today&apos;s Plan: Rest &amp; Light Walk</span>
              </div>
              <h2 className="text-[26px] font-extrabold leading-tight text-slate-900">
                Rest &amp; Recovery Day
              </h2>
              <p className="text-lg font-medium text-slate-600">
                Enjoy a gentle 20–30 minute walk or full rest today. Your next workout will appear
                automatically tomorrow.
              </p>
            </div>
          </section>
        ) : (
          <section className="my-auto py-4 flex flex-col gap-5">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 flex flex-col gap-3">
              <span className="text-sm font-bold uppercase tracking-wider text-teal-700">
                {isWeekdayLocked
                  ? `${new Date().toLocaleDateString('en-US', { weekday: 'long' })}'s Workout`
                  : `Today's Workout: Day ${scheduledDay.dayNumber}`}
              </span>
              <h2 className="text-[26px] font-extrabold leading-tight text-slate-900">
                {scheduledDay.title}
              </h2>
              <p className="text-lg font-medium text-slate-600">{scheduledDay.subtitle}</p>
              <div className="pt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-slate-600">
                <span className="whitespace-nowrap">{scheduledDay.exercises.length} guided steps</span>
                <span aria-hidden="true">•</span>
                <span className="whitespace-nowrap">Voice &amp; timer</span>
              </div>
            </div>

            {checkpointDayMatches ? (
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={onContinue}
                  className="w-full min-h-[68px] px-6 py-4 rounded-2xl bg-teal-700 hover:bg-teal-800 active:bg-teal-900 text-white font-bold text-xl shadow-md flex items-center justify-center gap-3 transition-colors"
                >
                  <Play className="w-6 h-6 fill-current" />
                  <span>Continue Workout</span>
                </button>

                <p className="text-center text-sm font-semibold text-teal-800">
                  Paused at Exercise {checkpoint.cursor.exerciseIndex + 1} of{' '}
                  {scheduledDay.exercises.length}
                </p>

                <button
                  type="button"
                  onClick={onStartOver}
                  className="w-full min-h-[52px] px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-200/70 active:bg-slate-200 font-semibold text-base flex items-center justify-center gap-2 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Start Over</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onStart}
                className="w-full min-h-[72px] px-5 py-4 rounded-2xl bg-teal-700 hover:bg-teal-800 active:bg-teal-900 text-white font-bold text-lg sm:text-xl whitespace-nowrap shadow-md flex items-center justify-center gap-2.5 transition-colors"
              >
                <Play className="w-6 h-6 fill-current" />
                <span>Start Today&apos;s Workout</span>
              </button>
            )}
          </section>
        )}

        <footer className="pb-1 flex justify-center min-h-[48px]">
          {!isWeekdayLocked && profile.days.length > 1 && (
            <button
              type="button"
              onClick={onSwitchDay}
              className="min-h-[48px] px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 active:bg-slate-200 font-semibold text-base inline-flex items-center gap-2 transition-colors"
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>Switch to Day {nextOtherDay.dayNumber}</span>
            </button>
          )}
        </footer>
      </main>
    </div>
  );
}
