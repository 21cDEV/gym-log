/**
 * 차트 축 눈금: 보기 좋은 도메인과 간격 계산 (순수 함수).
 */
export type AxisKind = 'weight' | 'volume' | 'count'

export interface NiceAxis {
  domain: [number, number]
  ticks: number[]
  step: number
}

const MAX_INTERVALS = 5
const MIN_INTERVALS = 2

const clean = (n: number) => Math.round(n * 1000) / 1000

/** 종류별 후보 간격 (오름차순) */
export function stepCandidates(kind: AxisKind): number[] {
  const out: number[] = []
  if (kind === 'weight') {
    // 원판 단위: 최소 2.5kg, 이후 5·10·20·25·50…
    out.push(2.5, 5, 10, 20, 25, 50)
    for (let e = 2; e <= 6; e++) for (const m of [1, 2, 2.5, 5]) out.push(m * 10 ** e)
  } else {
    // count: 정수만, volume: 1-2-2.5-5 × 10^n
    for (let e = 0; e <= 8; e++) for (const m of kind === 'count' ? [1, 2, 5] : [1, 2, 2.5, 5]) out.push(m * 10 ** e)
  }
  return out
}

/**
 * values의 최소/최대를 포함하는 보기 좋은 도메인과 눈금.
 * - weight: 0을 강제하지 않음(추이를 보기 위해), 음수 아래로는 안 내려감
 * - volume/count: 0부터 시작 (막대 기준선)
 * - 간격은 2~5칸이 되도록 가장 작은 후보 선택
 * - 값이 하나뿐이거나 모두 같으면 위아래로 한 칸씩 여유
 */
export function niceAxis(values: number[], kind: AxisKind): NiceAxis {
  const finite = values.filter((v) => Number.isFinite(v))
  const includeZero = kind !== 'weight'
  let lo = finite.length ? Math.min(...finite) : 0
  let hi = finite.length ? Math.max(...finite) : 0
  if (includeZero) lo = Math.min(0, lo)
  if (hi <= lo) {
    if (includeZero) hi = lo + (kind === 'count' ? 4 : 100) // 전부 0
    else {
      // 모두 같은 중량: 2.5kg(또는 값 크기에 맞는 간격) 위아래 여유
      const pad = stepCandidates('weight').find((s) => s >= Math.abs(lo) / 20) ?? 2.5
      lo = Math.max(0, lo - pad)
      hi = hi + pad
    }
  }
  const cands = stepCandidates(kind)
  let step = cands[cands.length - 1]
  let niceLo = 0
  let niceHi = 0
  for (const s of cands) {
    const a = Math.floor(clean(lo / s)) * s
    const b = Math.ceil(clean(hi / s)) * s
    if ((b - a) / s <= MAX_INTERVALS) {
      step = s
      niceLo = a
      niceHi = b
      break
    }
  }
  // 최소 2칸 확보
  while (clean((niceHi - niceLo) / step) < MIN_INTERVALS) {
    if (!includeZero && niceLo - step >= 0) niceLo -= step
    else niceHi += step
  }
  niceLo = clean(Math.max(includeZero ? Math.min(0, niceLo) : 0, niceLo))
  niceHi = clean(niceHi)
  const ticks: number[] = []
  for (let t = niceLo; t <= niceHi + step / 1000; t += step) ticks.push(clean(t))
  return { domain: [niceLo, niceHi], ticks, step }
}

/** 축 눈금 표시: 1000 이상은 k (최대 소수 2자리, 끝의 0 제거), 그 외 최대 소수 1자리 */
export function fmtTick(v: number): string {
  const trim = (n: number, d: number) => String(Number(n.toFixed(d)))
  if (Math.abs(v) >= 1000) return `${trim(v / 1000, 2)}k`
  return trim(v, 1)
}
