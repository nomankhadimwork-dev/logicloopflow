'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { stagesForRole, LEAD_SOURCES, type Client, type LeadQuality, type LeadSource, type PaymentStatus, type PipelineStage, type UserRole } from '@/lib/types'
import ServiceSelector from './ServiceSelector'
import { useToast } from '@/components/ui/ToastProvider'
import { ThumbsUp, Minus, ThumbsDown, CheckCircle, CreditCard, AlertCircle, DollarSign, Loader2, UserPlus } from 'lucide-react'

interface ClientFormProps {
  repId: string
  userRole: UserRole
  initial?: Partial<Client>
  mode: 'create' | 'edit'
}

const UPSELL_EDIT_STAGES: { value: PipelineStage; label: string }[] = [
  { value: 'upsell_in_progress', label: 'In Progress' },
  { value: 'upsell_won', label: 'Project Done' },
]

const UPSELLER_SERVICES = [
  'Premium Editing Package',
  'Enhanced Cover Design',
  'Audiobook Production',
  'Print Edition Upgrade',
  'Extended Marketing Campaign',
  'Social Media Promotion',
  'Book Trailer Video',
  'Translation Services',
  'Series Formatting Package',
  'Author Branding Kit',
  'Author Website Setup',
  'Email Marketing Campaign',
]

const QUALITY_OPTIONS: { value: LeadQuality; label: string; Icon: typeof ThumbsUp; active: string; iconActive: string }[] = [
  { value: 'good',    label: 'Good',    Icon: ThumbsUp,   active: 'bg-emerald-50 border-emerald-400 text-emerald-700', iconActive: 'text-emerald-500' },
  { value: 'average', label: 'Average', Icon: Minus,      active: 'bg-amber-50 border-amber-400 text-amber-700',       iconActive: 'text-amber-500' },
  { value: 'bad',     label: 'Bad',     Icon: ThumbsDown, active: 'bg-red-50 border-red-400 text-red-700',             iconActive: 'text-red-500' },
]

export default function ClientForm({ repId, userRole, initial = {}, mode }: ClientFormProps) {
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
    stage:             initial.stage ?? stages[0].value,
    notes:             initial.notes ?? '',
    service_notes:     initial.service_notes ?? '',
    payment_status:    (initial.payment_status ?? 'full') as PaymentStatus,
    lead_quality:      (initial.lead_quality ?? null) as LeadQuality | null,
    lead_source:       (initial.lead_source ?? '') as LeadSource | '',
    upsell_services:   (initial.upsell_services ?? []) as string[],
  })

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    startTransition(async () => {
      const supabase = createClient()

      if (userRole === 'upseller' && mode === 'edit') {
        const payload = {
          stage: form.stage,
          notes: form.notes || null,
          budget: form.budget ? Math.round(Number(form.budget)) : null,
          upsell_services: form.upsell_services.length > 0 ? form.upsell_services : null,
        }
        const { error } = await supabase.from('clients').update(payload).eq('id', initial.id!)
        if (error) { setError(error.message); return }
        showToast('Changes saved', form.name)
        router.back()
        router.refresh()
        return
      }

      if (mode === 'create') {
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
        }
        const { error } = await supabase.from('clients').insert({ ...payload, rep_id: repId })
        if (error) { setError(error.message); return }
        showToast('Client Added!', `${form.name} added to your pipeline`)
        router.push('/clients')
        router.refresh()
      } else {
        // Edit: budget locked; payment_status/paid_amount only update if new payment added
        const payload: Record<string, unknown> = {
          name:              form.name,
          phone:             form.phone,
          email:             form.email,
          stage:             form.stage,
          notes:             form.notes || null,
          service_notes:     form.service_notes || null,
          lead_quality:      form.lead_quality,
        }
        if (userRole === 'admin') {
          payload.refund_amount     = form.refund_amount     ? Math.round(Number(form.refund_amount))     : null
          payload.chargeback_amount = form.chargeback_amount ? Math.round(Number(form.chargeback_amount)) : null
        }
        if (noBudget) {
          // First-time budget entry — save budget + payment like create mode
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

  // True when this client has no budget set yet — unlocks budget entry in edit mode
  const noBudget = mode === 'edit' && (initial.budget == null || Number(initial.budget) === 0)

  const inputClass = 'w-full border border-blue-100 rounded-lg px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-slate-400'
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
          <label className={labelClass}>Upsell Budget / Deal Value ($)</label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">$</span>
            <input type="number" min="0" step="1" className={`${inputClass} pl-7`} value={form.budget} onChange={e => set('budget', e.target.value)} placeholder="0.00" />
          </div>
        </div>

        <div>
          <label className={labelClass}>Upsell Services Sold</label>
          <ServiceSelector
            options={UPSELLER_SERVICES}
            selected={form.upsell_services}
            onChange={val => setForm(prev => ({ ...prev, upsell_services: val }))}
            placeholder="Describe additional service…"
          />
        </div>

        <div>
          <label className={labelClass}>Notes</label>
          <textarea rows={3} className={inputClass} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Add upsell notes…" />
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
          /* ---- CREATE: toggle + editable inputs ---- */
          <>
            <div className="flex gap-3 mb-3">
              {(['full', 'partial'] as const).map(v => (
                <button key={v} type="button" onClick={() => set('payment_status', v)}
                  className={`flex-1 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                    form.payment_status === v
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-white border-blue-100 text-slate-600 hover:border-blue-400 hover:text-blue-700'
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
          /* ---- EDIT (no budget yet): allow setting budget + payment for the first time ---- */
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
                      : 'bg-white border-blue-100 text-slate-600 hover:border-blue-400 hover:text-blue-700'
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
          /* ---- EDIT: budget locked, show status + optional add-payment ---- */
          <div className="space-y-3">
            {/* Total budget — read only */}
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
                  isSelected ? active : 'bg-white border-blue-100 text-slate-500 hover:border-blue-300 hover:text-slate-700'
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
        <div className="border border-red-100 rounded-xl p-4 bg-red-50/40 space-y-4">
          <p className="text-xs font-bold text-red-500 uppercase tracking-widest">Admin Adjustments</p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-red-700 mb-1.5">Refund Amount</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">$</span>
                <input
                  type="number" min="0" step="1"
                  className={`${inputClass} pl-7 border-red-200 focus:ring-red-400`}
                  value={form.refund_amount}
                  onChange={e => set('refund_amount', e.target.value)}
                  placeholder="0"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-red-700 mb-1.5">Chargeback Amount</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">$</span>
                <input
                  type="number" min="0" step="1"
                  className={`${inputClass} pl-7 border-red-200 focus:ring-red-400`}
                  value={form.chargeback_amount}
                  onChange={e => set('chargeback_amount', e.target.value)}
                  placeholder="0"
                />
              </div>
            </div>
          </div>
          <p className="text-xs text-red-400">These amounts are deducted from the rep's earnings totals.</p>
        </div>
      )}

      {/* Notes */}
      <div>
        <label className={labelClass}>Notes</label>
        <textarea rows={3} className={inputClass} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Any relevant details about this client…" />
      </div>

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
