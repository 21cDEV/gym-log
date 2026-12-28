import { useState } from 'react'
import { db } from '../lib/db'
import { MUSCLE_GROUPS, MUSCLE_LABEL, defaultMusclesFor, musclesFor } from '../lib/muscles'
import type { Exercise, Muscle } from '../lib/types'
import { Button, Sheet } from './ui'

type ChipState = 'primary' | 'secondary' | 'none'
const chipClass = (st: ChipState) =>
  st === 'primary'
    ? 'bg-accent text-zinc-950 border-accent'
    : st === 'secondary'
      ? 'bg-accent/10 text-accent border-accent/60 border-dashed'
      : 'bg-zinc-800 text-zinc-400 border-transparent'

/** 칩을 누를 때마다 없음 → 주동 → 보조 → 없음 순환. 즉시 저장. */
export function MusclePicker({ exercise }: { exercise: Exercise }) {
  const { primary, secondary } = musclesFor(exercise)
  const state = (m: Muscle): ChipState => (primary.includes(m) ? 'primary' : secondary.includes(m) ? 'secondary' : 'none')
  const save = (p: Muscle[], s: Muscle[]) => db.exercises.update(exercise.id, { primary: p, secondary: s })
  const cycle = (m: Muscle) => {
    const st = state(m)
    const p = primary.filter((x) => x !== m)
    const s = secondary.filter((x) => x !== m)
    if (st === 'none') p.push(m)
    else if (st === 'primary') s.push(m)
    save(p, s)
  }
  const def = defaultMusclesFor(exercise)
  const same = (a: Muscle[], b: Muscle[]) => a.length === b.length && a.every((x) => b.includes(x))
  const isDefault = same(def.primary, primary) && same(def.secondary, secondary)
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs text-zinc-400 flex-wrap">
        <span>탭할 때마다</span>
        <span className={`px-2 h-6 rounded-full border flex items-center ${chipClass('none')}`}>없음</span>→
        <span className={`px-2 h-6 rounded-full border flex items-center ${chipClass('primary')}`}>주동 1세트</span>→
        <span className={`px-2 h-6 rounded-full border flex items-center ${chipClass('secondary')}`}>보조 0.5세트</span>
      </div>
      {MUSCLE_GROUPS.map((g) => (
        <div key={g.label}>
          <div className="text-xs font-bold text-zinc-500 mb-1">{g.label}</div>
          <div className="flex flex-wrap gap-1.5">
            {g.muscles.map((m) => {
              const st = state(m)
              return (
                <button
                  key={m}
                  onClick={() => cycle(m)}
                  aria-label={`${MUSCLE_LABEL[m]}: ${st === 'primary' ? '주동' : st === 'secondary' ? '보조' : '없음'}`}
                  className={`h-10 px-3 rounded-full text-sm font-semibold border ${chipClass(st)}`}
                >
                  {MUSCLE_LABEL[m]}
                  {st !== 'none' && <span className="ml-1 text-[10px] opacity-80">{st === 'primary' ? '주' : '보조'}</span>}
                </button>
              )
            })}
          </div>
        </div>
      ))}
      <Button variant="ghost" className="w-full" disabled={isDefault} onClick={() => save(def.primary, def.secondary)}>
        {isDefault ? '기본 매핑 사용 중' : '기본값으로 되돌리기'}
      </Button>
    </div>
  )
}

export function MuscleSheet({ exercise, open, onClose }: { exercise: Exercise; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={`${exercise.name} · 자극 근육`}>
      <MusclePicker exercise={exercise} />
    </Sheet>
  )
}

/** 운동 상세 상단의 요약 행: 현재 주동/보조 칩 + 편집 */
export function MuscleSummary({ exercise }: { exercise: Exercise }) {
  const [open, setOpen] = useState(false)
  const { primary, secondary } = musclesFor(exercise)
  return (
    <section className="bg-zinc-900 rounded-2xl px-4 py-3 flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <div className="text-xs text-zinc-500 mb-1.5">자극 근육</div>
        <div className="flex flex-wrap gap-1">
          {primary.length + secondary.length === 0 && <span className="text-sm text-zinc-500">지정 안 됨</span>}
          {primary.map((m) => (
            <span key={m} className={`px-2 h-7 rounded-full border text-xs font-semibold flex items-center ${chipClass('primary')}`}>{MUSCLE_LABEL[m]}</span>
          ))}
          {secondary.map((m) => (
            <span key={m} className={`px-2 h-7 rounded-full border text-xs font-semibold flex items-center ${chipClass('secondary')}`}>{MUSCLE_LABEL[m]}</span>
          ))}
        </div>
      </div>
      <Button className="!min-h-10 shrink-0" onClick={() => setOpen(true)}>편집</Button>
      <MuscleSheet exercise={exercise} open={open} onClose={() => setOpen(false)} />
    </section>
  )
}
