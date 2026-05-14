import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import QuoteForm from '@/components/quotes/QuoteForm'
import { ChevronLeft } from 'lucide-react'

export default async function EditQuotePage({ params }: PageProps<'/clients/[id]/quotes/[quoteId]/edit'>) {
  const { id, quoteId } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: quote } = await supabase
    .from('quotes')
    .select('*, items:quote_items(*)')
    .eq('id', quoteId)
    .single()

  if (!quote) notFound()

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  const canEdit = quote.rep_id === user.id || profile?.role === 'admin'
  if (!canEdit) redirect(`/clients/${id}`)

  const { data: client } = await supabase.from('clients').select('name').eq('id', id).single()

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <Link href={`/clients/${id}`} className="inline-flex items-center gap-1 text-sm text-blue-500 hover:text-blue-700 mb-3">
          <ChevronLeft className="w-4 h-4" />
          Back to {client?.name}
        </Link>
        <h1 className="text-xl font-bold text-blue-900">Edit Quote</h1>
      </div>

      <div className="bg-white rounded-xl border border-blue-100 p-6 shadow-sm">
        <QuoteForm
          clientId={id}
          repId={user.id}
          initial={quote}
          initialItems={quote.items ?? []}
          mode="edit"
        />
      </div>
    </div>
  )
}
