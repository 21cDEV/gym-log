/**
 * 백업 알림 조건 / 스누즈 / 파일 이름 (순수 함수).
 */
import { DAY } from './overload'
import type { Workout } from './types'

export const REMIND_AFTER_DAYS = 7
export const REMIND_AFTER_WORKOUTS = 10
export const SNOOZE_DAYS = 3

export interface ReminderInput {
  workouts: Pick<Workout, 'status' | 'startedAt' | 'finishedAt'>[]
  lastBackupAt?: number
  snoozeUntil?: number
  now: number
}

export type ReminderReason = 'never' | 'days' | 'count'

export interface Reminder {
  show: boolean
  reason?: ReminderReason
  /** 마지막 백업 후 경과 일수 (백업 없으면 undefined) */
  days?: number
  /** 마지막 백업 이후 완료한 운동 수 */
  workoutsSince: number
}

export const daysSince = (t: number, now: number) => Math.max(0, Math.floor((now - t) / DAY))

/**
 * 완료한 운동이 1개 이상이고, (백업한 적 없음 | 마지막 백업 7일 이상 | 그 후 운동 10개 이상)이면 표시.
 * 스누즈 기간(now < snoozeUntil) 중에는 숨김.
 */
export function backupReminder({ workouts, lastBackupAt, snoozeUntil, now }: ReminderInput): Reminder {
  const done = workouts.filter((w) => w.status === 'done')
  const workoutsSince = lastBackupAt === undefined ? done.length : done.filter((w) => (w.finishedAt ?? w.startedAt) > lastBackupAt).length
  const days = lastBackupAt === undefined ? undefined : daysSince(lastBackupAt, now)
  const base = { workoutsSince, days }
  if (done.length === 0) return { show: false, ...base }
  let reason: ReminderReason | undefined
  if (lastBackupAt === undefined) reason = 'never'
  else if (days! >= REMIND_AFTER_DAYS) reason = 'days'
  else if (workoutsSince >= REMIND_AFTER_WORKOUTS) reason = 'count'
  if (!reason) return { show: false, ...base }
  if (snoozeUntil !== undefined && now < snoozeUntil) return { show: false, reason, ...base }
  return { show: true, reason, ...base }
}

export const snoozeUntilFrom = (now: number) => now + SNOOZE_DAYS * DAY

export function reminderMessage(r: Reminder): string {
  if (r.reason === 'never') return '아직 백업한 적이 없어요'
  if (r.reason === 'days') return `백업한 지 ${r.days}일 지났어요`
  return `마지막 백업 후 운동 ${r.workoutsSince}개를 기록했어요`
}

/** 로컬 날짜 기준 gym-log-backup-YYYY-MM-DD.json */
export function backupFilename(t: number): string {
  const d = new Date(t)
  const p = (n: number) => String(n).padStart(2, '0')
  return `gym-log-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`
}

/** "3일 전 (12월 25일)" / "오늘 (12월 28일)" */
export function fmtLastBackup(t: number | undefined, now: number): string {
  if (t === undefined) return '백업한 적 없음'
  const n = daysSince(t, now)
  const date = new Date(t).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })
  return `${n === 0 ? '오늘' : `${n}일 전`} (${date})`
}
