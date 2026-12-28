/**
 * 운동 → 근육 매핑과 근육별 자극(가중 세트/볼륨) 집계. 순수 함수만.
 */
import { DAY, doneSets, round2, weekStart } from './overload'
import type { BodyPart, Exercise, Muscle, Workout } from './types'
import { MUSCLES } from './types'
import { LEGACY_BODY_PART, LEGACY_DEFAULTS, type LegacyMap } from './muscles-legacy'

export const MUSCLE_LABEL: Record<Muscle, string> = {
  chestUpper: '윗가슴',
  chest: '가슴 중하부',
  frontDelts: '전면 삼각근',
  sideDelts: '측면 삼각근',
  rearDelts: '후면 삼각근',
  biceps: '이두',
  triceps: '삼두',
  forearms: '전완',
  abs: '복직근',
  obliques: '복사근',
  trapsUpper: '승모근 상부',
  trapsMid: '승모근 중하부·능형근',
  lats: '광배근',
  lowerBack: '척추기립근',
  glutes: '둔근',
  gluteMed: '중둔근',
  adductors: '내전근',
  quads: '대퇴사두',
  hamstrings: '햄스트링',
  calves: '종아리',
}

/** 표/편집기 그룹 */
export const MUSCLE_GROUPS: { label: string; muscles: Muscle[] }[] = [
  { label: '가슴', muscles: ['chestUpper', 'chest'] },
  { label: '어깨', muscles: ['frontDelts', 'sideDelts', 'rearDelts'] },
  { label: '팔', muscles: ['biceps', 'triceps', 'forearms'] },
  { label: '코어', muscles: ['abs', 'obliques'] },
  { label: '등', muscles: ['trapsUpper', 'trapsMid', 'lats', 'lowerBack'] },
  { label: '하체', muscles: ['glutes', 'gluteMed', 'adductors', 'quads', 'hamstrings', 'calves'] },
]

export const PRIMARY_WEIGHT = 1
export const SECONDARY_WEIGHT = 0.5

export interface MuscleMap {
  primary: Muscle[]
  secondary: Muscle[]
}

const M = (primary: Muscle[], secondary: Muscle[] = []): MuscleMap => ({ primary, secondary })
const PRESS_SHOULDER: Muscle[] = ['frontDelts']

/** 기본 운동 라이브러리의 근육 매핑 (운동 이름 기준) */
export const DEFAULT_MUSCLES: Record<string, MuscleMap> = {
  // 가슴
  벤치프레스: M(['chest'], ['chestUpper', 'triceps', ...PRESS_SHOULDER]),
  '인클라인 벤치프레스': M(['chestUpper'], ['chest', 'frontDelts', 'triceps']),
  '덤벨 벤치프레스': M(['chest'], ['chestUpper', 'triceps', 'frontDelts']),
  '인클라인 덤벨 프레스': M(['chestUpper'], ['chest', 'frontDelts', 'triceps']),
  '체스트 프레스 머신': M(['chest'], ['chestUpper', 'triceps', 'frontDelts']),
  '덤벨 플라이': M(['chest'], ['chestUpper', 'frontDelts']),
  '펙덱 플라이': M(['chest'], ['chestUpper', 'frontDelts']),
  '케이블 크로스오버': M(['chest'], ['chestUpper', 'frontDelts']),
  딥스: M(['chest', 'triceps'], ['frontDelts']),
  푸시업: M(['chest'], ['chestUpper', 'triceps', 'frontDelts', 'abs']),
  // 등
  데드리프트: M(['hamstrings', 'glutes', 'lowerBack'], ['quads', 'trapsUpper', 'trapsMid', 'lats', 'forearms', 'adductors']),
  풀업: M(['lats'], ['biceps', 'trapsMid', 'rearDelts', 'forearms']),
  친업: M(['lats', 'biceps'], ['trapsMid', 'forearms']),
  랫풀다운: M(['lats'], ['biceps', 'trapsMid', 'rearDelts']),
  '바벨 로우': M(['lats', 'trapsMid'], ['rearDelts', 'biceps', 'lowerBack', 'forearms']),
  '덤벨 로우': M(['lats', 'trapsMid'], ['rearDelts', 'biceps']),
  '시티드 케이블 로우': M(['trapsMid', 'lats'], ['rearDelts', 'biceps']),
  'T바 로우': M(['trapsMid', 'lats'], ['rearDelts', 'biceps', 'lowerBack']),
  '원암 덤벨 로우': M(['lats'], ['trapsMid', 'rearDelts', 'biceps']),
  '스트레이트 암 풀다운': M(['lats'], ['triceps']),
  '루마니안 데드리프트': M(['hamstrings', 'glutes'], ['lowerBack', 'adductors', 'forearms']),
  // 어깨
  '오버헤드 프레스': M(['frontDelts', 'sideDelts'], ['triceps', 'trapsUpper', 'chestUpper']),
  '덤벨 숄더 프레스': M(['frontDelts', 'sideDelts'], ['triceps']),
  '숄더 프레스 머신': M(['frontDelts', 'sideDelts'], ['triceps']),
  '사이드 레터럴 레이즈': M(['sideDelts'], ['trapsUpper', 'frontDelts']),
  '프론트 레이즈': M(['frontDelts'], ['chestUpper']),
  '리어 델트 플라이': M(['rearDelts'], ['trapsMid']),
  페이스풀: M(['rearDelts'], ['trapsMid', 'sideDelts']),
  '업라이트 로우': M(['sideDelts', 'trapsUpper'], ['frontDelts', 'biceps']),
  슈러그: M(['trapsUpper'], ['forearms']),
  // 하체
  스쿼트: M(['quads', 'glutes'], ['adductors', 'hamstrings', 'lowerBack']),
  '프론트 스쿼트': M(['quads'], ['glutes', 'adductors', 'abs', 'lowerBack']),
  '레그 프레스': M(['quads', 'glutes'], ['adductors', 'hamstrings']),
  '핵 스쿼트': M(['quads'], ['glutes', 'adductors']),
  런지: M(['quads', 'glutes'], ['gluteMed', 'adductors', 'hamstrings']),
  '불가리안 스플릿 스쿼트': M(['quads', 'glutes'], ['gluteMed', 'adductors', 'hamstrings']),
  '레그 익스텐션': M(['quads']),
  '레그 컬': M(['hamstrings'], ['calves']),
  '힙 쓰러스트': M(['glutes'], ['gluteMed', 'hamstrings']),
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
  '클로즈그립 벤치프레스': M(['triceps'], ['chest', 'frontDelts']),
  // 코어
  크런치: M(['abs']),
  '행잉 레그 레이즈': M(['abs'], ['obliques', 'forearms']),
  플랭크: M(['abs'], ['obliques', 'frontDelts']),
  '케이블 크런치': M(['abs'], ['obliques']),
  'AB 롤아웃': M(['abs'], ['obliques', 'lats', 'frontDelts']),
  '러시안 트위스트': M(['obliques'], ['abs']),
}

