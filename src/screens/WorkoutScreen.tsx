import { useEffect, useState } from 'react'
import { db } from '../lib/db'
import { finishWorkout, saveWorkoutAsRoutine, startWorkout } from '../lib/actions'
import { fmtDate, fmtVolume, useActiveWorkout, useExercises, useRoutines, useWorkouts } from '../lib/hooks'
import { workoutVolume } from '../lib/overload'
import { navigate } from '../lib/router'
import { NameSheet } from '../components/NameSheet'
import { WorkoutEditor } from '../components/WorkoutEditor'
import { Button, Card, Empty, Header, Icon, Page } from '../components/ui'

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(t)
  }, [])
  const m = Math.max(0, Math.floor((now - since) / 60000))
  return <span className="text-sm text-zinc-400 tabular">{m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`}</span>
}

export function WorkoutScreen() {
  const active = useActiveWorkout()
  const all = useWorkouts()
  const routines = useRoutines()
  const { map } = useExercises()
  const [saveSheet, setSaveSheet] = useState(false)
  const [menu, setMenu] = useState(false)

  if (active === undefined || all === undefined) return null

  if (!active) {
    const recent = all.filter((w) => w.status === 'done').slice(-3).reverse()
    return (
      <>
        <Header title="운동" />
        <Page>
          <Button variant="primary" className="w-full !min-h-16 text-lg" onClick={() => startWorkout()}>
            <Icon name="plus" /> 빈 운동 시작
          </Button>
          <div>
            <div className="flex items-center justify-between mb-2 px-1">
              <h2 className="font-bold text-zinc-300">루틴으로 시작</h2>
              <button className="text-sm text-accent h-10 px-2" onClick={() => navigate('routines/new')}>+ 새 루틴</button>
            </div>
            {routines && routines.length === 0 && <Empty>루틴이 없습니다. 자주 하는 운동 구성을 루틴으로 저장해두세요.</Empty>}
            <div className="space-y-2">
              {routines?.map((r) => {
                const lastDone = all.filter((w) => w.routineId === r.id && w.status === 'done').pop()
                return (
                  <button key={r.id} onClick={() => startWorkout(r)} className="w-full text-left bg-zinc-900 rounded-2xl p-4 active:bg-zinc-800 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-bold">{r.name}</div>
                      <div className="text-xs text-zinc-500 truncate mt-0.5">
                        {r.items.map((it) => map.get(it.exerciseId)?.name).filter(Boolean).join(' · ')}
                      </div>
                      {lastDone && <div className="text-xs text-zinc-600 mt-0.5">최근 {fmtDate(lastDone.startedAt)}</div>}
                    </div>
                    <span className="h-10 px-4 rounded-xl bg-accent/15 text-accent font-bold flex items-center">시작</span>
                  </button>
                )
              })}
            </div>
          </div>
          {recent.length > 0 && (
            <div>
              <h2 className="font-bold text-zinc-300 mb-2 px-1">최근 운동</h2>
              <div className="space-y-2">
                {recent.map((w) => (
                  <Card key={w.id} className="!p-3">
                    <button className="w-full text-left" onClick={() => navigate(`history/${w.id}`)}>
                      <div className="flex justify-between"><span className="font-semibold">{w.name}</span><span className="text-sm text-zinc-400">{fmtVolume(workoutVolume(w))}</span></div>
                      <div className="text-xs text-zinc-500">{fmtDate(w.startedAt)}</div>
                    </button>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </Page>
      </>
    )
  }

  const finish = async () => {
    const undone = active.exercises.reduce((n, e) => n + e.sets.filter((s) => !s.done).length, 0)
    const doneAny = active.exercises.some((e) => e.sets.some((s) => s.done))
    if (!doneAny && !confirm('완료한 세트가 없습니다. 그래도 종료할까요?')) return
    if (doneAny && undone > 0 && !confirm(`완료 체크하지 않은 세트 ${undone}개는 기록에서 제외됩니다. 운동을 마칠까요?`)) return
    await finishWorkout(active.id)
    navigate(`summary/${active.id}`)
  }

  return (
    <>
      <Header
        title={
          <span className="flex flex-col leading-tight">
            <span className="truncate">{active.name}</span>
            <Elapsed since={active.startedAt} />
          </span>
        }
        right={
          <>
            <button onClick={() => setMenu(true)} className="w-11 h-11 flex items-center justify-center text-zinc-400" aria-label="메뉴">
              <Icon name="list" />
            </button>
            <Button variant="primary" className="!min-h-11" onClick={finish}>완료</Button>
          </>
        }
      />
      <main className="max-w-3xl mx-auto px-2 py-3">
        {active.exercises.length === 0 && <Empty>아래 ‘운동 추가’를 눌러 시작하세요.<br />지난 기록이 있으면 자동으로 채워집니다.</Empty>}
        <WorkoutEditor workout={active} all={all} exMap={map} />
      </main>
      {menu && (
        <div className="fixed inset-0 z-40" onClick={() => setMenu(false)}>
          <div className="absolute right-3 top-[calc(env(safe-area-inset-top)+3.5rem)] bg-zinc-800 rounded-2xl p-1 w-56 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <button className="w-full text-left px-4 h-12 rounded-xl active:bg-zinc-700" onClick={() => { setMenu(false); setSaveSheet(true) }}>루틴으로 저장</button>
            <button
              className="w-full text-left px-4 h-12 rounded-xl active:bg-zinc-700 text-red-300"
              onClick={async () => {
                setMenu(false)
                if (confirm('이 운동을 기록 없이 취소할까요?')) await db.workouts.delete(active.id)
              }}
            >
              운동 취소(삭제)
            </button>
          </div>
        </div>
      )}
      <NameSheet
        open={saveSheet}
        title="루틴으로 저장"
        initial={active.name === '자유 운동' ? '' : active.name}
        onClose={() => setSaveSheet(false)}
        onSubmit={async (name) => {
          const id = await saveWorkoutAsRoutine(active, name)
          await db.workouts.update(active.id, { routineId: id, name })
          setSaveSheet(false)
        }}
      />
    </>
  )
}
