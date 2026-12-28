import { db, mutateWorkout, uid } from './db'
import { fitSets, lastSessionSets } from './overload'
import type { Routine, SetEntry, Workout, WorkoutExercise } from './types'

const allWorkouts = () => db.workouts.toArray()

export async function getActiveWorkout() {
  return db.workouts.where('status').equals('active').first()
}

export async function prefillFor(exerciseId: string, excludeWorkoutId: string, count?: number, targetReps?: number): Promise<SetEntry[]> {
  const last = lastSessionSets(await allWorkouts(), exerciseId, { excludeWorkoutId })
  if (last) return count ? fitSets(last, count) : last
  // 첫 기록: 목표 반복수가 있으면 미리 채움
  return fitSets([{ weight: 0, reps: targetReps ?? 0, done: false }], count ?? 3)
}

export async function startWorkout(routine?: Routine): Promise<string> {
  const existing = await getActiveWorkout()
  if (existing) return existing.id
  const id = uid()
  const exercises: WorkoutExercise[] = []
  if (routine) {
    for (const item of routine.items) {
      exercises.push({
        key: uid(),
        exerciseId: item.exerciseId,
        targetReps: item.targetReps,
        sets: await prefillFor(item.exerciseId, id, item.sets, item.targetReps),
      })
    }
  }
  const w: Workout = {
    id,
    status: 'active',
    name: routine?.name ?? '자유 운동',
    routineId: routine?.id,
    startedAt: Date.now(),
    exercises,
  }
  await db.workouts.add(w)
  return id
}

export async function addExercise(workoutId: string, exerciseId: string) {
  const sets = await prefillFor(exerciseId, workoutId)
  await mutateWorkout(workoutId, (w) => {
    w.exercises.push({ key: uid(), exerciseId, sets })
  })
}

export async function finishWorkout(id: string) {
  await mutateWorkout(id, (w) => {
    w.status = 'done'
    w.finishedAt = Date.now()
  })
}

export async function saveWorkoutAsRoutine(w: Workout, name: string): Promise<string> {
  const id = uid()
  await db.routines.add({
    id,
    name,
    updatedAt: Date.now(),
    items: w.exercises.map((e) => ({ exerciseId: e.exerciseId, sets: Math.max(1, e.sets.length), targetReps: e.targetReps })),
  })
  return id
}
