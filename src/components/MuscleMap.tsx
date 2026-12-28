import { useMemo, useState } from 'react'
import { fmtVolume } from '../lib/hooks'
import {
  BUCKETS, MUSCLE_GROUPS, MUSCLE_LABEL, PERIOD_LABEL, muscleStats, periodRange, stimulusBucket, underTrained,
  type MuscleStat, type Period, type StimulusBucket,
} from '../lib/muscles'
import type { Exercise, Muscle, Workout } from '../lib/types'

/**
 * 다크 테마용 순차 램프 (자극이 많을수록 밝음). 카드 배경 #18181b 대비:
 * 미자극 2.29:1(중립 회색 + 외곽선), 낮음 4.02, 보통 6.62, 충분 10.31, 많음 16.54.
 * 인접 단계 간 대비 1.76 / 1.64 / 1.56 / 1.60.
 */
export const BUCKET_FILL: Record<StimulusBucket, string> = {
  none: '#52525b',
  low: '#578513',
  mid: '#71af13',
  good: '#8adb12',
  high: '#edfdd4',
}
const BODY = '#27272a' // 근육이 아닌 부분 (머리, 손, 관절)
const OUTLINE = '#71717a' // 미자극 근육/실루엣 외곽선 (배경 대비 3.9:1)
const GAP = '#18181b' // 자극된 근육 사이 구분선

type Shape = { muscle: Muscle; d: string }

/** 좌우 대칭: 왼쪽 반쪽 path의 x를 100-x로 반전 */
const mirror = (d: string) =>
  d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${round(100 - parseFloat(x))} ${y}`)
const round = (n: number) => Math.round(n * 100) / 100
const pair = (muscle: Muscle, d: string): Shape[] => [{ muscle, d }, { muscle, d: mirror(d) }]
const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`

