import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { StageBadge } from '@/components/clients/StageBadge'
import { ArrowUpCircle, CheckCircle, Clock, XCircle, DollarSign, Eye } from 'lucide-react'
import type { Client } from '@/lib/types'
import { UPSELLER_STAGES } from '@/lib/types'

export default async function UpsellDashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
  if (profile?.role === 'frontseller') redirect('/clients')

  const { data: raw } = await supabase
    .from('clients')
    .select('*')
    .in('stage', ['upsell_in_progress', 'upsell_won', 'upsell_lost'])
    .eq('upseller_id', user.id)
    .order('updated_at', { ascending: false })

  const all = (raw ?? []) as Client[]

  const inProgress = all.filter(c => c.stage === 'upsell_in_progress')
  const won        = all.filter(c => c.stage === 'upsell_won')
  const lost       = all.filter(c => c.stage === 'upsell_lost')
  const totalRev   = won.reduce((s, c) => s + (Number(c.budget) || 0), 0)
  const recent     = all.slice(0, 5)

  const stats = [
    {
      label: 'In Progress',
      value: inProgress.length,
      icon: Clock,
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      iconColor: 'text-blue-500',
      textColor: 'text-blue-800',
      labelColor: 'text-blue-500',
    },
    {
      label: 'Won',
      value: won.length,
      icon: CheckCircle,
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      iconColor: 'text-emerald-500',
      textColor: 'text-emerald-800',
      labelColor: 'text-emerald-600',
    },
    {
      label: 'Lost',
      value: lost.length,
      icon: XCircle,
      bg: 'bg-red-50',
      border: 'border-red-200',
      iconColor: 'text-red-400',
      textColor: 'text-red-700',
      labelColor: 'text-red-400',
    },
    {
      label: 'Total Revenue',
      value: `$${totalRev.toLocaleString('en-US')}`,
      icon: DollarSign,
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      iconColor: 'text-emerald-500',
      textColor: 'text-emerald-800',
      labelColor: 'text-emerald-600',
    },
  ]

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">

      {/* Header */}
      <div>
        <h1 className="text-xl font-extrabold text-blue-900 tracking-tight">
          Welcome back, {profile?.full_name?.split(' ')[0] || 'there'}
        </h1>
        <p className="text-sm text-slate-400 mt-1">Here's your upsell performance overview.</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map(({ label, value, icon: Icon, bg, border, iconColor, textColor, labelColor }) => (
          <div key={label} className={`${bg} rounded-xl border ${border} p-4 shadow-sm`}>
            <div className="flex items-center gap-1.5 mb-2">
              <Icon className={`w-3.5 h-3.5 ${iconColor}`} />
              <span className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>{label}</span>
            </div>
            <p className={`text-2xl font-extrabold ${textColor}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* CTA row */}
      <div className="flex items-center gap-3">
        <Link
          href="/upsell"
          className="inline-flex items-center gap-2 bg-blue-600 text-white rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all"
        >
          <ArrowUpCircle className="w-4 h-4" />
          Go to Upsell Queue
        </Link>
        {inProgress.length > 0 && (
          <span className="text-sm text-slate-500">
            You have <span className="font-bold text-blue-700">{inProgress.length}</span> lead{inProgress.length !== 1 ? 's' : ''} in progress.
          </span>
        )}
      </div>

      {/* Recent activity */}
      {recent.length > 0 && (
        <section>
          <h2 className="text-xs font-bold text-blue-900 uppercase tracking-widest mb-3">Recent Activity</h2>
          <div className="bg-white rounded-2xl border border-blue-100 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gradient-to-r from-blue-50 to-slate-50 border-b border-blue-100">
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Client</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden sm:table-cell">Budget</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Stage</th>
                  <th className="px-5 py-3.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {recent.map(client => (
                  <tr key={client.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900 leading-tight">{client.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{client.email}</p>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-800 hidden sm:table-cell tabular-nums">
                      {client.budget != null
                        ? `$${Number(client.budget).toLocaleString('en-US')}`
                        : <span className="text-slate-300 font-normal">—</span>}
                    </td>
                    <td className="px-5 py-4">
                      <StageBadge stage={client.stage} stages={UPSELLER_STAGES} />
                    </td>
                    <td className="px-5 py-4 text-right">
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
        </section>
      )}

      {all.length === 0 && (
        <div className="bg-white rounded-2xl border border-blue-100 p-10 text-center">
          <ArrowUpCircle className="w-8 h-8 text-blue-200 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-400">No leads claimed yet.</p>
          <p className="text-xs text-slate-300 mt-1">Head to the Upsell Queue to claim your first lead.</p>
        </div>
      )}

    </div>
  )
}
