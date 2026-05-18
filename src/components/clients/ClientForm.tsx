'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { stagesForRole, LEAD_SOURCES, type Client, type DeductionAgent, type LeadQuality, type LeadSource, type NoteEntry, type PaymentStatus, type PipelineStage, type UpsellPaymentStatus, type UserRole } from '@/lib/types'
import { useToast } from '@/components/ui/ToastProvider'
import { ThumbsUp, Minus, ThumbsDown, CheckCircle, CreditCard, AlertCircle, DollarSign, Loader2, UserPlus, Plus, X, CalendarClock, MessageSquarePlus, FileText } from 'lucide-react'

interface ClientFormProps {
  repId: string
  authorName: string
  userRole: UserRole
  initial?: Partial<Client>
  mode: 'create' | 'edit'
}

const UPSELL_EDIT_STAGES: { value: PipelineStage; label: string }[] = [
  { value: 'upsell_in_progress', label: 'In Progress' },
  { value: 'upsell_won', label: 'Project Done' },
]

const QUALITY_OPTIONS: { value: LeadQuality; label: string; Icon: typeof ThumbsUp; active: string; iconActive: string }[] = [
  { value: 'good',    label: 'Good',    Icon: ThumbsUp,   active: 'bg-emerald-50 border-emerald-400 text-emerald-700', iconActive: 'text-emerald-500' },
  { value: 'average', label: 'Average', Icon: Minus,      active: 'bg-amber-50 border-amber-400 text-amber-700',       iconActive: 'text-amber-500' },
  { value: 'bad',     label: 'Bad',     Icon: ThumbsDown, active: 'bg-red-50 border-red-400 text-red-700',             iconActive: 'text-red-500' },
]

