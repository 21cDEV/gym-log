import { backupFilename, snoozeUntilFrom } from './backup'
import { exportData, setMeta } from './db'

export type BackupResult = 'shared' | 'downloaded' | 'cancelled'

/** 모바일(터치) 환경에서 파일 공유가 가능한지 — iOS Safari/홈 화면 앱 → 공유 시트 → "파일에 저장" */
export function canShareFile(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') return false
  const mobile = window.matchMedia?.('(pointer: coarse)').matches || window.matchMedia?.('(display-mode: standalone)').matches
  if (!mobile) return false
  try {
    return navigator.canShare({ files: [new File(['{}'], 'test.json', { type: 'application/json' })] })
  } catch {
    return false
  }
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * JSON 백업 실행. 공유 가능하면 공유 시트, 아니면(또는 mode='download') 다운로드.
 * 공유를 취소하면 백업으로 치지 않음. 성공했을 때만 마지막 백업 시각 기록.
 */
export async function runBackup(mode: 'auto' | 'download' = 'auto'): Promise<{ result: BackupResult; workouts: number }> {
  const data = await exportData()
  const now = Date.now()
  const filename = backupFilename(now)
  const json = JSON.stringify(data, null, 2)
  let result: BackupResult
  if (mode === 'auto' && canShareFile()) {
    const file = new File([json], filename, { type: 'application/json' })
    try {
      await navigator.share({ files: [file], title: 'TRAINING DASHBOARD 백업' })
      result = 'shared'
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return { result: 'cancelled', workouts: data.workouts.length }
      // 공유 실패(권한 등) → 다운로드로 대체
      download(new Blob([json], { type: 'application/json' }), filename)
      result = 'downloaded'
    }
  } else {
    download(new Blob([json], { type: 'application/json' }), filename)
    result = 'downloaded'
  }
  await setMeta('lastBackupAt', now)
  return { result, workouts: data.workouts.length }
}

export const snoozeBackupReminder = () => setMeta('backupSnoozeUntil', snoozeUntilFrom(Date.now()))
