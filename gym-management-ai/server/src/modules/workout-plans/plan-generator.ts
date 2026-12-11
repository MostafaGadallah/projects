/**
 * Builds a workout plan from a fixed catalogue.
 *
 * There is no model call here on purpose: the project has to run with one
 * command and no account, so the generator is deterministic, the output says
 * `engine: 'local'`, and the same request always produces the same plan. A
 * hosted model can be swapped in behind the same function later.
 */

export type WorkoutGoal = 'STRENGTH' | 'WEIGHT_LOSS' | 'ENDURANCE';

interface ExerciseTemplate {
  name: string;
  sets: number;
  reps: string;
}

interface DayTemplate {
  day: number;
  exercises: ExerciseTemplate[];
}

const CATALOGUE: Record<WorkoutGoal, ExerciseTemplate[]> = {
  STRENGTH: [
    { name: 'Back squat', sets: 5, reps: '5' },
    { name: 'Bench press', sets: 5, reps: '5' },
    { name: 'Deadlift', sets: 3, reps: '5' },
    { name: 'Overhead press', sets: 4, reps: '6' },
    { name: 'Barbell row', sets: 4, reps: '8' },
    { name: 'Pull-up', sets: 3, reps: '6-8' },
  ],
  WEIGHT_LOSS: [
    { name: 'Brisk incline walk', sets: 1, reps: '20 min' },
    { name: 'Kettlebell swing', sets: 4, reps: '15' },
    { name: 'Goblet squat', sets: 3, reps: '12' },
    { name: 'Push-up', sets: 3, reps: '12' },
    { name: 'Rowing intervals', sets: 6, reps: '1 min' },
    { name: 'Plank', sets: 3, reps: '45 s' },
  ],
  ENDURANCE: [
    { name: 'Easy run', sets: 1, reps: '30 min' },
    { name: 'Tempo run', sets: 1, reps: '20 min' },
    { name: 'Cycling intervals', sets: 5, reps: '3 min' },
    { name: 'Jump rope', sets: 5, reps: '2 min' },
    { name: 'Mountain climber', sets: 3, reps: '40 s' },
    { name: 'Cool-down walk', sets: 1, reps: '10 min' },
  ],
};

/** Splits the catalogue across the requested days, always in the same order. */
export function generatePlan(goal: WorkoutGoal, daysPerWeek: number): DayTemplate[] {
  const pool = CATALOGUE[goal];
  const perDay = Math.max(2, Math.ceil(pool.length / daysPerWeek));

  const days: DayTemplate[] = [];
  for (let day = 1; day <= daysPerWeek; day += 1) {
    const start = ((day - 1) * perDay) % pool.length;
    const exercises: ExerciseTemplate[] = [];
    for (let i = 0; i < perDay; i += 1) {
      const template = pool[(start + i) % pool.length]!;
      exercises.push(template);
    }
    days.push({ day, exercises });
  }
  return days;
}
