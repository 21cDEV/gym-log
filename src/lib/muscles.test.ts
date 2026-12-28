import { describe, expect, it } from 'vitest'
import {
  DEFAULT_MUSCLES, defaultMusclesFor, muscleStats, muscleWeights, musclesFor, periodRange, stimulusBucket, underTrained,
} from './muscles'
import { DAY, weekStart } from './overload'
import { SEED_EXERCISES } from './seed'
import type { Exercise, SetEntry, Workout } from './types'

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
  ['custom', ex('custom', '나만의 운동', '하체', { custom: true })],
  ['edited', ex('edited', '벤치프레스', '가슴', { primary: ['triceps'], secondary: ['chest', 'triceps'] })],
])

describe('매핑', () => {
  it('모든 기본 운동에 매핑이 있음', () => {
    for (const e of SEED_EXERCISES) expect(DEFAULT_MUSCLES[e.name], e.name).toBeDefined()
  })
  it('기본 매핑과 부위 기본값', () => {
    expect(defaultMusclesFor({ name: '벤치프레스', bodyPart: '가슴' })).toEqual({ primary: ['chest'], secondary: ['triceps', 'shoulders'] })
    expect(defaultMusclesFor({ name: '없는 운동', bodyPart: '하체' })).toEqual({ primary: ['quads'], secondary: [] })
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

describe('기간', () => {
  it('이번 주 / 최근 7일 / 최근 4주', () => {
    expect(periodRange('thisWeek', NOW)).toEqual({ from: weekStart(NOW), to: NOW, weeks: 1 })
    expect(periodRange('last7', NOW)).toEqual({ from: NOW - 7 * DAY, to: NOW, weeks: 1 })
    expect(periodRange('last4w', NOW)).toEqual({ from: NOW - 28 * DAY, to: NOW, weeks: 4 })
  })
})

describe('muscleStats', () => {
  const ws = [
    wo(NOW - DAY, { bench: [s(60, 10), s(60, 10), s(60, 10, false)], row: [s(50, 10), s(50, 10)] }),
    wo(NOW - 5 * DAY, { bench: [s(100, 1)] }), // 지난주 (월요일 이전), 최근 7일에는 포함
    wo(NOW - 20 * DAY, { custom: [s(40, 10), s(40, 10), s(40, 10), s(40, 10)] }),
    wo(NOW - 2 * DAY, { bench: [s(200, 1)] }, 'active'), // 진행 중은 제외
  ]
  it('이번 주: 완료 세트만, 주동/보조 가중', () => {
    const st = muscleStats(ws, exMap, periodRange('thisWeek', NOW))
    expect(st.chest.sets).toBe(2)
    expect(st.chest.volume).toBe(1200)
    expect(st.triceps.sets).toBe(1) // 벤치 보조 2×0.5
    expect(st.shoulders.sets).toBe(2) // 벤치 보조 1 + 로우 보조 1
    expect(st.lats.sets).toBe(2)
    expect(st.biceps.volume).toBe(500)
    expect(st.quads.sets).toBe(0)
    expect(st.shoulders.contributions.map((c) => c.exerciseId).sort()).toEqual(['bench', 'row'])
  })
  it('최근 7일은 지난주 세션 포함', () => {
    expect(muscleStats(ws, exMap, periodRange('last7', NOW)).chest.sets).toBe(3)
  })
  it('최근 4주는 주 평균, 사용자 운동은 부위 기본값', () => {
    const st = muscleStats(ws, exMap, periodRange('last4w', NOW))
    expect(st.quads.sets).toBe(1) // 4세트 / 4주
    expect(st.quads.volume).toBe(400)
    expect(st.chest.sets).toBe(0.75)
  })
  it('부족한 부위는 6세트 미만, 적은 순', () => {
    const st = muscleStats(ws, exMap, periodRange('thisWeek', NOW))
    const u = underTrained(st)
    expect(u[0].sets).toBe(0)
    expect(u.every((x) => x.sets < 6)).toBe(true)
    expect(u.map((x) => x.muscle)).toContain('chest')
    expect(u[u.length - 1].sets).toBe(2)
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
