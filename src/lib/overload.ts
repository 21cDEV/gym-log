/**
 * 점진적 과부하 관련 순수 계산 모듈 (DB/React 의존성 없음).
 */
import type { BodyPart, Exercise, SetEntry, Workout } from './types'

export const WEIGHT_STEP = 2.5
export const DAY = 24 * 60 * 60 * 1000

export const round2 = (n: number) => Math.round(n * 100) / 100

/** Epley 추정 1RM. 반복 1회면 중량 그대로, 0회 이하면 0. */
export function epley1RM(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0
  if (reps === 1) return weight
  return round2(weight * (1 + reps / 30))
}

/** 완료 표시된 세트만 기록으로 간주 */
export const doneSets = (sets: SetEntry[]) => sets.filter((s) => s.done && s.reps > 0)

export function setsVolume(sets: SetEntry[]): number {
  return round2(doneSets(sets).reduce((sum, s) => sum + s.weight * s.reps, 0))
}

export function workoutVolume(w: Workout): number {
  return round2(w.exercises.reduce((sum, e) => sum + setsVolume(e.sets), 0))
}

export interface ExerciseSession {
  workoutId: string
  date: number
  sets: SetEntry[] // 완료 세트만
  e1rm: number // 세션 최고 e1RM
  topWeight: number // 세션 최고 중량
  topSet: SetEntry // 최고 e1RM 세트
  volume: number
}

const finished = (workouts: Workout[]) =>
  workouts.filter((w) => w.status === 'done').sort((a, b) => a.startedAt - b.startedAt)

/** 특정 운동의 세션 목록 (오래된 순). 완료 세트가 없는 세션은 제외. */
export function exerciseSessions(workouts: Workout[], exerciseId: string): ExerciseSession[] {
  const out: ExerciseSession[] = []
  for (const w of finished(workouts)) {
    const sets = w.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => doneSets(e.sets))
    if (sets.length === 0) continue
    let topSet = sets[0]
    for (const s of sets) if (epley1RM(s.weight, s.reps) > epley1RM(topSet.weight, topSet.reps)) topSet = s
    out.push({
      workoutId: w.id,
      date: w.startedAt,
      sets,
      e1rm: epley1RM(topSet.weight, topSet.reps),
      topWeight: Math.max(...sets.map((s) => s.weight)),
      topSet,
      volume: setsVolume(sets),
    })
  }
  return out
}

/**
 * 해당 운동을 마지막으로 수행한 세션의 완료 세트.
 * excludeWorkoutId: 현재 진행 중/편집 중인 운동은 제외. before: 이 시각 이전 기록만.
 */
export function lastSessionSets(
  workouts: Workout[],
  exerciseId: string,
  opts: { excludeWorkoutId?: string; before?: number } = {},
): SetEntry[] | null {
  const list = finished(workouts)
    .filter((w) => w.id !== opts.excludeWorkoutId)
    .filter((w) => opts.before === undefined || w.startedAt < opts.before)
  for (let i = list.length - 1; i >= 0; i--) {
    const sets = list[i].exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => doneSets(e.sets))
    if (sets.length) return sets.map((s) => ({ weight: s.weight, reps: s.reps, done: false }))
  }
  return null
}

/** 지난 세트를 원하는 세트 수로 맞춤 (부족하면 마지막 세트 복사, 넘치면 자름) */
export function fitSets(sets: SetEntry[], count: number): SetEntry[] {
  if (sets.length === 0) return Array.from({ length: count }, () => ({ weight: 0, reps: 0, done: false }))
  return Array.from({ length: count }, (_, i) => ({ ...(sets[i] ?? sets[sets.length - 1]), done: false }))
}

export interface Suggestion {
  kind: 'weight' | 'reps'
  targetReps: number
  sets: SetEntry[]
}

/**
 * 오늘의 추천:
 * - 목표 반복수 = 지정값 ?? 지난 세션 최대 반복수
 * - 지난번 모든 세트가 목표 반복수 달성 → 각 세트 +2.5kg, 반복수는 목표값
 * - 아니면 같은 중량, 목표 미달 세트만 +1회
 * - 맨몸(중량 0) 운동은 항상 반복수 +1
 */
