import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { StageBadge } from '@/components/clients/StageBadge'
import { ArrowLeft, Pencil, Phone, Mail, DollarSign, CheckCircle, CreditCard, AlertCircle, ThumbsUp, Minus, ThumbsDown, FileText, Clock } from 'lucide-react'
import { FRONTSELLER_STAGES, ALL_STAGES } from '@/lib/types'

export default async function ClientDetailPage({ params }: PageProps<'/clients/[id]'>) {
  const { id } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: client } = await supabase
    .from('clients')
    .select('*, rep:profiles!rep_id(full_name, email, role)')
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
        <div className="bg-white rounded-xl border border-blue-100 p-4 shadow-sm">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Mail className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs font-semibold text-blue-400 uppercase tracking-wide">Email</span>
          </div>
          <p className="text-sm font-semibold text-slate-800 truncate">{client.email}</p>
        </div>

        {/* Phone */}
        <div className="bg-white rounded-xl border border-blue-100 p-4 shadow-sm">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Phone className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs font-semibold text-blue-400 uppercase tracking-wide">Phone</span>
          </div>
          <p className="text-sm font-semibold text-slate-800 truncate">{client.phone}</p>
        </div>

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
          <div className="bg-white rounded-xl border border-blue-100 p-4 shadow-sm">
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
          <div className="bg-white rounded-xl border border-blue-100 p-4 shadow-sm">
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
      </div>

      {/* Service notes */}
      {client.service_notes && (
        <div className="bg-white border border-blue-100 rounded-xl p-4 mb-4 shadow-sm">
          <div className="flex items-center gap-1.5 mb-2">
            <FileText className="w-3.5 h-3.5 text-blue-400" />
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Services</p>
          </div>
          <p className="text-sm text-slate-700 whitespace-pre-line">{client.service_notes}</p>
        </div>
      )}

      {/* Notes */}
      {client.notes && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-1">Notes</p>
          <p className="text-sm text-slate-700 whitespace-pre-line">{client.notes}</p>
        </div>
      )}
    </div>
  )
}
