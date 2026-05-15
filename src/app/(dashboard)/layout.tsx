import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Sidebar from '@/components/layout/Sidebar'
import { ToastProvider } from '@/components/ui/ToastProvider'
import type { Profile } from '@/lib/types'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  let { data: profile } = await supabase
    .from('profiles').select('*').eq('id', user.id).single()

  if (!profile) {
    const role = user.user_metadata?.role ?? 'frontseller'
    const { data: created, error } = await supabase
      .from('profiles')
      .insert({ id: user.id, email: user.email!, full_name: user.user_metadata?.full_name ?? '', role })
      .select().single()

    if (error) throw new Error(`LogicLoop Flow setup required: run supabase-migration-roles.sql. (${error.message})`)
    profile = created
  }

  if (!profile) redirect('/login')

  return (
    <ToastProvider>
      <div className="flex h-full">
        <Sidebar profile={profile as Profile} />
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </ToastProvider>
  )
}
