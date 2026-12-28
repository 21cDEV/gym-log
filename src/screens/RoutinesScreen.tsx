import { useEffect, useState } from 'react'
import { db, uid } from '../lib/db'
import { getActiveWorkout, startWorkout } from '../lib/actions'
import { useExercises, useRoutines } from '../lib/hooks'
import { navigate } from '../lib/router'
import type { Routine, RoutineItem } from '../lib/types'
import { ExercisePicker } from '../components/ExercisePicker'
import { Button, Empty, Header, Icon, Page } from '../components/ui'

export async function startFromRoutine(r: Routine) {
  const active = await getActiveWorkout()
  if (active) {
    alert('진행 중인 운동이 있습니다. 먼저 완료하거나 취소하세요.')
  } else {
    await startWorkout(r)
  }
  navigate('workout')
}

export function RoutinesScreen() {
  const routines = useRoutines()
  const { map } = useExercises()
  return (
    <>
      <Header title="루틴" right={<Button variant="primary" className="!min-h-10" onClick={() => navigate('routines/new')}><Icon name="plus" className="w-4 h-4" />새 루틴</Button>} />
      <Page>
        {routines?.length === 0 && <Empty>루틴이 없습니다.<br />‘새 루틴’ 또는 운동 완료 후 ‘루틴으로 저장’으로 만들 수 있어요.</Empty>}
        <div className="space-y-2">
          {routines?.map((r) => (
            <div key={r.id} className="bg-zinc-900 rounded-2xl p-4 flex items-center gap-3">
              <button className="flex-1 min-w-0 text-left" onClick={() => navigate(`routines/${r.id}`)}>
                <div className="font-bold">{r.name}</div>
                <div className="text-xs text-zinc-500 mt-1 leading-relaxed">
                  {r.items.map((it) => `${map.get(it.exerciseId)?.name ?? '?'} ${it.sets}세트`).join(' · ')}
                </div>
              </button>
              <Button variant="primary" className="!min-h-11 shrink-0" onClick={() => startFromRoutine(r)}>시작</Button>
            </div>
          ))}
        </div>
      </Page>
    </>
  )
}

export function RoutineEditor({ id }: { id: string }) {
  const isNew = id === 'new'
  const { map } = useExercises()
  const [name, setName] = useState('')
  const [items, setItems] = useState<RoutineItem[]>([])
  const [loaded, setLoaded] = useState(isNew)
  const [picker, setPicker] = useState(false)

  useEffect(() => {
    if (isNew) return
    db.routines.get(id).then((r) => {
      if (r) {
        setName(r.name)
        setItems(r.items)
      }
      setLoaded(true)
    })
  }, [id, isNew])

  const update = (i: number, patch: Partial<RoutineItem>) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const move = (i: number, d: number) =>
    setItems((xs) => {
      const j = i + d
      if (j < 0 || j >= xs.length) return xs
      const c = [...xs]
      ;[c[i], c[j]] = [c[j], c[i]]
      return c
    })

  const save = async () => {
    await db.routines.put({ id: isNew ? uid() : id, name: name.trim() || '새 루틴', items, updatedAt: Date.now() })
    navigate('routines')
  }

  if (!loaded) return null
  const small = 'w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center active:bg-zinc-700'
  return (
    <>
      <Header title={isNew ? '새 루틴' : '루틴 편집'} onBack={() => navigate('routines')} right={<Button variant="primary" className="!min-h-10" onClick={save} disabled={!items.length}>저장</Button>} />
      <Page>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="루틴 이름 (예: 상체 A)" className="w-full h-14 px-4 rounded-2xl bg-zinc-900 text-lg font-bold outline-none focus:ring-2 ring-accent" />
        <div className="space-y-2">
          {items.map((it, i) => (
            <div key={i} className="bg-zinc-900 rounded-2xl p-3">
              <div className="flex items-center gap-1">
                <div className="flex-1 font-semibold truncate">{map.get(it.exerciseId)?.name ?? '?'}</div>
                <button className={small} aria-label="위로" onClick={() => move(i, -1)}><Icon name="up" /></button>
                <button className={small} aria-label="아래로" onClick={() => move(i, 1)}><Icon name="down" /></button>
                <button className={small + ' text-red-300'} aria-label="삭제" onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))}><Icon name="trash" /></button>
              </div>
              <div className="flex items-center gap-4 mt-2 text-sm text-zinc-400">
                <div className="flex items-center gap-1">
                  세트
                  <button className={small} aria-label="세트 감소" onClick={() => update(i, { sets: Math.max(1, it.sets - 1) })}><Icon name="minus" /></button>
                  <span className="w-6 text-center font-bold text-zinc-100 tabular">{it.sets}</span>
                  <button className={small} aria-label="세트 증가" onClick={() => update(i, { sets: it.sets + 1 })}><Icon name="plus" /></button>
                </div>
                <label className="flex items-center gap-1">
                  목표 반복
                  <input
                    inputMode="numeric"
                    value={it.targetReps ?? ''}
                    placeholder="자동"
                    onChange={(e) => {
                      const n = parseInt(e.target.value, 10)
                      update(i, { targetReps: Number.isFinite(n) && n > 0 ? n : undefined })
                    }}
                    className="w-14 h-10 rounded-lg bg-zinc-800 text-center text-zinc-100 outline-none"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
        <Button className="w-full !min-h-14" onClick={() => setPicker(true)}><Icon name="plus" /> 운동 추가</Button>
        {!isNew && (
          <Button
            variant="danger"
            className="w-full"
            onClick={async () => {
              if (confirm('이 루틴을 삭제할까요? (운동 기록은 유지됩니다)')) {
                await db.routines.delete(id)
                navigate('routines')
              }
            }}
          >
            루틴 삭제
          </Button>
        )}
      </Page>
      <ExercisePicker multi open={picker} onClose={() => setPicker(false)} onPick={(ids) => setItems((xs) => [...xs, ...ids.map((exerciseId) => ({ exerciseId, sets: 3 }))])} />
    </>
  )
}
