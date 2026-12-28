import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db } from './db'
import type { Exercise } from './types'

export function useExercises() {
  const list = useLiveQuery(() => db.exercises.toArray(), [])
  const map = useMemo(() => new Map<string, Exercise>((list ?? []).map((e) => [e.id, e])), [list])
  return { list: list ?? [], map, loaded: list !== undefined }
}

export const useWorkouts = () => useLiveQuery(() => db.workouts.orderBy('startedAt').toArray(), [])
export const useRoutines = () => useLiveQuery(() => db.routines.orderBy('updatedAt').reverse().toArray(), [])
export const useActiveWorkout = () => useLiveQuery(async () => (await db.workouts.where('status').equals('active').first()) ?? null, [])

export const fmtDate = (t: number) =>
  new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })
export const fmtShortDate = (t: number) => {
  const d = new Date(t)
  return `${d.getMonth() + 1}/${d.getDate()}`
}
export const fmtVolume = (v: number) => (v >= 10000 ? `${(v / 1000).toFixed(1)}t` : `${Math.round(v).toLocaleString('ko-KR')}kg`)
