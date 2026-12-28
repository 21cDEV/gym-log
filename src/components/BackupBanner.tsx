import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { backupReminder, reminderMessage } from '../lib/backup'
import { runBackup, snoozeBackupReminder } from '../lib/backupActions'
import { db } from '../lib/db'
import type { Workout } from '../lib/types'
import { Icon } from './ui'

/** 대시보드 백업 알림 배너 (닫으면 3일 숨김) */
export function BackupBanner({ workouts }: { workouts: Workout[] }) {
  const meta = useLiveQuery(async () => {
    const rows = await db.meta.toArray()
    return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Partial<Record<string, number>>
  }, [])
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  if (!meta) return null
  const r = backupReminder({ workouts, lastBackupAt: meta.lastBackupAt, snoozeUntil: meta.backupSnoozeUntil, now: Date.now() })
  if (!r.show) return null
  return (
    <section className="rounded-2xl p-4 bg-amber-500/10 ring-1 ring-amber-500/40" role="status">
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="font-bold text-amber-200">{reminderMessage(r)}</div>
          <p className="text-xs text-zinc-400 mt-1">기록은 이 기기에만 저장됩니다. JSON 파일로 백업해 두세요.</p>
          {note && <p className="text-xs text-zinc-400 mt-1">{note}</p>}
        </div>
        <button onClick={() => snoozeBackupReminder()} aria-label="3일 동안 숨기기" className="w-10 h-10 -mr-2 -mt-2 flex items-center justify-center text-zinc-400">
          <Icon name="x" />
        </button>
      </div>
      <div className="flex gap-2 mt-3">
        <button
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            setNote('')
            try {
              const { result } = await runBackup()
              if (result === 'cancelled') setNote('공유를 취소해서 백업되지 않았어요.')
            } catch (e) {
              setNote(`백업 실패: ${(e as Error).message}`)
            } finally {
              setBusy(false)
            }
          }}
          className="h-11 px-4 rounded-xl bg-accent text-zinc-950 font-bold disabled:opacity-50"
        >
          지금 백업
        </button>
        <button onClick={() => snoozeBackupReminder()} className="h-11 px-3 rounded-xl text-sm text-zinc-400">3일 후에 알림</button>
      </div>
    </section>
  )
}
