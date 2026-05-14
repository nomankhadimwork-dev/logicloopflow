'use client'

import React from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts'
import type { PipelineStage } from '@/lib/types'

interface RepStat {
  name: string
  clients: number
  revenue: number
  won: number
  lost: number
}

export interface StageBreakdown {
  stage: string
  value: string
  count: number
}

const STAGE_HEX: Record<PipelineStage, string> = {
  no_contact:         '#94a3b8',
  followup:           '#f59e0b',
  followup_later:     '#f97316',
  ready_for_upsell:   '#10b981',
  upsell_in_progress: '#3b82f6',
  upsell_won:         '#059669',
  upsell_lost:        '#ef4444',
  won:                '#22c55e',
  lost:               '#f43f5e',
}

function FrontTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ payload: RepStat }>; label?: string }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="bg-white border border-blue-100 rounded-xl shadow-xl px-3 py-2.5 min-w-[130px]">
      <p className="text-xs font-semibold text-slate-400 mb-1.5">{label}</p>
      <div className="space-y-1">
        {[
          { l: 'Revenue', v: `$${d.revenue.toLocaleString('en-US')}`, c: 'text-blue-900 font-bold' },
          { l: 'Clients', v: d.clients, c: 'text-slate-700' },
          { l: 'Won',     v: d.won,     c: 'text-emerald-600' },
          { l: 'Lost',    v: d.lost,    c: 'text-red-500' },
        ].map(({ l, v, c }) => (
          <div key={l} className="flex justify-between gap-4">
            <span className="text-xs text-slate-400">{l}</span>
            <span className={`text-xs ${c}`}>{v}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function UpsellTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ payload: RepStat }>; label?: string }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="bg-white border border-emerald-100 rounded-xl shadow-xl px-3 py-2.5 min-w-[130px]">
      <p className="text-xs font-semibold text-slate-400 mb-1.5">{label}</p>
      <div className="space-y-1">
        {[
          { l: 'Revenue',  v: `$${d.revenue.toLocaleString('en-US')}`, c: 'text-emerald-800 font-bold' },
          { l: 'Claimed',  v: d.clients,                               c: 'text-slate-700'             },
          { l: 'Closed',   v: d.won,                                   c: 'text-emerald-600'           },
          { l: 'Lost',     v: d.lost,                                  c: 'text-red-500'               },
        ].map(({ l, v, c }) => (
          <div key={l} className="flex justify-between gap-4">
            <span className="text-xs text-slate-400">{l}</span>
            <span className={`text-xs ${c}`}>{v}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function PieTooltip({ active, payload }: { active?: boolean; payload?: Array<{ name?: string; value?: number }> }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-blue-100 rounded-xl shadow-xl px-3 py-2">
      <p className="text-xs font-semibold text-slate-500">{payload[0].name}</p>
      <p className="text-sm font-bold text-blue-900">{payload[0].value} leads</p>
    </div>
  )
}

function MiniBarChart({
  data, gradientId, gradientFrom, gradientTo, cursorColor, tooltip, emptyLabel,
}: {
  data: RepStat[]
  gradientId: string
  gradientFrom: string
  gradientTo: string
  cursorColor: string
  tooltip: React.ReactElement
  emptyLabel: string
}) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-32">
        <p className="text-xs text-slate-300 font-medium">{emptyLabel}</p>
      </div>
    )
  }
  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barCategoryGap="35%">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor={gradientFrom} stopOpacity={1} />
            <stop offset="100%" stopColor={gradientTo}   stopOpacity={0.85} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 600 }} axisLine={false} tickLine={false} />
        <YAxis
          tick={{ fontSize: 10, fill: '#94a3b8' }}
          tickFormatter={v => v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`}
          axisLine={false} tickLine={false} width={44}
        />
        <Tooltip content={tooltip} cursor={{ fill: cursorColor, radius: 4 }} />
        <Bar dataKey="revenue" fill={`url(#${gradientId})`} radius={[6, 6, 0, 0]} maxBarSize={48} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function RepBarChart({ frontsellerStats, upsellStats }: { frontsellerStats: RepStat[]; upsellStats: RepStat[] }) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm h-full">
      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">Revenue by Rep</p>

      <div className="grid grid-cols-2 gap-4">
        {/* Front Sellers */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
            <p className="text-xs font-semibold text-slate-600">Front Sellers</p>
          </div>
          <MiniBarChart
            data={frontsellerStats}
            gradientId="frontGrad"
            gradientFrom="#3b82f6"
            gradientTo="#1d4ed8"
            cursorColor="#eff6ff"
            tooltip={<FrontTooltip />}
            emptyLabel="No front seller data yet"
          />
        </div>

        {/* Up Sellers */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <p className="text-xs font-semibold text-slate-600">Up Sellers</p>
          </div>
          <MiniBarChart
            data={upsellStats}
            gradientId="upsellGrad"
            gradientFrom="#10b981"
            gradientTo="#059669"
            cursorColor="#ecfdf5"
            tooltip={<UpsellTooltip />}
            emptyLabel="No upsell revenue yet"
          />
        </div>
      </div>
    </div>
  )
}

export function PipelineDonut({ stageBreakdown }: { stageBreakdown: StageBreakdown[] }) {
  const pieData = stageBreakdown.filter(s => s.count > 0)
  const empty   = [{ stage: 'Empty', value: '_empty', count: 1 }]

  return (
    <div className="bg-white rounded-xl border border-blue-100 p-4 shadow-sm h-full">
      <div className="mb-3">
        <p className="text-xs font-bold text-blue-900 uppercase tracking-wider">Pipeline Distribution</p>
        <p className="text-xs text-slate-400 mt-0.5">Leads by current stage</p>
      </div>
      <div className="flex items-center gap-4">
        <ResponsiveContainer width={140} height={140}>
          <PieChart>
            <Pie
              data={pieData.length > 0 ? pieData : empty}
              dataKey="count"
              nameKey="stage"
              cx="50%" cy="50%"
              innerRadius={42} outerRadius={64}
              paddingAngle={pieData.length > 1 ? 3 : 0}
              strokeWidth={0}
            >
              {(pieData.length > 0 ? pieData : empty).map((s, i) => (
                <Cell key={i} fill={s.value === '_empty' ? '#e2e8f0' : (STAGE_HEX[s.value as PipelineStage] ?? '#94a3b8')} />
              ))}
            </Pie>
            <Tooltip content={<PieTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
          {stageBreakdown.map(s => {
            const color = STAGE_HEX[s.value as PipelineStage] ?? '#94a3b8'
            return (
              <div key={s.value} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
                  <span className={`text-xs truncate ${s.count > 0 ? 'text-slate-600' : 'text-slate-300'}`}>{s.stage}</span>
                </div>
                <span className={`text-xs font-bold tabular-nums shrink-0 ${s.count > 0 ? 'text-slate-700' : 'text-slate-300'}`}>{s.count}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

