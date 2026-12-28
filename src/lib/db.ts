import Dexie, { type Table } from 'dexie'
import type { Exercise, Routine, Workout } from './types'
import { SEED_EXERCISES } from './seed'
import { defaultMusclesFor } from './muscles'

export class AppDB extends Dexie {
  exercises!: Table<Exercise, string>
  workouts!: Table<Workout, string>
  routines!: Table<Routine, string>
  constructor() {
    super('training-dashboard')
    this.version(1).stores({
      exercises: 'id, name, bodyPart',
      workouts: 'id, status, startedAt, routineId',
      routines: 'id, name, updatedAt',
    })
    // v2: 운동별 주동근/보조근 필드 추가. 기존 데이터는 유지하고 기본 매핑만 채움
    this.version(2)
      .stores({
        exercises: 'id, name, bodyPart',
        workouts: 'id, status, startedAt, routineId',
        routines: 'id, name, updatedAt',
      })
      .upgrade((tx) =>
        tx.table('exercises').toCollection().modify((ex: Exercise) => {
          if (!ex.primary) Object.assign(ex, defaultMusclesFor(ex))
        }),
      )
    this.on('populate', (tx) => {
      tx.table('exercises').bulkAdd(SEED_EXERCISES)
    })
  }
}

export const db = new AppDB()

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

/** 트랜잭션 내 read-modify-write (빠른 연타에도 순서 보장) */
export async function mutateWorkout(id: string, fn: (w: Workout) => void) {
  await db.transaction('rw', db.workouts, async () => {
    const w = await db.workouts.get(id)
    if (!w) return
    fn(w)
    await db.workouts.put(w)
  })
}

export interface BackupFile {
  app: 'training-dashboard'
  version: 1
  exportedAt: string
  exercises: Exercise[]
  workouts: Workout[]
  routines: Routine[]
}

export async function exportData(): Promise<BackupFile> {
  return {
    app: 'training-dashboard',
    version: 1,
    exportedAt: new Date().toISOString(),
    exercises: await db.exercises.toArray(),
    workouts: await db.workouts.toArray(),
    routines: await db.routines.toArray(),
  }
}

export function parseBackup(text: string): BackupFile {
  const data = JSON.parse(text)
  if (!data || data.app !== 'training-dashboard' || !Array.isArray(data.workouts) || !Array.isArray(data.exercises) || !Array.isArray(data.routines)) {
    throw new Error('TRAINING DASHBOARD 백업 파일이 아닙니다.')
  }
  return data as BackupFile
}

export async function importData(data: BackupFile, mode: 'replace' | 'merge') {
  await db.transaction('rw', db.exercises, db.workouts, db.routines, async () => {
    if (mode === 'replace') {
      await Promise.all([db.exercises.clear(), db.workouts.clear(), db.routines.clear()])
    }
    await db.exercises.bulkPut(data.exercises)
    await db.workouts.bulkPut(data.workouts)
    await db.routines.bulkPut(data.routines)
    // 진행 중 운동이 둘 이상이면 최신 것만 남김
    const active = (await db.workouts.where('status').equals('active').toArray()).sort((a, b) => b.startedAt - a.startedAt)
    for (const w of active.slice(1)) await db.workouts.update(w.id, { status: 'done', finishedAt: w.startedAt })
  })
}

export async function clearAll() {
  await db.transaction('rw', db.exercises, db.workouts, db.routines, async () => {
    await Promise.all([db.exercises.clear(), db.workouts.clear(), db.routines.clear()])
    await db.exercises.bulkAdd(SEED_EXERCISES)
  })
}
