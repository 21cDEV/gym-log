export const BODY_PARTS = ['가슴', '등', '어깨', '하체', '팔', '코어', '기타'] as const
export type BodyPart = (typeof BODY_PARTS)[number]

export interface Exercise {
  id: string
  name: string
  bodyPart: BodyPart
  custom?: boolean
}

export interface SetEntry {
  weight: number
  reps: number
  done: boolean
}

export interface WorkoutExercise {
  /** 카드 고유 키 (같은 운동을 두 번 넣어도 구분) */
  key: string
  exerciseId: string
  sets: SetEntry[]
  /** 목표 반복수 (루틴에서 지정, 없으면 지난 기록에서 추론) */
  targetReps?: number
}

export interface Workout {
  id: string
  status: 'active' | 'done'
  name: string
  routineId?: string
  startedAt: number
  finishedAt?: number
  exercises: WorkoutExercise[]
}

export interface RoutineItem {
  exerciseId: string
  sets: number
  targetReps?: number
}

export interface Routine {
  id: string
  name: string
  items: RoutineItem[]
  updatedAt: number
}
