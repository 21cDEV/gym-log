import { useEffect, useRef, useState } from 'react'
import { fmtWeight } from '../lib/overload'

/** 탭하면 바로 입력 가능한 숫자 필드. 입력 중에는 로컬 문자열 유지, blur/Enter 시 확정. */
export function NumField({
  value, onCommit, decimal = false, className = '', label,
}: { value: number; onCommit: (n: number) => void; decimal?: boolean; className?: string; label: string }) {
  const [text, setText] = useState(fmtWeight(value))
  const focused = useRef(false)
  useEffect(() => {
    if (!focused.current) setText(fmtWeight(value))
  }, [value])
  const commit = () => {
    focused.current = false
    const n = parseFloat(text.replace(',', '.'))
    if (Number.isFinite(n) && n >= 0) {
      const v = decimal ? Math.round(n * 100) / 100 : Math.round(n)
      if (v !== value) onCommit(v)
      setText(fmtWeight(v))
    } else setText(fmtWeight(value))
  }
  return (
    <input
      aria-label={label}
      inputMode={decimal ? 'decimal' : 'numeric'}
      enterKeyHint="done"
      value={text}
      onFocus={(e) => {
        focused.current = true
        e.target.select()
      }}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      className={`bg-transparent text-center font-bold tabular outline-none focus:bg-zinc-800 rounded-lg h-12 min-w-0 ${className}`}
    />
  )
}
