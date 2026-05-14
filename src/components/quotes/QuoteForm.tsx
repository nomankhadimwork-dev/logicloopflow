'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { QUOTE_STATUSES, type Quote } from '@/lib/types'
import { Plus, Trash2 } from 'lucide-react'

interface LineItem {
  product_name: string
  quantity: number
  unit_price: number
}

interface QuoteFormProps {
  clientId: string
  repId: string
  initial?: Partial<Quote>
  initialItems?: LineItem[]
  mode: 'create' | 'edit'
}

const emptyItem = (): LineItem => ({ product_name: '', quantity: 1, unit_price: 0 })

export default function QuoteForm({ clientId, repId, initial = {}, initialItems = [], mode }: QuoteFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const [status, setStatus] = useState(initial.status ?? 'draft')
  const [notes, setNotes] = useState(initial.notes ?? '')
  const [items, setItems] = useState<LineItem[]>(initialItems.length > 0 ? initialItems : [emptyItem()])

  function setItem(index: number, field: keyof LineItem, value: string | number) {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item))
  }

  function addItem() {
    setItems(prev => [...prev, emptyItem()])
  }

  function removeItem(index: number) {
    setItems(prev => prev.filter((_, i) => i !== index))
  }

  const total = items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (items.some(i => !i.product_name.trim())) {
      setError('All line items need a product name.')
      return
    }
    setError('')

    startTransition(async () => {
      const supabase = createClient()

      if (mode === 'create') {
        const { data: quote, error: qErr } = await supabase
          .from('quotes')
          .insert({ client_id: clientId, rep_id: repId, status, notes: notes || null, total })
          .select()
          .single()

        if (qErr) { setError(qErr.message); return }

        const { error: iErr } = await supabase.from('quote_items').insert(
          items.map(i => ({ ...i, quote_id: quote.id }))
        )
        if (iErr) { setError(iErr.message); return }
      } else {
        const { error: qErr } = await supabase
          .from('quotes')
          .update({ status, notes: notes || null, total })
          .eq('id', initial.id!)

        if (qErr) { setError(qErr.message); return }

        await supabase.from('quote_items').delete().eq('quote_id', initial.id!)
        const { error: iErr } = await supabase.from('quote_items').insert(
          items.map(i => ({ ...i, quote_id: initial.id! }))
        )
        if (iErr) { setError(iErr.message); return }
      }

      router.push(`/clients/${clientId}`)
      router.refresh()
    })
  }

  const inputClass = 'border border-blue-100 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-slate-400'
  const labelClass = 'block text-sm font-semibold text-blue-900 mb-1.5'

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Status */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Status</label>
          <select className={`w-full ${inputClass}`} value={status} onChange={e => setStatus(e.target.value as never)}>
            {QUOTE_STATUSES.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Line items */}
      <div>
        <label className={labelClass}>Line Items</label>
        <div className="space-y-2">
          {items.map((item, i) => (
            <div key={i} className="flex gap-2 items-start">
              <input
                required
                className={`flex-1 ${inputClass}`}
                placeholder="Product / Service name"
                value={item.product_name}
                onChange={e => setItem(i, 'product_name', e.target.value)}
              />
              <input
                type="number"
                min="1"
                required
                className={`w-20 ${inputClass}`}
                placeholder="Qty"
                value={item.quantity}
                onChange={e => setItem(i, 'quantity', parseInt(e.target.value) || 1)}
              />
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  className={`w-28 pl-7 ${inputClass}`}
                  placeholder="0.00"
                  value={item.unit_price}
                  onChange={e => setItem(i, 'unit_price', parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="w-24 flex items-center text-sm text-gray-600 font-medium py-2">
                ${(item.quantity * item.unit_price).toLocaleString('en', { minimumFractionDigits: 2 })}
              </div>
              {items.length > 1 && (
                <button type="button" onClick={() => removeItem(i)} className="p-2 text-gray-400 hover:text-red-500">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={addItem}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          <Plus className="w-4 h-4" />
          Add line item
        </button>
      </div>

      {/* Total */}
      <div className="flex justify-end border-t pt-4">
        <div className="text-right">
          <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Total</p>
          <p className="text-2xl font-bold text-gray-900">${total.toLocaleString('en', { minimumFractionDigits: 2 })}</p>
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className={labelClass}>Notes / Terms</label>
        <textarea
          rows={3}
          className={`w-full ${inputClass}`}
          placeholder="Payment terms, discounts, special conditions…"
          value={notes}
          onChange={e => setNotes(e.target.value)}
        />
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="bg-blue-600 text-white rounded-lg px-5 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {isPending ? 'Saving…' : mode === 'create' ? 'Create Quote' : 'Save Quote'}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="text-sm font-medium text-blue-500 hover:text-blue-700"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
