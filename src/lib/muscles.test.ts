import { describe, expect, it } from 'vitest'
import {
  DEFAULT_MUSCLES, MUSCLE_GROUPS, MUSCLE_LABEL, defaultMusclesFor, migrateMapping, muscleStats, muscleWeights, musclesFor,
  periodRange, stimulusBucket, toFine, underTrained,
} from './muscles'
import { LEGACY_DEFAULTS, legacyDefaultFor } from './muscles-legacy'
import { DAY, weekStart } from './overload'
import { SEED_EXERCISES } from './seed'
import { MUSCLES, type Exercise, type SetEntry, type Workout } from './types'

const s = (weight: number, reps: number, done = true): SetEntry => ({ weight, reps, done })
const ex = (id: string, name: string, bodyPart: Exercise['bodyPart'], extra: Partial<Exercise> = {}): Exercise => ({ id, name, bodyPart, ...extra })
let n = 0
const wo = (date: number, exs: Record<string, SetEntry[]>, status: Workout['status'] = 'done'): Workout => ({
  id: `w${++n}`, status, name: 't', startedAt: date,
  exercises: Object.entries(exs).map(([exerciseId, sets], i) => ({ key: `k${i}`, exerciseId, sets })),
})
const NOW = new Date(2026, 0, 14, 12).getTime() // 수요일
const exMap = new Map<string, Exercise>([
  ['bench', ex('bench', '벤치프레스', '가슴')],
  ['row', ex('row', '바벨 로우', '등')],
  ['ohp', ex('ohp', '오버헤드 프레스', '어깨')],
  ['custom', ex('custom', '나만의 운동', '하체', { custom: true })],
  ['edited', ex('edited', '벤치프레스', '가슴', { primary: ['triceps'], secondary: ['chest', 'triceps'] })],
])

describe('근육 체계', () => {
  it('20개 세부 근육, 모두 라벨과 그룹이 있음', () => {
    expect(MUSCLES).toHaveLength(20)
    for (const m of MUSCLES) expect(MUSCLE_LABEL[m]).toBeTruthy()
    expect(MUSCLE_GROUPS.flatMap((g) => g.muscles).sort()).toEqual([...MUSCLES].sort())
  })
})

describe('매핑', () => {
  it('모든 기본 운동(56개)에 세부 근육 매핑이 있고 주동근이 비어 있지 않음', () => {
    expect(SEED_EXERCISES).toHaveLength(56)
    for (const e of SEED_EXERCISES) {
      const d = DEFAULT_MUSCLES[e.name]
      expect(d, e.name).toBeDefined()
      expect(d.primary.length, e.name).toBeGreaterThan(0)
      for (const m of [...d.primary, ...d.secondary]) expect(MUSCLES, `${e.name}:${m}`).toContain(m)
      expect(d.secondary.filter((m) => d.primary.includes(m)), e.name).toEqual([])
    }
  })
  it('대표 운동의 세부 매핑', () => {
    expect(DEFAULT_MUSCLES['오버헤드 프레스'].primary).toEqual(['frontDelts', 'sideDelts'])
    expect(DEFAULT_MUSCLES['페이스풀'].primary).toEqual(['rearDelts'])
    expect(DEFAULT_MUSCLES['인클라인 벤치프레스'].primary).toEqual(['chestUpper'])
    expect(DEFAULT_MUSCLES['사이드 레터럴 레이즈'].primary).toEqual(['sideDelts'])
    expect(DEFAULT_MUSCLES['슈러그'].primary).toEqual(['trapsUpper'])
    expect(DEFAULT_MUSCLES['러시안 트위스트'].primary).toEqual(['obliques'])
  })
  it('부위 기본값 (사용자 운동)', () => {
    expect(defaultMusclesFor({ name: '없는 운동', bodyPart: '하체' })).toEqual({ primary: ['quads'], secondary: [] })
    expect(defaultMusclesFor({ name: '없는 운동', bodyPart: '어깨' })).toEqual({ primary: ['frontDelts', 'sideDelts'], secondary: [] })
    expect(defaultMusclesFor({ name: '없는 운동', bodyPart: '기타' })).toEqual({ primary: [], secondary: [] })
  })
  it('저장된(편집된) 매핑 우선, 주동근과 겹치는 보조근 제거', () => {
    expect(musclesFor(exMap.get('edited')!)).toEqual({ primary: ['triceps'], secondary: ['chest'] })
  })
  it('가중치 주동 1, 보조 0.5', () => {
    const w = muscleWeights({ primary: ['chest'], secondary: ['triceps', 'chest'] })
    expect(w.get('chest')).toBe(1)
    expect(w.get('triceps')).toBe(0.5)
    expect(w.get('lats')).toBeUndefined()
  })
})

