import { useMemo, useState } from 'react'
import { mutateWorkout } from '../lib/db'
import { addExercise } from '../lib/actions'
import { fmtSets, fmtWeight, lastSessionSets, round2, setsVolume, suggestNext, WEIGHT_STEP } from '../lib/overload'
import type { Exercise, SetEntry, Workout, WorkoutExercise } from '../lib/types'
import { ExercisePicker } from './ExercisePicker'
import { MuscleSheet } from './MuscleEditor'
import { NumField } from './NumField'
import { Button, Icon } from './ui'

function describeSets(sets: SetEntry[]) {
  const same = sets.every((s) => s.weight === sets[0].weight && s.reps === sets[0].reps)
  return same ? `${fmtWeight(sets[0].weight)}kg × ${sets[0].reps}회 × ${sets.length}세트` : fmtSets(sets)
}

function SetRow({
  index, set, editing, onUpdate, onDelete,
}: { index: number; set: SetEntry; editing: boolean; onUpdate: (fn: (s: SetEntry) => SetEntry) => void; onDelete: () => void }) {
  // 항상 DB의 최신 값에 적용 (빠른 연타에도 증감 누락 없음)
  const onChange = (patch: (s: SetEntry) => Partial<SetEntry>) => onUpdate((s) => ({ ...s, ...patch(s) }))
  const step = 'w-10 h-12 shrink-0 rounded-xl bg-zinc-800 active:bg-zinc-700 flex items-center justify-center text-zinc-200'
  return (
    <div className={`flex items-center gap-1 py-1 px-1 rounded-xl ${set.done ? 'bg-accent/10' : ''}`}>
      <span className={`w-5 text-center text-sm font-bold tabular ${set.done ? 'text-accent' : 'text-zinc-500'}`}>{index + 1}</span>
      <div className="flex items-center gap-0.5 flex-[1.2] min-w-0">
        <button className={step} aria-label="중량 감소" onClick={() => onChange((s) => ({ weight: Math.max(0, round2(s.weight - WEIGHT_STEP)) }))}>
          <Icon name="minus" />
        </button>
        <div className="flex-1 min-w-0 flex items-baseline justify-center">
          <NumField label={`${index + 1}세트 중량`} decimal value={set.weight} onCommit={(weight) => onChange(() => ({ weight }))} className="w-full text-xl" />
        </div>
        <button className={step} aria-label="중량 증가" onClick={() => onChange((s) => ({ weight: round2(s.weight + WEIGHT_STEP) }))}>
          <Icon name="plus" />
        </button>
      </div>
      <div className="flex items-center gap-0.5 flex-1 min-w-0 ml-1.5">
        <button className={step + ' !w-9'} aria-label="반복 감소" onClick={() => onChange((s) => ({ reps: Math.max(0, s.reps - 1) }))}>
          <Icon name="minus" />
        </button>
        <NumField label={`${index + 1}세트 반복`} value={set.reps} onCommit={(reps) => onChange(() => ({ reps }))} className="flex-1 w-full text-xl" />
        <button className={step + ' !w-9'} aria-label="반복 증가" onClick={() => onChange((s) => ({ reps: s.reps + 1 }))}>
          <Icon name="plus" />
        </button>
      </div>
      {editing ? (
        <button onClick={onDelete} aria-label="세트 삭제" className="w-12 h-12 shrink-0 rounded-xl bg-red-500/15 text-red-300 flex items-center justify-center">
          <Icon name="trash" />
        </button>
      ) : (
        <button
          onClick={() => onChange((s) => ({ done: !s.done }))}
          aria-label={set.done ? '완료 취소' : '세트 완료'}
          aria-pressed={set.done}
          className={`w-12 h-12 shrink-0 rounded-xl flex items-center justify-center ${set.done ? 'bg-accent text-zinc-950' : 'bg-zinc-800 text-zinc-500 border border-zinc-700'}`}
        >
          <Icon name="check" className="w-7 h-7" strokeWidth={3} />
        </button>
      )}
    </div>
  )
}

