'use client'

import { useState, Fragment } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronRight, Eye, Users, Pencil } from 'lucide-react'
import { StageBadge } from '@/components/clients/StageBadge'
import { FRONTSELLER_STAGES, ALL_STAGES } from '@/lib/types'
import type { Client } from '@/lib/types'

interface RepStat {
  repId: string
  name: string
  clients: number
  revenue: number
  won: number
  lost: number
  target?: number
  clientList: Client[]
}

interface Props {
  repStats: RepStat[]
  title?: string
  variant?: 'frontseller' | 'upseller'
}

function conversionColor(pct: number) {
  if (pct === 0) return 'text-slate-300'
  if (pct >= 60)  return 'text-emerald-600 bg-emerald-50/80 border border-emerald-200'
  if (pct >= 30)  return 'text-amber-600 bg-amber-50/80 border border-amber-200'
  return 'text-red-500 bg-red-50/80 border border-red-200'
}

function targetProgress(revenue: number, target: number) {
  const pct = Math.min(100, Math.round((revenue / target) * 100))
  const color = pct >= 100 ? 'bg-emerald-500' : pct >= 60 ? 'bg-blue-500' : pct >= 30 ? 'bg-amber-500' : 'bg-red-400'
  return { pct, color }
}

export default function RepPerformanceTable({
  repStats,
  title = 'Rep Performance',
  variant = 'frontseller',
}: Props) {
  const [expanded, setExpanded] = useState<string | null>(null)
  const hasTargets = repStats.some(r => r.target && r.target > 0)

  function toggle(repId: string) {
    setExpanded(prev => prev === repId ? null : repId)
  }

  const avatarBg   = variant === 'upseller' ? 'bg-emerald-100' : 'bg-blue-100'
  const avatarText = variant === 'upseller' ? 'text-emerald-600' : 'text-blue-600'
  const stages     = variant === 'upseller' ? ALL_STAGES : FRONTSELLER_STAGES
  const colSpan    = hasTargets ? 8 : 7

  return (
    <div className="glass rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-white/40">
        <h2 className="text-sm font-bold text-blue-900">{title}</h2>
      </div>

      <div className="overflow-x-auto">
      <table className="w-full text-sm min-w-[640px]">
        <thead className="bg-white/30 border-b border-white/40">
          <tr>
            <th className="text-left px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Rep</th>
            <th className="text-right px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Leads</th>
            <th className="text-right px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Won</th>
            <th className="text-right px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Lost</th>
            <th className="text-right px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden sm:table-cell">Revenue</th>
            {hasTargets && (
              <th className="text-left px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden sm:table-cell">vs Target</th>
            )}
            <th className="text-right px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Conversion</th>
            <th className="px-5 py-2.5" />
          </tr>
        </thead>
        <tbody>
          {repStats.map(rep => {
            const conversionPct = rep.clients > 0 ? Math.round((rep.won / rep.clients) * 100) : 0
            const hasTarget = rep.target && rep.target > 0
            const progress = hasTarget ? targetProgress(rep.revenue, rep.target!) : null

            return (
              <Fragment key={rep.repId}>
                <tr
                  className="border-b border-white/30 hover:bg-white/40 transition-colors cursor-pointer"
                  onClick={() => toggle(rep.repId)}
                >
                  <td className="px-5 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-full ${avatarBg} flex items-center justify-center shrink-0`}>
                        <span className={`text-xs font-bold ${avatarText}`}>
                          {rep.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span className="font-semibold text-slate-900">{rep.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-2.5 text-right text-slate-600 tabular-nums">{rep.clients}</td>
                  <td className="px-5 py-2.5 text-right text-emerald-600 font-semibold tabular-nums">{rep.won}</td>
                  <td className="px-5 py-2.5 text-right text-red-500 tabular-nums">{rep.lost}</td>
                  <td className="px-5 py-2.5 text-right font-bold text-blue-900 tabular-nums hidden sm:table-cell">
                    ${rep.revenue.toLocaleString('en-US')}
                  </td>
                  {hasTargets && (
                    <td className="px-5 py-2.5 hidden sm:table-cell">
                      {progress ? (
                        <div className="min-w-[120px]">
                          <div className="flex items-center justify-between mb-1">
                            <span className={`text-xs font-bold tabular-nums ${progress.pct >= 100 ? 'text-emerald-600' : 'text-slate-600'}`}>
                              {progress.pct}%
                            </span>
                            <span className="text-xs text-slate-400 tabular-nums">
                              of ${rep.target!.toLocaleString()}
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${progress.color}`}
                              style={{ width: `${progress.pct}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-300">No target</span>
                      )}
                    </td>
                  )}
                  <td className="px-5 py-2.5 text-right">
                    {conversionPct === 0 ? (
                      <span className="text-xs text-slate-300 tabular-nums">—</span>
                    ) : (
                      <span className={`inline-block text-xs font-bold tabular-nums px-2 py-0.5 rounded-full ${conversionColor(conversionPct)}`}>
                        {conversionPct}%
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-2.5 text-right">
                    <button className="inline-flex items-center gap-1 text-xs font-semibold text-blue-500 hover:text-blue-700 transition-colors">
                      {expanded === rep.repId
                        ? <ChevronDown className="w-4 h-4" />
                        : <ChevronRight className="w-4 h-4" />
                      }
                      {expanded === rep.repId ? 'Hide' : 'Leads'}
                    </button>
                  </td>
                </tr>

                {expanded === rep.repId && (
                  <tr key={`${rep.repId}-expanded`}>
                    <td colSpan={colSpan} className="bg-white/20 border-b border-white/30 px-5 py-4">
                      {rep.clientList.length === 0 ? (
                        <div className="flex items-center justify-center gap-2 py-6 text-slate-300">
                          <Users className="w-4 h-4" />
                          <span className="text-sm font-medium">No leads yet</span>
                        </div>
                      ) : (
                        <div className="glass-sm rounded-xl overflow-hidden">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-white/30 border-b border-white/40">
                                <th className="text-left px-4 py-2.5 font-semibold text-blue-800 text-xs uppercase tracking-wide">Client</th>
                                <th className="text-left px-4 py-2.5 font-semibold text-blue-800 text-xs uppercase tracking-wide hidden sm:table-cell">Stage</th>
                                <th className="text-left px-4 py-2.5 font-semibold text-blue-800 text-xs uppercase tracking-wide hidden md:table-cell">Budget</th>
                                <th className="text-left px-4 py-2.5 font-semibold text-blue-800 text-xs uppercase tracking-wide hidden md:table-cell">Added</th>
                                <th className="px-4 py-2.5" />
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/30">
                              {rep.clientList.map(client => (
                                <tr key={client.id} className="hover:bg-blue-50/40 transition-colors">
                                  <td className="px-4 py-3">
                                    <p className="font-semibold text-slate-900 leading-tight">{client.name}</p>
                                    <p className="text-xs text-slate-400 mt-0.5">{client.email}</p>
                                  </td>
                                  <td className="px-4 py-3 hidden sm:table-cell">
                                    <StageBadge stage={client.stage} stages={stages} />
                                  </td>
                                  <td className="px-4 py-3 hidden md:table-cell font-semibold text-slate-700 tabular-nums">
                                    {client.budget != null
                                      ? `$${Number(client.budget).toLocaleString('en-US')}`
                                      : <span className="text-xs font-normal text-amber-500 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">Not set</span>}
                                  </td>
                                  <td className="px-4 py-3 hidden md:table-cell text-xs text-slate-400 tabular-nums">
                                    {new Date(client.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <div className="flex items-center justify-end gap-1.5">
                                      <Link
                                        href={`/clients/${client.id}`}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-blue-600 border border-blue-100 hover:bg-blue-50 transition-all"
                                      >
                                        <Eye className="w-3 h-3" />
                                        View
                                      </Link>
                                      <Link
                                        href={`/clients/${client.id}/edit`}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-all"
                                      >
                                        <Pencil className="w-3 h-3" />
                                        Edit
                                      </Link>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}

          {repStats.length === 0 && (
            <tr>
              <td colSpan={colSpan} className="px-5 py-10 text-center text-slate-300 text-sm font-medium">
                No reps yet
              </td>
            </tr>
          )}
        </tbody>
      </table>
      </div>
    </div>
  )
}
