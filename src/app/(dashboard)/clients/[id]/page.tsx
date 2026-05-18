import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { StageBadge } from '@/components/clients/StageBadge'
import { ArrowLeft, Pencil, Phone, Mail, DollarSign, CheckCircle, CreditCard, AlertCircle, ThumbsUp, Minus, ThumbsDown, FileText, Clock, RotateCcw, ShieldAlert, ArrowUpCircle, UserCheck, User, MessageSquare, CalendarClock } from 'lucide-react'
import { FRONTSELLER_STAGES, ALL_STAGES, type NoteEntry } from '@/lib/types'

export default async function ClientDetailPage({ params }: PageProps<'/clients/[id]'>) {
  const { id } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: client } = await supabase
    .from('clients')
    .select('*, rep:profiles!rep_id(full_name, email), upseller:profiles!upseller_id(full_name, email)')
    .eq('id', id)
    .single()

  if (!client) notFound()

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const isAdmin = profile?.role === 'admin'
  const isUpseller = profile?.role === 'upseller'
  const canEdit = client.rep_id === user.id || isAdmin || (isUpseller && client.upseller_id === user.id)

  const stageLookup = isAdmin ? ALL_STAGES : FRONTSELLER_STAGES

  // Payment display helpers
  const total = client.budget != null ? Number(client.budget) : null
  const paid = client.paid_amount != null ? Number(client.paid_amount) : null
  const remaining = total != null && paid != null ? total - paid : null
  const isPartial = client.payment_status === 'partial'
  const isFull = client.payment_status === 'full'

  const refunded      = client.refund_amount   != null ? Math.round(Number(client.refund_amount))   : 0
  const chargebacked  = client.chargeback_amount != null ? Math.round(Number(client.chargeback_amount)) : 0
  const hasDeductions = refunded > 0 || chargebacked > 0
  const grossReceived = isFull
    ? (total ?? 0)
    : isPartial
      ? (paid ?? 0)
      : 0
  const netReceived = Math.max(0, grossReceived - refunded - chargebacked)

  const upsellItems = Array.isArray(client.upsell_service_items)
    ? (client.upsell_service_items as { service: string; amount: number }[])
    : []
  const upsellAmount   = Math.round(upsellItems.reduce((s, i) => s + (Number(i.amount) || 0), 0))
  const isUpsellDone   = client.stage === 'upsell_won'
  const combinedTotal  = (total ?? 0) + upsellAmount

  const QUALITY_ICON = {
    good:    { Icon: ThumbsUp,   color: 'text-emerald-500', bg: 'bg-emerald-50', label: 'Good' },
    average: { Icon: Minus,      color: 'text-amber-500',   bg: 'bg-amber-50',   label: 'Average' },
    bad:     { Icon: ThumbsDown, color: 'text-red-500',     bg: 'bg-red-50',     label: 'Bad' },
  } as const

  return (
    <div className="p-6 max-w-4xl mx-auto">

      {/* Back + header */}
      <div className="mb-6">
        <Link
          href="/clients"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-500 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-100 hover:border-blue-200 px-3 py-1.5 rounded-xl transition-all mb-5"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Clients
        </Link>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-extrabold text-blue-900 tracking-tight">{client.name}</h1>
            {client.lead_quality && (() => {
              const q = QUALITY_ICON[client.lead_quality as keyof typeof QUALITY_ICON]
              return (
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${q.bg} ${q.color}`}>
                  <q.Icon className="w-3.5 h-3.5" />
                  {q.label}
                </span>
              )
            })()}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <StageBadge stage={client.stage} stages={stageLookup} />
            {canEdit && (
              <Link
                href={`/clients/${id}/edit`}
                className="inline-flex items-center gap-1.5 bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-semibold shadow-sm shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">

        {/* Email */}
        <div className="glass rounded-xl p-4">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Mail className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs font-semibold text-blue-400 uppercase tracking-wide">Email</span>
          </div>
          <a href={`mailto:${client.email}`} className="text-sm font-semibold text-blue-600 hover:text-blue-800 hover:underline truncate block transition-colors">
            {client.email}
          </a>
        </div>

        {/* Phone */}
        <div className="glass rounded-xl p-4">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Phone className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs font-semibold text-blue-400 uppercase tracking-wide">Phone</span>
          </div>
          <a href={`tel:${client.phone}`} className="text-sm font-semibold text-blue-600 hover:text-blue-800 hover:underline truncate block transition-colors">
            {client.phone}
          </a>
        </div>

        {/* Front Seller */}
        <div className="glass rounded-xl p-4">
          <div className="flex items-center gap-1.5 mb-1.5">
            <UserCheck className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs font-semibold text-blue-400 uppercase tracking-wide">Front Seller</span>
          </div>
          <p className="text-sm font-semibold text-slate-800 truncate">
            {(client.rep as { full_name?: string } | null)?.full_name || '—'}
          </p>
        </div>

        {/* Upseller */}
        {client.upseller_id && (
          <div className="glass rounded-xl p-4">
            <div className="flex items-center gap-1.5 mb-1.5">
              <User className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-xs font-semibold text-emerald-500 uppercase tracking-wide">Up Seller</span>
            </div>
            <p className="text-sm font-semibold text-slate-800 truncate">
              {(client.upseller as { full_name?: string } | null)?.full_name || '—'}
            </p>
          </div>
        )}

        {/* Budget / payment cards */}
        {isFull && total != null && (
          <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-4 shadow-sm">
            <div className="flex items-center gap-1.5 mb-1.5">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wide">Fully Paid</span>
            </div>
            <p className="text-sm font-semibold text-emerald-800">${total.toLocaleString()}</p>
          </div>
        )}

        {isPartial && total != null && (
          <div className="glass rounded-xl p-4">
            <div className="flex items-center gap-1.5 mb-1.5">
              <DollarSign className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-xs font-semibold text-blue-400 uppercase tracking-wide">Total</span>
            </div>
            <p className="text-sm font-semibold text-slate-800">${total.toLocaleString()}</p>
          </div>
        )}

        {isPartial && paid != null && (
          <div className="bg-blue-50 rounded-xl border border-blue-200 p-4 shadow-sm">
            <div className="flex items-center gap-1.5 mb-1.5">
              <CreditCard className="w-3.5 h-3.5 text-blue-500" />
              <span className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Paid</span>
            </div>
            <p className="text-sm font-semibold text-blue-800">${paid.toLocaleString()}</p>
          </div>
        )}

        {isPartial && remaining != null && (
          <div className={`rounded-xl border p-4 shadow-sm ${remaining > 0 ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
            <div className="flex items-center gap-1.5 mb-1.5">
              <AlertCircle className={`w-3.5 h-3.5 ${remaining > 0 ? 'text-amber-500' : 'text-emerald-500'}`} />
              <span className={`text-xs font-semibold uppercase tracking-wide ${remaining > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                {remaining > 0 ? 'Remaining' : 'Cleared'}
              </span>
            </div>
            <p className={`text-sm font-semibold ${remaining > 0 ? 'text-amber-800' : 'text-emerald-800'}`}>
              ${Math.abs(remaining).toLocaleString()}
            </p>
          </div>
        )}

        {/* Fallback budget card when no payment status set */}
        {!isFull && !isPartial && total != null && (
          <div className="glass rounded-xl p-4">
            <div className="flex items-center gap-1.5 mb-1.5">
              <DollarSign className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-xs font-semibold text-blue-400 uppercase tracking-wide">Budget</span>
            </div>
            <p className="text-sm font-semibold text-slate-800">${total.toLocaleString('en-US')}</p>
          </div>
        )}

        {/* No budget set yet */}
        {total == null && (
          <div className="bg-amber-50 rounded-xl border border-amber-200 border-dashed p-4 shadow-sm">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-xs font-semibold text-amber-600 uppercase tracking-wide">Budget</span>
            </div>
            <p className="text-sm font-bold text-amber-700">Pending</p>
            <p className="text-xs text-amber-400 mt-0.5">Not confirmed yet</p>
          </div>
        )}

        {/* Upsell amount */}
        {upsellAmount > 0 && (
          <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-4 shadow-sm">
            <div className="flex items-center gap-1.5 mb-1.5">
              <ArrowUpCircle className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wide">Upsell</span>
            </div>
            <p className="text-sm font-semibold text-emerald-800">${upsellAmount.toLocaleString('en-US')}</p>
          </div>
        )}

        {/* Combined total whenever upsell services exist */}
        {upsellAmount > 0 && combinedTotal > 0 && (
          <div className="bg-blue-600 rounded-xl p-4 shadow-sm col-span-2 sm:col-span-1">
            <div className="flex items-center gap-1.5 mb-1.5">
              <DollarSign className="w-3.5 h-3.5 text-blue-200" />
              <span className="text-xs font-semibold text-blue-200 uppercase tracking-wide">Total</span>
            </div>
            <p className="text-sm font-bold text-white">${combinedTotal.toLocaleString('en-US')}</p>
            <p className="text-xs text-blue-300 mt-0.5">Deal + Upsell</p>
          </div>
        )}
      </div>

      {/* Refund / Chargeback deductions */}
      {hasDeductions && (
        <div className="glass rounded-xl p-4 mb-4 border border-red-100/60">
          <p className="text-xs font-bold text-red-500 uppercase tracking-widest mb-3">Deductions</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {refunded > 0 && (
              <div className="bg-red-50 rounded-xl border border-red-200 p-4">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <RotateCcw className="w-3.5 h-3.5 text-red-500" />
                  <span className="text-xs font-semibold text-red-600 uppercase tracking-wide">Refunded</span>
                </div>
                <p className="text-sm font-bold text-red-800">-${refunded.toLocaleString('en-US')}</p>
              </div>
            )}
            {chargebacked > 0 && (
              <div className="bg-orange-50 rounded-xl border border-orange-200 p-4">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-orange-500" />
                  <span className="text-xs font-semibold text-orange-600 uppercase tracking-wide">Chargeback</span>
                </div>
                <p className="text-sm font-bold text-orange-800">-${chargebacked.toLocaleString('en-US')}</p>
              </div>
            )}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-1.5 mb-1.5">
                <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Net Received</span>
              </div>
              <p className="text-sm font-bold text-slate-800">${netReceived.toLocaleString('en-US')}</p>
            </div>
          </div>
        </div>
      )}

      {/* Upsell services breakdown */}
      {upsellItems.length > 0 && (
        <div className="glass rounded-xl p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5">
              <ArrowUpCircle className="w-3.5 h-3.5 text-emerald-500" />
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide">Upsell Services</p>
            </div>
            {client.upsell_payment_status === 'paid' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                <CheckCircle className="w-3 h-3" />
                Paid
              </span>
            )}
            {client.upsell_payment_status === 'pending' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">
                <Clock className="w-3 h-3" />
                Pending Payment
              </span>
            )}
            {!client.upsell_payment_status && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500">
                No payment status
              </span>
            )}
          </div>
          <div className="space-y-0 divide-y divide-white/40">
            {upsellItems.map((item, i) => (
              <div key={i} className="flex items-start justify-between gap-4 py-2.5">
                <p className="text-sm text-slate-700 flex-1">{item.service}</p>
                <p className="text-sm font-semibold text-emerald-700 tabular-nums shrink-0">
                  ${Math.round(Number(item.amount)).toLocaleString('en-US')}
                </p>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between pt-2.5 border-t border-emerald-100 mt-1">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wide">Total</span>
            <span className="text-sm font-bold text-emerald-800 tabular-nums">${upsellAmount.toLocaleString('en-US')}</span>
          </div>
        </div>
      )}

      {/* Service notes */}
      {client.service_notes && (
        <div className="glass rounded-xl p-4 mb-4">
          <div className="flex items-center gap-1.5 mb-2">
            <FileText className="w-3.5 h-3.5 text-blue-400" />
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Services</p>
          </div>
          <p className="text-sm text-slate-700 whitespace-pre-line">{client.service_notes}</p>
        </div>
      )}

      {/* Notes */}
      {client.notes && (
        <div className="glass rounded-xl p-4 mb-4">
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-1">Notes</p>
          <p className="text-sm text-slate-700 whitespace-pre-line">{client.notes}</p>
        </div>
      )}

      {/* Follow-up date */}
      {client.followup_date && client.stage === 'followup_later' && (
        <div className="glass rounded-xl p-4 mb-4 border border-orange-100/60">
          <div className="flex items-center gap-1.5 mb-1">
            <CalendarClock className="w-3.5 h-3.5 text-orange-500" />
            <p className="text-xs font-semibold text-orange-600 uppercase tracking-wide">Follow-up Scheduled</p>
          </div>
          <p className="text-sm font-semibold text-slate-800">
            {new Date(client.followup_date + 'T00:00:00').toLocaleDateString('en-US', {
              weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
            })}
          </p>
        </div>
      )}

      {/* Handoff note */}
      {client.handoff_note && (
        <div className="glass rounded-xl p-4 mb-4 border border-blue-100/60">
          <div className="flex items-center gap-1.5 mb-2">
            <FileText className="w-3.5 h-3.5 text-blue-500" />
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Handoff Note</p>
          </div>
          <p className="text-sm text-slate-700 whitespace-pre-line">{client.handoff_note}</p>
        </div>
      )}

      {/* Activity log */}
      {Array.isArray(client.notes_log) && (client.notes_log as NoteEntry[]).length > 0 && (
        <div className="glass rounded-xl p-4 mb-4">
          <div className="flex items-center gap-1.5 mb-3">
            <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
            <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Activity Log</p>
          </div>
          <div className="space-y-3">
            {[...(client.notes_log as NoteEntry[])].reverse().map((entry, i) => (
              <div key={i} className="flex gap-3">
                <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-xs font-bold text-blue-600">
                    {entry.author.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-slate-700">{entry.author}</span>
                    <span className="text-xs text-slate-400">
                      {new Date(entry.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      {' · '}
                      {new Date(entry.created_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-0.5 whitespace-pre-line">{entry.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
