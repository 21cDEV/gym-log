import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { clearAll, db, exportData, importData, parseBackup, type BackupFile } from '../lib/db'
import { Button, Card, Header, Page, Sheet } from '../components/ui'

export function SettingsScreen() {
  const counts = useLiveQuery(async () => ({
    workouts: await db.workouts.where('status').equals('done').count(),
    routines: await db.routines.count(),
    custom: (await db.exercises.toArray()).filter((e) => e.custom).length,
  }), [])
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [msg, setMsg] = useState('')

  const doExport = async () => {
    const data = await exportData()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `training-backup-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMsg(`내보내기 완료: 운동 ${data.workouts.length}개, 루틴 ${data.routines.length}개`)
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
          <div className="grid grid-cols-2 gap-2 mt-4">
            <Button variant="primary" onClick={doExport}>JSON 내보내기</Button>
            <Button onClick={() => fileRef.current?.click()}>JSON 가져오기</Button>
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          {msg && <p className="text-sm text-accent mt-3">{msg}</p>}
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
