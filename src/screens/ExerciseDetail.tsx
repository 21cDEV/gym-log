import { useMemo } from 'react'
import { fmtDate, fmtShortDate, useExercises, useWorkouts } from '../lib/hooks'
import { classifyTrend, exerciseSessions, fmtSets, fmtWeight, prHistory, sessionsSinceProgress } from '../lib/overload'
import { navigate } from '../lib/router'
import { TrendLine, VolumeBars } from '../components/Charts'
import { MuscleSummary } from '../components/MuscleEditor'
import { Card, Empty, Header, Page, Stat, TrendBadge } from '../components/ui'

const r1 = (n: number) => fmtWeight(Math.round(n * 10) / 10)

export function ExerciseDetail({ id }: { id: string }) {
  const all = useWorkouts()
  const { map } = useExercises()
  const ex = map.get(id)
  const sessions = useMemo(() => (all ? exerciseSessions(all, id) : []), [all, id])
  const prs = useMemo(() => prHistory(sessions).reverse(), [sessions])
  if (!all) return null
  const trend = classifyTrend(sessions, Date.now())
  const best = sessions.reduce((m, s) => Math.max(m, s.e1rm), 0)
  const bestW = sessions.reduce((m, s) => Math.max(m, s.topWeight), 0)
  const since = sessionsSinceProgress(sessions)
  const pts = (f: (s: (typeof sessions)[number]) => number) => sessions.map((s) => ({ label: fmtShortDate(s.date), value: f(s) }))

  return (
    <>
      <Header title={ex?.name ?? '운동'} onBack={() => history.back()} right={<TrendBadge status={trend.status} />} />
      <Page>
        {ex && <MuscleSummary exercise={ex} />}
        {sessions.length === 0 ? (
          <Empty>완료된 기록이 없습니다.</Empty>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="최고 e1RM" value={r1(best)} sub="kg" />
              <Stat label="최고 중량" value={fmtWeight(bestW)} sub="kg" />
              <Stat label="PR 이후" value={`${since}`} sub={since >= 3 ? '세션 (정체)' : '세션'} />
            </div>
            <Card>
              <h2 className="font-bold mb-2">추정 1RM (Epley)</h2>
              <TrendLine data={pts((s) => s.e1rm)} name="e1RM" />
            </Card>
            <div className="grid sm:grid-cols-2 gap-4">
              <Card>
                <h2 className="font-bold mb-2">탑세트 중량</h2>
                <TrendLine data={pts((s) => s.topWeight)} name="최고 중량" height={160} />
              </Card>
              <Card>
                <h2 className="font-bold mb-2">세션 볼륨</h2>
                <VolumeBars data={pts((s) => s.volume)} name="볼륨" height={160} />
              </Card>
            </div>
            <Card>
              <h2 className="font-bold mb-2">PR 기록</h2>
              {prs.length === 0 && <p className="text-sm text-zinc-500">아직 갱신 기록이 없습니다 (첫 세션은 기준점).</p>}
              <ul className="divide-y divide-zinc-800 text-sm">
                {prs.map((p, i) => (
                  <li key={i} className="py-2 flex justify-between gap-2">
                    <span className="text-zinc-400">{fmtDate(p.date)}</span>
                    <span className="tabular">
                      {p.type === 'e1rm' ? `e1RM ${r1(p.value)}kg` : `중량 ${fmtWeight(p.value)}kg`}
                      <span className="text-zinc-500"> ({fmtWeight(p.set.weight)}×{p.set.reps})</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card>
              <h2 className="font-bold mb-2">세션 기록</h2>
              <ul className="divide-y divide-zinc-800 text-sm">
                {[...sessions].reverse().map((s) => (
                  <li key={s.workoutId}>
                    <button className="w-full text-left py-2" onClick={() => navigate(`history/${s.workoutId}`)}>
                      <div className="flex justify-between"><span className="text-zinc-400">{fmtDate(s.date)}</span><span className="text-zinc-500 tabular">e1RM {r1(s.e1rm)}</span></div>
                      <div className="tabular">{fmtSets(s.sets)}</div>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          </>
        )}
      </Page>
    </>
  )
}
