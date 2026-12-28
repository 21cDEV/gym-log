import { db } from '../lib/db'
import { MUSCLE_LABEL, defaultMusclesFor, musclesFor } from '../lib/muscles'
import { MUSCLES, type Exercise, type Muscle } from '../lib/types'

/** 칩을 누를 때마다 없음 → 주동 → 보조 → 없음 순환. 즉시 저장. */
export function MuscleEditor({ exercise }: { exercise: Exercise }) {
  const { primary, secondary } = musclesFor(exercise)
  const state = (m: Muscle) => (primary.includes(m) ? 'primary' : secondary.includes(m) ? 'secondary' : 'none')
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
  const isDefault = def.primary.join() === primary.join() && def.secondary.join() === secondary.join()
  return (
    <section className="bg-zinc-900 rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">자극 근육</h2>
        {!isDefault && (
          <button className="text-xs text-zinc-400 h-9 px-2" onClick={() => save(def.primary, def.secondary)}>기본값으로</button>
        )}
      </div>
      <p className="text-xs text-zinc-500 mt-0.5">탭: 없음 → 주동(1세트) → 보조(0.5세트)</p>
      <div className="flex flex-wrap gap-1.5 mt-2">
        {MUSCLES.map((m) => {
          const st = state(m)
          return (
            <button
              key={m}
              onClick={() => cycle(m)}
              aria-label={`${MUSCLE_LABEL[m]}: ${st === 'primary' ? '주동' : st === 'secondary' ? '보조' : '없음'}`}
              className={`h-9 px-3 rounded-full text-sm font-semibold border ${
                st === 'primary'
                  ? 'bg-accent text-zinc-950 border-accent'
                  : st === 'secondary'
                    ? 'bg-accent/15 text-accent border-accent/50 border-dashed'
                    : 'bg-zinc-800 text-zinc-400 border-transparent'
              }`}
            >
              {MUSCLE_LABEL[m]}
              {st !== 'none' && <span className="ml-1 text-[10px] opacity-80">{st === 'primary' ? '주' : '보조'}</span>}
            </button>
          )
        })}
      </div>
    </section>
  )
}
