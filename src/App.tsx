import { useActiveWorkout } from './lib/hooks'
import { navigate, useHashPath } from './lib/router'
import { Icon } from './components/ui'
import { DashboardScreen } from './screens/DashboardScreen'
import { ExerciseDetail } from './screens/ExerciseDetail'
import { HistoryDetail, HistoryScreen } from './screens/HistoryScreen'
import { RoutineEditor, RoutinesScreen } from './screens/RoutinesScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { SummaryScreen } from './screens/SummaryScreen'
import { WorkoutScreen } from './screens/WorkoutScreen'

const TABS = [
  { id: 'dashboard', label: '대시보드', icon: 'chart' },
  { id: 'workout', label: '운동', icon: 'dumbbell' },
  { id: 'routines', label: '루틴', icon: 'list' },
  { id: 'history', label: '기록', icon: 'clock' },
  { id: 'settings', label: '설정', icon: 'gear' },
] as const

const TAB_OF: Record<string, string> = { exercise: 'dashboard', summary: 'workout' }

export default function App() {
  const [root, param] = useHashPath()
  const active = useActiveWorkout()
  const tab = TAB_OF[root] ?? root

  let screen
  switch (root) {
    case 'workout': screen = <WorkoutScreen />; break
    case 'summary': screen = <SummaryScreen id={param} />; break
    case 'routines': screen = param ? <RoutineEditor key={param} id={param} /> : <RoutinesScreen />; break
    case 'history': screen = param ? <HistoryDetail key={param} id={param} /> : <HistoryScreen />; break
    case 'exercise': screen = <ExerciseDetail id={param} />; break
    case 'settings': screen = <SettingsScreen />; break
    default: screen = <DashboardScreen />
  }

  return (
    <div className="min-h-full pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
      {screen}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-zinc-950/95 backdrop-blur border-t border-zinc-900 pb-safe">
        <div className="max-w-3xl mx-auto grid grid-cols-5">
          {TABS.map((t) => {
            const on = tab === t.id
            return (
              <button
                key={t.id}
                onClick={() => navigate(t.id)}
                className={`relative h-16 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${on ? 'text-accent' : 'text-zinc-500'}`}
              >
                <Icon name={t.icon} className="w-6 h-6" />
                {t.label}
                {t.id === 'workout' && active && <span className="absolute top-2.5 right-[calc(50%-18px)] w-2.5 h-2.5 rounded-full bg-accent ring-2 ring-zinc-950" />}
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
