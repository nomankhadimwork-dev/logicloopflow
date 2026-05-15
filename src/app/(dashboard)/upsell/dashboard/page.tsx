import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { StageBadge } from '@/components/clients/StageBadge'
import { ArrowUpCircle, CheckCircle, Clock, Users, DollarSign, Eye, Pencil } from 'lucide-react'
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

  function upsellGross(c: Client): number {
    if (!Array.isArray(c.upsell_service_items) || c.upsell_service_items.length === 0) return 0
    return Math.round(c.upsell_service_items.reduce((s, i) => s + (Number(i.amount) || 0), 0))
  }

  const inProgress   = all.filter(c => c.stage === 'upsell_in_progress')
  const won          = all.filter(c => c.stage === 'upsell_won')
  const withServices = all.filter(c => c.stage !== 'upsell_lost')
  const clientsPaid  = withServices.filter(c => c.upsell_payment_status === 'paid')
  const totalRev     = Math.round(withServices.reduce((s, c) => {
    const gross      = upsellGross(c)
    const refund     = c.refund_agent     === 'upseller' ? (Number(c.refund_amount)     || 0) : 0
    const chargeback = c.chargeback_agent === 'upseller' ? (Number(c.chargeback_amount) || 0) : 0
    return s + Math.max(0, gross - refund - chargeback)
  }, 0))
  const recent = all.slice(0, 5)

  const stats = [
    {
      label: 'Active Projects',
      value: inProgress.length,
      sub: 'In progress',
      icon: Clock,
      iconColor: 'text-blue-500',
      valueColor: 'text-slate-900',
    },
    {
      label: 'Closed Projects',
      value: won.length,
      sub: 'Upsell won',
      icon: CheckCircle,
      iconColor: 'text-emerald-500',
      valueColor: 'text-slate-900',
    },
    {
      label: 'Clients Paid',
      value: clientsPaid.length,
      sub: 'Upsell payment confirmed',
      icon: Users,
      iconColor: 'text-indigo-500',
      valueColor: 'text-slate-900',
    },
    {
      label: 'Total Revenue',
      value: `$${totalRev.toLocaleString('en-US')}`,
      sub: 'After deductions',
      icon: DollarSign,
      iconColor: 'text-emerald-600',
      valueColor: 'text-emerald-700',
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
        {stats.map(({ label, value, sub, icon: Icon, iconColor, valueColor }) => (
          <div key={label} className="glass rounded-xl px-4 py-3 flex items-center gap-3">
            <div className="bg-white/50 p-2.5 rounded-lg shrink-0">
              <Icon className={`w-4 h-4 ${iconColor}`} />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-400 uppercase tracking-wide truncate leading-none">{label}</p>
              <p className={`text-lg font-bold tabular-nums leading-tight mt-0.5 ${valueColor}`}>{value}</p>
              <p className="text-xs text-slate-400 truncate leading-none mt-0.5">{sub}</p>
            </div>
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
          <div className="glass rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-white/30 border-b border-white/40">
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Client</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden sm:table-cell">Deal</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-emerald-700 text-xs uppercase tracking-wide hidden sm:table-cell">Upsell</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Stage</th>
                  <th className="px-5 py-3.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/30">
                {recent.map(client => {
                  const upsellAmt = Array.isArray(client.upsell_service_items) && client.upsell_service_items.length > 0
                    ? Math.round(client.upsell_service_items.reduce((s, i) => s + (Number(i.amount) || 0), 0))
                    : null
                  return (
                  <tr key={client.id} className="hover:bg-white/40 transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900 leading-tight">{client.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{client.email}</p>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-800 hidden sm:table-cell tabular-nums">
                      {client.budget != null
                        ? `$${Math.round(Number(client.budget)).toLocaleString('en-US')}`
                        : <span className="text-slate-300 font-normal">—</span>}
                    </td>
                    <td className="px-5 py-4 hidden sm:table-cell tabular-nums">
                      {upsellAmt != null
                        ? <span className="font-semibold text-emerald-700">${upsellAmt.toLocaleString('en-US')}</span>
                        : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-5 py-4">
                      <StageBadge stage={client.stage} stages={UPSELLER_STAGES} />
                    </td>
                    <td className="px-5 py-4 text-right">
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
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {all.length === 0 && (
        <div className="glass rounded-2xl p-10 text-center">
          <ArrowUpCircle className="w-8 h-8 text-blue-200 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-400">No leads claimed yet.</p>
          <p className="text-xs text-slate-300 mt-1">Head to the Upsell Queue to claim your first lead.</p>
        </div>
      )}

    </div>
  )
}
