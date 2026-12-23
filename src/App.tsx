import { useCallback, useEffect, useState } from 'react';
import { ExerciseOrderModal } from './components/ExerciseOrderModal';
import { WatchVideoModal } from './components/WatchVideoModal';
import { useWorkoutSession } from './hooks/useWorkoutSession';
import { ActiveExerciseScreen } from './screens/ActiveExerciseScreen';
import { CompleteScreen } from './screens/CompleteScreen';
import { GetReadyScreen } from './screens/GetReadyScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ProfileSelectScreen } from './screens/ProfileSelectScreen';
import { RestScreen } from './screens/RestScreen';
import { getProfile, listProfiles } from './services/profileRepository';
import {
  consumeUrlProfileParam,
  getSavedProfileId,
  setSavedProfileId,
  setUrlProfileParam,
} from './services/storage';
import type { WorkoutProfile, WorkoutProfileSummary } from './types/workout';

interface WorkoutPlayerProps {
  profile: WorkoutProfile;
  onSwitchProfile: () => void;
}

function WorkoutPlayer({ profile, onSwitchProfile }: WorkoutPlayerProps) {
  const session = useWorkoutSession(profile);
  const [isReorderOpen, setIsReorderOpen] = useState(false);

  if (!session.cursor || !session.currentExercise || !session.currentStep) {
    const coreExercisesCount = session.orderedScheduledExercises.filter(
      (ex) => !ex.optional
    ).length;

    return (
      <>
        <HomeScreen
          profile={profile}
          scheduledDay={session.scheduledDay}
          nextOtherDay={session.nextQueuedDay}
          isWeekdayLocked={session.isWeekdayLocked}
          isDaily={session.isDaily}
          isRestDay={session.isRestDay}
          hasOptionalExercises={session.hasOptionalExercises}
          routineMode={session.routineMode}
          totalExercisesCount={session.orderedScheduledExercises.length}
          coreExercisesCount={coreExercisesCount}
          checkpoint={session.checkpoint}
          onStart={session.startWorkout}
          onStartQuickCooldown={session.startQuickCooldown}
          onContinue={session.continueWorkout}
          onStartOver={session.startOver}
          onSwitchDay={session.switchScheduledDay}
          onSwitchProfile={onSwitchProfile}
          onSetRoutineMode={session.setRoutineMode}
          onOpenReorder={() => setIsReorderOpen(true)}
        />

        {isReorderOpen && (
          <ExerciseOrderModal
            exercises={session.orderedScheduledExercises}
            routineMode={session.routineMode}
            isCustomOrder={session.isCustomOrder}
            onMove={session.moveExercise}
            onReset={session.resetExerciseOrder}
            onClose={() => setIsReorderOpen(false)}
          />
        )}
      </>
    );
  }

  if (session.cursor.stage === 'complete') {
    return (
      <CompleteScreen
        completedDay={session.activeDay}
        nextDay={session.scheduledDay}
        isWeekdayLocked={session.isWeekdayLocked}
        isDaily={session.isDaily}
        isQuickCooldown={session.isRunningQuickCooldown}
        completeNote={profile.completeNote}
        elapsedSec={session.elapsedSec}
        onBackToHome={session.backToHome}
      />
    );
  }

  if (session.cursor.stage === 'rest') {
    return (
      <RestScreen
        remainingSec={session.remainingSec}
        totalSec={session.totalSec}
        upNext={session.upNextPreview}
        isMuted={session.isMuted}
        onBack={session.stepBack}
        onToggleMute={session.toggleMute}
        onAddSeconds={() => session.addRestSeconds(15)}
        onSkipRest={session.skipBufferOrRest}
      />
    );
  }

  if (session.cursor.stage === 'get_ready' || session.cursor.stage === 'switch_side') {
    return (
      <GetReadyScreen
        day={session.activeDay}
        cursor={session.cursor}
        exercise={session.currentExercise}
        step={session.currentStep}
        remainingSec={session.remainingSec}
        totalSec={session.totalSec}
        isMuted={session.isMuted}
        onBack={session.stepBack}
        onToggleMute={session.toggleMute}
        onSkip={session.skipBufferOrRest}
      />
    );
  }

  return (
    <>
      <ActiveExerciseScreen
        day={session.activeDay}
        cursor={session.cursor}
        exercise={session.currentExercise}
        step={session.currentStep}
        remainingSec={session.remainingSec}
        totalSec={session.totalSec}
        isTimerRunning={session.isTimerRunning}
        isMuted={session.isMuted}
        onBack={session.stepBack}
        onToggleMute={session.toggleMute}
        onTogglePause={session.togglePause}
        onDoneReps={session.completeRepStep}
        onWatchVideo={session.openVideoModal}
      />

      {session.isVideoOpen && session.currentExercise.youtubeUrl && (
        <WatchVideoModal
          exerciseName={session.currentExercise.name}
          youtubeUrl={session.currentExercise.youtubeUrl}
          onClose={session.closeVideoModal}
        />
      )}
    </>
  );
}

