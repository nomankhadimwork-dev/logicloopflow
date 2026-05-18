import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ClientForm from '@/components/clients/ClientForm'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import type { UserRole } from '@/lib/types'

export default async function NewClientPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role, full_name').eq('id', user.id).single()
  const userRole = (profile?.role ?? 'frontseller') as UserRole
  const authorName = profile?.full_name || user.email?.split('@')[0] || 'Unknown'

  if (userRole === 'upseller') redirect('/upsell')

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <Link href="/clients" className="inline-flex items-center gap-2 text-sm font-semibold text-blue-500 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-100 hover:border-blue-200 px-3 py-1.5 rounded-xl transition-all mb-5">
          <ArrowLeft className="w-4 h-4" />
          Back to Clients
        </Link>
        <h1 className="text-xl font-extrabold text-blue-900 tracking-tight">Add New Client</h1>
      </div>

      <div className="glass rounded-xl p-6">
        <ClientForm repId={user.id} authorName={authorName} userRole={userRole} mode="create" />
      </div>
    </div>
  )
}
