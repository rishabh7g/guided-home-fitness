import { ChevronRight } from 'lucide-react';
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
      <main className="h-full flex flex-col max-w-md mx-auto w-full px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <header className="pt-2 pb-2 shrink-0">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Choose Your Profile
          </h1>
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
              className="w-full min-h-[76px] p-4 rounded-3xl bg-white border border-slate-200 hover:border-teal-600 active:bg-teal-50 shadow-sm flex items-center gap-4 text-left transition-colors"
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-teal-700 text-white font-extrabold text-xl flex items-center justify-center shrink-0">
                {profile.avatarInitials}
              </div>

              <span className="min-w-0 flex-1 text-2xl font-extrabold text-slate-900 leading-tight truncate">
                {profile.name}
              </span>

              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 text-slate-400 shrink-0" />
            </button>
          ))}
        </section>
      </main>
    </div>
  );
}
