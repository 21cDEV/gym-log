import { describe, expect, it } from 'vitest'
import { fmtTick, niceAxis, stepCandidates } from './ticks'

const noFloatArtifacts = (ticks: number[]) => ticks.every((t) => String(t).replace(/^\d+\.?/, '').length <= 2)

describe('niceAxis weight', () => {
  it('작은 범위 (37.5–40) → 2.5kg 간격', () => {
    const a = niceAxis([40, 40, 40, 37.5, 37.5], 'weight')
    expect(a.step).toBe(2.5)
    expect(a.ticks).toEqual([35, 37.5, 40])
    expect(a.domain).toEqual([35, 40])
  })
  it('e1RM 69.7–76 → 2.5kg 간격, 범위 포함', () => {
    const a = niceAxis([69.67, 72.83, 74, 76], 'weight')
    expect(a.step).toBe(2.5)
    expect(a.ticks).toEqual([67.5, 70, 72.5, 75, 77.5])
  })
  it('큰 범위 (60–180) → 큰 간격, 5칸 이하', () => {
    const a = niceAxis([60, 100, 180], 'weight')
    expect(a.step).toBe(50)
    expect(a.ticks).toEqual([50, 100, 150, 200])
    expect(a.ticks.length - 1).toBeLessThanOrEqual(5)
    expect(a.domain[0]).toBeLessThanOrEqual(60)
    expect(a.domain[1]).toBeGreaterThanOrEqual(180)
  })
  it('값 하나 → 위아래 여유, 최소 2칸', () => {
    const a = niceAxis([76], 'weight')
    expect(a.ticks.length).toBeGreaterThanOrEqual(3)
    expect(a.domain[0]).toBeLessThan(76)
    expect(a.domain[1]).toBeGreaterThan(76)
    expect(a.ticks.every((t) => t % a.step === 0)).toBe(true)
  })
  it('모두 같은 값 (100) → 100이 가운데쯤', () => {
    const a = niceAxis([100, 100, 100], 'weight')
    expect(a.domain[0]).toBeLessThan(100)
    expect(a.domain[1]).toBeGreaterThan(100)
    expect(a.ticks).toContain(100)
  })
  it('0kg(맨몸) 값 하나 → 음수 없음', () => {
    const a = niceAxis([0], 'weight')
    expect(a.domain[0]).toBe(0)
    expect(a.ticks.length).toBeGreaterThanOrEqual(3)
  })
  it('weight 간격은 항상 2.5의 배수', () => {
    for (const vals of [[40.2, 40.4], [60, 61], [100, 300], [5, 7.5]]) expect(niceAxis(vals, 'weight').step % 2.5, vals.join()).toBe(0)
  })
  it('부동소수 찌꺼기 없음', () => {
    for (const vals of [[0.1, 0.7], [37.3, 39.9], [12.5, 13], [1234.5, 1250]]) {
      expect(noFloatArtifacts(niceAxis(vals, 'weight').ticks), vals.join()).toBe(true)
    }
  })
})

describe('niceAxis volume / count', () => {
  it('볼륨은 0부터, 1-2-2.5-5 간격', () => {
    const a = niceAxis([1200, 1420, 1360], 'volume')
    expect(a.domain[0]).toBe(0)
    expect(a.step).toBe(500)
    expect(a.ticks).toEqual([0, 500, 1000, 1500])
  })
  it('큰 볼륨 (4,833)', () => {
    expect(niceAxis([0, 4583, 4833], 'volume').ticks).toEqual([0, 1000, 2000, 3000, 4000, 5000])
  })
  it('모두 0 → 0..100', () => {
    expect(niceAxis([0, 0], 'volume')).toEqual({ domain: [0, 100], ticks: [0, 20, 40, 60, 80, 100], step: 20 })
  })
  it('빈 배열', () => {
    expect(niceAxis([], 'volume').domain).toEqual([0, 100])
  })
  it('count는 정수 간격만', () => {
    const a = niceAxis([0, 1, 2, 3], 'count')
    expect(a.ticks).toEqual([0, 1, 2, 3])
    expect(niceAxis([2], 'count').ticks.every(Number.isInteger)).toBe(true)
    expect(niceAxis([0, 0], 'count').ticks).toEqual([0, 1, 2, 3, 4])
    expect(stepCandidates('count').every(Number.isInteger)).toBe(true)
  })
})

describe('fmtTick', () => {
  it('k 표기와 소수 정리', () => {
    expect(fmtTick(0)).toBe('0')
    expect(fmtTick(37.5)).toBe('37.5')
    expect(fmtTick(1000)).toBe('1k')
    expect(fmtTick(1250)).toBe('1.25k')
    expect(fmtTick(4500)).toBe('4.5k')
    expect(fmtTick(12000)).toBe('12k')
    expect(fmtTick(39.75000001)).toBe('39.8')
  })
})
