export type Phase = 'warmup' | 'main' | 'cooldown';

export type Position = 'Chair' | 'Chair-Back' | 'Firm Bed' | 'Chair or Bed';

export interface ExerciseStep {
  label?: string;
  type: 'time' | 'reps';
  durationSec?: number;
  targetHint?: string;
  repsLabel?: string;
  perSide?: boolean;
  switchBufferSec?: number;
}

export interface ExerciseItem {
  id: string;
  name: string;
  phase: Phase;
  position: Position;
  sets: number;
  getReadySec?: number;
  restSec: number;
  steps: ExerciseStep[];
  images: string[];
  youtubeUrl?: string;
}

export interface WorkoutDay {
  id: string;
  dayNumber: number;
  title: string;
  subtitle: string;
  exercises: ExerciseItem[];
}

export interface WorkoutProgram {
  programName: string;
  days: WorkoutDay[];
}
