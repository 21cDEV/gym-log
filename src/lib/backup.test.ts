import { describe, expect, it } from 'vitest'
import { backupFilename, backupReminder, daysSince, fmtLastBackup, reminderMessage, snoozeUntilFrom } from './backup'
import { DAY } from './overload'

const NOW = new Date(2026, 11, 28, 12).getTime()
const done = (t: number) => ({ status: 'done' as const, startedAt: t, finishedAt: t + 3600_000 })
const many = (n: number, from: number) => Array.from({ length: n }, (_, i) => done(from + i * 1000))

describe('backupReminder', () => {
  it('운동이 없으면 표시 안 함 (진행 중만 있어도)', () => {
    expect(backupReminder({ workouts: [], now: NOW }).show).toBe(false)
    expect(backupReminder({ workouts: [{ status: 'active', startedAt: NOW - DAY }], now: NOW }).show).toBe(false)
  })
  it('백업한 적 없음', () => {
    const r = backupReminder({ workouts: [done(NOW - DAY)], now: NOW })
    expect(r).toMatchObject({ show: true, reason: 'never', workoutsSince: 1 })
    expect(reminderMessage(r)).toBe('아직 백업한 적이 없어요')
  })
  it('마지막 백업 6일 전 → 숨김, 7일 전 → 표시', () => {
    const w = [done(NOW - 20 * DAY)]
    expect(backupReminder({ workouts: w, lastBackupAt: NOW - 6 * DAY - 1000, now: NOW }).show).toBe(false)
    const r = backupReminder({ workouts: w, lastBackupAt: NOW - 7 * DAY, now: NOW })
    expect(r).toMatchObject({ show: true, reason: 'days', days: 7 })
    expect(reminderMessage(r)).toBe('백업한 지 7일 지났어요')
  })
  it('최근 백업이어도 그 후 운동 10개 이상이면 표시', () => {
    const last = NOW - 2 * DAY
    expect(backupReminder({ workouts: many(9, last + 1), lastBackupAt: last, now: NOW }).show).toBe(false)
    const r = backupReminder({ workouts: [...many(10, last + 1), ...many(5, last - DAY)], lastBackupAt: last, now: NOW })
    expect(r).toMatchObject({ show: true, reason: 'count', workoutsSince: 10 })
    expect(reminderMessage(r)).toBe('마지막 백업 후 운동 10개를 기록했어요')
  })
  it('스누즈 중에는 숨기고, 3일 뒤 다시 표시', () => {
    const w = [done(NOW - DAY)]
    const until = snoozeUntilFrom(NOW)
    expect(until - NOW).toBe(3 * DAY)
    expect(backupReminder({ workouts: w, snoozeUntil: until, now: NOW + 2 * DAY }).show).toBe(false)
    expect(backupReminder({ workouts: w, snoozeUntil: until, now: NOW + 3 * DAY }).show).toBe(true)
  })
  it('백업 직후에는 숨김', () => {
    expect(backupReminder({ workouts: many(30, NOW - 30 * DAY), lastBackupAt: NOW, now: NOW }).show).toBe(false)
  })
})

describe('포맷', () => {
  it('daysSince', () => {
    expect(daysSince(NOW - 3 * DAY - 5, NOW)).toBe(3)
    expect(daysSince(NOW + DAY, NOW)).toBe(0)
  })
  it('파일 이름 (로컬 날짜)', () => {
    expect(backupFilename(new Date(2026, 0, 5, 23, 59).getTime())).toBe('gym-log-backup-2026-01-05.json')
  })
  it('마지막 백업 표시', () => {
    expect(fmtLastBackup(undefined, NOW)).toBe('백업한 적 없음')
    expect(fmtLastBackup(NOW - 3 * DAY, NOW)).toMatch(/^3일 전 \(2026년 12월 25일\)$/)
    expect(fmtLastBackup(NOW, NOW)).toMatch(/^오늘 /)
  })
})
