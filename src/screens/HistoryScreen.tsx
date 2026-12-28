import { db } from '../lib/db'
import { fmtDate, fmtVolume, useExercises, useWorkouts } from '../lib/hooks'
import { doneSets, workoutVolume } from '../lib/overload'
import { navigate } from '../lib/router'
import { WorkoutEditor } from '../components/WorkoutEditor'
import { Button, Empty, Header, Page } from '../components/ui'

export function HistoryScreen() {
  const all = useWorkouts()
  const { map } = useExercises()
  if (!all) return null
  const done = all.filter((w) => w.status === 'done').reverse()
  const byMonth = new Map<string, typeof done>()
  for (const w of done) {
    const d = new Date(w.startedAt)
    const k = `${d.getFullYear()}년 ${d.getMonth() + 1}월`
    byMonth.set(k, [...(byMonth.get(k) ?? []), w])
  }
  return (
    <>
      <Header title="기록" />
      <Page>
        {done.length === 0 && <Empty>아직 완료한 운동이 없습니다.</Empty>}
        {[...byMonth.entries()].map(([month, list]) => (
          <div key={month}>
            <h2 className="text-sm font-bold text-zinc-500 mb-2 px-1">{month} · {list.length}회</h2>
            <div className="space-y-2">
              {list.map((w) => (
                <button key={w.id} onClick={() => navigate(`history/${w.id}`)} className="w-full text-left bg-zinc-900 rounded-2xl p-4 active:bg-zinc-800">
                  <div className="flex justify-between gap-2">
                    <span className="font-bold">{w.name}</span>
                    <span className="text-sm text-zinc-300 tabular">{fmtVolume(workoutVolume(w))}</span>
                  </div>
                  <div className="text-xs text-zinc-500 mt-0.5">{fmtDate(w.startedAt)} · {w.exercises.reduce((n, e) => n + doneSets(e.sets).length, 0)}세트</div>
                  <div className="text-xs text-zinc-400 mt-1 truncate">{w.exercises.map((e) => map.get(e.exerciseId)?.name).join(' · ')}</div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </Page>
    </>
  )
}

export function HistoryDetail({ id }: { id: string }) {
  const all = useWorkouts()
  const { map } = useExercises()
  if (!all) return null
  const w = all.find((x) => x.id === id)
  if (!w) return <Header title="기록 없음" onBack={() => navigate('history')} />
  const toLocalInput = (t: number) => {
    const d = new Date(t)
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
    return d.toISOString().slice(0, 16)
  }
  return (
    <>
      <Header title={w.name} onBack={() => history.back()} />
      <main className="max-w-3xl mx-auto px-2 py-3 space-y-3">
        <div className="flex flex-wrap items-center gap-2 px-1 text-sm text-zinc-400">
          <input
            defaultValue={w.name}
            onBlur={(e) => e.target.value.trim() && db.workouts.update(w.id, { name: e.target.value.trim() })}
            className="h-10 px-3 rounded-lg bg-zinc-900 text-zinc-100 outline-none flex-1 min-w-40"
            aria-label="운동 이름"
          />
          <input
            type="datetime-local"
            defaultValue={toLocalInput(w.startedAt)}
            onBlur={(e) => {
              const t = new Date(e.target.value).getTime()
              if (Number.isFinite(t)) db.workouts.update(w.id, { startedAt: t, finishedAt: t + ((w.finishedAt ?? w.startedAt) - w.startedAt) })
            }}
            className="h-10 px-2 rounded-lg bg-zinc-900 text-zinc-100 outline-none"
            aria-label="날짜"
          />
          <span className="w-full px-1">볼륨 {fmtVolume(workoutVolume(w))} · 체크된 세트만 기록에 반영됩니다</span>
        </div>
        <WorkoutEditor workout={w} all={all} exMap={map} />
        <Button
          variant="danger"
          className="w-full"
          onClick={async () => {
            if (confirm('이 운동 기록을 삭제할까요?')) {
              await db.workouts.delete(w.id)
              navigate('history')
            }
          }}
        >
          기록 삭제
        </Button>
      </main>
    </>
  )
}
