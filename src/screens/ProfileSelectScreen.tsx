import { ChevronRight, Sparkles } from 'lucide-react';
import type { WorkoutProfileSummary } from '../types/workout';

interface ProfileSelectScreenProps {
  profiles: WorkoutProfileSummary[];
  onSelectProfile: (profileId: string) => void;
}

export function ProfileSelectScreen({
  profiles,
  onSelectProfile,
}: ProfileSelectScreenProps) {
  return (
    <div className="w-full h-[100dvh] max-h-[100dvh] overflow-hidden bg-[#F8FAF9] text-slate-900">
      <main className="h-full flex flex-col justify-between max-w-md mx-auto w-full px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <header className="pt-2 shrink-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-100 text-teal-900 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Guided Home Fitness</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Choose Your Profile
          </h1>
          <p className="text-base font-medium text-slate-600 mt-1">
            Tap your name to open your workouts
          </p>
        </header>

        <section
          aria-label="Profiles"
          className="flex-1 min-h-0 overflow-y-auto py-4 flex flex-col gap-3"
        >
          {profiles.map((profile) => (
            <button
              key={profile.id}
              type="button"
              onClick={() => onSelectProfile(profile.id)}
              className="w-full min-h-[84px] p-4 rounded-3xl bg-white border border-slate-200 hover:border-teal-600 active:bg-teal-50 shadow-sm flex items-center gap-3.5 text-left transition-colors"
            >
              <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-teal-700 text-white font-extrabold text-xl flex items-center justify-center shrink-0">
                {profile.avatarInitials}
              </div>

              <div className="min-w-0 flex-1">
                <span className="block text-2xl font-extrabold text-slate-900 leading-tight truncate">
                  {profile.name}
                </span>
                <span className="block text-sm font-semibold text-slate-600 mt-0.5 leading-snug">
                  {profile.tagline}
                </span>
              </div>

              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 text-slate-400 shrink-0" />
            </button>
          ))}
        </section>

        <footer className="shrink-0 pt-1 text-center text-xs font-semibold text-slate-600">
          Your device remembers your profile automatically
        </footer>
      </main>
    </div>
  );
}
