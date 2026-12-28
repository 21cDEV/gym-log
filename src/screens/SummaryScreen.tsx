import { useMemo, useState } from 'react'
import { db } from '../lib/db'
import { saveWorkoutAsRoutine } from '../lib/actions'
import { fmtDate, fmtShortDate, fmtVolume, useExercises, useWorkouts } from '../lib/hooks'
import { fmtWeight, setsVolume, summarizeWorkout, doneSets } from '../lib/overload'
import { navigate } from '../lib/router'
import { NameSheet } from '../components/NameSheet'
import { Button, Card, Header, Icon, Page, Stat } from '../components/ui'

export function SummaryScreen({ id }: { id: string }) {
  const all = useWorkouts()
  const { map } = useExercises()
  const [saveSheet, setSaveSheet] = useState(false)
  const w = all?.find((x) => x.id === id)
  const sum = useMemo(() => (w && all ? summarizeWorkout(w, all) : null), [w, all])
  if (!all) return null
  if (!w || !sum) return <Header title="기록 없음" onBack={() => navigate('workout')} />

  const prev = sum.previous
  return (
    <>
      <Header title="운동 완료" />
      <Page>
        <div className="text-center pt-2">
          <div className="text-4xl">💪</div>
          <h2 className="text-xl font-bold mt-2">{w.name}</h2>
          <div className="text-sm text-zinc-500">{fmtDate(w.startedAt)} · {sum.durationMin}분</div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="총 볼륨" value={fmtVolume(sum.volume)} />
          <Stat label="완료 세트" value={sum.setCount} />
          <Stat label="PR" value={sum.prs.length} />
        </div>

        {prev && (
          <Card>
            <div className="text-sm text-zinc-400">지난 같은 루틴 ({fmtShortDate(prev.date)}) 대비</div>
            <div className={`text-2xl font-bold mt-1 tabular ${prev.diff > 0 ? 'text-emerald-300' : prev.diff < 0 ? 'text-red-300' : 'text-zinc-200'}`}>
              {prev.diff > 0 ? '▲ +' : prev.diff < 0 ? '▼ ' : ''}{Math.round(prev.diff).toLocaleString('ko-KR')}kg
              <span className="text-base ml-2">({(prev.ratio * 100).toFixed(1)}%)</span>
            </div>
            <div className="text-xs text-zinc-500 mt-1">지난번 {fmtVolume(prev.volume)} → 오늘 {fmtVolume(sum.volume)}</div>
          </Card>
        )}

        {sum.prs.length > 0 && (
          <Card>
            <h3 className="font-bold flex items-center gap-2 mb-2"><Icon name="trophy" className="w-5 h-5 text-amber-300" /> 오늘의 PR</h3>
            <ul className="space-y-1 text-sm">
              {sum.prs.map(({ exerciseId, pr }, i) => (
                <li key={i} className="flex justify-between">
                  <span>{map.get(exerciseId)?.name}</span>
                  <span className="text-zinc-300 tabular">
                    {pr.type === 'e1rm' ? `추정 1RM ${fmtWeight(Math.round(pr.value * 10) / 10)}kg` : `최고 중량 ${fmtWeight(pr.value)}kg`}
                    <span className="text-zinc-500"> ({fmtWeight(pr.set.weight)}×{pr.set.reps})</span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card>
          <h3 className="font-bold mb-2">운동별</h3>
          <ul className="divide-y divide-zinc-800 text-sm">
            {w.exercises.map((e) => (
              <li key={e.key} className="py-2 flex justify-between gap-2">
                <span>{map.get(e.exerciseId)?.name}</span>
                <span className="text-zinc-400 tabular text-right">{doneSets(e.sets).length}세트 · {fmtVolume(setsVolume(e.sets))}</span>
              </li>
            ))}
          </ul>
        </Card>

        <div className="grid grid-cols-2 gap-2">
          {!w.routineId && <Button onClick={() => setSaveSheet(true)}>루틴으로 저장</Button>}
          <Button variant="primary" className={w.routineId ? 'col-span-2' : ''} onClick={() => navigate('dashboard')}>확인</Button>
        </div>
      </Page>
      <NameSheet
        open={saveSheet}
        title="루틴으로 저장"
        onClose={() => setSaveSheet(false)}
        onSubmit={async (name) => {
          const rid = await saveWorkoutAsRoutine(w, name)
          await db.workouts.update(w.id, { routineId: rid, name })
          setSaveSheet(false)
        }}
      />
    </>
  )
}
