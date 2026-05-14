import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { RepBarChart, PipelineDonut } from '@/components/admin/RevenueChart'
import RepPerformanceTable from '@/components/admin/RepPerformanceTable'
import { StageBadge } from '@/components/clients/StageBadge'
import Link from 'next/link'
import { Users, DollarSign, UserCheck, CheckCircle, Eye } from 'lucide-react'
import type { Client, Profile } from '@/lib/types'
import { FRONTSELLER_STAGES } from '@/lib/types'

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') redirect('/clients')

  const [{ data: clients }, { data: reps }, { data: upsellers }] = await Promise.all([
    supabase.from('clients').select('*, rep:profiles!rep_id(id, full_name, email)').order('created_at', { ascending: false }),
    supabase.from('profiles').select('*').eq('role', 'frontseller'),
    supabase.from('profiles').select('*').eq('role', 'upseller'),
  ])

  const allClients   = (clients   ?? []) as (Client & { rep: Profile })[]
  const allReps      = (reps      ?? []) as Profile[]
  const allUpsellers = (upsellers ?? []) as Profile[]

  const totalRevenue = Math.round(
    allClients.reduce((s, c) => {
      if (c.payment_status === 'full')    return s + (Number(c.budget) || 0)
      if (c.payment_status === 'partial') return s + (Number(c.paid_amount) || 0)
      return s
    }, 0)
  )
  const wonClients = allClients.filter(c => c.payment_status === 'full' || c.payment_status === 'partial').length

  // Front seller stats
  const frontsellerStats = allReps.map(rep => {
    const repClients = allClients.filter(c => c.rep_id === rep.id)
    const revenue = Math.round(repClients.reduce((s, c) => {
      if (c.payment_status === 'full')    return s + (Number(c.budget) || 0)
      if (c.payment_status === 'partial') return s + (Number(c.paid_amount) || 0)
      return s
    }, 0))
    const won  = repClients.filter(c => c.payment_status === 'full' || c.payment_status === 'partial').length
    const lost = repClients.filter(c => c.stage === 'lost').length
    return {
      repId: rep.id,
      name: rep.full_name || rep.email.split('@')[0],
      clients: repClients.length,
      revenue,
      won,
      lost,
      clientList: repClients,
    }
  })

  // Upseller stats — revenue from upsell_won deals only
  const upsellStats = allUpsellers.map(rep => {
    const claimed = allClients.filter(c => c.upseller_id === rep.id)
    const won     = claimed.filter(c => c.stage === 'upsell_won')
    const lost    = claimed.filter(c => c.stage === 'upsell_lost').length
    const revenue = Math.round(won.reduce((s, c) => s + (Number(c.budget) || 0), 0))
    return {
      repId:      rep.id,
      name:       rep.full_name || rep.email.split('@')[0],
      clients:    claimed.length,
      revenue,
      won:        won.length,
      lost,
      clientList: claimed,
    }
  })

  // This month
  const now = new Date()
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const newLeadsThisMonth = allClients.filter(c => c.created_at.startsWith(monthKey)).length
  const wonThisMonth      = allClients.filter(c => c.updated_at.startsWith(monthKey) && (c.payment_status === 'full' || c.payment_status === 'partial')).length
  const revenueThisMonth  = Math.round(allClients.filter(c => c.updated_at.startsWith(monthKey)).reduce((s, c) => {
    if (c.payment_status === 'full')    return s + (Number(c.budget) || 0)
    if (c.payment_status === 'partial') return s + (Number(c.paid_amount) || 0)
    return s
  }, 0))

  // Upsell pipeline
  const upsellQueued     = allClients.filter(c => c.stage === 'ready_for_upsell' && !c.upseller_id).length
  const upsellInProgress = allClients.filter(c => c.stage === 'upsell_in_progress').length
  const upsellDone       = allClients.filter(c => c.stage === 'upsell_won').length

  // Recent activity
  const recentActivity = [...allClients]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 6)

  const stageBreakdown = FRONTSELLER_STAGES.map(s => ({
    stage: s.label,
    value: s.value,
    count: allClients.filter(c => c.stage === s.value).length,
  }))

  const stats = [
    { label: 'Total Clients', value: allClients.length,                          sub: 'All time',             icon: Users       },
    { label: 'Front Sellers', value: allReps.length,                             sub: 'Active reps',          icon: UserCheck   },
    { label: 'Won Clients',   value: wonClients,                                 sub: 'Full or partial paid',  icon: CheckCircle },
    { label: 'Total Revenue', value: `$${totalRevenue.toLocaleString('en-US')}`, sub: 'Collected',             icon: DollarSign  },
  ]

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-3">

      {/* Header */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <h1 className="text-sm font-semibold text-slate-800">Dashboard</h1>
          <p className="text-xs text-slate-400 mt-0.5">{now.toLocaleString('en-US', { month: 'long', year: 'numeric' })}</p>
        </div>
      </div>

      {/* 4 stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map(({ label, value, sub, icon: Icon }) => (
          <div key={label} className="bg-white rounded-xl border border-slate-100 px-4 py-3 shadow-sm flex items-center gap-3">
            <div className="bg-slate-100 p-2.5 rounded-lg shrink-0">
              <Icon className="w-4 h-4 text-slate-500" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-400 uppercase tracking-wide truncate leading-none">{label}</p>
              <p className="text-lg font-bold tabular-nums leading-tight mt-0.5 text-slate-900">{value}</p>
              <p className="text-xs text-slate-400 truncate leading-none mt-0.5">{sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Row 2: dual rep revenue chart + this month / upsell sidebar */}
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <RepBarChart frontsellerStats={frontsellerStats} upsellStats={upsellStats} />
        </div>
        <div className="flex flex-col gap-3">

          {/* This Month */}
          <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm flex-1">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              {now.toLocaleString('en-US', { month: 'short' })} {now.getFullYear()}
            </p>
            <div className="space-y-3">
              {[
                { label: 'New Leads', value: newLeadsThisMonth },
                { label: 'Won',       value: wonThisMonth      },
                { label: 'Revenue',   value: `$${revenueThisMonth.toLocaleString('en-US')}` },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">{label}</span>
                  <span className="text-sm font-semibold text-slate-800 tabular-nums">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Upsell Pipeline */}
          <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm flex-1">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Upsell</p>
              <Link href="/upsell" className="text-xs text-blue-500 hover:text-blue-700 transition-colors">Queue →</Link>
            </div>
            <div className="space-y-3">
              {[
                { label: 'In Queue',    value: upsellQueued,     dot: 'bg-amber-400'   },
                { label: 'In Progress', value: upsellInProgress, dot: 'bg-blue-400'    },
                { label: 'Completed',   value: upsellDone,       dot: 'bg-emerald-400' },
              ].map(({ label, value, dot }) => (
                <div key={label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />
                    <span className="text-xs text-slate-500">{label}</span>
                  </div>
                  <span className="text-sm font-semibold text-slate-800 tabular-nums">{value}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* Row 3: pipeline donut + recent activity */}
      <div className="grid grid-cols-3 gap-3">
        <div>
          <PipelineDonut stageBreakdown={stageBreakdown} />
        </div>
        <div className="col-span-2 bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-50">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Recent Activity</p>
          </div>
          {recentActivity.length === 0 ? (
            <p className="text-xs text-slate-300 text-center py-8">No activity yet</p>
          ) : (
            <table className="w-full text-xs">
              <tbody className="divide-y divide-slate-50">
                {recentActivity.map(client => (
                  <tr key={client.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-slate-700 leading-tight">{client.name}</p>
                      <p className="text-slate-400 mt-0.5">{client.rep?.full_name || '—'}</p>
                    </td>
                    <td className="px-4 py-2.5 hidden sm:table-cell">
                      <StageBadge stage={client.stage} stages={FRONTSELLER_STAGES} />
                    </td>
                    <td className="px-4 py-2.5 hidden md:table-cell font-medium text-slate-600 tabular-nums">
                      {client.budget != null ? `$${Number(client.budget).toLocaleString('en-US')}` : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-slate-400 tabular-nums hidden sm:inline">{timeAgo(client.updated_at)}</span>
                        <Link
                          href={`/clients/${client.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-slate-500 border border-slate-200 hover:bg-slate-100 transition-all"
                        >
                          <Eye className="w-3 h-3" />
                          View
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Rep Performance */}
      <RepPerformanceTable repStats={frontsellerStats} />

    </div>
  )
}