function ExerciseCard({
  workout, item, exercise, all,
}: { workout: Workout; item: WorkoutExercise; exercise?: Exercise; all: Workout[] }) {
  const [editing, setEditing] = useState(false)
  const [muscleSheet, setMuscleSheet] = useState(false)
  const last = useMemo(
    () => lastSessionSets(all, item.exerciseId, { excludeWorkoutId: workout.id, before: workout.startedAt }),
    [all, item.exerciseId, workout.id, workout.startedAt],
  )
  const suggestion = useMemo(() => suggestNext(last, item.targetReps), [last, item.targetReps])
  const applied =
    suggestion &&
    suggestion.sets.every((s, i) => item.sets[i] && item.sets[i].weight === s.weight && item.sets[i].reps === s.reps)

  const mutate = (fn: (e: WorkoutExercise, w: Workout) => void) =>
    mutateWorkout(workout.id, (w) => {
      const e = w.exercises.find((x) => x.key === item.key)
      if (e) fn(e, w)
    })

  const applySuggestion = () =>
    mutate((e) => {
      if (!suggestion) return
      const src = suggestion.sets
      for (let i = 0; i < Math.max(src.length, e.sets.length); i++) {
        const s = src[Math.min(i, src.length - 1)]
        if (!e.sets[i]) e.sets.push({ ...s, done: false })
        else if (!e.sets[i].done) e.sets[i] = { ...e.sets[i], weight: s.weight, reps: s.reps }
      }
      e.targetReps = e.targetReps ?? suggestion.targetReps
    })

  const move = (dir: -1 | 1) =>
    mutateWorkout(workout.id, (w) => {
      const i = w.exercises.findIndex((x) => x.key === item.key)
      const j = i + dir
      if (i < 0 || j < 0 || j >= w.exercises.length) return
      ;[w.exercises[i], w.exercises[j]] = [w.exercises[j], w.exercises[i]]
    })

  const doneCount = item.sets.filter((s) => s.done).length
  const iconBtn = 'w-11 h-11 rounded-xl flex items-center justify-center active:bg-zinc-800'

  return (
    <section className="bg-zinc-900 rounded-2xl p-2.5">
      <div className="flex items-start gap-2 px-1">
        <div className="flex-1 min-w-0 pt-1.5">
          <h3 className="font-bold text-lg leading-tight truncate">{exercise?.name ?? '알 수 없는 운동'}</h3>
          <div className="text-xs text-zinc-500 mt-0.5">
            {exercise?.bodyPart} · {doneCount}/{item.sets.length}세트 · {Math.round(setsVolume(item.sets)).toLocaleString('ko-KR')}kg
          </div>
        </div>
        {editing && (
          <>
            <button className={iconBtn} aria-label="위로" onClick={() => move(-1)}><Icon name="up" /></button>
            <button className={iconBtn} aria-label="아래로" onClick={() => move(1)}><Icon name="down" /></button>
            <button
              className={iconBtn + ' text-red-300'}
              aria-label="운동 삭제"
              onClick={() => {
                if (confirm(`${exercise?.name ?? '운동'}을(를) 삭제할까요?`))
                  mutateWorkout(workout.id, (w) => { w.exercises = w.exercises.filter((x) => x.key !== item.key) })
              }}
            >
              <Icon name="trash" />
            </button>
          </>
        )}
        <button className={`${iconBtn} ${editing ? 'bg-zinc-800 text-accent' : 'text-zinc-400'}`} aria-label="편집" onClick={() => setEditing(!editing)}>
          <Icon name={editing ? 'check' : 'edit'} />
        </button>
      </div>

      <div className="px-1 mt-2 space-y-1.5 text-sm">
        <div className="text-zinc-400">
          <span className="text-zinc-500">지난번: </span>
          {last ? fmtSets(last) : '첫 기록'}
        </div>
        {suggestion && workout.status === 'active' && (
          <div className="flex items-center gap-2 bg-zinc-950/60 rounded-xl pl-3 pr-1 py-1">
            <Icon name="bolt" className="w-4 h-4 text-accent shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-zinc-200 font-semibold truncate">{describeSets(suggestion.sets)}</div>
              <div className="text-[11px] text-zinc-500">
                {suggestion.kind === 'weight' ? `목표 ${suggestion.targetReps}회 모두 달성 → +${WEIGHT_STEP}kg` : `목표 ${suggestion.targetReps}회 미달 → 같은 중량 +1회`}
              </div>
            </div>
            <button
              onClick={applySuggestion}
              disabled={!!applied}
              className={`h-10 px-3 rounded-lg text-sm font-bold shrink-0 ${applied ? 'text-zinc-500' : 'bg-accent text-zinc-950'}`}
            >
              {applied ? '적용됨' : '추천 적용'}
            </button>
          </div>
        )}
        {editing && exercise && (
          <button onClick={() => setMuscleSheet(true)} className="h-9 px-3 rounded-lg bg-zinc-800 text-zinc-300 text-sm">
            자극 근육 편집
          </button>
        )}
        {exercise && <MuscleSheet exercise={exercise} open={muscleSheet} onClose={() => setMuscleSheet(false)} />}
        {editing && (
          <label className="flex items-center gap-2 text-zinc-400">
            목표 반복수
            <input
              inputMode="numeric"
              defaultValue={item.targetReps ?? ''}
              placeholder="자동"
              onBlur={(e) => {
                const n = parseInt(e.target.value, 10)
                mutate((x) => { x.targetReps = Number.isFinite(n) && n > 0 ? n : undefined })
              }}
              className="w-16 h-9 rounded-lg bg-zinc-800 text-center text-zinc-100 outline-none"
            />
          </label>
        )}
      </div>

      <div className="flex items-center gap-1 px-1 mt-2 text-[11px] text-zinc-500">
        <span className="w-5" />
        <span className="flex-[1.2] text-center">kg</span>
        <span className="flex-1 text-center ml-1.5">회</span>
        <span className="w-12" />
      </div>
      <div className="space-y-0.5">
        {item.sets.map((s, i) => (
          <SetRow
            key={i}
            index={i}
            set={s}
            editing={editing}
            onUpdate={(fn) => mutate((e) => { if (e.sets[i]) e.sets[i] = fn(e.sets[i]) })}
            onDelete={() => mutate((e) => { e.sets.splice(i, 1) })}
          />
        ))}
      </div>
      <button
        onClick={() =>
          mutate((e) => {
            const prev = e.sets[e.sets.length - 1]
            e.sets.push(prev ? { weight: prev.weight, reps: prev.reps, done: false } : { weight: 0, reps: 0, done: false })
          })
        }
        className="w-full h-12 mt-1 rounded-xl text-zinc-300 font-semibold flex items-center justify-center gap-1 active:bg-zinc-800"
      >
        <Icon name="plus" className="w-4 h-4" /> 세트 추가
      </button>
    </section>
  )
}

export function WorkoutEditor({ workout, all, exMap }: { workout: Workout; all: Workout[]; exMap: Map<string, Exercise> }) {
  const [picker, setPicker] = useState(false)
  return (
    <div className="space-y-3">
      {workout.exercises.map((item) => (
        <ExerciseCard key={item.key} workout={workout} item={item} exercise={exMap.get(item.exerciseId)} all={all} />
      ))}
      <Button variant="secondary" className="w-full !min-h-14 text-base" onClick={() => setPicker(true)}>
        <Icon name="plus" /> 운동 추가
      </Button>
      <ExercisePicker
        open={picker}
        onClose={() => setPicker(false)}
        onPick={async (ids) => {
          for (const id of ids) await addExercise(workout.id, id)
        }}
      />
    </div>
  )
}
