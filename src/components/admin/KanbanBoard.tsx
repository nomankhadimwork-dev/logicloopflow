'use client'

import { useState, useTransition } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PIPELINE_STAGES, STAGE_COLORS, type Client, type PipelineStage } from '@/lib/types'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface KanbanBoardProps {
  clients: Client[]
}

export default function KanbanBoard({ clients: initialClients }: KanbanBoardProps) {
  const router = useRouter()
  const [clients, setClients] = useState(initialClients)
  const [, startTransition] = useTransition()
  const [dragging, setDragging] = useState<string | null>(null)

  function onDragStart(id: string) {
    setDragging(id)
  }

  function onDrop(stage: PipelineStage) {
    if (!dragging) return
    const client = clients.find(c => c.id === dragging)
    if (!client || client.stage === stage) return

    setClients(prev => prev.map(c => c.id === dragging ? { ...c, stage } : c))
    setDragging(null)

    startTransition(async () => {
      const supabase = createClient()
      await supabase.from('clients').update({ stage }).eq('id', dragging)
      router.refresh()
    })
  }

  return (
    <div className="flex gap-3 overflow-x-auto pb-3">
      {PIPELINE_STAGES.map(({ value, label }) => {
        const col = clients.filter(c => c.stage === value)
        return (
          <div
            key={value}
            onDragOver={e => e.preventDefault()}
            onDrop={() => onDrop(value)}
            className="flex-1 min-w-[190px] max-w-[240px]"
          >
            <div className="flex items-center justify-between mb-2 px-1">
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${STAGE_COLORS[value]}`}>
                {label}
              </span>
              <span className="text-xs text-blue-300 font-medium">{col.length}</span>
            </div>
            <div className="space-y-2 min-h-[120px] rounded-xl bg-blue-50 p-2 border border-blue-100">
              {col.map(client => (
                <div
                  key={client.id}
                  draggable
                  onDragStart={() => onDragStart(client.id)}
                  className="bg-white rounded-lg border border-blue-100 p-3 shadow-sm cursor-grab active:cursor-grabbing hover:border-blue-300 hover:shadow-md transition-all"
                >
                  <p className="text-sm font-semibold text-blue-900 truncate">{client.name}</p>
                  {client.company && (
                    <p className="text-xs text-slate-400 truncate mt-0.5">{client.company}</p>
                  )}
                  {client.budget != null && (
                    <p className="text-xs font-bold text-blue-600 mt-1">${client.budget.toLocaleString()}</p>
                  )}
                  <Link
                    href={`/clients/${client.id}`}
                    className="text-xs text-blue-400 hover:text-blue-600 mt-1 block"
                    onClick={e => e.stopPropagation()}
                  >
                    View →
                  </Link>
                </div>
              ))}
              {col.length === 0 && (
                <div className="text-center py-6 text-xs text-blue-300">Drop here</div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