// ── 직접 그린 단순화 해부학 실루엣 (viewBox 0 0 100 216) ──
/** 몸 바탕: 몸통 + 굵은 선으로 그린 팔다리 */
function BodyBase() {
  const limb = { stroke: BODY, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' }
  return (
    <g>
      <path d={ellipse(50, 12, 7.5, 9.5)} fill={BODY} stroke={OUTLINE} strokeWidth={0.5} />
      <path d="M 45 20 L 55 20 L 56.5 29 L 43.5 29 Z" fill={BODY} />
      <path d="M 25 32 Q 37 27 50 27 Q 63 27 75 32 L 66 56 Q 63 76 63 100 L 37 100 Q 37 76 34 56 Z" fill={BODY} />
      <path d="M 26 40 L 23 74 L 19.5 104" {...limb} strokeWidth={9} />
      <path d="M 74 40 L 77 74 L 80.5 104" {...limb} strokeWidth={9} />
      <path d={ellipse(19, 110, 3.6, 5.5)} fill={BODY} />
      <path d={ellipse(81, 110, 3.6, 5.5)} fill={BODY} />
      <path d="M 37 98 L 63 98 L 64 112 L 50 120 L 36 112 Z" fill={BODY} />
      <path d="M 42 110 L 40.5 160 L 39 203" {...limb} strokeWidth={13} />
      <path d="M 58 110 L 59.5 160 L 61 203" {...limb} strokeWidth={13} />
      <path d={ellipse(38.5, 208, 6, 3.2)} fill={BODY} />
      <path d={ellipse(61.5, 208, 6, 3.2)} fill={BODY} />
    </g>
  )
}

// 어깨/팔은 앞뒤 같은 위치를 공유
const DELT_FRONT = 'M 37 30.5 Q 30 29.5 27.5 35 Q 26.5 41 28.5 47 Q 33 44 35.5 40 Q 37.5 35.5 37 30.5 Z'
const DELT_SIDE = 'M 27.5 35 Q 22.5 38 22 47 Q 23 50.5 26 50 Q 28.5 49 28.5 47 Q 26.5 41 27.5 35 Z'
const UPPER_ARM = 'M 22.5 51.5 Q 20.5 61 22 72 Q 25.5 74.5 29.5 71.5 Q 31 62 30 52 Q 26 53.5 22.5 51.5 Z'
const FOREARM = 'M 21.5 75.5 Q 16.5 88 17.5 104 L 21.5 104 Q 26.5 91 29.5 75 Q 25.5 77.5 21.5 75.5 Z'

const FRONT: Shape[] = [
  ...pair('trapsUpper', 'M 44.5 24.5 L 49.8 25.5 L 49.8 29 L 38 30.5 Z'),
  ...pair('frontDelts', DELT_FRONT),
  ...pair('sideDelts', DELT_SIDE),
  ...pair('chestUpper', 'M 49.6 31 L 38.5 31.5 Q 35.8 35 35.6 41 L 49.6 41.5 Z'),
  ...pair('chest', 'M 49.6 42.5 L 35.6 42 Q 35 50 38 54 Q 43 58.5 49.6 56.5 Z'),
  ...pair('biceps', UPPER_ARM),
  ...pair('forearms', FOREARM),
  { muscle: 'abs', d: 'M 44 58.5 Q 50 56.5 56 58.5 L 55.6 97 Q 50 100 44.4 97 Z' },
  ...pair('obliques', 'M 37.2 57 Q 41.5 57.5 43 59 L 43.4 95 Q 39.8 93 38.4 87 Q 35.6 73 37.2 57 Z'),
  ...pair('quads', 'M 39 111 L 44 114.5 Q 46 127 46.6 142 Q 45.6 155 40.4 158 Q 34 153.5 32.6 138 Q 32 120 39 111 Z'),
  ...pair('adductors', 'M 44 114.5 L 49.4 112.5 L 49 130 Q 48 138 46.6 142 Q 46 127 44 114.5 Z'),
  ...pair('calves', 'M 34.8 167.5 Q 32.6 182 35.8 200 L 41.6 200 Q 45.6 183 45 167.5 Q 40 165.5 34.8 167.5 Z'),
]
/** 근육 위 장식선 (복근 마디, 정중선) — 터치에는 영향 없음 */
const FRONT_DETAILS = 'M 50 59 L 50 97 M 44.4 67 L 55.6 67 M 44.3 76 L 55.7 76 M 44.3 85.5 L 55.7 85.5'

const BACK: Shape[] = [
  { muscle: 'trapsUpper', d: 'M 50 21.5 L 55.5 25.5 L 63 30.5 L 56 33.5 L 50 35 L 44 33.5 L 37 30.5 L 44.5 25.5 Z' },
  { muscle: 'trapsMid', d: 'M 50 35.5 L 56 34 L 61.5 38 L 56 50.5 L 50 62 L 44 50.5 L 38.5 38 L 44 34 Z' },
  ...pair('rearDelts', DELT_FRONT),
  ...pair('sideDelts', DELT_SIDE),
  ...pair('lats', 'M 38.4 39 L 43.6 51 L 49.4 62.5 L 47.6 73.5 L 44.6 82 Q 38 74.5 35.6 62 Q 34.2 48 38.4 39 Z'),
  ...pair('triceps', UPPER_ARM),
  ...pair('forearms', FOREARM),
  { muscle: 'lowerBack', d: 'M 50 65.5 L 52.6 73.5 L 55.4 82 L 56 96 L 44 96 L 44.6 82 L 47.4 73.5 Z' },
  ...pair('gluteMed', 'M 36.6 91 Q 35 96.5 36 103 Q 38.6 100 42.4 98 L 43.6 92.5 Q 40 90.5 36.6 91 Z'),
  ...pair('glutes', 'M 49.6 98.5 L 42.8 98.5 Q 36.2 102 36.2 111.5 Q 40.4 120.5 49.6 118 Z'),
  ...pair('hamstrings', 'M 36 122 Q 32 133 33.6 146 Q 36 156 40.6 157 Q 46 155 48 144 L 48.6 122 Q 42 124.5 36 122 Z'),
  ...pair('adductors', 'M 48.6 122 L 49.6 121 L 49.4 136 Q 48.6 141 48 144 Z'),
  ...pair('calves', 'M 34.6 166 Q 31 177 35 193 Q 38 199 41 197 Q 46 183 45 167 Q 40 164 34.6 166 Z'),
]
const BACK_DETAILS = 'M 50 36 L 50 62 M 50 67 L 50 95'

function Figure({
  shapes, details, label, bucket, selected, onSelect,
}: {
  shapes: Shape[]; details: string; label: string; bucket: (m: Muscle) => StimulusBucket
  selected: Muscle | null; onSelect: (m: Muscle) => void
}) {
  return (
    <figure className="flex-1 min-w-0">
      <svg viewBox="0 0 100 216" className="w-full h-auto max-h-96" role="group" aria-label={`${label} 근육 지도`}>
        <BodyBase />
        {shapes.map((s, i) => {
          const b = bucket(s.muscle)
          const on = selected === s.muscle
          return (
            <path
              key={i}
              d={s.d}
              fill={BUCKET_FILL[b]}
              stroke={on ? '#fafafa' : b === 'none' ? OUTLINE : GAP}
              strokeWidth={on ? 1.3 : 0.6}
              strokeLinejoin="round"
              className="cursor-pointer transition-[fill] duration-200"
              role="button"
              aria-label={MUSCLE_LABEL[s.muscle]}
              onClick={() => onSelect(s.muscle)}
            />
          )
        })}
        <path d={details} fill="none" stroke={GAP} strokeWidth={0.5} strokeOpacity={0.7} pointerEvents="none" />
      </svg>
      <figcaption className="text-center text-xs text-zinc-500 -mt-1">{label}</figcaption>
    </figure>
  )
}

const fmtSets = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1))