export default function ClientForm({ repId, authorName, userRole, initial = {}, mode }: ClientFormProps) {
  const router = useRouter()
  const { showToast } = useToast()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const stages = stagesForRole(userRole)

  const [form, setForm] = useState({
    name:              initial.name ?? '',
    phone:             initial.phone ?? '',
    email:             initial.email ?? '',
    budget:            initial.budget != null ? String(Math.round(Number(initial.budget))) : '',
    paid_amount:       initial.paid_amount != null ? String(Math.round(Number(initial.paid_amount))) : '',
    new_payment:       '',
    refund_amount:     initial.refund_amount != null ? String(Math.round(Number(initial.refund_amount))) : '',
    chargeback_amount: initial.chargeback_amount != null ? String(Math.round(Number(initial.chargeback_amount))) : '',
    refund_agent:      (initial.refund_agent     ?? null) as DeductionAgent | null,
    chargeback_agent:  (initial.chargeback_agent ?? null) as DeductionAgent | null,
    stage:             initial.stage ?? stages[0].value,
    notes:             initial.notes ?? '',
    service_notes:     initial.service_notes ?? '',
    payment_status:    (initial.payment_status ?? 'full') as PaymentStatus,
    lead_quality:      (initial.lead_quality ?? null) as LeadQuality | null,
    lead_source:       (initial.lead_source ?? '') as LeadSource | '',
    upsell_payment_status: (initial.upsell_payment_status ?? null) as UpsellPaymentStatus | null,
    followup_date:     initial.followup_date ?? '',
    handoff_note:      initial.handoff_note ?? '',
    quick_note:        '',
    upsell_service_items: Array.isArray(initial.upsell_service_items)
      ? (initial.upsell_service_items as { service: string; amount: number }[]).map(i => ({
          service: i.service ?? '',
          amount:  i.amount  != null ? String(Math.round(Number(i.amount))) : '',
        }))
      : [] as { service: string; amount: string }[],
  })

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  function buildNotesLogEntry(): NoteEntry[] | null {
    const existingLog = Array.isArray(initial.notes_log) ? (initial.notes_log as NoteEntry[]) : []
    if (form.quick_note.trim()) {
      return [...existingLog, { text: form.quick_note.trim(), author: authorName, created_at: new Date().toISOString() }]
    }
    return existingLog.length > 0 ? existingLog : null
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    startTransition(async () => {
      const supabase = createClient()

      if (userRole === 'upseller' && mode === 'edit') {
        const items = form.upsell_service_items
          .filter(i => i.service.trim())
          .map(i => ({ service: i.service.trim(), amount: Math.round(Number(i.amount) || 0) }))
        const payload = {
          stage:                  form.stage,
          notes:                  form.notes || null,
          upsell_service_items:   items.length > 0 ? items : null,
          upsell_payment_status:  form.upsell_payment_status || null,
          notes_log:              buildNotesLogEntry(),
        }
        const { error } = await supabase.from('clients').update(payload).eq('id', initial.id!)
        if (error) { setError(error.message); return }
        showToast('Changes saved', form.name)
        router.back()
        router.refresh()
        return
      }

      if (mode === 'create') {
        // Duplicate check
        const [{ data: emailDupe }, { data: phoneDupe }] = await Promise.all([
          supabase.from('clients').select('id, name').eq('email', form.email).limit(1),
          supabase.from('clients').select('id, name').eq('phone', form.phone).limit(1),
        ])
        const dupe = emailDupe?.[0] || phoneDupe?.[0]
        if (dupe) {
          setError(`Duplicate: "${(dupe as { name: string }).name}" already has this email or phone. Edit that client instead.`)
          return
        }

        const budget   = form.budget    ? Math.round(Number(form.budget))    : null
        const paidRaw  = form.payment_status === 'partial' && form.paid_amount ? Math.round(Number(form.paid_amount)) : null
        const autoFull = budget != null && paidRaw != null && paidRaw >= budget
        const payload = {
          name:           form.name,
          phone:          form.phone,
          email:          form.email,
          budget,
          paid_amount:    paidRaw,
          stage:          form.stage,
          notes:          form.notes || null,
          service_notes:  form.service_notes || null,
          payment_status: autoFull ? 'full' : (form.payment_status || null),
          lead_quality:   form.lead_quality,
          lead_source:    form.lead_source || null,
          followup_date:  form.stage === 'followup_later' ? (form.followup_date || null) : null,
          handoff_note:   form.stage === 'ready_for_upsell' ? (form.handoff_note || null) : null,
        }
        const { error } = await supabase.from('clients').insert({ ...payload, rep_id: repId })
        if (error) { setError(error.message); return }
        showToast('Client Added!', `${form.name} added to your pipeline`)
        router.push('/clients')
        router.refresh()
      } else {
        const payload: Record<string, unknown> = {
          name:              form.name,
          phone:             form.phone,
          email:             form.email,
          stage:             form.stage,
          notes:             form.notes || null,
          service_notes:     form.service_notes || null,
          lead_quality:      form.lead_quality,
          followup_date:     form.stage === 'followup_later' ? (form.followup_date || null) : null,
          handoff_note:      form.stage === 'ready_for_upsell' ? (form.handoff_note || null) : (initial.handoff_note ?? null),
          notes_log:         buildNotesLogEntry(),
        }
        if (userRole === 'admin') {
          const newRefund     = form.refund_amount     ? Math.round(Number(form.refund_amount))     : 0
          const newChargeback = form.chargeback_amount ? Math.round(Number(form.chargeback_amount)) : 0

          const upsellCapTotal = Array.isArray(initial.upsell_service_items)
            ? Math.round((initial.upsell_service_items as { service: string; amount: number }[]).reduce((s, i) => s + (Number(i.amount) || 0), 0))
            : 0
          const capBase = initial.payment_status === 'full'
            ? Math.round(Number(initial.budget) || 0)
            : initial.payment_status === 'partial'
              ? Math.round(Number(initial.paid_amount) || 0)
              : 0
          const grossCap = capBase + upsellCapTotal
          if (grossCap > 0 && newRefund + newChargeback > grossCap) {
            setError(`Total deductions ($${(newRefund + newChargeback).toLocaleString()}) cannot exceed gross received ($${grossCap.toLocaleString()}).`)
            return
          }
          if (newRefund > 0 && !form.refund_agent) {
            setError('Select which agent the refund should be deducted from.')
            return
          }
          if (newChargeback > 0 && !form.chargeback_agent) {
            setError('Select which agent the chargeback should be deducted from.')
            return
          }

          payload.refund_amount     = newRefund     || null
          payload.chargeback_amount = newChargeback || null
          payload.refund_agent      = newRefund     > 0 ? form.refund_agent     : null
          payload.chargeback_agent  = newChargeback > 0 ? form.chargeback_agent : null

          if (initial.payment_status === 'full' || initial.payment_status === 'partial') {
            const upsellTotal = Array.isArray(initial.upsell_service_items)
              ? Math.round((initial.upsell_service_items as { service: string; amount: number }[]).reduce((s, i) => s + (Number(i.amount) || 0), 0))
              : 0
            const basePaid = initial.payment_status === 'full'
              ? Math.round(Number(initial.budget)      || 0)
              : Math.round(Number(initial.paid_amount) || 0)
            const grossReceived = basePaid + upsellTotal
            const net = grossReceived - newRefund - newChargeback
            if (net <= 0) {
              payload.payment_status = null
              payload.paid_amount    = null
            }
          }
        }
        if (noBudget) {
          const budget   = form.budget ? Math.round(Number(form.budget)) : null
          const paidRaw  = form.payment_status === 'partial' && form.paid_amount ? Math.round(Number(form.paid_amount)) : null
          const autoFull = budget != null && paidRaw != null && paidRaw >= budget
          payload.budget         = budget
          payload.paid_amount    = paidRaw
          payload.payment_status = autoFull ? 'full' : (form.payment_status || null)
        } else if (form.payment_status === 'partial' && form.new_payment && Number(form.new_payment) > 0) {
          const existing = Math.round(Number(form.paid_amount) || 0)
          const added    = Math.round(Number(form.new_payment))
          const total    = Math.round(Number(form.budget) || 0)
          const newPaid  = existing + added
          payload.paid_amount = newPaid
          if (total > 0 && newPaid >= total) payload.payment_status = 'full'
        }
        if (form.lead_source) payload.lead_source = form.lead_source
        const { error } = await supabase.from('clients').update(payload).eq('id', initial.id!)
        if (error) { setError(error.message); return }
        showToast('Changes saved', form.name)
        router.back()
        router.refresh()
      }
    })
  }

  const noBudget = mode === 'edit' && (initial.budget == null || Number(initial.budget) === 0)
  const inputClass = 'w-full glass-input rounded-lg px-3.5 py-2.5 text-sm focus:outline-none placeholder:text-slate-400'
  const labelClass = 'block text-sm font-semibold text-blue-900 mb-1.5'

  // ---- UpSeller edit form ----
  if (userRole === 'upseller' && mode === 'edit') {
    const upsellStage = ['upsell_in_progress', 'upsell_won'].includes(form.stage)
      ? form.stage
      : 'upsell_in_progress'

    return (
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className={labelClass}>Project Status</label>
          <select className={inputClass} value={upsellStage} onChange={e => set('stage', e.target.value)}>
            {UPSELL_EDIT_STAGES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>

        <div>
          <label className={labelClass}>Upsell Payment</label>
          <div className="flex gap-3">
            {(['pending', 'paid'] as const).map(v => (
              <button
                key={v}
                type="button"
                onClick={() => setForm(prev => ({ ...prev, upsell_payment_status: prev.upsell_payment_status === v ? null : v }))}
                className={`flex-1 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                  form.upsell_payment_status === v
                    ? v === 'paid'
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-amber-500 border-amber-500 text-white'
                    : 'glass-input text-slate-600 hover:border-blue-400 hover:text-blue-700'
                }`}
              >
                {v === 'paid' ? 'Paid' : 'Pending'}
              </button>
            ))}
          </div>
        </div>

        {/* Handoff note from front seller — read only */}
        {initial.handoff_note && (
          <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
            <div className="flex items-center gap-1.5 mb-2">
              <FileText className="w-3.5 h-3.5 text-blue-500" />
              <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Handoff Note from Front Seller</p>
            </div>
            <p className="text-sm text-slate-700 whitespace-pre-line">{initial.handoff_note}</p>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className={labelClass} style={{ marginBottom: 0 }}>Services Sold</label>
            <button
              type="button"
              onClick={() => setForm(prev => ({
                ...prev,
                upsell_service_items: [...prev.upsell_service_items, { service: '', amount: '' }],
              }))}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-100 px-3 py-1.5 rounded-lg transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Service
            </button>
          </div>

          {form.upsell_service_items.length === 0 ? (
            <div className="glass-input rounded-xl px-4 py-6 text-center text-sm text-slate-400">
              No services yet — click <span className="font-semibold text-blue-500">Add Service</span> to start
            </div>
          ) : (
            <div className="space-y-2">
              {form.upsell_service_items.map((item, i) => (
                <div key={i} className="glass rounded-xl p-3 space-y-2">
                  <div className="flex items-start gap-2">
                    <textarea
                      rows={2}
                      className={`${inputClass} resize-none`}
                      value={item.service}
                      onChange={e => setForm(prev => ({
                        ...prev,
                        upsell_service_items: prev.upsell_service_items.map((s, idx) =>
                          idx === i ? { ...s, service: e.target.value } : s
                        ),
                      }))}
                      placeholder="Describe the service sold…"
                    />
                    <button
                      type="button"
                      onClick={() => setForm(prev => ({
                        ...prev,
                        upsell_service_items: prev.upsell_service_items.filter((_, idx) => idx !== i),
                      }))}
                      className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors mt-0.5"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">$</span>
                    <input
                      type="number" min="0" step="1"
                      className={`${inputClass} pl-7`}
                      value={item.amount}
                      onChange={e => setForm(prev => ({
                        ...prev,
                        upsell_service_items: prev.upsell_service_items.map((s, idx) =>
                          idx === i ? { ...s, amount: e.target.value } : s
                        ),
                      }))}
                      placeholder="Amount"
                    />
                  </div>
                </div>
              ))}

              {form.upsell_service_items.some(i => Number(i.amount) > 0) && (
                <div className="flex items-center justify-between bg-blue-50 border border-blue-100 rounded-lg px-4 py-2.5">
                  <span className="text-xs font-semibold text-blue-700">Total Deal Value</span>
                  <span className="text-sm font-bold text-blue-900 tabular-nums">
                    ${form.upsell_service_items
                      .reduce((s, i) => s + (Number(i.amount) || 0), 0)
                      .toLocaleString('en-US')}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <label className={labelClass}>Notes</label>
          <textarea rows={3} className={inputClass} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Add upsell notes…" />
        </div>

        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <MessageSquarePlus className="w-3.5 h-3.5 text-slate-400" />
            <label className="text-sm font-semibold text-blue-900">Add to Activity Log</label>
          </div>
          <textarea
            rows={2}
            className={inputClass}
            value={form.quick_note}
            onChange={e => set('quick_note', e.target.value)}
            placeholder="Quick note for activity history (optional)…"
          />
          <p className="text-xs text-slate-400 mt-1">Appended to log with your name and timestamp.</p>
        </div>

        {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">{error}</p>}
        <div className="flex items-center gap-3 pt-1">
          <button type="submit" disabled={isPending} className="bg-blue-600 text-white rounded-lg px-6 py-2.5 text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors">
            {isPending ? 'Saving…' : 'Save Changes'}
          </button>
          <button type="button" onClick={() => router.back()} className="text-sm font-medium text-blue-500 hover:text-blue-700">Cancel</button>
        </div>
      </form>
    )
  }

  // ---- FrontSeller / Admin full form ----
  return (
    <div className="relative">
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* Name / Phone / Email */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className={labelClass}>Full Name *</label>
          <input required className={inputClass} value={form.name} onChange={e => set('name', e.target.value)} placeholder="Jane Smith" />
        </div>
        <div>
          <label className={labelClass}>Phone *</label>
          <input required className={inputClass} value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+1 555 000 0000" />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass}>Email *</label>
          <input required type="email" className={inputClass} value={form.email} onChange={e => set('email', e.target.value)} placeholder="jane@company.com" />
        </div>
      </div>

      {/* Pipeline stage + Lead source */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className={labelClass}>Pipeline Stage</label>
          <select className={inputClass} value={form.stage} onChange={e => set('stage', e.target.value)}>
            {stages.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Lead Source</label>
          <select className={inputClass} value={form.lead_source} onChange={e => set('lead_source', e.target.value)}>
            <option value="">— Select source</option>
            {LEAD_SOURCES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {/* Follow-up date — only when stage is followup_later */}
      {form.stage === 'followup_later' && (
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <CalendarClock className="w-3.5 h-3.5 text-orange-500" />
            <label className="text-sm font-semibold text-blue-900">Follow-up Date</label>
          </div>
          <input
            type="date"
            className={inputClass}
            value={form.followup_date}
            onChange={e => set('followup_date', e.target.value)}
            min={new Date().toISOString().slice(0, 10)}
          />
          <p className="text-xs text-slate-400 mt-1">You&apos;ll see overdue follow-ups at the top of your dashboard.</p>
        </div>
      )}

      {/* Handoff note — only when stage is ready_for_upsell */}
      {form.stage === 'ready_for_upsell' && (
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <FileText className="w-3.5 h-3.5 text-emerald-500" />
            <label className="text-sm font-semibold text-blue-900">Handoff Note for Upseller</label>
          </div>
          <textarea
            rows={3}
            className={inputClass}
            value={form.handoff_note}
            onChange={e => set('handoff_note', e.target.value)}
            placeholder="Key context for the upsell team (client needs, objections, preferences)…"
          />
        </div>
      )}

      {/* Services textarea */}
      <div>
        <label className={labelClass}>Services</label>
        <textarea
          rows={3}
          className={inputClass}
          value={form.service_notes}
          onChange={e => set('service_notes', e.target.value)}
          placeholder="Describe the services the client is interested in…"
        />
      </div>

      {/* Payment section */}
      <div>
        <label className={labelClass}>Payment</label>

        {mode === 'create' ? (
          <>
            <div className="flex gap-3 mb-3">
              {(['full', 'partial'] as const).map(v => (
                <button key={v} type="button" onClick={() => set('payment_status', v)}
                  className={`flex-1 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                    form.payment_status === v
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'glass-input text-slate-600 hover:border-blue-400 hover:text-blue-700'
                  }`}>
                  {v === 'full' ? 'Fully Paid' : 'Partially Paid'}
                </button>
              ))}
            </div>

            {form.payment_status === 'full' ? (
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">$</span>
                <input type="number" min="0" step="1" className={`${inputClass} pl-7`}
                  value={form.budget} onChange={e => set('budget', e.target.value)} placeholder="Total amount" />
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-slate-500 mb-1.5 font-medium">Total Amount</p>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">$</span>
                      <input type="number" min="0" step="1" className={`${inputClass} pl-7`}
                        value={form.budget} onChange={e => set('budget', e.target.value)} placeholder="0.00" />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1.5 font-medium">Amount Paid</p>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">$</span>
                      <input type="number" min="0" step="1" className={`${inputClass} pl-7`}
                        value={form.paid_amount} onChange={e => set('paid_amount', e.target.value)} placeholder="0.00" />
                    </div>
                  </div>
                </div>
                {form.budget && form.paid_amount && (() => {
                  const rem = Math.round(Number(form.budget)) - Math.round(Number(form.paid_amount))
                  return (
                    <div className="flex items-center justify-between bg-blue-50 border border-blue-100 rounded-lg px-4 py-2.5">
                      <span className="text-xs font-semibold text-blue-700">Remaining Balance</span>
                      <span className={`text-sm font-bold ${rem < 0 ? 'text-red-600' : 'text-blue-900'}`}>
                        ${Math.abs(rem).toLocaleString('en-US')}
                        {rem <= 0 && <span className="ml-1.5 text-xs text-emerald-600">— Fully Paid</span>}
                      </span>
                    </div>
                  )
                })()}
              </div>
            )}
          </>
        ) : noBudget ? (
          <>
            <div className="flex items-center gap-2 mb-3 px-3.5 py-2.5 bg-amber-50 border border-amber-200 rounded-lg">
              <DollarSign className="w-4 h-4 text-amber-500 shrink-0" />
              <p className="text-xs font-semibold text-amber-700">No budget set yet — add one below</p>
            </div>
            <div className="flex gap-3 mb-3">
              {(['full', 'partial'] as const).map(v => (
                <button key={v} type="button" onClick={() => set('payment_status', v)}
                  className={`flex-1 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                    form.payment_status === v
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'glass-input text-slate-600 hover:border-blue-400 hover:text-blue-700'
                  }`}>
                  {v === 'full' ? 'Fully Paid' : 'Partially Paid'}
                </button>
              ))}
            </div>
            {form.payment_status === 'full' ? (
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">$</span>
                <input type="number" min="0" step="1" className={`${inputClass} pl-7`}
                  value={form.budget} onChange={e => set('budget', e.target.value)} placeholder="Total amount" />
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-slate-500 mb-1.5 font-medium">Total Amount</p>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">$</span>
                      <input type="number" min="0" step="1" className={`${inputClass} pl-7`}
                        value={form.budget} onChange={e => set('budget', e.target.value)} placeholder="0" />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1.5 font-medium">Amount Paid</p>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">$</span>
                      <input type="number" min="0" step="1" className={`${inputClass} pl-7`}
                        value={form.paid_amount} onChange={e => set('paid_amount', e.target.value)} placeholder="0" />
                    </div>
                  </div>
                </div>
                {form.budget && form.paid_amount && (() => {
                  const rem = Math.round(Number(form.budget)) - Math.round(Number(form.paid_amount))
                  return (
                    <div className="flex items-center justify-between bg-blue-50 border border-blue-100 rounded-lg px-4 py-2.5">
                      <span className="text-xs font-semibold text-blue-700">Remaining Balance</span>
                      <span className={`text-sm font-bold ${rem < 0 ? 'text-red-600' : 'text-blue-900'}`}>
                        ${Math.abs(rem).toLocaleString('en-US')}
                        {rem <= 0 && <span className="ml-1.5 text-xs text-emerald-600">— Fully Paid</span>}
                      </span>
                    </div>
                  )
                })()}
              </div>
            )}
          </>
        ) : (
          <div className="space-y-3">
            {form.budget && (
              <div className="flex items-center justify-between bg-slate-50 border border-blue-100 rounded-lg px-4 py-3">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Budget</span>
                </div>
                <span className="text-sm font-bold text-slate-800">${Math.round(Number(form.budget)).toLocaleString('en-US')}</span>
              </div>
            )}

            {form.payment_status === 'full' && (
              <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">
                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                <span className="text-sm font-semibold text-emerald-700">Fully Paid</span>
              </div>
            )}

            {form.payment_status === 'partial' && (() => {
              const budget    = Math.round(Number(form.budget) || 0)
              const paid      = Math.round(Number(form.paid_amount) || 0)
              const remaining = budget - paid
              const hasRemaining = remaining > 0
              return (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3">
                      <div className="flex items-center gap-1.5 mb-1">
                        <CreditCard className="w-3.5 h-3.5 text-blue-500" />
                        <p className="text-xs font-semibold text-blue-500 uppercase tracking-wide">Paid</p>
                      </div>
                      <p className="text-sm font-bold text-blue-900">${paid.toLocaleString('en-US')}</p>
                    </div>
                    <div className={`border rounded-lg px-4 py-3 ${hasRemaining ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
                      <div className="flex items-center gap-1.5 mb-1">
                        <AlertCircle className={`w-3.5 h-3.5 ${hasRemaining ? 'text-amber-500' : 'text-emerald-500'}`} />
                        <p className={`text-xs font-semibold uppercase tracking-wide ${hasRemaining ? 'text-amber-500' : 'text-emerald-500'}`}>Remaining</p>
                      </div>
                      <p className={`text-sm font-bold ${hasRemaining ? 'text-amber-800' : 'text-emerald-800'}`}>
                        ${Math.abs(remaining).toLocaleString('en-US')}
                      </p>
                    </div>
                  </div>

                  {hasRemaining && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Add New Payment</p>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">$</span>
                        <input
                          type="number" min="0" step="1"
                          max={remaining}
                          className={`${inputClass} pl-7`}
                          value={form.new_payment}
                          onChange={e => set('new_payment', e.target.value)}
                          placeholder={`Up to $${remaining.toLocaleString('en-US')}`}
                        />
                      </div>
                      {form.new_payment && Number(form.new_payment) > 0 && (
                        <p className="text-xs text-slate-400 mt-1.5">
                          After this payment: <span className="font-semibold text-slate-600">
                            ${Math.max(0, remaining - Math.round(Number(form.new_payment))).toLocaleString('en-US')} remaining
                          </span>
                          {Math.round(Number(form.new_payment)) >= remaining && (
                            <span className="ml-1 text-emerald-600 font-semibold">— will mark as Fully Paid</span>
                          )}
                        </p>
                      )}
                    </div>
                  )}
                </>
              )
            })()}
          </div>
        )}
      </div>

      {/* Lead quality */}
      <div>
        <label className={labelClass}>Lead Quality</label>
        <div className="flex gap-3">
          {QUALITY_OPTIONS.map(({ value, label, Icon, active, iconActive }) => {
            const isSelected = form.lead_quality === value
            return (
              <button
                key={value}
                type="button"
                onClick={() => setForm(prev => ({ ...prev, lead_quality: isSelected ? null : value }))}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                  isSelected ? active : 'glass-input text-slate-500 hover:border-blue-300 hover:text-slate-700'
                }`}
              >
                <Icon className={`w-4 h-4 ${isSelected ? iconActive : 'text-slate-400'}`} />
                {label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Admin-only: Refund & Chargeback */}
      {userRole === 'admin' && mode === 'edit' && (
        <div className="border border-red-100 rounded-xl p-4 bg-red-50/40 space-y-5">
          <p className="text-xs font-bold text-red-500 uppercase tracking-widest">Admin Adjustments</p>

          <div className="space-y-2">
            <p className="text-xs font-bold text-red-600 uppercase tracking-wide">Refund</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Amount</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">$</span>
                  <input type="number" min="0" step="1" className={`${inputClass} pl-7`}
                    value={form.refund_amount} onChange={e => set('refund_amount', e.target.value)} placeholder="0" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                  Deduct from {Number(form.refund_amount) > 0 && <span className="text-red-500">*</span>}
                </label>
                <div className="flex gap-2">
                  {(['frontseller', 'upseller'] as const).map(agent => (
                    <button key={agent} type="button"
                      onClick={() => setForm(prev => ({ ...prev, refund_agent: prev.refund_agent === agent ? null : agent }))}
                      className={`flex-1 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                        form.refund_agent === agent
                          ? 'bg-red-500 border-red-500 text-white'
                          : 'glass-input text-slate-500 hover:border-red-300 hover:text-red-600'
                      }`}>
                      {agent === 'frontseller' ? 'Front Seller' : 'Up Seller'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-orange-600 uppercase tracking-wide">Chargeback</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">Amount</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">$</span>
                  <input type="number" min="0" step="1" className={`${inputClass} pl-7`}
                    value={form.chargeback_amount} onChange={e => set('chargeback_amount', e.target.value)} placeholder="0" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                  Deduct from {Number(form.chargeback_amount) > 0 && <span className="text-red-500">*</span>}
                </label>
                <div className="flex gap-2">
                  {(['frontseller', 'upseller'] as const).map(agent => (
                    <button key={agent} type="button"
                      onClick={() => setForm(prev => ({ ...prev, chargeback_agent: prev.chargeback_agent === agent ? null : agent }))}
                      className={`flex-1 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                        form.chargeback_agent === agent
                          ? 'bg-orange-500 border-orange-500 text-white'
                          : 'glass-input text-slate-500 hover:border-orange-300 hover:text-orange-600'
                      }`}>
                      {agent === 'frontseller' ? 'Front Seller' : 'Up Seller'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {(() => {
            const refund     = Math.round(Number(form.refund_amount)     || 0)
            const chargeback = Math.round(Number(form.chargeback_amount) || 0)
            if (refund === 0 && chargeback === 0) return null
            const upsellTotal = Array.isArray(initial.upsell_service_items)
              ? Math.round((initial.upsell_service_items as { service: string; amount: number }[]).reduce((s, i) => s + (Number(i.amount) || 0), 0))
              : 0
            const basePaid = initial.payment_status === 'full'
              ? Math.round(Number(initial.budget)      || 0)
              : initial.payment_status === 'partial'
                ? Math.round(Number(initial.paid_amount) || 0)
                : 0
            const gross = basePaid + upsellTotal
            const net = Math.max(0, gross - refund - chargeback)
            return (
              <div className="flex items-center justify-between bg-white/60 rounded-lg px-3.5 py-2.5 border border-red-100">
                <span className="text-xs font-semibold text-slate-600">Net after deductions</span>
                <span className={`text-sm font-bold tabular-nums ${net === 0 ? 'text-red-600' : 'text-slate-800'}`}>
                  ${net.toLocaleString('en-US')}
                  {net === 0 && <span className="ml-2 text-xs font-semibold text-red-500">— payment will be cleared</span>}
                </span>
              </div>
            )
          })()}
        </div>
      )}

      {/* Notes */}
      <div>
        <label className={labelClass}>Notes</label>
        <textarea rows={3} className={inputClass} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Any relevant details about this client…" />
      </div>

      {/* Activity log entry — edit mode only */}
      {mode === 'edit' && (
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <MessageSquarePlus className="w-3.5 h-3.5 text-slate-400" />
            <label className="text-sm font-semibold text-blue-900">Add to Activity Log</label>
          </div>
          <textarea
            rows={2}
            className={inputClass}
            value={form.quick_note}
            onChange={e => set('quick_note', e.target.value)}
            placeholder="Quick note for activity history (optional)…"
          />
          <p className="text-xs text-slate-400 mt-1">Appended to log with your name and timestamp.</p>
        </div>
      )}

      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">{error}</p>}
      <div className="flex items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 bg-blue-600 text-white rounded-xl px-6 py-2.5 text-sm font-semibold shadow-sm shadow-blue-200 hover:bg-blue-700 disabled:opacity-60 active:scale-95 transition-all"
        >
          {isPending
            ? <><Loader2 className="w-4 h-4 animate-spin" />Saving…</>
            : <><UserPlus className="w-4 h-4" />{mode === 'create' ? 'Add Client' : 'Save Changes'}</>
          }
        </button>
        <button type="button" onClick={() => router.back()} className="text-sm font-medium text-slate-400 hover:text-blue-600 transition-colors">Cancel</button>
      </div>
    </form>
    </div>
  )
}
