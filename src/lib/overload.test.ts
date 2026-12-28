import { describe, expect, it } from 'vitest'
import {
  DAY, classifyTrend, epley1RM, exerciseSessions, fitSets, isStalled, lastSessionSets, prHistory,
  relativeChange, sessionsSinceProgress, setsVolume, suggestNext, summarizeWorkout, volumeByBodyPart,
  weekStart, weeklyStats, workoutVolume, fmtSets,
} from './overload'
import type { Exercise, SetEntry, Workout } from './types'

const s = (weight: number, reps: number, done = true): SetEntry => ({ weight, reps, done })
let n = 0
const wo = (date: number, exs: Record<string, SetEntry[]>, extra: Partial<Workout> = {}): Workout => ({
  id: `w${++n}`,
  status: 'done',
  name: 'test',
  startedAt: date,
  finishedAt: date + 3600_000,
  exercises: Object.entries(exs).map(([exerciseId, sets], i) => ({ key: `k${i}`, exerciseId, sets })),
  ...extra,
})
const T0 = new Date(2026, 0, 5, 10).getTime() // 월요일

describe('epley1RM', () => {
  it('계산', () => {
    expect(epley1RM(100, 1)).toBe(100)
    expect(epley1RM(60, 8)).toBe(76)
    expect(epley1RM(100, 10)).toBeCloseTo(133.33, 2)
  })
  it('0 처리', () => {
    expect(epley1RM(0, 10)).toBe(0)
    expect(epley1RM(100, 0)).toBe(0)
  })
})

describe('volume', () => {
  it('완료 세트만 합산', () => {
    expect(setsVolume([s(60, 8), s(60, 8), s(60, 8, false)])).toBe(960)
  })
  it('운동 전체 볼륨', () => {
    expect(workoutVolume(wo(T0, { a: [s(50, 10)], b: [s(20, 10), s(0, 10)] }))).toBe(700)
  })
})

describe('lastSessionSets', () => {
  const ws = [
    wo(T0, { bench: [s(55, 8), s(55, 8)] }),
    wo(T0 + DAY * 3, { bench: [s(60, 8), s(60, 8), s(57.5, 7)], squat: [s(80, 5)] }),
    wo(T0 + DAY * 5, { squat: [s(85, 5)] }),
    wo(T0 + DAY * 6, { bench: [s(100, 1)] }, { status: 'active' }),
  ]
  it('가장 최근 완료 세션 (진행 중 제외, done=false로 반환)', () => {
    expect(lastSessionSets(ws, 'bench')).toEqual([s(60, 8, false), s(60, 8, false), s(57.5, 7, false)])
  })
  it('기록 없으면 null', () => {
    expect(lastSessionSets(ws, 'deadlift')).toBeNull()
  })
  it('before / exclude 옵션', () => {
    expect(lastSessionSets(ws, 'bench', { before: T0 + DAY })).toEqual([s(55, 8, false), s(55, 8, false)])
    expect(lastSessionSets(ws, 'bench', { excludeWorkoutId: ws[1].id })).toEqual([s(55, 8, false), s(55, 8, false)])
  })
  it('미완료 세트는 무시', () => {
    expect(lastSessionSets([wo(T0, { x: [s(10, 10, false)] })], 'x')).toBeNull()
  })
})

describe('fitSets', () => {
  it('부족하면 마지막 세트 복사, 넘치면 자름', () => {
    expect(fitSets([s(60, 8), s(57.5, 7)], 3)).toEqual([s(60, 8, false), s(57.5, 7, false), s(57.5, 7, false)])
    expect(fitSets([s(60, 8), s(57.5, 7)], 1)).toEqual([s(60, 8, false)])
    expect(fitSets([], 2)).toEqual([s(0, 0, false), s(0, 0, false)])
  })
})

describe('suggestNext', () => {
  it('모든 세트 목표 달성 → +2.5kg', () => {
    const r = suggestNext([s(60, 8), s(60, 8), s(60, 8)], 8)!
    expect(r.kind).toBe('weight')
    expect(r.sets.map((x) => [x.weight, x.reps])).toEqual([[62.5, 8], [62.5, 8], [62.5, 8]])
  })
  it('미달 세트 있으면 같은 중량, 미달 세트 +1회', () => {
    const r = suggestNext([s(60, 8), s(60, 8), s(57.5, 7)])!
    expect(r.kind).toBe('reps')
    expect(r.targetReps).toBe(8)
    expect(r.sets.map((x) => [x.weight, x.reps])).toEqual([[60, 8], [60, 8], [57.5, 8]])
  })
  it('명시 목표가 더 높으면 반복수 추가', () => {
    const r = suggestNext([s(60, 8), s(60, 8)], 10)!
    expect(r.kind).toBe('reps')
    expect(r.sets.map((x) => x.reps)).toEqual([9, 9])
  })
  it('맨몸 운동은 반복수 +1', () => {
    const r = suggestNext([s(0, 12), s(0, 12)])!
    expect(r.kind).toBe('reps')
    expect(r.sets.map((x) => x.reps)).toEqual([13, 13])
  })
  it('기록 없으면 null', () => {
    expect(suggestNext(null)).toBeNull()
    expect(suggestNext([])).toBeNull()
  })
})