export function suggestNext(last: SetEntry[] | null, targetReps?: number): Suggestion | null {
  if (!last || last.length === 0) return null
  const target = targetReps && targetReps > 0 ? targetReps : Math.max(...last.map((s) => s.reps))
  const allHit = last.every((s) => s.reps >= target)
  const bodyweight = last.every((s) => s.weight <= 0)
  if (allHit && !bodyweight) {
    return {
      kind: 'weight',
      targetReps: target,
      sets: last.map((s) => ({ weight: round2(s.weight + WEIGHT_STEP), reps: target, done: false })),
    }
  }
  return {
    kind: 'reps',
    targetReps: target,
    sets: last.map((s) => ({
      weight: s.weight,
      reps: bodyweight || s.reps < target ? s.reps + 1 : s.reps,
      done: false,
    })),
  }
}

export const fmtWeight = (w: number) => (Number.isInteger(w) ? String(w) : String(round2(w)))
export const fmtSets = (sets: SetEntry[]) => sets.map((s) => `${fmtWeight(s.weight)}kg×${s.reps}`).join(', ')

export type TrendStatus = '상승' | '정체' | '하락' | '데이터 부족'

/** 최소제곱 기울기 기반 상대 변화율 (첫~마지막 시점 구간에서 평균 대비) */
export function relativeChange(points: { x: number; y: number }[]): number {
  const n = points.length
  if (n < 2) return 0
  const mx = points.reduce((s, p) => s + p.x, 0) / n
  const my = points.reduce((s, p) => s + p.y, 0) / n
  if (my === 0) return 0
  let num = 0
  let den = 0
  for (const p of points) {
    num += (p.x - mx) * (p.y - my)
    den += (p.x - mx) ** 2
  }
  if (den === 0) return 0
  const slope = num / den
  const span = points[n - 1].x - points[0].x
  return (slope * span) / my
}

export interface TrendResult {
  status: TrendStatus
  e1rmChange: number // 비율 (0.05 = +5%)
  volumeChange: number
  sessions: number
}

/**
 * 최근 windowDays(기본 28일) 세션으로 추세 분류.
 * 상승: e1RM +1.5% 이상, 또는 e1RM 하락이 아니면서 볼륨 +5% 이상
 * 하락: e1RM -1.5% 이하이고 볼륨도 증가하지 않음, 또는 볼륨 -10% 이하이고 e1RM 상승 아님
 * 그 외 정체. 기간 내 세션 2회 미만이면 데이터 부족.
 */
export function classifyTrend(sessions: ExerciseSession[], now: number, windowDays = 28): TrendResult {
  const recent = sessions.filter((s) => s.date >= now - windowDays * DAY && s.date <= now)
  if (recent.length < 2) return { status: '데이터 부족', e1rmChange: 0, volumeChange: 0, sessions: recent.length }
  // x축은 세션 순번 (불규칙한 간격 영향 줄임)
  const e = relativeChange(recent.map((s, i) => ({ x: i, y: s.e1rm })))
  const v = relativeChange(recent.map((s, i) => ({ x: i, y: s.volume })))
  let status: TrendStatus = '정체'
  if (e >= 0.015 || (e > -0.015 && v >= 0.05)) status = '상승'
  else if ((e <= -0.015 && v < 0.05) || (v <= -0.1 && e < 0.015)) status = '하락'
  return { status, e1rmChange: e, volumeChange: v, sessions: recent.length }
}

/** 마지막 e1RM 또는 최고중량 PR 이후 경과 세션 수 (PR 세션 자체는 0) */
export function sessionsSinceProgress(sessions: ExerciseSession[]): number {
  let bestE = 0
  let bestW = 0
  let lastPr = -1
  sessions.forEach((s, i) => {
    if (s.e1rm > bestE || s.topWeight > bestW) lastPr = i
    bestE = Math.max(bestE, s.e1rm)
    bestW = Math.max(bestW, s.topWeight)
  })
  return lastPr < 0 ? 0 : sessions.length - 1 - lastPr
}

export const STALL_THRESHOLD = 3
export const isStalled = (sessions: ExerciseSession[]) => sessionsSinceProgress(sessions) >= STALL_THRESHOLD

export interface PR {
  workoutId: string
  date: number
  type: 'e1rm' | 'weight'
  value: number
  set: SetEntry
}

