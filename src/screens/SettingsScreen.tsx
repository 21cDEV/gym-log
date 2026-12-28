import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { clearAll, db, importData, parseBackup, type BackupFile } from '../lib/db'
import { fmtLastBackup } from '../lib/backup'
import { canShareFile, runBackup } from '../lib/backupActions'
import { PERSIST_LABEL, persistStatus, requestPersist, type PersistStatus } from '../lib/storage'
import { Button, Card, Header, Page, Sheet } from '../components/ui'

export function SettingsScreen() {
  const counts = useLiveQuery(async () => ({
    workouts: await db.workouts.where('status').equals('done').count(),
    routines: await db.routines.count(),
    custom: (await db.exercises.toArray()).filter((e) => e.custom).length,
    lastBackupAt: (await db.meta.get('lastBackupAt'))?.value,
  }), [])
  const [persist, setPersist] = useState<PersistStatus | null>(null)
  useEffect(() => {
    persistStatus().then(setPersist)
  }, [])
  const share = canShareFile()
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [msg, setMsg] = useState('')

  const doExport = async (mode: 'auto' | 'download' = 'auto') => {
    try {
      const { result, workouts } = await runBackup(mode)
      if (result === 'cancelled') setMsg('공유를 취소해서 백업되지 않았어요.')
      else setMsg(`백업 완료 (${result === 'shared' ? '공유' : '다운로드'}): 운동 ${workouts}개`)
    } catch (e) {
      setMsg(`백업 실패: ${(e as Error).message}`)
    }
  }

  const onFile = async (f: File | undefined) => {
    if (!f) return
    try {
      setPending(parseBackup(await f.text()))
    } catch (e) {
      alert(`가져오기 실패: ${(e as Error).message}`)
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const doImport = async (mode: 'replace' | 'merge') => {
    if (!pending) return
    if (mode === 'replace' && !confirm('현재 모든 데이터가 백업 파일 내용으로 교체됩니다. 계속할까요?')) return
    await importData(pending, mode)
    setMsg(`가져오기 완료 (${mode === 'replace' ? '교체' : '병합'}): 운동 ${pending.workouts.length}개, 루틴 ${pending.routines.length}개`)
    setPending(null)
  }

  return (
    <>
      <Header title="설정" />
      <Page>
        <Card>
          <h2 className="font-bold">데이터</h2>
          <p className="text-sm text-zinc-400 mt-1">
            모든 데이터는 이 기기의 브라우저(IndexedDB)에만 저장됩니다. 정기적으로 백업하세요.
          </p>
          {counts && (
            <p className="text-sm text-zinc-500 mt-2 tabular">운동 기록 {counts.workouts} · 루틴 {counts.routines} · 사용자 운동 {counts.custom}</p>
          )}
          {counts && (
            <p className="text-sm mt-1 tabular">
              <span className="text-zinc-400">마지막 백업: </span>
              <span className={counts.lastBackupAt === undefined ? 'text-amber-300' : 'text-zinc-200'}>{fmtLastBackup(counts.lastBackupAt, Date.now())}</span>
            </p>
          )}
          <div className="grid grid-cols-2 gap-2 mt-4">
            <Button variant="primary" onClick={() => doExport()}>{share ? 'JSON 백업 (공유)' : 'JSON 내보내기'}</Button>
            <Button onClick={() => fileRef.current?.click()}>JSON 가져오기</Button>
          </div>
          {share && (
            <>
              <p className="text-xs text-zinc-500 mt-2">iPhone: 공유 시트에서 ‘파일에 저장’ → iCloud Drive를 고르면 기기를 잃어도 안전합니다.</p>
              <button className="text-xs text-zinc-400 underline mt-1 h-8" onClick={() => doExport('download')}>공유 대신 파일로 다운로드</button>
            </>
          )}
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          {msg && <p className="text-sm text-accent mt-3">{msg}</p>}
        </Card>
        <Card>
          <h2 className="font-bold">영구 저장</h2>
          <p className="text-sm mt-1">
            <span className="text-zinc-400">상태: </span>
            <span className={persist === 'granted' ? 'text-emerald-300' : persist === 'denied' ? 'text-amber-300' : 'text-zinc-300'}>
              {persist ? PERSIST_LABEL[persist] : '확인 중…'}
            </span>
          </p>
          <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
            허용되면 기기 저장 공간이 부족해도 브라우저가 이 앱의 기록을 자동으로 지우지 않습니다.
            거부되더라도 앱은 정상 동작하지만, 홈 화면에 설치하고 자주 사용하면 허용될 가능성이 높아집니다. 어느 경우든 JSON 백업을 권장합니다.
          </p>
          {persist !== 'granted' && persist !== 'unsupported' && (
            <Button className="w-full mt-3" onClick={async () => setPersist(await requestPersist())}>영구 저장 다시 요청</Button>
          )}
        </Card>
        <Card>
          <h2 className="font-bold">초기화</h2>
          <p className="text-sm text-zinc-400 mt-1">운동 기록, 루틴, 사용자 운동을 모두 삭제합니다. 되돌릴 수 없습니다.</p>
          <Button
            variant="danger"
            className="w-full mt-3"
            onClick={async () => {
              if (confirm('정말 모든 데이터를 삭제할까요?') && confirm('되돌릴 수 없습니다. 삭제를 진행합니다.')) {
                await clearAll()
                setMsg('모든 데이터를 삭제했습니다.')
              }
            }}
          >
            모든 데이터 삭제
          </Button>
        </Card>
        <p className="text-center text-xs text-zinc-600">TRAINING DASHBOARD v1 · 오프라인 동작 · 외부 전송 없음</p>
      </Page>
      <Sheet open={!!pending} onClose={() => setPending(null)} title="백업 가져오기">
        {pending && (
          <div className="space-y-3">
            <p className="text-sm text-zinc-300">
              {pending.exportedAt?.slice(0, 10)} 백업 · 운동 {pending.workouts.length}개 · 루틴 {pending.routines.length}개 · 운동 종목 {pending.exercises.length}개
            </p>
            <Button variant="primary" className="w-full" onClick={() => doImport('merge')}>병합 (같은 ID는 덮어쓰기)</Button>
            <Button variant="danger" className="w-full" onClick={() => doImport('replace')}>전체 교체</Button>
            <Button variant="ghost" className="w-full" onClick={() => setPending(null)}>취소</Button>
          </div>
        )}
      </Sheet>
    </>
  )
}
