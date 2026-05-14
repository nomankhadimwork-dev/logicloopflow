'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { UserRole } from '@/lib/types'

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'frontseller', label: 'Front Seller' },
  { value: 'upseller', label: 'Up Seller' },
  { value: 'admin', label: 'Admin' },
]

interface Props {
  userId: string
  currentRole: UserRole
}

export default function UserRoleSelector({ userId, currentRole }: Props) {
  const router = useRouter()
  const [role, setRole] = useState<UserRole>(currentRole)
  const [isPending, startTransition] = useTransition()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  function handleChange(newRole: UserRole) {
    if (newRole === role) return
    setRole(newRole)
    setSaved(false)
    setError('')
    startTransition(async () => {
      const supabase = createClient()
      const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', userId)
      if (error) {
        setError('Failed to update')
        setRole(role)
      } else {
        setSaved(true)
        router.refresh()
      }
    })
  }

  return (
    <div className="flex items-center gap-2">
      <select
        value={role}
        onChange={e => handleChange(e.target.value as UserRole)}
        disabled={isPending}
        className="border border-blue-100 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
      >
        {ROLES.map(r => (
          <option key={r.value} value={r.value}>{r.label}</option>
        ))}
      </select>
      {isPending && <span className="text-xs text-slate-400">Saving…</span>}
      {saved && !isPending && <span className="text-xs text-emerald-500">Saved</span>}
      {error && <span className="text-xs text-red-500">{error}</span>}
    </div>
  )
}