/** 사용자 운동 등 매핑이 없을 때 부위 → 기본 주동근 */
export const BODY_PART_DEFAULT: Record<BodyPart, Muscle[]> = {
  가슴: ['chest'],
  등: ['lats'],
  어깨: ['frontDelts', 'sideDelts'],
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

/** 옛(v2) 굵은 근육 → 새 세부 근육 */
export const LEGACY_TO_FINE: Record<string, Muscle[]> = {
  chest: ['chest', 'chestUpper'],
  shoulders: ['frontDelts', 'sideDelts', 'rearDelts'],
  traps: ['trapsUpper', 'trapsMid'],
}
const FINE = new Set<string>(MUSCLES)

const uniq = <T,>(xs: T[]) => [...new Set(xs)]

/**
 * 근육 이름 목록을 새 체계로 변환 (알 수 없는 이름은 버림).
 * legacy=true: v2 데이터임이 확실할 때(마이그레이션/옛 백업) — 'chest'도 윗가슴+중하부로 확장.
 * legacy=false: 새 이름은 그대로 두고, 남아 있는 옛 이름(shoulders, traps)만 변환. 멱등.
 */
export function toFine(list: readonly string[] | undefined, legacy = false): Muscle[] {
  return uniq(
    (list ?? []).flatMap((m) => {
      if (m in LEGACY_TO_FINE && (legacy || !FINE.has(m))) return LEGACY_TO_FINE[m]
      return FINE.has(m) ? [m as Muscle] : []
    }),
  )
}

const sameSet = (a: readonly string[] = [], b: readonly string[] = []) =>
  a.length === b.length && a.every((x) => b.includes(x))

/**
 * v3 마이그레이션: 저장된 매핑을 세부 근육 체계로.
 * - 매핑 없음 → 새 기본값
 * - v2 기본값 그대로(사용자가 편집 안 함) → 새 기본값
 * - 사용자가 편집한 값 → 굵은 근육을 세부 근육으로 변환 (가슴→윗가슴+중하부, 어깨→전/측/후면, 승모→상부+중하부)
 */
export function migrateMapping(ex: Pick<Exercise, 'name' | 'bodyPart'> & { primary?: readonly string[]; secondary?: readonly string[] }): MuscleMap {
  if (!ex.primary) return defaultMusclesFor(ex)
  const legacy: LegacyMap = LEGACY_DEFAULTS[ex.name] ?? { primary: LEGACY_BODY_PART[ex.bodyPart], secondary: [] }
  if (sameSet(ex.primary, legacy.primary) && sameSet(ex.secondary, legacy.secondary)) return defaultMusclesFor(ex)
  const primary = toFine(ex.primary, true)
  return { primary, secondary: toFine(ex.secondary, true).filter((m) => !primary.includes(m)) }
}

/** 실제 사용할 매핑: 저장된 값(사용자 편집 포함) 우선. 옛 이름이 섞여 있어도 안전하게 변환. */
export function musclesFor(ex: Exercise): MuscleMap {
  if (!ex.primary) return defaultMusclesFor(ex)
  const primary = toFine(ex.primary)
  return { primary, secondary: toFine(ex.secondary).filter((m) => !primary.includes(m)) }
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
