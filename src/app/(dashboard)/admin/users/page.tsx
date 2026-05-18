import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import UserRoleSelector from '@/components/admin/UserRoleSelector'
import MonthlyTargetEditor from '@/components/admin/MonthlyTargetEditor'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import type { Profile } from '@/lib/types'

const ROLE_LABELS: Record<Profile['role'], string> = {
  admin: 'Admin',
  frontseller: 'Front Seller',
  upseller: 'Up Seller',
}

export default async function AdminUsersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') redirect('/clients')

  const { data: users } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })

  const allUsers = (users ?? []) as Profile[]

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <Link href="/admin" className="inline-flex items-center gap-1 text-sm text-blue-500 hover:text-blue-700 mb-3">
          <ChevronLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
        <h1 className="text-xl font-bold text-blue-900">User Management</h1>
        <p className="text-sm text-slate-500 mt-1">Manage roles and set monthly revenue targets per rep.</p>
      </div>

      <div className="glass rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-white/30 border-b border-white/40">
              <th className="text-left px-5 py-3 font-semibold text-blue-900">User</th>
              <th className="text-left px-5 py-3 font-semibold text-blue-900 hidden sm:table-cell">Joined</th>
              <th className="text-left px-5 py-3 font-semibold text-blue-900">Role</th>
              <th className="text-left px-5 py-3 font-semibold text-blue-900 hidden md:table-cell">Monthly Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/30">
            {allUsers.map((u) => (
              <tr key={u.id} className="hover:bg-white/40 transition-colors">
                <td className="px-5 py-3">
                  <p className="font-medium text-slate-900">{u.full_name || '—'}</p>
                  <p className="text-xs text-slate-400">{u.email}</p>
                </td>
                <td className="px-5 py-3 text-slate-500 text-xs hidden sm:table-cell">
                  {new Date(u.created_at).toLocaleDateString()}
                </td>
                <td className="px-5 py-3">
                  {u.id === user.id ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
                      {ROLE_LABELS[u.role]} (you)
                    </span>
                  ) : (
                    <UserRoleSelector userId={u.id} currentRole={u.role} />
                  )}
                </td>
                <td className="px-5 py-3 hidden md:table-cell">
                  {u.id === user.id ? (
                    <MonthlyTargetEditor userId={u.id} currentTarget={u.monthly_target} />
                  ) : (
                    <MonthlyTargetEditor userId={u.id} currentTarget={u.monthly_target} />
                  )}
                </td>
              </tr>
            ))}
            {allUsers.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-slate-400">No users found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
