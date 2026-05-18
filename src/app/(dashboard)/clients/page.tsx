import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { StageBadge } from '@/components/clients/StageBadge'
import { MonthlyChart } from '@/components/clients/MonthlyChart'
import type { MonthData } from '@/components/clients/MonthlyChart'
import { MonthSelector } from '@/components/clients/MonthSelector'
import { Plus, Search, Users, TrendingUp, CheckCircle, CreditCard, ChevronLeft, ChevronRight, Eye, BarChart2, RotateCcw, ShieldAlert, Pencil, ArrowUpCircle, CalendarClock, AlertTriangle } from 'lucide-react'
import type { Client } from '@/lib/types'
import { FRONTSELLER_STAGES, ALL_STAGES, LEAD_SOURCES } from '@/lib/types'

function getUpsellAmount(client: Client): number {
  if (!Array.isArray(client.upsell_service_items) || client.upsell_service_items.length === 0) return 0
  return Math.round(client.upsell_service_items.reduce((s, i) => s + (Number(i.amount) || 0), 0))
}

const PAGE_SIZE = 10

function buildUrl(params: { q?: string; stage?: string; page?: number; month?: string }) {
  const p = new URLSearchParams()
  if (params.q)                         p.set('q', params.q)
  if (params.stage)                     p.set('stage', params.stage)
  if (params.page && params.page > 1)   p.set('page', String(params.page))
  if (params.month)                     p.set('month', params.month)
  const s = p.toString()
  return `/clients${s ? `?${s}` : ''}`
}

// Returns true if ISO dateStr falls on days [start, end] within monthKey ("YYYY-MM")
function inWeek(dateStr: string, monthKey: string, start: number, end: number) {
  if (!dateStr.startsWith(monthKey + '-')) return false
  const day = parseInt(dateStr.slice(8, 10), 10)
  return day >= start && day <= end
}

