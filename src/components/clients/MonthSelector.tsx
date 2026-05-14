'use client'

import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react'

interface Props {
  selectedMonth: string   // "YYYY-MM"
  currentMonth: string    // ceiling — can't go past this
  label: string           // "May 2025"
  q?: string
  stage?: string
}

export function MonthSelector({ selectedMonth, currentMonth, label, q, stage }: Props) {
  const router = useRouter()

  function navigate(month: string) {
    const p = new URLSearchParams()
    if (q)     p.set('q', q)
    if (stage) p.set('stage', stage)
    p.set('month', month)
    router.push(`/clients?${p.toString()}`)
  }

  const [year, mon] = selectedMonth.split('-').map(Number)
  const prevKey = (() => {
    const d = new Date(year, mon - 2, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })()
  const nextKey = (() => {
    const d = new Date(year, mon, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })()
  const canGoNext = nextKey <= currentMonth
  const isCurrentMonth = selectedMonth === currentMonth

  const [curYear, curMon] = currentMonth.split('-').map(Number)
  const options = Array.from({ length: 24 }, (_, i) => {
    const d = new Date(curYear, curMon - 1 - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const lbl = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    return { key, lbl }
  })

  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={() => navigate(prevKey)}
        className="w-8 h-8 flex items-center justify-center rounded-lg border border-blue-100 text-blue-500 hover:bg-blue-50 transition-all"
        title="Previous month"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div className="relative flex items-center">
        <Calendar className="absolute left-2.5 w-3.5 h-3.5 text-blue-400 pointer-events-none z-10" />
        <select
          value={selectedMonth}
          onChange={e => navigate(e.target.value)}
          className="pl-8 pr-6 py-1.5 text-xs font-semibold text-blue-900 bg-white border border-blue-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer appearance-none hover:border-blue-300 transition-all"
        >
          {options.map(o => (
            <option key={o.key} value={o.key}>{o.lbl}</option>
          ))}
        </select>
      </div>

      <button
        onClick={() => canGoNext && navigate(nextKey)}
        disabled={!canGoNext}
        className="w-8 h-8 flex items-center justify-center rounded-lg border border-blue-100 text-blue-500 hover:bg-blue-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
        title="Next month"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      {!isCurrentMonth && (
        <button
          onClick={() => navigate(currentMonth)}
          className="px-2.5 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-100 rounded-lg hover:bg-blue-100 transition-all whitespace-nowrap"
        >
          This Month
        </button>
      )}
    </div>
  )
}
