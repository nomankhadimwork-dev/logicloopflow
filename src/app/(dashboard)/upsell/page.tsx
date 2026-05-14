import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { StageBadge } from '@/components/clients/StageBadge'
import UpsellClaimButton from '@/components/upsell/UpsellClaimButton'
import { Pencil, Eye } from 'lucide-react'
import type { Client } from '@/lib/types'
import { UPSELLER_STAGES } from '@/lib/types'

export default async function UpsellQueuePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role === 'frontseller') redirect('/clients')

  // Unclaimed leads ready for upsell
  const { data: queue } = await supabase
    .from('clients')
    .select('*')
    .eq('stage', 'ready_for_upsell')
    .is('upseller_id', null)
    .order('updated_at', { ascending: false })

  // Leads claimed by this upseller (in progress, won, lost)
  const { data: myClaims } = await supabase
    .from('clients')
    .select('*')
    .in('stage', ['upsell_in_progress', 'upsell_won', 'upsell_lost'])
    .eq('upseller_id', user.id)
    .order('updated_at', { ascending: false })

  const queueList = (queue ?? []) as Client[]
  const myList = (myClaims ?? []) as Client[]

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-xl font-extrabold text-blue-900 tracking-tight">Upsell Queue</h1>
        <p className="text-sm text-slate-400 mt-1">Claim leads marked ready for upsell and move them through your pipeline.</p>
      </div>

      {/* Unclaimed queue */}
      <section>
        <h2 className="text-xs font-bold text-blue-900 uppercase tracking-widest mb-3">
          Available <span className="text-blue-400 font-semibold">({queueList.length})</span>
        </h2>
        {queueList.length === 0 ? (
          <div className="bg-white rounded-2xl border border-blue-100 p-10 text-center">
            <p className="text-sm font-semibold text-slate-400">No leads in the upsell queue right now.</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-blue-100 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gradient-to-r from-blue-50 to-slate-50 border-b border-blue-100">
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Name</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden md:table-cell">Budget</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Stage</th>
                  <th className="px-5 py-3.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {queueList.map((client) => (
                  <tr key={client.id} className="hover:bg-blue-50/40 transition-colors group">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900 leading-tight">{client.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{client.email}</p>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-800 hidden md:table-cell">
                      {client.budget != null ? `$${Number(client.budget).toLocaleString()}` : <span className="text-slate-300 font-normal">—</span>}
                    </td>
                    <td className="px-5 py-4"><StageBadge stage={client.stage} stages={UPSELLER_STAGES} /></td>
                    <td className="px-5 py-4 text-right">
                      <UpsellClaimButton clientId={client.id} userId={user.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* My claimed leads */}
      {myList.length > 0 && (
        <section>
          <h2 className="text-xs font-bold text-blue-900 uppercase tracking-widest mb-3">
            My Leads <span className="text-blue-400 font-semibold">({myList.length})</span>
          </h2>
          <div className="bg-white rounded-2xl border border-blue-100 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gradient-to-r from-blue-50 to-slate-50 border-b border-blue-100">
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Name</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden md:table-cell">Budget</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Stage</th>
                  <th className="px-5 py-3.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {myList.map((client) => (
                  <tr key={client.id} className="hover:bg-blue-50/40 transition-colors group">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900 leading-tight">{client.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{client.email}</p>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-800 hidden md:table-cell">
                      {client.budget != null ? `$${Number(client.budget).toLocaleString()}` : <span className="text-slate-300 font-normal">—</span>}
                    </td>
                    <td className="px-5 py-4"><StageBadge stage={client.stage} stages={UPSELLER_STAGES} /></td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/clients/${client.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 border border-slate-200 hover:bg-slate-100 transition-all"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </Link>
                        <Link
                          href={`/clients/${client.id}/edit`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-600 border border-blue-100 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Update
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