export default async function ClientsPage({
  searchParams,
}: PageProps<'/clients'>) {
  const { q, stage, page: pageParam, month: monthParam } =
    await searchParams as { q?: string; stage?: string; page?: string; month?: string }
  const page = Math.max(1, parseInt(pageParam ?? '1') || 1)

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles').select('role').eq('id', user.id).single()

  if (profile?.role === 'upseller') redirect('/upsell/dashboard')

  const isAdmin = profile?.role === 'admin'

  let query = supabase
    .from('clients')
    .select('*, rep:profiles!rep_id(full_name, email)')
    .order('created_at', { ascending: false })

  if (!isAdmin) query = query.eq('rep_id', user.id)

  const { data: raw } = await query
  const allClients = (raw ?? []) as (Client & { rep: { full_name: string; email: string } })[]

  // --- Month scoping ---
  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const monthKey = monthParam || currentMonth
  const [selYear, selMonth] = monthKey.split('-').map(Number)
  const selectedMonthLabel = new Date(selYear, selMonth - 1, 1)
    .toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  // Stats — scoped to selected month
  const ACTIVE_STAGES = new Set(['no_contact', 'followup', 'followup_later'])
  const WON_STAGES    = isAdmin
    ? new Set(['ready_for_upsell', 'upsell_won', 'won'])
    : new Set(['ready_for_upsell'])

  // New leads added this month
  const monthLeads = allClients.filter(c => c.created_at.startsWith(monthKey))
  // Clients with any update activity this month (stage change, payment, etc.)
  const monthUpdated = allClients.filter(c => c.updated_at.startsWith(monthKey))

  const totalLeads  = monthLeads.length
  const activeDeals = monthLeads.filter(c => ACTIVE_STAGES.has(c.stage)).length
  const wonCount    = monthUpdated.filter(c => WON_STAGES.has(c.stage)).length
  const totalPaid = Math.round(
    monthUpdated.reduce((s, c) => {
      if (c.payment_status === 'full')    return s + (Number(c.budget) || 0)
      if (c.payment_status === 'partial') return s + (Number(c.paid_amount) || 0)
      return s
    }, 0)
  )

  const upsellRevenue = Math.round(
    monthUpdated
      .filter(c => c.stage !== 'upsell_lost' && c.stage !== 'lost')
      .reduce((s, c) => s + getUpsellAmount(c), 0)
  )

  const totalRefunded    = Math.round(allClients.reduce((s, c) => s + (Number(c.refund_amount)     || 0), 0))
  const totalChargeback  = Math.round(allClients.reduce((s, c) => s + (Number(c.chargeback_amount) || 0), 0))

  const stats = [
    { label: 'New Leads',    value: totalLeads,  icon: Users,      iconColor: 'text-blue-600',    bg: 'bg-blue-50' },
    { label: 'Active Deals', value: activeDeals, icon: TrendingUp, iconColor: 'text-sky-600',     bg: 'bg-sky-50' },
    { label: 'Leads Won',    value: wonCount,    icon: CheckCircle, iconColor: 'text-emerald-600', bg: 'bg-emerald-50' },
    {
      label: 'Net Earnings',
      value: (() => {
        const net = totalPaid - totalRefunded - totalChargeback
        return net > 0 ? `$${net.toLocaleString()}` : net < 0 ? `-$${Math.abs(net).toLocaleString()}` : '—'
      })(),
      icon: CreditCard,
      iconColor: 'text-blue-700',
      bg: 'bg-blue-50',
    },
    {
      label: 'Upsell Revenue',
      value: upsellRevenue > 0 ? `$${upsellRevenue.toLocaleString('en-US')}` : '—',
      icon: ArrowUpCircle,
      iconColor: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Refunded',
      value: totalRefunded > 0 ? `-$${totalRefunded.toLocaleString()}` : '—',
      icon: RotateCcw,
      iconColor: 'text-red-500',
      bg: 'bg-red-50',
      negative: true,
    },
    {
      label: 'Chargeback',
      value: totalChargeback > 0 ? `-$${totalChargeback.toLocaleString()}` : '—',
      icon: ShieldAlert,
      iconColor: 'text-orange-500',
      bg: 'bg-orange-50',
      negative: true,
    },
  ]

  // Weekly chart — 4 weeks within the selected month
  const daysInMonth = new Date(selYear, selMonth, 0).getDate()
  const weekRanges = [
    { label: 'Wk 1', start: 1,  end: 7 },
    { label: 'Wk 2', start: 8,  end: 14 },
    { label: 'Wk 3', start: 15, end: 21 },
    { label: 'Wk 4', start: 22, end: daysInMonth },
  ]
  const weeklyData: MonthData[] = weekRanges.map(({ label, start, end }) => {
    const leads = allClients.filter(c => inWeek(c.created_at, monthKey, start, end)).length
    const won   = allClients.filter(c =>
      WON_STAGES.has(c.stage) && inWeek(c.updated_at, monthKey, start, end)
    ).length
    const paid = Math.round(
      allClients
        .filter(c => inWeek(c.updated_at, monthKey, start, end))
        .reduce((s, c) => {
          if (c.payment_status === 'full')    return s + (Number(c.budget) || 0)
          if (c.payment_status === 'partial') return s + (Number(c.paid_amount) || 0)
          return s
        }, 0)
    )
    return { month: label, leads, won, paid }
  })

  // Table — show clients created in selected month, then apply search/stage
  let filtered = allClients.filter(c => c.created_at.startsWith(monthKey))
  if (q) {
    const s = q.toLowerCase()
    filtered = filtered.filter(c =>
      c.name.toLowerCase().includes(s) ||
      c.email.toLowerCase().includes(s) ||
      (c.company?.toLowerCase().includes(s) ?? false)
    )
  }
  if (stage) filtered = filtered.filter(c => c.stage === stage)

  // Paginate
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage   = Math.min(page, totalPages)
  const clients    = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  // Overdue / due-today follow-ups (frontseller only, or admin viewing all)
  const today = new Date().toISOString().slice(0, 10)
  const overdueAll = allClients.filter(c =>
    c.stage === 'followup_later' &&
    c.followup_date &&
    c.followup_date <= today
  )
  const dueTodayClients  = overdueAll.filter(c => c.followup_date === today)
  const overdueClients   = overdueAll.filter(c => (c.followup_date ?? '') < today)

  return (
    <div className="p-6 max-w-7xl mx-auto">

      {/* Overdue follow-up alert */}
      {overdueAll.length > 0 && (
        <div className="mb-5 glass rounded-2xl overflow-hidden border border-orange-200/60">
          <div className="px-5 py-3.5 bg-orange-50/80 border-b border-orange-100 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-orange-500 shrink-0" />
            <p className="text-sm font-bold text-orange-700">
              {overdueClients.length > 0 ? `${overdueClients.length} Overdue` : ''}
              {overdueClients.length > 0 && dueTodayClients.length > 0 ? ' · ' : ''}
              {dueTodayClients.length > 0 ? `${dueTodayClients.length} Due Today` : ''}
            </p>
          </div>
          <div className="divide-y divide-white/30">
            {overdueAll.slice(0, 5).map(c => {
              const isOverdue = (c.followup_date ?? '') < today
              return (
                <div key={c.id} className="flex items-center justify-between px-5 py-3 hover:bg-white/40 transition-colors">
                  <div className="flex items-center gap-3">
                    <CalendarClock className={`w-4 h-4 shrink-0 ${isOverdue ? 'text-red-400' : 'text-orange-400'}`} />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{c.name}</p>
                      <p className={`text-xs font-medium mt-0.5 ${isOverdue ? 'text-red-500' : 'text-orange-500'}`}>
                        {isOverdue
                          ? `Overdue since ${new Date(c.followup_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                          : 'Due today'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Link href={`/clients/${c.id}`} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-blue-600 border border-blue-100 hover:bg-blue-50 transition-all">
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </Link>
                    <Link href={`/clients/${c.id}/edit`} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-all">
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-extrabold text-blue-900 tracking-tight">
            {isAdmin ? 'All Clients' : 'My Leads'}
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {selectedMonthLabel} · {totalLeads} new {totalLeads === 1 ? 'lead' : 'leads'}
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
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {stats.map(({ label, value, icon: Icon, iconColor, bg, negative }) => (
          <div key={label} className="glass rounded-2xl px-5 py-4 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
              <Icon className={`w-5 h-5 ${iconColor}`} />
            </div>
            <div>
              <p className={`text-xl font-extrabold leading-tight ${negative ? 'text-red-600' : 'text-blue-900'}`}>{value}</p>
              <p className="text-xs text-slate-400 font-medium mt-0.5">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Monthly Chart */}
      <div className="glass rounded-2xl mb-6 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
              <BarChart2 className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-bold text-blue-900">Weekly Breakdown</p>
              <p className="text-xs text-slate-400">{selectedMonthLabel} · leads, wins &amp; payments by week</p>
            </div>
          </div>
          <MonthSelector
            selectedMonth={monthKey}
            currentMonth={currentMonth}
            label={selectedMonthLabel}
            q={q}
            stage={stage}
          />
        </div>
        <div className="px-4 py-4">
          <MonthlyChart data={weeklyData} />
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
          {monthKey !== currentMonth && <input type="hidden" name="month" value={monthKey} />}
        </form>
        <form className="flex flex-wrap gap-2">
          {q && <input type="hidden" name="q" value={q} />}
          {monthKey !== currentMonth && <input type="hidden" name="month" value={monthKey} />}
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
            <table className="w-full text-sm min-w-[800px]">
              <thead className="bg-white/30 border-b border-white/40">
                <tr>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden md:table-cell w-16">Date</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Name</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden sm:table-cell">Contact</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden lg:table-cell">Budget</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden md:table-cell">Remaining</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden lg:table-cell">Upsell</th>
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
                      <td className="px-5 py-4 hidden lg:table-cell">
                        {(() => {
                          const amt = getUpsellAmount(client)
                          const inUpsellPipeline = ['upsell_in_progress', 'upsell_won', 'upsell_lost', 'ready_for_upsell'].includes(client.stage)
                          if (amt > 0) return (
                            <div>
                              <span className="font-semibold text-emerald-700 tabular-nums">${amt.toLocaleString('en-US')}</span>
                              {(client as Client & { upsell_payment_status?: string }).upsell_payment_status === 'paid' && (
                                <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-700">Paid</span>
                              )}
                            </div>
                          )
                          if (inUpsellPipeline) return <span className="text-xs text-blue-400 font-medium">In pipeline</span>
                          return <span className="text-slate-300 text-xs">—</span>
                        })()}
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
                      href={buildUrl({ q, stage, page: safePage - 1, month: monthKey !== currentMonth ? monthKey : undefined })}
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
                      href={buildUrl({ q, stage, page: safePage + 1, month: monthKey !== currentMonth ? monthKey : undefined })}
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
              {q || stage ? 'No matches found' : `No clients added in ${selectedMonthLabel}`}
            </p>
            <p className="text-sm mt-1 text-slate-400">
              {q || stage ? 'Try adjusting your search or filter.' : 'Switch months above or add a new client.'}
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