export function App() {
  const [profiles, setProfiles] = useState<WorkoutProfileSummary[] | null>(null);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [activeProfile, setActiveProfile] = useState<WorkoutProfile | null>(null);
  const [isPickingProfile, setIsPickingProfile] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadIndex = useCallback(async () => {
    setLoadError(null);
    try {
      const list = await listProfiles();
      setProfiles(list);
      const validIds = list.map((p) => p.id);
      const urlSelected = consumeUrlProfileParam(validIds);
      const saved = getSavedProfileId();
      const resolvedId = urlSelected ?? (saved && validIds.includes(saved) ? saved : null);
      if (resolvedId) {
        setUrlProfileParam(resolvedId);
      }
      setActiveProfileId(resolvedId);
      setIsPickingProfile(!resolvedId);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load profiles');
    }
  }, []);

  useEffect(() => {
    void loadIndex();
  }, [loadIndex]);

  useEffect(() => {
    if (!activeProfileId || isPickingProfile) return;
    if (activeProfile?.id === activeProfileId) return;

    let cancelled = false;
    setLoadError(null);

    getProfile(activeProfileId)
      .then((loaded) => {
        if (!cancelled) {
          setActiveProfile(loaded);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load workout profile');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeProfile?.id, activeProfileId, isPickingProfile]);

  const handleSelectProfile = useCallback((profileId: string) => {
    setSavedProfileId(profileId);
    setUrlProfileParam(profileId);
    setActiveProfileId(profileId);
    setIsPickingProfile(false);
  }, []);

  const handleSwitchProfile = useCallback(() => {
    setUrlProfileParam(null);
    setIsPickingProfile(true);
  }, []);

  if (loadError) {
    return (
      <div className="w-full h-[100dvh] bg-[#F8FAF9] text-slate-900 flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-white rounded-3xl border border-slate-200 p-6 text-center flex flex-col gap-4 shadow-sm">
          <h1 className="text-2xl font-extrabold">Unable to Load Workouts</h1>
          <p className="text-base text-slate-600">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadIndex()}
            className="w-full min-h-[60px] rounded-2xl bg-teal-700 text-white font-bold text-lg"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!profiles) {
    return (
      <div className="w-full h-[100dvh] bg-[#F8FAF9] text-slate-700 flex items-center justify-center">
        <p className="text-lg font-semibold">Loading workouts…</p>
      </div>
    );
  }

  if (isPickingProfile || !activeProfileId) {
    return <ProfileSelectScreen profiles={profiles} onSelectProfile={handleSelectProfile} />;
  }

  if (!activeProfile || activeProfile.id !== activeProfileId) {
    return (
      <div className="w-full h-[100dvh] bg-[#F8FAF9] text-slate-700 flex items-center justify-center">
        <p className="text-lg font-semibold">Opening profile…</p>
      </div>
    );
  }

  return (
    <WorkoutPlayer
      key={activeProfile.id}
      profile={activeProfile}
      onSwitchProfile={handleSwitchProfile}
    />
  );
}

export default App;
