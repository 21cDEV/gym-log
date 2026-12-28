/**
 * 운동 → 근육 매핑과 근육별 자극(가중 세트/볼륨) 집계. 순수 함수만.
 */
import { DAY, doneSets, round2, weekStart } from './overload'
import type { BodyPart, Exercise, Muscle, Workout } from './types'
import { MUSCLES } from './types'

export const MUSCLE_LABEL: Record<Muscle, string> = {
  chest: '가슴',
  shoulders: '어깨',
  biceps: '이두',
  triceps: '삼두',
  forearms: '전완',
  abs: '복근',
  lats: '광배',
  traps: '승모·등 상부',
  lowerBack: '허리(척추기립근)',
  glutes: '둔근',
  quads: '대퇴사두',
  hamstrings: '햄스트링',
  calves: '종아리',
}

export const PRIMARY_WEIGHT = 1
export const SECONDARY_WEIGHT = 0.5

export interface MuscleMap {
  primary: Muscle[]
  secondary: Muscle[]
}

const M = (primary: Muscle[], secondary: Muscle[] = []): MuscleMap => ({ primary, secondary })

/** 기본 운동 라이브러리의 근육 매핑 (운동 이름 기준) */
export const DEFAULT_MUSCLES: Record<string, MuscleMap> = {
  // 가슴
  벤치프레스: M(['chest'], ['triceps', 'shoulders']),
  '인클라인 벤치프레스': M(['chest'], ['shoulders', 'triceps']),
  '덤벨 벤치프레스': M(['chest'], ['triceps', 'shoulders']),
  '인클라인 덤벨 프레스': M(['chest'], ['shoulders', 'triceps']),
  '체스트 프레스 머신': M(['chest'], ['triceps', 'shoulders']),
  '덤벨 플라이': M(['chest'], ['shoulders']),
  '펙덱 플라이': M(['chest'], ['shoulders']),
  '케이블 크로스오버': M(['chest'], ['shoulders']),
  딥스: M(['chest', 'triceps'], ['shoulders']),
  푸시업: M(['chest'], ['triceps', 'shoulders', 'abs']),
  // 등
  데드리프트: M(['hamstrings', 'glutes', 'lowerBack'], ['quads', 'traps', 'lats', 'forearms']),
  풀업: M(['lats'], ['biceps', 'forearms', 'traps']),
  친업: M(['lats', 'biceps'], ['forearms']),
  랫풀다운: M(['lats'], ['biceps', 'forearms']),
  '바벨 로우': M(['lats', 'traps'], ['biceps', 'lowerBack', 'shoulders', 'forearms']),
  '덤벨 로우': M(['lats', 'traps'], ['biceps', 'shoulders']),
  '시티드 케이블 로우': M(['lats', 'traps'], ['biceps', 'shoulders']),
  'T바 로우': M(['lats', 'traps'], ['biceps', 'lowerBack', 'shoulders']),
  '원암 덤벨 로우': M(['lats'], ['traps', 'biceps', 'shoulders']),
  '스트레이트 암 풀다운': M(['lats'], ['triceps']),
  '루마니안 데드리프트': M(['hamstrings', 'glutes'], ['lowerBack', 'forearms']),
  // 어깨
  '오버헤드 프레스': M(['shoulders'], ['triceps', 'traps', 'abs']),
  '덤벨 숄더 프레스': M(['shoulders'], ['triceps']),
  '숄더 프레스 머신': M(['shoulders'], ['triceps']),
  '사이드 레터럴 레이즈': M(['shoulders'], ['traps']),
  '프론트 레이즈': M(['shoulders']),
  '리어 델트 플라이': M(['shoulders'], ['traps']),
  페이스풀: M(['shoulders', 'traps']),
  '업라이트 로우': M(['shoulders', 'traps'], ['biceps']),
  슈러그: M(['traps'], ['forearms']),
  // 하체
  스쿼트: M(['quads', 'glutes'], ['hamstrings', 'lowerBack', 'abs']),
  '프론트 스쿼트': M(['quads'], ['glutes', 'abs', 'lowerBack']),
  '레그 프레스': M(['quads', 'glutes'], ['hamstrings']),
  '핵 스쿼트': M(['quads'], ['glutes']),
  런지: M(['quads', 'glutes'], ['hamstrings']),
  '불가리안 스플릿 스쿼트': M(['quads', 'glutes'], ['hamstrings']),
  '레그 익스텐션': M(['quads']),
  '레그 컬': M(['hamstrings'], ['calves']),
  '힙 쓰러스트': M(['glutes'], ['hamstrings']),
  '카프 레이즈': M(['calves']),
  굿모닝: M(['hamstrings', 'lowerBack'], ['glutes']),
  // 팔
  '바벨 컬': M(['biceps'], ['forearms']),
  '덤벨 컬': M(['biceps'], ['forearms']),
  '해머 컬': M(['biceps', 'forearms']),
  '프리처 컬': M(['biceps']),
  '케이블 컬': M(['biceps'], ['forearms']),
  '트라이셉스 푸시다운': M(['triceps']),
  '라잉 트라이셉스 익스텐션': M(['triceps']),
  '오버헤드 트라이셉스 익스텐션': M(['triceps']),
  '클로즈그립 벤치프레스': M(['triceps'], ['chest', 'shoulders']),
  // 코어
  크런치: M(['abs']),
  '행잉 레그 레이즈': M(['abs'], ['forearms']),
  플랭크: M(['abs'], ['shoulders']),
  '케이블 크런치': M(['abs']),
  'AB 롤아웃': M(['abs'], ['lats', 'shoulders']),
  '러시안 트위스트': M(['abs']),
}

