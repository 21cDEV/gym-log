import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { fmtTick, niceAxis, type AxisKind } from '../lib/ticks'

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

export function TrendLine({
  data, unit = 'kg', name, height = 180, kind = 'weight',
}: { data: Point[]; unit?: string; name: string; height?: number; kind?: AxisKind }) {
  const axis = useMemo(() => niceAxis(data.map((d) => d.value), kind), [data, kind])
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 4 }}>
          <CartesianGrid stroke="#27272a" vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} minTickGap={16} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} domain={axis.domain} ticks={axis.ticks} interval={0} allowDataOverflow={false} tickFormatter={fmtTick} width={44} />
          <Tooltip {...tooltipProps} formatter={(v) => [`${Math.round(Number(v) * 10) / 10}${unit}`, name]} cursor={{ stroke: '#52525b' }} />
          <Line type="monotone" dataKey="value" stroke={ACCENT} strokeWidth={2} dot={{ r: 4, fill: ACCENT, stroke: '#18181b', strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export function VolumeBars({
  data, name = '볼륨', height = 180, kind = 'volume',
}: { data: Point[]; name?: string; height?: number; kind?: AxisKind }) {
  const axis = useMemo(() => niceAxis(data.map((d) => d.value), kind), [data, kind])
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 4 }}>
          <CartesianGrid stroke="#27272a" vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} minTickGap={8} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} domain={axis.domain} ticks={axis.ticks} interval={0} tickFormatter={fmtTick} width={44} />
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
