import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { StageBadge } from '@/components/clients/StageBadge'
import { MonthlyChart } from '@/components/clients/MonthlyChart'
import type { MonthData } from '@/components/clients/MonthlyChart'
import { Plus, Search, Users, TrendingUp, CheckCircle, CreditCard, ChevronLeft, ChevronRight, Eye, BarChart2, Pencil } from 'lucide-react'
import type { Client } from '@/lib/types'
import { FRONTSELLER_STAGES, ALL_STAGES, LEAD_SOURCES } from '@/lib/types'

const PAGE_SIZE = 10

function buildUrl(params: { q?: string; stage?: string; page?: number }) {
  const p = new URLSearchParams()
  if (params.q)                       p.set('q', params.q)
  if (params.stage)                   p.set('stage', params.stage)
  if (params.page && params.page > 1) p.set('page', String(params.page))
  const s = p.toString()
  return `/clients/all${s ? `?${s}` : ''}`
}

export default async function AllClientsPage({
  searchParams,
}: PageProps<'/clients/all'>) {
  const { q, stage, page: pageParam } =
    await searchParams as { q?: string; stage?: string; page?: string }
  const page = Math.max(1, parseInt(pageParam ?? '1') || 1)

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles').select('role').eq('id', user.id).single()

  const isAdmin = profile?.role === 'admin'

  let query = supabase
    .from('clients')
    .select('*, rep:profiles!rep_id(full_name, email)')
    .order('created_at', { ascending: false })

  if (!isAdmin) query = query.eq('rep_id', user.id)

  const { data: raw } = await query
  const allClients = (raw ?? []) as (Client & { rep: { full_name: string; email: string } })[]

  // All-time stats
  const ACTIVE_STAGES = new Set(['no_contact', 'followup', 'followup_later'])
  const WON_STAGES    = isAdmin
    ? new Set(['ready_for_upsell', 'upsell_won', 'won'])
    : new Set(['ready_for_upsell'])

  const totalLeads  = allClients.length
  const activeDeals = allClients.filter(c => ACTIVE_STAGES.has(c.stage)).length
  const wonCount    = allClients.filter(c => WON_STAGES.has(c.stage)).length
  const totalPaid = Math.round(
    allClients.reduce((s, c) => {
      if (c.payment_status === 'full')    return s + (Number(c.budget) || 0)
      if (c.payment_status === 'partial') return s + (Number(c.paid_amount) || 0)
      return s
    }, 0)
  )

  const stats = [
    { label: 'Total Leads',  value: totalLeads,  icon: Users,       iconColor: 'text-blue-600',    bg: 'bg-blue-50' },
    { label: 'Active Deals', value: activeDeals, icon: TrendingUp,  iconColor: 'text-sky-600',     bg: 'bg-sky-50' },
    { label: 'Leads Won',    value: wonCount,    icon: CheckCircle, iconColor: 'text-emerald-600', bg: 'bg-emerald-50' },
    {
      label: 'Total Paid',
      value: totalPaid > 0 ? `$${totalPaid.toLocaleString('en-US')}` : '—',
      icon: CreditCard,
      iconColor: 'text-blue-700',
      bg: 'bg-blue-50',
    },
  ]

  // Last 6 months trend chart
  const now = new Date()
  const trendData: MonthData[] = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
    const leads = allClients.filter(c => c.created_at.startsWith(key)).length
    const won   = allClients.filter(c => WON_STAGES.has(c.stage) && c.updated_at.startsWith(key)).length
    const paid = Math.round(
      allClients
        .filter(c => c.updated_at.startsWith(key))
        .reduce((s, c) => {
          if (c.payment_status === 'full')    return s + (Number(c.budget) || 0)
          if (c.payment_status === 'partial') return s + (Number(c.paid_amount) || 0)
          return s
        }, 0)
    )
    return { month: label, leads, won, paid }
  })

  // Filters + pagination over all clients
  let filtered = allClients
  if (q) {
    const s = q.toLowerCase()
    filtered = filtered.filter(c =>
      c.name.toLowerCase().includes(s) ||
      c.email.toLowerCase().includes(s) ||
      (c.company?.toLowerCase().includes(s) ?? false)
    )
  }
  if (stage) filtered = filtered.filter(c => c.stage === stage)

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage   = Math.min(page, totalPages)
  const clients    = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <div className="p-6 max-w-7xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-extrabold text-blue-900 tracking-tight">
            {isAdmin ? 'All Clients' : 'All Leads'}
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {totalLeads} {totalLeads === 1 ? 'client' : 'clients'} total · all time
          </p>
        </div>
        <Link
          href="/clients/new"
          className="inline-flex items-center gap-2 bg-blue-600 text-white rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          Add Client
        </Link>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map(({ label, value, icon: Icon, iconColor, bg }) => (
          <div key={label} className="glass rounded-2xl px-5 py-4 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
              <Icon className={`w-5 h-5 ${iconColor}`} />
            </div>
            <div>
              <p className="text-xl font-extrabold text-blue-900 leading-tight">{value}</p>
              <p className="text-xs text-slate-400 font-medium mt-0.5">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* 6-month trend chart */}
      <div className="glass rounded-2xl mb-6 overflow-hidden">
        <div className="flex items-center gap-2.5 px-5 py-4 border-b border-white/40">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
            <BarChart2 className="w-4 h-4 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-blue-900">6-Month Trend</p>
            <p className="text-xs text-slate-400">New leads, wins &amp; payments by month</p>
          </div>
        </div>
        <div className="px-4 py-4">
          <MonthlyChart data={trendData} />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <form className="flex-1 min-w-48 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-300" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Search by name or email…"
            className="w-full pl-9 pr-3 py-2 glass-input rounded-lg text-sm focus:outline-none placeholder:text-slate-400"
          />
          {stage && <input type="hidden" name="stage" value={stage} />}
        </form>
        <form className="flex flex-wrap gap-2">
          {q && <input type="hidden" name="q" value={q} />}
          <button name="stage" value=""
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              !stage ? 'bg-blue-600 text-white' : 'glass border-white/40 text-slate-600 hover:border-blue-400 hover:text-blue-600'
            }`}>
            All
          </button>
          {FRONTSELLER_STAGES.map(s => (
            <button key={s.value} name="stage" value={stage === s.value ? '' : s.value}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                stage === s.value
                  ? 'bg-blue-600 text-white'
                  : 'glass border-white/40 text-slate-600 hover:border-blue-400 hover:text-blue-600'
              }`}>
              {s.label}
            </button>
          ))}
        </form>
      </div>

      {/* Table */}
      <div className="glass rounded-2xl overflow-hidden">
        {filtered.length > 0 ? (
          <>
            <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead className="bg-white/30 border-b border-white/40">
                <tr>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden md:table-cell w-16">Date</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Name</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden sm:table-cell">Contact</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden lg:table-cell">Budget</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden md:table-cell">Remaining</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Stage</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden sm:table-cell">Source</th>
                  {isAdmin && (
                    <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden lg:table-cell">Rep</th>
                  )}
                  <th className="px-5 py-3.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/30">
                {clients.map(client => {
                  const budget    = client.budget != null ? Number(client.budget) : null
                  const paid      = client.paid_amount != null ? Number(client.paid_amount) : null
                  const remaining = budget != null && paid != null ? budget - paid : null

                  return (
                    <tr key={client.id} className="hover:bg-white/40 transition-colors group">
                      <td className="px-5 py-4 text-xs font-bold text-slate-400 hidden md:table-cell w-16 tabular-nums">
                        {new Date(client.created_at).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit' })}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900 leading-tight">{client.name}</p>
                        <p className="text-xs text-slate-400 mt-0.5 sm:hidden">{client.email}</p>
                      </td>
                      <td className="px-5 py-4 hidden sm:table-cell">
                        <p className="text-slate-700 font-medium">{client.email}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{client.phone}</p>
                      </td>
                      <td className="px-5 py-4 hidden lg:table-cell">
                        {budget != null
                          ? <span className="font-semibold text-slate-800">${Math.round(budget).toLocaleString('en-US')}</span>
                          : <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-600 border border-amber-200 whitespace-nowrap">Not set</span>
                        }
                      </td>
                      <td className="px-5 py-4 hidden md:table-cell">
                        {budget == null ? (
                          <span className="text-slate-300 text-xs">—</span>
                        ) : client.payment_status === 'full' ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-emerald-100 text-emerald-700">
                            Paid
                          </span>
                        ) : remaining != null && remaining > 0 ? (
                          <span className="text-sm font-bold text-amber-600 tabular-nums">
                            ${Math.round(remaining).toLocaleString('en-US')}
                          </span>
                        ) : remaining != null && remaining <= 0 ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-emerald-100 text-emerald-700">
                            Cleared
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <StageBadge stage={client.stage} stages={isAdmin ? ALL_STAGES : FRONTSELLER_STAGES} />
                      </td>
                      <td className="px-5 py-4 hidden sm:table-cell">
                        {(() => {
                          const src = LEAD_SOURCES.find(s => s.value === client.lead_source)
                          return src
                            ? <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${src.color}`}>{src.label}</span>
                            : <span className="text-slate-300 text-xs">—</span>
                        })()}
                      </td>
                      {isAdmin && (
                        <td className="px-5 py-4 text-slate-500 text-xs font-medium hidden lg:table-cell">
                          {client.rep?.full_name || client.rep?.email || '—'}
                        </td>
                      )}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/clients/${client.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-600 border border-blue-100 hover:bg-blue-50 transition-all"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </Link>
                          <Link
                            href={`/clients/${client.id}/edit`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-all"
                          >
                            <Pencil className="w-3.5 h-3.5" />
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

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3.5 border-t border-white/30 bg-white/10">
                <p className="text-xs text-slate-400 font-medium">
                  Showing <span className="text-slate-600 font-semibold">{(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)}</span> of <span className="text-slate-600 font-semibold">{filtered.length}</span>
                </p>
                <div className="flex items-center gap-1.5">
                  {safePage > 1 ? (
                    <Link
                      href={buildUrl({ q, stage, page: safePage - 1 })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-blue-100 text-blue-600 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Prev
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-100 text-slate-300 cursor-not-allowed">
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Prev
                    </span>
                  )}
                  <span className="px-3 py-1.5 text-xs font-bold text-blue-900 bg-white/30 rounded-lg border border-white/40">
                    {safePage} / {totalPages}
                  </span>
                  {safePage < totalPages ? (
                    <Link
                      href={buildUrl({ q, stage, page: safePage + 1 })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-blue-100 text-blue-600 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all"
                    >
                      Next
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-100 text-slate-300 cursor-not-allowed">
                      Next
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-20">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center mx-auto mb-4">
              <Users className="w-6 h-6 text-blue-300" />
            </div>
            <p className="text-base font-bold text-blue-900">
              {q || stage ? 'No matches found' : 'No clients yet'}
            </p>
            <p className="text-sm mt-1 text-slate-400">
              {q || stage ? 'Try adjusting your search or filter.' : 'Add your first client to get started.'}
            </p>
            {!q && !stage && (
              <Link href="/clients/new" className="inline-flex items-center gap-2 mt-5 bg-blue-600 text-white rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all">
                <Plus className="w-4 h-4" />
                Add Client
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
