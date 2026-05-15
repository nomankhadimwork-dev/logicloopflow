import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { ArrowLeft, ShieldAlert, Eye, Pencil } from 'lucide-react'
import type { Client, Profile } from '@/lib/types'

type Row = Client & { rep: Profile | null; upseller: Profile | null }

export default async function AdminChargebacksPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') redirect('/clients')

  const { data } = await supabase
    .from('clients')
    .select('*, rep:profiles!rep_id(id, full_name, email), upseller:profiles!upseller_id(id, full_name, email)')
    .gt('chargeback_amount', 0)
    .order('updated_at', { ascending: false })

  const rows = (data ?? []) as Row[]
  const total = Math.round(rows.reduce((s, c) => s + (Number(c.chargeback_amount) || 0), 0))

  return (
    <div className="p-4 max-w-5xl mx-auto space-y-4">
      <div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-500 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-100 px-3 py-1.5 rounded-xl transition-all mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Admin Dashboard
        </Link>
        <div className="flex items-center gap-3">
          <div className="bg-orange-100 p-2.5 rounded-xl">
            <ShieldAlert className="w-5 h-5 text-orange-500" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-blue-900">Chargebacks</h1>
            <p className="text-xs text-slate-400">{rows.length} client{rows.length !== 1 ? 's' : ''} · Total: -${total.toLocaleString('en-US')}</p>
          </div>
        </div>
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="bg-white/30 border-b border-white/40">
              <tr>
                <th className="text-left px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Client</th>
                <th className="text-left px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Agent</th>
                <th className="text-left px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Attributed To</th>
                <th className="text-right px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide">Chargeback</th>
                <th className="text-right px-5 py-2.5 font-semibold text-blue-900 text-xs uppercase tracking-wide hidden sm:table-cell">Date</th>
                <th className="px-5 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/30">
              {rows.map(client => {
                const agentRole = client.chargeback_agent
                const agent = agentRole === 'upseller' ? client.upseller : client.rep
                const agentName = agent ? (agent.full_name || agent.email.split('@')[0]) : '—'
                return (
                  <tr key={client.id} className="hover:bg-white/40 transition-colors">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-800 leading-tight">{client.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{client.email}</p>
                    </td>
                    <td className="px-5 py-3 text-sm text-slate-700 font-medium">{agentName}</td>
                    <td className="px-5 py-3">
                      {agentRole ? (
                        <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${
                          agentRole === 'upseller'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}>
                          {agentRole === 'upseller' ? 'Up Seller' : 'Front Seller'}
                        </span>
                      ) : <span className="text-xs text-slate-300">—</span>}
                    </td>
                    <td className="px-5 py-3 text-right font-bold text-orange-600 tabular-nums">
                      -${Math.round(Number(client.chargeback_amount)).toLocaleString('en-US')}
                    </td>
                    <td className="px-5 py-3 text-right text-xs text-slate-400 tabular-nums hidden sm:table-cell">
                      {new Date(client.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/clients/${client.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-blue-600 border border-blue-100 hover:bg-blue-50 transition-all"
                        >
                          <Eye className="w-3 h-3" />
                          View
                        </Link>
                        <Link
                          href={`/clients/${client.id}/edit`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-all"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-300 text-sm font-medium">
                    No chargebacks recorded
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
