import { useMemo } from 'react'
import { fmtShortDate, fmtVolume, useExercises, useWorkouts } from '../lib/hooks'
import {
  classifyTrend, DAY, exerciseSessions, fmtWeight, sessionsSinceProgress, STALL_THRESHOLD, volumeByBodyPart, weeklyStats,
  type TrendStatus,
} from '../lib/overload'
import { navigate } from '../lib/router'
import { VolumeBars } from '../components/Charts'
import { MuscleMapCard } from '../components/MuscleMap'
import { BackupBanner } from '../components/BackupBanner'
import { Button, Card, Empty, Header, Icon, Page, Stat, TrendBadge } from '../components/ui'

const ORDER: Record<TrendStatus, number> = { 하락: 0, 정체: 1, 상승: 2, '데이터 부족': 3 }

export function DashboardScreen() {
  const all = useWorkouts()
  const { map } = useExercises()
  const now = Date.now()

  const data = useMemo(() => {
    if (!all) return null
    const done = all.filter((w) => w.status === 'done')
    const weeks = weeklyStats(done, now, 8)
    const recentIds = [...new Set(done.filter((w) => w.startedAt >= now - 28 * DAY).flatMap((w) => w.exercises.map((e) => e.exerciseId)))]
    const rows = recentIds
      .map((id) => {
        const sessions = exerciseSessions(done, id)
        if (!sessions.length) return null
        const trend = classifyTrend(sessions, now)
        const since = sessionsSinceProgress(sessions)
        const lastS = sessions[sessions.length - 1]
        return { id, sessions, trend, since, last: lastS, stalled: since >= STALL_THRESHOLD }
      })
      .filter((x): x is NonNullable<typeof x> => !!x)
      .sort((a, b) => Number(b.stalled) - Number(a.stalled) || ORDER[a.trend.status] - ORDER[b.trend.status] || b.last.date - a.last.date)
    const parts = volumeByBodyPart(done, map, now - 28 * DAY)
    return { done, weeks, rows, parts }
  }, [all, map, now])

  if (!data) return null
  const { done, weeks, rows, parts } = data
  const thisWeek = weeks[weeks.length - 1]
  const lastWeek = weeks[weeks.length - 2]
  const maxPart = Math.max(1, ...parts.map((p) => p.volume))
  const counts = rows.reduce((acc, r) => ({ ...acc, [r.trend.status]: (acc[r.trend.status] ?? 0) + 1 }), {} as Record<string, number>)

  return (
    <>
      <Header title="대시보드" />
      <Page>
        {done.length === 0 ? (
          <Card className="text-center space-y-3 py-8">
            <Icon name="chart" className="w-10 h-10 mx-auto text-zinc-600" />
            <p className="text-zinc-400 text-sm">운동을 기록하면 점진적 과부하 추이가 여기에 표시됩니다.</p>
            <Button variant="primary" className="mx-auto" onClick={() => navigate('workout')}>운동 시작하기</Button>
          </Card>
        ) : (
          <>
            <BackupBanner workouts={done} />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Stat label="이번 주 운동" value={`${thisWeek.count}회`} sub={`지난주 ${lastWeek.count}회`} />
              <Stat label="이번 주 볼륨" value={fmtVolume(thisWeek.volume)} sub={`지난주 ${fmtVolume(lastWeek.volume)}`} />
              <Stat label="상승 중" value={<span className="text-emerald-300">{counts['상승'] ?? 0}</span>} sub="최근 4주 운동 종목" />
              <Stat label="정체·하락" value={<span className="text-amber-300">{(counts['정체'] ?? 0) + (counts['하락'] ?? 0)}</span>} sub="최근 4주 운동 종목" />
            </div>

            <Card>
              <h2 className="font-bold">점진적 과부하 현황 <span className="text-xs font-normal text-zinc-500">최근 4주 · e1RM/볼륨 추세</span></h2>
              {rows.length === 0 && <Empty>최근 4주간 기록이 없습니다.</Empty>}
              <ul className="mt-2 space-y-1.5">
                {rows.map((r) => (
                  <li key={r.id}>
                    <button
                      onClick={() => navigate(`exercise/${r.id}`)}
                      className={`w-full text-left rounded-xl px-3 py-2.5 flex items-center gap-3 active:bg-zinc-800 ${r.stalled ? 'bg-amber-500/10 ring-1 ring-amber-500/40' : 'bg-zinc-950/50'}`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold truncate">{map.get(r.id)?.name ?? '?'}</div>
                        <div className="text-xs text-zinc-500 tabular">
                          e1RM {fmtWeight(Math.round(r.last.e1rm * 10) / 10)}kg · 탑세트 {fmtWeight(r.last.topSet.weight)}×{r.last.topSet.reps}
                          {r.trend.sessions >= 2 && ` · ${r.trend.e1rmChange >= 0 ? '+' : ''}${(r.trend.e1rmChange * 100).toFixed(1)}%`}
                        </div>
                        {r.stalled && <div className="text-xs text-amber-300 mt-0.5">⚠ {r.since}세션째 기록 갱신 없음</div>}
                      </div>
                      <TrendBadge status={r.trend.status} />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>

            <MuscleMapCard workouts={done} exMap={map} now={now} />

            <div className="grid sm:grid-cols-2 gap-4">
              <Card>
                <h2 className="font-bold mb-2">주간 총 볼륨 <span className="text-xs font-normal text-zinc-500">최근 8주</span></h2>
                <VolumeBars data={weeks.map((w) => ({ label: fmtShortDate(w.weekStart), value: w.volume, extra: `${w.count}회` }))} name="주간 볼륨" />
                <div className="flex justify-between text-[11px] text-zinc-500 mt-1 pl-12 pr-2 tabular">
                  {weeks.map((w) => <span key={w.weekStart} className="flex-1 text-center">{w.count}회</span>)}
                </div>
              </Card>
              <Card>
                <h2 className="font-bold mb-3">부위별 볼륨 <span className="text-xs font-normal text-zinc-500">최근 4주</span></h2>
                {parts.length === 0 && <Empty>기록 없음</Empty>}
                <ul className="space-y-2.5">
                  {parts.map((p) => (
                    <li key={p.bodyPart} className="text-sm">
                      <div className="flex justify-between mb-1">
                        <span>{p.bodyPart}</span>
                        <span className="text-zinc-400 tabular">{fmtVolume(p.volume)} · {p.sets}세트</span>
                      </div>
                      <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                        <div className="h-full rounded-full bg-accent" style={{ width: `${(p.volume / maxPart) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </>
        )}
      </Page>
    </>
  )
}