describe('옛 매핑 변환 / 마이그레이션', () => {
  it('toFine: 새 이름은 그대로(멱등), 옛 이름만 변환', () => {
    expect(toFine(['chest', 'chestUpper', 'lats'])).toEqual(['chest', 'chestUpper', 'lats'])
    expect(toFine(['shoulders', 'traps'])).toEqual(['frontDelts', 'sideDelts', 'rearDelts', 'trapsUpper', 'trapsMid'])
    expect(toFine(['bogus', 'quads'])).toEqual(['quads'])
    expect(toFine(toFine(['shoulders']))).toEqual(toFine(['shoulders']))
  })
  it('toFine legacy=true: 옛 가슴은 윗가슴+중하부', () => {
    expect(toFine(['chest'], true)).toEqual(['chest', 'chestUpper'])
  })
  it('편집 안 한 v2 기본값 → 새 기본값', () => {
    for (const name of Object.keys(LEGACY_DEFAULTS)) {
      const e = SEED_EXERCISES.find((x) => x.name === name)!
      expect(migrateMapping({ ...e, ...legacyDefaultFor(e) }), name).toEqual(defaultMusclesFor(e))
    }
  })
  it('사용자 운동의 v2 부위 기본값 → 새 부위 기본값', () => {
    expect(migrateMapping({ name: '내 숄더', bodyPart: '어깨', primary: ['shoulders'], secondary: [] })).toEqual({ primary: ['frontDelts', 'sideDelts'], secondary: [] })
  })
  it('사용자가 편집한 값 → 세부 근육으로 변환', () => {
    expect(migrateMapping({ name: '내 운동', bodyPart: '기타', primary: ['shoulders'], secondary: ['traps', 'triceps'] })).toEqual({
      primary: ['frontDelts', 'sideDelts', 'rearDelts'],
      secondary: ['trapsUpper', 'trapsMid', 'triceps'],
    })
    // 기본 운동인데 편집됨: 벤치 v2 기본 [chest]/[triceps, shoulders] 와 다름
    expect(migrateMapping({ name: '벤치프레스', bodyPart: '가슴', primary: ['chest', 'triceps'], secondary: ['shoulders'] })).toEqual({
      primary: ['chest', 'chestUpper', 'triceps'],
      secondary: ['frontDelts', 'sideDelts', 'rearDelts'],
    })
  })
  it('매핑 없음 → 새 기본값', () => {
    expect(migrateMapping({ name: '스쿼트', bodyPart: '하체' })).toEqual(defaultMusclesFor({ name: '스쿼트', bodyPart: '하체' }))
  })
  it('musclesFor는 남아 있는 옛 이름도 안전하게 처리', () => {
    expect(musclesFor(ex('x', 'x', '기타', { primary: ['shoulders' as never], secondary: [] }))).toEqual({ primary: ['frontDelts', 'sideDelts', 'rearDelts'], secondary: [] })
  })
})

describe('기간', () => {
  it('이번 주 / 최근 7일 / 최근 4주', () => {
    expect(periodRange('thisWeek', NOW)).toEqual({ from: weekStart(NOW), to: NOW, weeks: 1 })
    expect(periodRange('last7', NOW)).toEqual({ from: NOW - 7 * DAY, to: NOW, weeks: 1 })
    expect(periodRange('last4w', NOW)).toEqual({ from: NOW - 28 * DAY, to: NOW, weeks: 4 })
  })
})

describe('muscleStats', () => {
  const ws = [
    wo(NOW - DAY, { bench: [s(60, 10), s(60, 10), s(60, 10, false)], row: [s(50, 10), s(50, 10)], ohp: [s(40, 5)] }),
    wo(NOW - 5 * DAY, { bench: [s(100, 1)] }), // 지난주, 최근 7일에는 포함
    wo(NOW - 20 * DAY, { custom: [s(40, 10), s(40, 10), s(40, 10), s(40, 10)] }),
    wo(NOW - 2 * DAY, { bench: [s(200, 1)] }, 'active'), // 진행 중 제외
  ]
  it('이번 주: 완료 세트만, 주동/보조 가중', () => {
    const st = muscleStats(ws, exMap, periodRange('thisWeek', NOW))
    expect(st.chest.sets).toBe(2)
    expect(st.chest.volume).toBe(1200)
    expect(st.chestUpper.sets).toBe(1.5) // 벤치 보조 2×0.5 + OHP 보조 0.5
    expect(st.triceps.sets).toBe(1.5) // 벤치 보조 1 + OHP 보조 0.5
    expect(st.frontDelts.sets).toBe(2) // 벤치 보조 1 + OHP 주동 1
    expect(st.sideDelts.sets).toBe(1)
    expect(st.rearDelts.sets).toBe(1) // 로우 보조 2×0.5
    expect(st.lats.sets).toBe(2)
    expect(st.trapsMid.sets).toBe(2)
    expect(st.biceps.volume).toBe(500)
    expect(st.quads.sets).toBe(0)
    expect(st.frontDelts.contributions.map((c) => c.exerciseId).sort()).toEqual(['bench', 'ohp'])
  })
  it('최근 7일은 지난주 세션 포함', () => {
    expect(muscleStats(ws, exMap, periodRange('last7', NOW)).chest.sets).toBe(3)
  })
  it('최근 4주는 주 평균, 사용자 운동은 부위 기본값', () => {
    const st = muscleStats(ws, exMap, periodRange('last4w', NOW))
    expect(st.quads.sets).toBe(1)
    expect(st.quads.volume).toBe(400)
    expect(st.chest.sets).toBe(0.75)
  })
  it('부족한 부위는 세부 근육 기준 6세트 미만, 적은 순', () => {
    const u = underTrained(muscleStats(ws, exMap, periodRange('thisWeek', NOW)))
    expect(u[0].sets).toBe(0)
    expect(u.every((x) => x.sets < 6)).toBe(true)
    expect(u.map((x) => x.muscle)).toEqual(expect.arrayContaining(['gluteMed', 'adductors', 'obliques', 'rearDelts']))
    expect(u).toHaveLength(20)
  })
})

describe('stimulusBucket', () => {
  it('경계값', () => {
    expect(stimulusBucket(0)).toBe('none')
    expect(stimulusBucket(0.5)).toBe('low')
    expect(stimulusBucket(5.5)).toBe('low')
    expect(stimulusBucket(6)).toBe('mid')
    expect(stimulusBucket(9.5)).toBe('mid')
    expect(stimulusBucket(10)).toBe('good')
    expect(stimulusBucket(20)).toBe('good')
    expect(stimulusBucket(20.5)).toBe('high')
  })
})
