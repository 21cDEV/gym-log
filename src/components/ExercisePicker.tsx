import { useMemo, useState } from 'react'
import { db, uid } from '../lib/db'
import { useExercises } from '../lib/hooks'
import { BODY_PARTS, type BodyPart } from '../lib/types'
import { Button, Icon, Sheet } from './ui'

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '')

/**
 * 운동 선택 시트. multi=false면 탭 한 번에 선택 후 닫힘.
 * 검색 결과가 없으면 그 이름으로 바로 새 운동 생성.
 */
export function ExercisePicker({
  open, onClose, onPick, multi = false,
}: { open: boolean; onClose: () => void; onPick: (ids: string[]) => void; multi?: boolean }) {
  const { list } = useExercises()
  const [q, setQ] = useState('')
  const [part, setPart] = useState<BodyPart | null>(null)
  const [newPart, setNewPart] = useState<BodyPart>('기타')
  const [selected, setSelected] = useState<string[]>([])

  const filtered = useMemo(() => {
    const nq = norm(q)
    return list
      .filter((e) => (!part || e.bodyPart === part) && (!nq || norm(e.name).includes(nq)))
      .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
  }, [list, q, part])
  const exact = list.some((e) => norm(e.name) === norm(q))

  const close = () => {
    setQ('')
    setSelected([])
    onClose()
  }
  const pick = (id: string) => {
    if (multi) {
      setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
    } else {
      onPick([id])
      close()
    }
  }
  const create = async () => {
    const id = uid()
    await db.exercises.add({ id, name: q.trim(), bodyPart: part ?? newPart, custom: true })
    if (multi) {
      setSelected((s) => [...s, id])
      setQ('')
    } else {
      onPick([id])
      close()
    }
  }

  const grouped = BODY_PARTS.map((bp) => ({ bp, items: filtered.filter((e) => e.bodyPart === bp) })).filter((g) => g.items.length)

  return (
    <Sheet open={open} onClose={close} title="운동 추가">
      <div className="sticky top-0 bg-zinc-900 pb-2 space-y-2 z-10">
        <div className="flex items-center gap-2 bg-zinc-800 rounded-xl px-3">
          <Icon name="search" className="w-5 h-5 text-zinc-500" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="운동 검색 또는 새 이름 입력"
            className="flex-1 bg-transparent h-12 outline-none placeholder:text-zinc-500"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (filtered.length === 1) pick(filtered[0].id)
                else if (q.trim() && !exact && filtered.length === 0) create()
              }
            }}
          />
          {q && (
            <button onClick={() => setQ('')} className="text-zinc-500 w-8 h-8 flex items-center justify-center" aria-label="지우기">
              <Icon name="x" className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
          {[null, ...BODY_PARTS].map((bp) => (
            <button
              key={bp ?? 'all'}
              onClick={() => setPart(bp)}
              className={`shrink-0 px-3 h-9 rounded-full text-sm font-semibold ${part === bp ? 'bg-accent text-zinc-950' : 'bg-zinc-800 text-zinc-300'}`}
            >
              {bp ?? '전체'}
            </button>
          ))}
        </div>
      </div>

      {q.trim() && !exact && (
        <div className="my-2 p-3 rounded-xl border border-dashed border-zinc-700 space-y-2">
          <button onClick={create} className={`w-full min-h-12 rounded-xl font-bold flex items-center justify-center gap-2 ${filtered.length ? 'bg-zinc-800 text-zinc-200' : 'bg-accent text-zinc-950'}`}>
            <Icon name="plus" /> ‘{q.trim()}’ 새 운동으로 추가
          </button>
          {!part && (
            <div className="flex flex-wrap gap-1.5 items-center">
              <span className="text-xs text-zinc-500 mr-1">부위(선택)</span>
              {BODY_PARTS.map((bp) => (
                <button key={bp} onClick={() => setNewPart(bp)} className={`px-2.5 h-8 rounded-full text-xs font-semibold ${newPart === bp ? 'bg-zinc-200 text-zinc-900' : 'bg-zinc-800 text-zinc-400'}`}>
                  {bp}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {grouped.map((g) => (
        <div key={g.bp} className="mt-3">
          <div className="text-xs font-bold text-zinc-500 mb-1 px-1">{g.bp}</div>
          <ul className="divide-y divide-zinc-800">
            {g.items.map((e) => {
              const on = selected.includes(e.id)
              return (
                <li key={e.id}>
                  <button onClick={() => pick(e.id)} className="w-full min-h-12 px-1 flex items-center gap-3 text-left active:bg-zinc-800 rounded-lg">
                    <span className="flex-1">{e.name}</span>
                    {e.custom && <span className="text-[10px] text-zinc-500">사용자</span>}
                    {multi && (
                      <span className={`w-6 h-6 rounded-full border flex items-center justify-center ${on ? 'bg-accent border-accent text-zinc-950' : 'border-zinc-600'}`}>
                        {on && <Icon name="check" className="w-4 h-4" strokeWidth={3} />}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
      {multi && (
        <div className="sticky bottom-0 pt-3 bg-zinc-900">
          <Button variant="primary" className="w-full" disabled={!selected.length} onClick={() => { onPick(selected); close() }}>
            {selected.length}개 추가
          </Button>
        </div>
      )}
    </Sheet>
  )
}
