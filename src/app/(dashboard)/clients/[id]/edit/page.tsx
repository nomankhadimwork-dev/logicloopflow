import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import ClientForm from '@/components/clients/ClientForm'
import { ArrowLeft } from 'lucide-react'

export default async function EditClientPage({ params }: PageProps<'/clients/[id]/edit'>) {
  const { id } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: client } = await supabase.from('clients').select('*').eq('id', id).single()
  if (!client) notFound()

  const { data: profile } = await supabase.from('profiles').select('role, full_name').eq('id', user.id).single()
  const userRole = (profile?.role ?? 'frontseller') as import('@/lib/types').UserRole
  const authorName = profile?.full_name || user.email?.split('@')[0] || 'Unknown'
  const isUpseller = userRole === 'upseller'
  const canEdit = client.rep_id === user.id || profile?.role === 'admin' ||
    (isUpseller && client.upseller_id === user.id)
  if (!canEdit) redirect('/clients')

  const backHref = isUpseller ? '/upsell' : `/clients/${id}`

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-blue-500 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-100 hover:border-blue-200 px-3 py-1.5 rounded-xl transition-all mb-5">
          <ArrowLeft className="w-4 h-4" />
          {isUpseller ? 'Back to Upsell Queue' : `Back to ${client.name}`}
        </Link>
        <h1 className="text-xl font-extrabold text-blue-900 tracking-tight">Edit Client</h1>
      </div>

      <div className="glass rounded-xl p-6">
        <ClientForm repId={user.id} authorName={authorName} userRole={userRole} initial={client} mode="edit" />
      </div>
    </div>
  )
}
