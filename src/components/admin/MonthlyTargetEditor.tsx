'use client'

import { useState, useTransition } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Check, X, Pencil } from 'lucide-react'

interface Props {
  userId: string
  currentTarget: number | null
}

export default function MonthlyTargetEditor({ userId, currentTarget }: Props) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(currentTarget != null ? String(currentTarget) : '')
  const [saved, setSaved] = useState(currentTarget)
  const [isPending, startTransition] = useTransition()

  function handleSave() {
    startTransition(async () => {
      const supabase = createClient()
      const target = value.trim() ? Math.round(Number(value)) : null
      await supabase.from('profiles').update({ monthly_target: target }).eq('id', userId)
      setSaved(target)
      setEditing(false)
    })
  }

  if (!editing) {
    return (
      <div className="flex items-center gap-2 group">
        <span className={`text-sm font-semibold tabular-nums ${saved ? 'text-slate-800' : 'text-slate-300'}`}>
          {saved ? `$${saved.toLocaleString()}` : '—'}
        </span>
        <button
          onClick={() => setEditing(true)}
          className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-blue-600 transition-all"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-1.5">
      <div className="relative">
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none">$</span>
        <input
          type="number"
          min="0"
          step="1"
          autoFocus
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') handleSave()
            if (e.key === 'Escape') setEditing(false)
          }}
          className="w-28 pl-5 pr-2 py-1.5 text-xs border border-blue-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-400 bg-white"
          placeholder="0"
        />
      </div>
      <button
        onClick={handleSave}
        disabled={isPending}
        className="p-1 text-emerald-500 hover:text-emerald-700 disabled:opacity-50 transition-colors"
      >
        <Check className="w-4 h-4" />
      </button>
      <button
        onClick={() => setEditing(false)}
        className="p-1 text-slate-400 hover:text-red-500 transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}
