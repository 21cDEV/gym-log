import { useEffect, type ReactNode } from 'react'
import type { TrendStatus } from '../lib/overload'

type IconName = 'plus' | 'minus' | 'check' | 'x' | 'up' | 'down' | 'trash' | 'edit' | 'chart' | 'dumbbell' | 'list' | 'clock' | 'gear' | 'back' | 'search' | 'bolt' | 'trophy'
const PATHS: Record<IconName, string> = {
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6L6 18',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  edit: 'M4 20h4L19 9l-4-4L4 16v4z',
  chart: 'M4 20h16M7 16v-4M12 16V8M17 16V5',
  dumbbell: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  clock: 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 13a7.6 7.6 0 000-2l2-1.5-2-3.4-2.3.9a7 7 0 00-1.7-1L15 3.6h-4l-.4 2.4a7 7 0 00-1.7 1l-2.3-.9-2 3.4 2 1.5a7.6 7.6 0 000 2l-2 1.5 2 3.4 2.3-.9a7 7 0 001.7 1l.4 2.4h4l.4-2.4a7 7 0 001.7-1l2.3.9 2-3.4-2-1.5z',
  back: 'M15 5l-7 7 7 7',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4',
  bolt: 'M13 3L5 14h6l-1 7 8-11h-6l1-7z',
  trophy: 'M8 4h8v5a4 4 0 01-8 0V4zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8 20h8',
}

export function Icon({ name, className = 'w-5 h-5', strokeWidth = 2 }: { name: IconName; className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  )
}

export function Header({ title, onBack, right }: { title: ReactNode; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 bg-zinc-950/90 backdrop-blur pt-safe border-b border-zinc-900">
      <div className="flex items-center gap-2 h-14 px-3 max-w-3xl mx-auto">
        {onBack && (
          <button onClick={onBack} className="w-11 h-11 -ml-2 flex items-center justify-center text-zinc-300" aria-label="뒤로">
            <Icon name="back" className="w-6 h-6" />
          </button>
        )}
        <h1 className="text-lg font-bold flex-1 truncate">{title}</h1>
        {right}
      </div>
    </header>
  )
}

export const Page = ({ children }: { children: ReactNode }) => <main className="max-w-3xl mx-auto px-3 py-4 space-y-4">{children}</main>

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`bg-zinc-900 rounded-2xl p-4 ${className}`}>{children}</section>
)

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
const BTN: Record<BtnVariant, string> = {
  primary: 'bg-accent text-zinc-950 font-bold active:bg-accent-strong',
  secondary: 'bg-zinc-800 text-zinc-100 font-semibold active:bg-zinc-700',
  ghost: 'text-zinc-300 active:bg-zinc-800',
  danger: 'bg-red-500/15 text-red-300 font-semibold active:bg-red-500/25',
}
export function Button({
  children, onClick, variant = 'secondary', className = '', disabled, type = 'button',
}: { children: ReactNode; onClick?: () => void; variant?: BtnVariant; className?: string; disabled?: boolean; type?: 'button' | 'submit' }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`min-h-12 px-4 rounded-xl flex items-center justify-center gap-2 disabled:opacity-40 ${BTN[variant]} ${className}`}>
      {children}
    </button>
  )
}

/** 하단 시트 모달 */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative w-full sm:max-w-lg max-h-[92dvh] flex flex-col bg-zinc-900 rounded-t-3xl sm:rounded-3xl pb-safe">
        <div className="flex items-center gap-2 px-4 pt-4 pb-2">
          <h2 className="text-lg font-bold flex-1">{title}</h2>
          <button onClick={onClose} className="w-11 h-11 -mr-2 flex items-center justify-center text-zinc-400" aria-label="닫기">
            <Icon name="x" className="w-6 h-6" />
          </button>
        </div>
        <div className="overflow-y-auto px-4 pb-4 flex-1">{children}</div>
      </div>
    </div>
  )
}

const TREND_STYLE: Record<TrendStatus, string> = {
  상승: 'bg-emerald-500/15 text-emerald-300',
  정체: 'bg-amber-500/15 text-amber-300',
  하락: 'bg-red-500/15 text-red-300',
  '데이터 부족': 'bg-zinc-800 text-zinc-400',
}
const TREND_MARK: Record<TrendStatus, string> = { 상승: '▲', 정체: '■', 하락: '▼', '데이터 부족': '·' }
export const TrendBadge = ({ status }: { status: TrendStatus }) => (
  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold whitespace-nowrap ${TREND_STYLE[status]}`}>
    <span aria-hidden>{TREND_MARK[status]}</span>
    {status}
  </span>
)

export const Empty = ({ children }: { children: ReactNode }) => <p className="text-center text-zinc-500 py-10 text-sm leading-relaxed">{children}</p>

export const Stat = ({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) => (
  <div className="bg-zinc-900 rounded-2xl p-3">
    <div className="text-xs text-zinc-400">{label}</div>
    <div className="text-2xl font-bold tabular mt-1">{value}</div>
    {sub && <div className="text-xs text-zinc-500 mt-0.5">{sub}</div>}
  </div>
)
