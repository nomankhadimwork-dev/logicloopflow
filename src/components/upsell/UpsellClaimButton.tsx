'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/ui/ToastProvider'

interface Props {
  clientId: string
  userId: string
}

export default function UpsellClaimButton({ clientId, userId }: Props) {
  const router = useRouter()
  const { showToast } = useToast()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')

  function handleClaim() {
    setError('')
    startTransition(async () => {
      const supabase = createClient()
      const { error } = await supabase
        .from('clients')
        .update({ upseller_id: userId, stage: 'upsell_in_progress' })
        .eq('id', clientId)
        .eq('stage', 'ready_for_upsell')
        .is('upseller_id', null)

      if (error) {
        setError('Could not claim — it may have been taken.')
      } else {
        showToast('Lead claimed', 'Moved to your in-progress queue')
        router.refresh()
      }
    })
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={handleClaim}
        disabled={isPending}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white shadow-sm shadow-blue-200 hover:bg-blue-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all whitespace-nowrap"
      >
        {isPending ? 'Claiming…' : 'Claim Lead'}
      </button>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  )
}