/** 기록 갱신 목록 (첫 세션은 기준점이므로 PR로 치지 않음) */
export function prHistory(sessions: ExerciseSession[]): PR[] {
  const prs: PR[] = []
  let bestE = 0
  let bestW = 0
  sessions.forEach((s, i) => {
    if (i > 0 && s.e1rm > bestE) prs.push({ workoutId: s.workoutId, date: s.date, type: 'e1rm', value: s.e1rm, set: s.topSet })
    if (i > 0 && s.topWeight > bestW) {
      const set = s.sets.reduce((a, b) => (b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a))
      prs.push({ workoutId: s.workoutId, date: s.date, type: 'weight', value: s.topWeight, set })
    }
    bestE = Math.max(bestE, s.e1rm)
    bestW = Math.max(bestW, s.topWeight)
  })
  return prs
}

export interface WorkoutSummary {
  volume: number
  setCount: number
  durationMin: number
  prs: { exerciseId: string; pr: PR }[]
  previous?: { workoutId: string; date: number; volume: number; diff: number; ratio: number }
}

export function summarizeWorkout(workout: Workout, all: Workout[]): WorkoutSummary {
  const others = all.filter((w) => w.id !== workout.id)
  const asDone: Workout = { ...workout, status: 'done' }
  const prs: WorkoutSummary['prs'] = []
  const ids = [...new Set(workout.exercises.map((e) => e.exerciseId))]
  for (const id of ids) {
    const history = exerciseSessions(
      others.filter((w) => w.startedAt < workout.startedAt),
      id,
    )
    if (history.length === 0) continue
    const sessions = exerciseSessions([asDone], id)
    if (!sessions.length) continue
    for (const pr of prHistory([...history, sessions[0]])) if (pr.workoutId === workout.id) prs.push({ exerciseId: id, pr })
  }
  const volume = workoutVolume(workout)
  let previous: WorkoutSummary['previous']
  if (workout.routineId) {
    const prev = finished(others)
      .filter((w) => w.routineId === workout.routineId && w.startedAt < workout.startedAt)
      .pop()
    if (prev) {
      const pv = workoutVolume(prev)
      previous = { workoutId: prev.id, date: prev.startedAt, volume: pv, diff: round2(volume - pv), ratio: pv ? (volume - pv) / pv : 0 }
    }
  }
  return {
    volume,
    setCount: workout.exercises.reduce((n, e) => n + doneSets(e.sets).length, 0),
    durationMin: Math.round(((workout.finishedAt ?? Date.now()) - workout.startedAt) / 60000),
    prs,
    previous,
  }
}

/** 월요일 00:00 (로컬) */
export function weekStart(t: number): number {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  const day = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - day)
  return d.getTime()
}

export interface WeekStat {
  weekStart: number
  volume: number
  count: number
}

export function weeklyStats(workouts: Workout[], now: number, weeks = 8): WeekStat[] {
  const current = weekStart(now)
  const out: WeekStat[] = []
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date(current)
    d.setDate(d.getDate() - i * 7)
    out.push({ weekStart: d.getTime(), volume: 0, count: 0 })
  }
  for (const w of finished(workouts)) {
    const ws = weekStart(w.startedAt)
    const bucket = out.find((b) => b.weekStart === ws)
    if (!bucket) continue
    bucket.volume = round2(bucket.volume + workoutVolume(w))
    bucket.count++
  }
  return out
}

export function volumeByBodyPart(
  workouts: Workout[],
  exercises: Map<string, Exercise>,
  since: number,
): { bodyPart: BodyPart; volume: number; sets: number }[] {
  const acc = new Map<BodyPart, { volume: number; sets: number }>()
  for (const w of finished(workouts)) {
    if (w.startedAt < since) continue
    for (const e of w.exercises) {
      const bp = exercises.get(e.exerciseId)?.bodyPart ?? '기타'
      const cur = acc.get(bp) ?? { volume: 0, sets: 0 }
      cur.volume = round2(cur.volume + setsVolume(e.sets))
      cur.sets += doneSets(e.sets).length
      acc.set(bp, cur)
    }
  }
  return [...acc.entries()]
    .map(([bodyPart, v]) => ({ bodyPart, ...v }))
    .filter((x) => x.sets > 0)
    .sort((a, b) => b.volume - a.volume)
}
