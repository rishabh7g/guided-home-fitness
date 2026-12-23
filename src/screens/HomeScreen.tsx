import { ArrowDownUp, ArrowRightLeft, HeartPulse, Play, RotateCcw, Sun, UserRound } from 'lucide-react';
import type { ActiveSessionCheckpoint } from '../services/storage';
import type { RoutineMode, WorkoutDay, WorkoutProfile } from '../types/workout';

interface HomeScreenProps {
  profile: WorkoutProfile;
  scheduledDay: WorkoutDay;
  nextOtherDay: WorkoutDay;
  isWeekdayLocked?: boolean;
  isDaily?: boolean;
  isRestDay?: boolean;
  hasOptionalExercises?: boolean;
  routineMode?: RoutineMode;
  totalExercisesCount?: number;
  coreExercisesCount?: number;
  checkpoint: ActiveSessionCheckpoint | null;
  onStart: () => void;
  onStartQuickCooldown?: () => void;
  onContinue: () => void;
  onStartOver: () => void;
  onSwitchDay: () => void;
  onSwitchProfile: () => void;
  onSetRoutineMode?: (mode: RoutineMode) => void;
  onOpenReorder?: () => void;
}

export function HomeScreen({
  profile,
  scheduledDay,
  nextOtherDay,
  isWeekdayLocked = false,
  isDaily = false,
  isRestDay = false,
  hasOptionalExercises = false,
  routineMode = 'full',
  totalExercisesCount,
  coreExercisesCount,
  checkpoint,
  onStart,
  onStartQuickCooldown,
  onContinue,
  onStartOver,
  onSwitchDay,
  onSwitchProfile,
  onSetRoutineMode,
  onOpenReorder,
}: HomeScreenProps) {
  const checkpointDayMatches = checkpoint && checkpoint.cursor.dayId === scheduledDay.id;
  const hasDailyExtras = isDaily || Boolean(profile.allowReorder) || Boolean(profile.quickCooldownDay);

  const fullCount = totalExercisesCount ?? scheduledDay.exercises.length;
  const quickCount = coreExercisesCount ?? scheduledDay.exercises.filter((ex) => !ex.optional).length;

  const eyebrowLabel = isDaily
    ? 'Daily Warm-Up'
    : isWeekdayLocked
      ? `${new Date().toLocaleDateString('en-US', { weekday: 'long' })}'s Workout`
      : `Today's Workout: Day ${scheduledDay.dayNumber}`;

  const subtitleLabel =
    isDaily && hasOptionalExercises
      ? routineMode === 'quick'
        ? `Seated • ${quickCount} core exercises • ~3 min`
        : `Seated • ${fullCount} exercises • ~5 min`
      : scheduledDay.subtitle;

  return (
    <div className="w-full h-[100dvh] max-h-[100dvh] overflow-hidden bg-[#F8FAF9] text-slate-900">
      <main
        className={`h-full flex flex-col justify-between max-w-md mx-auto w-full px-4 sm:px-5 ${
          hasDailyExtras
            ? 'pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]'
            : 'pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]'
        }`}
      >
        <header className="pt-0.5 shrink-0">
          <div className="flex items-center justify-end">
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
          <section
            className={`my-auto flex flex-col ${hasDailyExtras ? 'py-1 gap-3' : 'py-4 gap-5'}`}
          >
            <div
              className={`bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col ${
                hasDailyExtras ? 'p-4 sm:p-5 gap-2.5' : 'p-6 gap-3'
              }`}
            >
              <span className="text-sm font-bold uppercase tracking-wider text-teal-700">
                {eyebrowLabel}
              </span>
              <h2 className="text-[24px] sm:text-[26px] font-extrabold leading-tight text-slate-900">
                {scheduledDay.title}
              </h2>
              <p
                className={`font-medium text-slate-600 ${
                  hasDailyExtras ? 'text-base sm:text-lg' : 'text-lg'
                }`}
              >
                {subtitleLabel}
              </p>

              {hasOptionalExercises && onSetRoutineMode && (
                <div
                  role="group"
                  aria-label="Routine length"
                  className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 mt-1"
                >
                  <button
                    type="button"
                    aria-pressed={routineMode === 'full'}
                    onClick={() => onSetRoutineMode('full')}
                    className={`min-h-[44px] px-3 py-1.5 rounded-xl text-sm font-bold whitespace-nowrap transition-colors ${
                      routineMode === 'full'
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'text-slate-700 hover:bg-white/70'
                    }`}
                  >
                    Full (5 min)
                  </button>
                  <button
                    type="button"
                    aria-pressed={routineMode === 'quick'}
                    onClick={() => onSetRoutineMode('quick')}
                    className={`min-h-[44px] px-3 py-1.5 rounded-xl text-sm font-bold whitespace-nowrap transition-colors ${
                      routineMode === 'quick'
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'text-slate-700 hover:bg-white/70'
                    }`}
                  >
                    Quick (3 min)
                  </button>
                </div>
              )}
            </div>

            {checkpointDayMatches ? (
              <div className={`flex flex-col ${hasDailyExtras ? 'gap-1.5' : 'gap-3'}`}>
                <button
                  type="button"
                  onClick={onContinue}
                  className={`w-full px-6 rounded-2xl bg-teal-700 hover:bg-teal-800 active:bg-teal-900 text-white font-bold text-xl shadow-md flex items-center justify-center gap-3 transition-colors ${
                    hasDailyExtras ? 'min-h-[60px] py-3' : 'min-h-[68px] py-4'
                  }`}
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
                  className={`w-full px-4 rounded-xl text-slate-600 hover:bg-slate-200/70 active:bg-slate-200 font-semibold text-base flex items-center justify-center gap-2 transition-colors ${
                    hasDailyExtras ? 'min-h-[44px] py-1.5' : 'min-h-[52px] py-2'
                  }`}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Start Over</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onStart}
                className={`w-full px-5 rounded-2xl bg-teal-700 hover:bg-teal-800 active:bg-teal-900 text-white font-bold text-lg sm:text-xl whitespace-nowrap shadow-md flex items-center justify-center gap-2.5 transition-colors ${
                  hasDailyExtras ? 'min-h-[62px] py-3' : 'min-h-[72px] py-4'
                }`}
              >
                <Play className="w-6 h-6 fill-current" />
                <span>{isDaily ? 'Start Morning Warm-Up' : "Start Today's Workout"}</span>
              </button>
            )}

            {(profile.allowReorder || profile.quickCooldownDay) && (
              <div className="flex flex-col gap-2">
                {profile.allowReorder && onOpenReorder && (
                  <button
                    type="button"
                    onClick={onOpenReorder}
                    className="w-full min-h-[46px] px-4 py-2 rounded-2xl bg-white border border-slate-200 hover:border-teal-600 active:bg-slate-100 text-slate-800 font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-xs transition-colors"
                  >
                    <ArrowDownUp className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>Reorder Exercises</span>
                  </button>
                )}

                {profile.quickCooldownDay && onStartQuickCooldown && (
                  <button
                    type="button"
                    onClick={onStartQuickCooldown}
                    className="w-full min-h-[46px] px-4 py-2 rounded-2xl bg-teal-50 border border-teal-200 hover:border-teal-600 hover:bg-teal-100/70 active:bg-teal-100 text-teal-900 font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors"
                  >
                    <HeartPulse className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>Post-Sarangi Ankle Pumps (30s)</span>
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        <footer
          className={`flex justify-center shrink-0 ${
            hasDailyExtras ? 'min-h-[4px]' : 'pb-1 min-h-[48px]'
          }`}
        >
          {!isWeekdayLocked && !isDaily && profile.days.length > 1 && (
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
