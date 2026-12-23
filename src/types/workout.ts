export type Phase = 'warmup' | 'main' | 'cooldown';

export type Position = string;

export type Weekday =
  | 'sunday'
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday';

export type ScheduleMode = 'weekday' | 'rotation' | 'daily';

export type RoutineMode = 'full' | 'quick';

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
  optional?: boolean;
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

export interface WorkoutProfileSummary {
  id: string;
  name: string;
  avatarInitials: string;
  tagline: string;
  daysCount: number;
}

export interface WorkoutProfile extends WorkoutProfileSummary {
  scheduleMode?: ScheduleMode;
  weeklySchedule?: Record<Weekday, string>;
  allowReorder?: boolean;
  completeNote?: string;
  quickCooldownDay?: WorkoutDay;
  days: WorkoutDay[];
}