/** 사용자 운동 등 매핑이 없을 때 부위 → 기본 주동근 */
export const BODY_PART_DEFAULT: Record<BodyPart, Muscle[]> = {
  가슴: ['chest'],
  등: ['lats'],
  어깨: ['shoulders'],
  하체: ['quads'],
  팔: ['biceps'],
  코어: ['abs'],
  기타: [],
}

/** 기본 매핑: 이름 매핑 → 부위 기본값 */
export function defaultMusclesFor(ex: Pick<Exercise, 'name' | 'bodyPart'>): MuscleMap {
  const d = DEFAULT_MUSCLES[ex.name]
  if (d) return { primary: [...d.primary], secondary: [...d.secondary] }
  return { primary: [...BODY_PART_DEFAULT[ex.bodyPart]], secondary: [] }
}

/** 실제 사용할 매핑: 저장된 값(사용자 편집 포함) 우선 */
export function musclesFor(ex: Exercise): MuscleMap {
  if (ex.primary) return { primary: ex.primary, secondary: (ex.secondary ?? []).filter((m) => !ex.primary!.includes(m)) }
  return defaultMusclesFor(ex)
}

/** 근육별 가중치 (주동 1, 보조 0.5, 중복 시 큰 값) */
export function muscleWeights(map: MuscleMap): Map<Muscle, number> {
  const w = new Map<Muscle, number>()
  for (const m of map.secondary) w.set(m, SECONDARY_WEIGHT)
  for (const m of map.primary) w.set(m, PRIMARY_WEIGHT)
  return w
}

export type Period = 'thisWeek' | 'last7' | 'last4w'
export const PERIOD_LABEL: Record<Period, string> = { thisWeek: '이번 주', last7: '최근 7일', last4w: '최근 4주' }

/** 기간 범위와 주 단위 나눗수 (최근 4주는 주 평균) */
export function periodRange(period: Period, now: number): { from: number; to: number; weeks: number } {
  if (period === 'thisWeek') return { from: weekStart(now), to: now, weeks: 1 }
  if (period === 'last7') return { from: now - 7 * DAY, to: now, weeks: 1 }
  return { from: now - 28 * DAY, to: now, weeks: 4 }
}

export interface Contribution {
  exerciseId: string
  sets: number
  volume: number
}

export interface MuscleStat {
  muscle: Muscle
  sets: number // 주 단위 가중 세트
  volume: number // 주 단위 가중 볼륨(kg)
  contributions: Contribution[] // 기여 큰 순
}

/** 기간 내 완료 운동의 근육별 가중 세트/볼륨 (weeks로 나눠 주 평균) */
export function muscleStats(
  workouts: Workout[],
  exercises: Map<string, Exercise>,
  range: { from: number; to: number; weeks: number },
): Record<Muscle, MuscleStat> {
  const acc = {} as Record<Muscle, { sets: number; volume: number; by: Map<string, Contribution> }>
  for (const m of MUSCLES) acc[m] = { sets: 0, volume: 0, by: new Map() }
  for (const w of workouts) {
    if (w.status !== 'done' || w.startedAt < range.from || w.startedAt > range.to) continue
    for (const e of w.exercises) {
      const ex = exercises.get(e.exerciseId)
      if (!ex) continue
      const sets = doneSets(e.sets)
      if (!sets.length) continue
      const vol = sets.reduce((s, x) => s + x.weight * x.reps, 0)
      for (const [m, weight] of muscleWeights(musclesFor(ex))) {
        const a = acc[m]
        a.sets += sets.length * weight
        a.volume += vol * weight
        const c = a.by.get(e.exerciseId) ?? { exerciseId: e.exerciseId, sets: 0, volume: 0 }
        c.sets += sets.length * weight
        c.volume += vol * weight
        a.by.set(e.exerciseId, c)
      }
    }
  }
  const out = {} as Record<Muscle, MuscleStat>
  const k = Math.max(1, range.weeks)
  for (const m of MUSCLES) {
    out[m] = {
      muscle: m,
      sets: round2(acc[m].sets / k),
      volume: round2(acc[m].volume / k),
      contributions: [...acc[m].by.values()]
        .map((c) => ({ ...c, sets: round2(c.sets / k), volume: round2(c.volume / k) }))
        .sort((a, b) => b.sets - a.sets || b.volume - a.volume),
    }
  }
  return out
}

export type StimulusBucket = 'none' | 'low' | 'mid' | 'good' | 'high'
export const BUCKETS: { id: StimulusBucket; label: string; range: string }[] = [
  { id: 'none', label: '미자극', range: '0' },
  { id: 'low', label: '낮음', range: '1–5' },
  { id: 'mid', label: '보통', range: '6–9' },
  { id: 'good', label: '충분', range: '10–20' },
  { id: 'high', label: '많음', range: '20+' },
]

/** 주당 가중 세트 → 자극 단계 (근비대 일반 권장 주 10–20세트 기준) */
export function stimulusBucket(weeklySets: number): StimulusBucket {
  if (weeklySets <= 0) return 'none'
  if (weeklySets < 6) return 'low'
  if (weeklySets < 10) return 'mid'
  if (weeklySets <= 20) return 'good'
  return 'high'
}

export const UNDERTRAINED_MAX = 6

/** 부족한 부위: 주 6세트 미만, 적은 순 */
export function underTrained(stats: Record<Muscle, MuscleStat>): MuscleStat[] {
  return MUSCLES.map((m) => stats[m])
    .filter((s) => s.sets < UNDERTRAINED_MAX)
    .sort((a, b) => a.sets - b.sets)
}
