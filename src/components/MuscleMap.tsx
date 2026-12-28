import { useMemo, useState } from 'react'
import { fmtVolume } from '../lib/hooks'
import {
  BUCKETS, MUSCLE_LABEL, PERIOD_LABEL, muscleStats, periodRange, stimulusBucket, underTrained,
  type MuscleStat, type Period, type StimulusBucket,
} from '../lib/muscles'
import { MUSCLES, type Exercise, type Muscle, type Workout } from '../lib/types'

/** 다크 테마용 순차 램프 (자극이 많을수록 밝은 액센트) */
export const BUCKET_FILL: Record<StimulusBucket, string> = {
  none: '#3f3f46',
  low: '#3f6212',
  mid: '#65a30d',
  good: '#a3e635',
  high: '#d9f99d',
}
const BODY = '#27272a' // 근육이 아닌 부분 (머리, 손, 관절)

type Shape = { muscle: Muscle; d: string }

/** 좌우 대칭 도형: 왼쪽 반쪽 path를 x=50 기준으로 반전 */
const mirror = (d: string) =>
  d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${100 - parseFloat(x)} ${y}`)
const pair = (muscle: Muscle, d: string): Shape[] => [{ muscle, d }, { muscle, d: mirror(d) }]
const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`

// viewBox 0 0 100 220. 직접 그린 단순화된 실루엣.
const SILHOUETTE = [
  ellipse(50, 13, 9, 10.5), // 머리
  'M 45 22 L 55 22 L 56 30 L 44 30 Z', // 목
  ellipse(18.5, 107, 4, 5), ellipse(81.5, 107, 4, 5), // 손
  'M 38 100 L 62 100 L 60 112 L 50 116 L 40 112 Z', // 골반
  ellipse(40.5, 160, 6, 4), ellipse(59.5, 160, 6, 4), // 무릎
  ellipse(39, 207, 6, 3.5), ellipse(61, 207, 6, 3.5), // 발
]

const FRONT: Shape[] = [
  { muscle: 'traps', d: 'M 44 29 L 56 29 L 63 35 L 37 35 Z' },
  ...pair('shoulders', 'M 36 35 Q 24 34 21.5 46 Q 26 50 34 47 Q 37 41 36 35 Z'),
  ...pair('chest', 'M 49 37 L 38 36 Q 34 40 34.5 49 Q 39 57 49 55 Z'),
  ...pair('biceps', 'M 21.5 49 Q 19 60 21 72 Q 25 74 29 71 Q 31 60 30.5 50 Q 26 51 21.5 49 Z'),
  ...pair('forearms', 'M 20.5 75 Q 16.5 88 17 102 L 21.5 102 Q 26 90 28.5 75 Q 24.5 77 20.5 75 Z'),
  { muscle: 'abs', d: 'M 41 58 Q 50 55 59 58 L 58.5 97 Q 50 100 41.5 97 Z' },
  ...pair('quads', 'M 39 113 Q 32 118 32.5 136 Q 34 152 40 156 Q 46 152 48.5 136 L 49 118 Q 45 117 39 113 Z'),
  ...pair('calves', 'M 35 166 Q 33 180 36 200 L 41 200 Q 45 182 44.5 166 Q 40 164 35 166 Z'),
]

const BACK: Shape[] = [
  { muscle: 'traps', d: 'M 50 25 L 60 32 L 63 36 L 55 52 L 50 62 L 45 52 L 37 36 L 40 32 Z' },
  ...pair('shoulders', 'M 36 35 Q 24 34 21.5 46 Q 26 50 34 47 Q 37 41 36 35 Z'),
  ...pair('lats', 'M 44 51 L 36.5 39 Q 33 48 35 62 Q 38 74 45 80 L 48.5 72 Z'),
  ...pair('triceps', 'M 21.5 49 Q 19 60 21 72 Q 25 74 29 71 Q 31 60 30.5 50 Q 26 51 21.5 49 Z'),
  ...pair('forearms', 'M 20.5 75 Q 16.5 88 17 102 L 21.5 102 Q 26 90 28.5 75 Q 24.5 77 20.5 75 Z'),
  { muscle: 'lowerBack', d: 'M 46 76 L 50 66 L 54 76 L 55 97 L 45 97 Z' },
  ...pair('glutes', 'M 49.5 100 L 41 99 Q 34 104 35.5 114 Q 41 121 49.5 117 Z'),
  ...pair('hamstrings', 'M 36 121 Q 32 132 33.5 145 Q 36 155 40.5 156 Q 46 154 48 143 L 48.5 122 Q 42 124 36 121 Z'),
  ...pair('calves', 'M 34.5 165 Q 31 176 35 192 Q 38 198 41 196 Q 46 182 45 166 Q 40 163 34.5 165 Z'),
]

function Figure({
  shapes, label, fill, selected, onSelect,
}: { shapes: Shape[]; label: string; fill: (m: Muscle) => string; selected: Muscle | null; onSelect: (m: Muscle) => void }) {
  return (
    <figure className="flex-1 min-w-0">
      <svg viewBox="0 0 100 214" className="w-full h-auto max-h-80" role="group" aria-label={`${label} 근육 지도`}>
        {SILHOUETTE.map((d, i) => <path key={i} d={d} fill={BODY} />)}
        {shapes.map((s, i) => (
          <path
            key={i}
            d={s.d}
            fill={fill(s.muscle)}
            stroke={selected === s.muscle ? '#fafafa' : '#18181b'}
            strokeWidth={selected === s.muscle ? 1.4 : 0.8}
            strokeLinejoin="round"
            className="cursor-pointer transition-[fill] duration-200"
            role="button"
            aria-label={MUSCLE_LABEL[s.muscle]}
            onClick={() => onSelect(s.muscle)}
          />
        ))}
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
  const fill = (m: Muscle) => BUCKET_FILL[stimulusBucket(stats[m].sets)]
  const weak = underTrained(stats)
  const sel: MuscleStat | null = selected ? stats[selected] : null
  const unit = period === 'last4w' ? '주 평균 ' : ''
  const ranked = MUSCLES.map((m) => stats[m]).sort((a, b) => b.sets - a.sets)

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
        <Figure shapes={FRONT} label="앞" fill={fill} selected={selected} onSelect={setSelected} />
        <Figure shapes={BACK} label="뒤" fill={fill} selected={selected} onSelect={setSelected} />
      </div>

      <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1 mt-3 text-[11px] text-zinc-400" aria-label="범례 (주당 세트)">
        {BUCKETS.map((b) => (
          <li key={b.id} className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm" style={{ background: BUCKET_FILL[b.id] }} />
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
          <tbody>
            {ranked.map((r) => (
              <tr key={r.muscle} className="border-t border-zinc-800" onClick={() => setSelected(r.muscle)}>
                <td className="py-1.5 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ background: fill(r.muscle) }} />{MUSCLE_LABEL[r.muscle]}
                </td>
                <td className="text-right">{fmtSets(r.sets)}</td>
                <td className="text-right text-zinc-400">{fmtVolume(r.volume)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  )
}
