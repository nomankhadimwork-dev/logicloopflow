'use client'

import { useState, Fragment } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronRight, Eye, Users } from 'lucide-react'
import { StageBadge } from '@/components/clients/StageBadge'
import { FRONTSELLER_STAGES } from '@/lib/types'
import type { Client } from '@/lib/types'

interface RepStat {
  repId: string
  name: string
  clients: number
  revenue: number
  won: number
  lost: number
  clientList: Client[]
}

interface Props {
  repStats: RepStat[]
}

export default function RepPerformanceTable({ repStats }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null)

  function toggle(repId: string) {
    setExpanded(prev => prev === repId ? null : repId)
  }

  return (
    <div className="bg-white rounded-2xl border border-blue-100 overflow-hidden shadow-sm">
      <div className="px-5 py-4 border-b border-blue-50">
        <h2 className="text-sm font-bold text-blue-900">Rep Performance</h2>
      </div>

      <table className="w-full text-sm">
        <thead className="bg-gradient-to-r from-blue-50 to-slate-50 border-b border-blue-100">
          <tr>
            <th className="text-left px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Rep</th>
            <th className="text-right px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Clients</th>
            <th className="text-right px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Won</th>
            <th className="text-right px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Lost</th>
            <th className="text-right px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Revenue</th>
            <th className="px-5 py-2.5" />
          </tr>
        </thead>
        <tbody>
          {repStats.map(rep => (
            <Fragment key={rep.repId}>
              <tr
                className="border-b border-slate-50 hover:bg-blue-50/40 transition-colors cursor-pointer"
                onClick={() => toggle(rep.repId)}
              >
                <td className="px-5 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-blue-600">
                        {rep.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <span className="font-semibold text-slate-900">{rep.name}</span>
                  </div>
                </td>
                <td className="px-5 py-2.5 text-right text-slate-600 tabular-nums">{rep.clients}</td>
                <td className="px-5 py-2.5 text-right text-emerald-600 font-semibold tabular-nums">{rep.won}</td>
                <td className="px-5 py-2.5 text-right text-red-500 tabular-nums">{rep.lost}</td>
                <td className="px-5 py-2.5 text-right font-bold text-blue-900 tabular-nums">
                  ${rep.revenue.toLocaleString('en-US')}
                </td>
                <td className="px-5 py-2.5 text-right">
                  <button className="inline-flex items-center gap-1 text-xs font-semibold text-blue-500 hover:text-blue-700 transition-colors">
                    {expanded === rep.repId
                      ? <ChevronDown className="w-4 h-4" />
                      : <ChevronRight className="w-4 h-4" />
                    }
                    {expanded === rep.repId ? 'Hide' : 'Clients'}
                  </button>
                </td>
              </tr>

              {expanded === rep.repId && (
                <tr key={`${rep.repId}-expanded`}>
                  <td colSpan={6} className="bg-slate-50 border-b border-slate-100 px-5 py-4">
                    {rep.clientList.length === 0 ? (
                      <div className="flex items-center justify-center gap-2 py-6 text-slate-300">
                        <Users className="w-4 h-4" />
                        <span className="text-sm font-medium">No clients yet</span>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-blue-100 overflow-hidden bg-white">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="bg-blue-50 border-b border-blue-100">
                              <th className="text-left px-4 py-2.5 font-semibold text-blue-800 text-xs uppercase tracking-wide">Client</th>
                              <th className="text-left px-4 py-2.5 font-semibold text-blue-800 text-xs uppercase tracking-wide hidden sm:table-cell">Stage</th>
                              <th className="text-left px-4 py-2.5 font-semibold text-blue-800 text-xs uppercase tracking-wide hidden md:table-cell">Budget</th>
                              <th className="text-left px-4 py-2.5 font-semibold text-blue-800 text-xs uppercase tracking-wide hidden md:table-cell">Added</th>
                              <th className="px-4 py-2.5" />
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {rep.clientList.map(client => (
                              <tr key={client.id} className="hover:bg-blue-50/40 transition-colors">
                                <td className="px-4 py-3">
                                  <p className="font-semibold text-slate-900 leading-tight">{client.name}</p>
                                  <p className="text-xs text-slate-400 mt-0.5">{client.email}</p>
                                </td>
                                <td className="px-4 py-3 hidden sm:table-cell">
                                  <StageBadge stage={client.stage} stages={FRONTSELLER_STAGES} />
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
                                  <Link
                                    href={`/clients/${client.id}`}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 border border-slate-200 hover:bg-slate-100 transition-all"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    View
                                  </Link>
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
          ))}

          {repStats.length === 0 && (
            <tr>
              <td colSpan={6} className="px-5 py-10 text-center text-slate-300 text-sm font-medium">
                No reps yet
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
