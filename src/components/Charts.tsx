import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const ACCENT = '#a3e635'
const AXIS = { fill: '#71717a', fontSize: 11 }
const tooltipProps = {
  contentStyle: { background: '#18181b', border: '1px solid #3f3f46', borderRadius: 12, fontSize: 12 },
  labelStyle: { color: '#a1a1aa' },
  itemStyle: { color: '#f4f4f5' },
}

export interface Point {
  label: string
  value: number
  extra?: string
}

/** 축 눈금은 짧게: 1000 이상은 4.5k 형식 */
export const fmtTick = (v: number) => {
  if (Math.abs(v) >= 1000) {
    const k = v / 1000
    return `${Number.isInteger(k) ? k : k.toFixed(1).replace(/\.0$/, '')}k`
  }
  return String(Math.round(v * 10) / 10)
}

export function TrendLine({ data, unit = 'kg', name, height = 180 }: { data: Point[]; unit?: string; name: string; height?: number }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 4 }}>
          <CartesianGrid stroke="#27272a" vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} minTickGap={16} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} domain={['auto', 'auto']} tickFormatter={fmtTick} width={44} />
          <Tooltip {...tooltipProps} formatter={(v) => [`${Math.round(Number(v) * 10) / 10}${unit}`, name]} cursor={{ stroke: '#52525b' }} />
          <Line type="monotone" dataKey="value" stroke={ACCENT} strokeWidth={2} dot={{ r: 4, fill: ACCENT, stroke: '#18181b', strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export function VolumeBars({ data, name = '볼륨', height = 180 }: { data: Point[]; name?: string; height?: number }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 4 }}>
          <CartesianGrid stroke="#27272a" vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} minTickGap={8} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={fmtTick} width={44} />
          <Tooltip
            {...tooltipProps}
            cursor={{ fill: '#27272a' }}
            formatter={(v, _n, item) => [`${Math.round(Number(v)).toLocaleString('ko-KR')}kg${(item?.payload as Point)?.extra ? ` · ${(item.payload as Point).extra}` : ''}`, name]}
          />
          <Bar dataKey="value" fill={ACCENT} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