export function MuscleMapCard({ workouts, exMap, now }: { workouts: Workout[]; exMap: Map<string, Exercise>; now: number }) {
  const [period, setPeriod] = useState<Period>('thisWeek')
  const [selected, setSelected] = useState<Muscle | null>(null)
  const stats = useMemo(() => muscleStats(workouts, exMap, periodRange(period, now)), [workouts, exMap, period, now])
  const bucket = (m: Muscle) => stimulusBucket(stats[m].sets)
  const fill = (m: Muscle) => BUCKET_FILL[bucket(m)]
  const weak = underTrained(stats)
  const sel: MuscleStat | null = selected ? stats[selected] : null
  const unit = period === 'last4w' ? '주 평균 ' : ''

  return (
    <section className="bg-zinc-900 rounded-2xl p-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="font-bold">근육별 자극 <span className="text-xs font-normal text-zinc-500">가중 세트 (주동 1 · 보조 0.5)</span></h2>
        <div className="flex bg-zinc-950 rounded-xl p-0.5" role="tablist" aria-label="기간">
          {(Object.keys(PERIOD_LABEL) as Period[]).map((p) => (
            <button
              key={p}
              role="tab"
              aria-selected={period === p}
              onClick={() => setPeriod(p)}
              className={`h-9 px-2.5 rounded-lg text-xs font-semibold ${period === p ? 'bg-zinc-800 text-zinc-50' : 'text-zinc-500'}`}
            >
              {PERIOD_LABEL[p]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2 mt-3 max-w-md mx-auto">
        <Figure shapes={FRONT} details={FRONT_DETAILS} label="앞" bucket={bucket} selected={selected} onSelect={setSelected} />
        <Figure shapes={BACK} details={BACK_DETAILS} label="뒤" bucket={bucket} selected={selected} onSelect={setSelected} />
      </div>

      <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1 mt-3 text-[11px] text-zinc-400" aria-label="범례 (주당 세트)">
        {BUCKETS.map((b) => (
          <li key={b.id} className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm" style={{ background: BUCKET_FILL[b.id], boxShadow: b.id === 'none' ? `inset 0 0 0 1px ${OUTLINE}` : undefined }} />
            {b.label} <span className="text-zinc-600 tabular">{b.range}</span>
          </li>
        ))}
      </ul>

      {sel ? (
        <div className="mt-3 bg-zinc-950/60 rounded-xl p-3" aria-live="polite">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-bold">{MUSCLE_LABEL[sel.muscle]}</span>
            <button className="text-xs text-zinc-500 h-8 px-2" onClick={() => setSelected(null)}>닫기</button>
          </div>
          <div className="text-sm text-zinc-300 tabular">
            {unit}{fmtSets(sel.sets)}세트 · {fmtVolume(sel.volume)} · {BUCKETS.find((b) => b.id === stimulusBucket(sel.sets))!.label}
          </div>
          {sel.contributions.length ? (
            <ul className="mt-2 space-y-1 text-sm">
              {sel.contributions.map((c) => (
                <li key={c.exerciseId} className="flex justify-between gap-2">
                  <span className="text-zinc-300 truncate">{exMap.get(c.exerciseId)?.name ?? '?'}</span>
                  <span className="text-zinc-500 tabular shrink-0">{fmtSets(c.sets)}세트 · {fmtVolume(c.volume)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500 mt-1">이 기간에 자극한 운동이 없습니다.</p>
          )}
        </div>
      ) : (
        <p className="text-center text-xs text-zinc-600 mt-2">근육을 누르면 세부 내용이 보입니다</p>
      )}

      {weak.length > 0 && (
        <div className="mt-3 text-sm">
          <span className="text-amber-300 font-semibold">부족한 부위</span>
          <span className="text-zinc-500 text-xs"> (주 6세트 미만)</span>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {weak.map((w) => (
              <button key={w.muscle} onClick={() => setSelected(w.muscle)} className="h-8 px-2.5 rounded-full bg-zinc-800 text-xs text-zinc-300 tabular">
                {MUSCLE_LABEL[w.muscle]} {fmtSets(w.sets)}
              </button>
            ))}
          </div>
        </div>
      )}

      <details className="mt-3 text-sm">
        <summary className="text-zinc-400 cursor-pointer h-9 flex items-center">전체 표 보기</summary>
        <table className="w-full tabular text-xs">
          <thead className="text-zinc-500">
            <tr><th className="text-left font-normal py-1">근육</th><th className="text-right font-normal">{unit}세트</th><th className="text-right font-normal">볼륨</th></tr>
          </thead>
          {MUSCLE_GROUPS.map((g) => (
            <tbody key={g.label}>
              <tr><td colSpan={3} className="pt-2.5 pb-0.5 text-[11px] font-bold text-zinc-500">{g.label}</td></tr>
              {g.muscles.map((m) => stats[m]).map((r) => (
                <tr key={r.muscle} className="border-t border-zinc-800 cursor-pointer" onClick={() => setSelected(r.muscle)}>
                  <td className="py-1.5 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ background: fill(r.muscle), boxShadow: bucket(r.muscle) === 'none' ? `inset 0 0 0 1px ${OUTLINE}` : undefined }} />
                    {MUSCLE_LABEL[r.muscle]}
                  </td>
                  <td className="text-right">{fmtSets(r.sets)}</td>
                  <td className="text-right text-zinc-400">{fmtVolume(r.volume)}</td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </details>
    </section>
  )
}
