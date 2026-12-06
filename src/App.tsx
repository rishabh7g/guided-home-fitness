import { WatchVideoModal } from './components/WatchVideoModal';
import workoutsJson from './data/workouts.json';
import { useWorkoutSession } from './hooks/useWorkoutSession';
import { ActiveExerciseScreen } from './screens/ActiveExerciseScreen';
import { CompleteScreen } from './screens/CompleteScreen';
import { GetReadyScreen } from './screens/GetReadyScreen';
import { HomeScreen } from './screens/HomeScreen';
import { RestScreen } from './screens/RestScreen';
import type { WorkoutProgram } from './types/workout';

const program = workoutsJson as WorkoutProgram;

export function App() {
  const session = useWorkoutSession(program);

  if (!session.cursor || !session.currentExercise || !session.currentStep) {
    return (
      <HomeScreen
        programName={program.programName}
        scheduledDay={session.scheduledDay}
        nextOtherDay={session.nextQueuedDay}
        checkpoint={session.checkpoint}
        onStart={session.startWorkout}
        onContinue={session.continueWorkout}
        onStartOver={session.startOver}
        onSwitchDay={session.switchScheduledDay}
      />
    );
  }

  if (session.cursor.stage === 'complete') {
    return (
      <CompleteScreen
        completedDay={session.activeDay}
        nextDay={session.scheduledDay}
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

export default App;
