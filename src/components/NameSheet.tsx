import { useEffect, useState } from 'react'
import { Button, Sheet } from './ui'

export function NameSheet({
  open, title, initial = '', confirmLabel = '저장', onClose, onSubmit,
}: { open: boolean; title: string; initial?: string; confirmLabel?: string; onClose: () => void; onSubmit: (name: string) => void }) {
  const [name, setName] = useState(initial)
  useEffect(() => {
    if (open) setName(initial)
  }, [open, initial])
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim()) onSubmit(name.trim())
        }}
      >
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="이름" className="w-full h-12 px-3 rounded-xl bg-zinc-800 outline-none focus:ring-2 ring-accent" />
        <Button type="submit" variant="primary" className="w-full" disabled={!name.trim()}>
          {confirmLabel}
        </Button>
      </form>
    </Sheet>
  )
}