describe('exerciseSessions / PR / 정체', () => {
  const ws = [
    wo(T0, { b: [s(60, 8), s(60, 6)] }),
    wo(T0 + DAY * 2, { b: [s(62.5, 8)] }),
    wo(T0 + DAY * 4, { b: [s(62.5, 7)] }),
    wo(T0 + DAY * 6, { b: [s(62.5, 6)] }),
    wo(T0 + DAY * 8, { b: [s(60, 8)] }),
  ]
  const sessions = exerciseSessions(ws, 'b')
  it('세션 집계', () => {
    expect(sessions).toHaveLength(5)
    expect(sessions[0].e1rm).toBe(76)
    expect(sessions[0].topWeight).toBe(60)
    expect(sessions[0].volume).toBe(840)
  })
  it('PR 목록 (첫 세션 제외)', () => {
    const prs = prHistory(sessions)
    expect(prs.map((p) => p.type)).toEqual(['e1rm', 'weight'])
    expect(prs[0].workoutId).toBe(ws[1].id)
  })
  it('PR 이후 경과 세션 수', () => {
    expect(sessionsSinceProgress(sessions)).toBe(3)
    expect(isStalled(sessions)).toBe(true)
    expect(isStalled(sessions.slice(0, 3))).toBe(false)
  })
})

describe('relativeChange / classifyTrend', () => {
  it('직선 증가', () => {
    expect(relativeChange([{ x: 0, y: 90 }, { x: 1, y: 100 }, { x: 2, y: 110 }])).toBeCloseTo(0.2, 5)
    expect(relativeChange([{ x: 0, y: 1 }])).toBe(0)
  })
  const mk = (pairs: [number, number][]) =>
    exerciseSessions(pairs.map(([w, r], i) => wo(T0 + i * 3 * DAY, { x: [s(w, r), s(w, r), s(w, r)] })), 'x')
  const now = T0 + 12 * DAY
  it('상승', () => {
    expect(classifyTrend(mk([[60, 8], [62.5, 8], [65, 8], [67.5, 8]]), now).status).toBe('상승')
  })
  it('볼륨만 상승해도 상승', () => {
    expect(classifyTrend(mk([[60, 8], [60, 8], [60, 8], [60, 8]]).map((x, i) => ({ ...x, volume: 1000 + i * 100 })), now).status).toBe('상승')
  })
  it('정체', () => {
    expect(classifyTrend(mk([[60, 8], [60, 8], [60, 8], [60, 8]]), now).status).toBe('정체')
  })
  it('하락', () => {
    expect(classifyTrend(mk([[70, 8], [67.5, 8], [65, 8], [62.5, 8]]), now).status).toBe('하락')
  })
  it('기간 내 세션 부족', () => {
    expect(classifyTrend(mk([[60, 8], [62.5, 8]]), T0 + 60 * DAY).status).toBe('데이터 부족')
  })
})

describe('summarizeWorkout', () => {
  it('PR, 볼륨, 같은 루틴 비교', () => {
    const a = wo(T0, { b: [s(60, 8), s(60, 8)] }, { routineId: 'r1' })
    const other = wo(T0 + DAY, { b: [s(70, 8)] }, { routineId: 'r2' })
    const b = wo(T0 + 2 * DAY, { b: [s(72.5, 8), s(60, 8)], c: [s(20, 10)] }, { routineId: 'r1' })
    const sum = summarizeWorkout(b, [a, other, b])
    expect(sum.volume).toBe(580 + 480 + 200)
    expect(sum.setCount).toBe(3)
    expect(sum.prs.map((p) => p.pr.type)).toEqual(['e1rm', 'weight'])
    expect(sum.previous?.workoutId).toBe(a.id)
    expect(sum.previous?.diff).toBe(1260 - 960)
  })
})

describe('주간/부위별 통계', () => {
  it('weekStart는 월요일', () => {
    const sun = new Date(2026, 0, 11, 23).getTime()
    expect(new Date(weekStart(sun)).getDay()).toBe(1)
    expect(weekStart(sun)).toBe(weekStart(T0))
  })
  it('weeklyStats', () => {
    const ws = [wo(T0, { a: [s(10, 10)] }), wo(T0 + DAY, { a: [s(10, 10)] }), wo(T0 + 7 * DAY, { a: [s(20, 10)] })]
    const st = weeklyStats(ws, T0 + 8 * DAY, 3)
    expect(st.map((x) => x.count)).toEqual([0, 2, 1])
    expect(st.map((x) => x.volume)).toEqual([0, 200, 200])
  })
  it('volumeByBodyPart', () => {
    const ex = new Map<string, Exercise>([
      ['a', { id: 'a', name: 'A', bodyPart: '가슴' }],
      ['b', { id: 'b', name: 'B', bodyPart: '등' }],
    ])
    const r = volumeByBodyPart([wo(T0, { a: [s(10, 10)], b: [s(50, 10)] }), wo(T0 - 30 * DAY, { a: [s(100, 10)] })], ex, T0 - DAY)
    expect(r).toEqual([{ bodyPart: '등', volume: 500, sets: 1 }, { bodyPart: '가슴', volume: 100, sets: 1 }])
  })
})

it('fmtSets', () => {
  expect(fmtSets([s(60, 8), s(57.5, 7)])).toBe('60kg×8, 57.5kg×7')
})
