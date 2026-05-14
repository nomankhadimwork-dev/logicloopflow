'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'
import { Users, LayoutDashboard, LogOut, TrendingUp, ArrowUpCircle, UserCog, LayoutList, Home, Workflow } from 'lucide-react'

interface SidebarProps {
  profile: Profile
}

function navLinks(role: Profile['role']) {
  if (role === 'admin') return [
    { href: '/admin',       label: 'Dashboard',    icon: LayoutDashboard },
    { href: '/clients',     label: 'This Month',   icon: TrendingUp },
    { href: '/clients/all', label: 'All Clients',  icon: LayoutList },
    { href: '/upsell',      label: 'Upsell Queue', icon: ArrowUpCircle },
    { href: '/admin/users', label: 'Users',        icon: UserCog },
  ]
  if (role === 'upseller') return [
    { href: '/upsell/dashboard', label: 'Dashboard',    icon: Home },
    { href: '/upsell',           label: 'Upsell Queue', icon: ArrowUpCircle },
  ]
  // frontseller
  return [
    { href: '/clients',     label: 'This Month', icon: TrendingUp },
    { href: '/clients/all', label: 'All Leads',  icon: LayoutList },
  ]
}

const ROLE_LABELS: Record<Profile['role'], string> = {
  admin: 'Admin',
  frontseller: 'Front Seller',
  upseller: 'Up Seller',
}

export default function Sidebar({ profile }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const links = navLinks(profile.role)

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside className="w-56 shrink-0 bg-blue-900 flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-blue-800">
        <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
          <Workflow className="w-4 h-4 text-white" />
        </div>
        <span className="font-bold text-white tracking-wide">LogicLoop Flow</span>
      </div>

      {/* Role badge */}
      <div className="px-5 pt-4 pb-1">
        <span className="text-xs font-semibold uppercase tracking-widest text-blue-400">
          {ROLE_LABELS[profile.role]}
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-2 space-y-0.5">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href ||
            (href !== '/admin' && href !== '/clients' && href !== '/upsell' && pathname.startsWith(href + '/')) ||
            (href === '/clients/all' && pathname.startsWith('/clients/all'))
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-white/15 text-white'
                  : 'text-blue-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Profile + sign out */}
      <div className="px-3 py-4 border-t border-blue-800">
        <div className="px-3 py-2 mb-1">
          <p className="text-xs font-semibold text-white truncate">{profile.full_name || profile.email}</p>
          <p className="text-xs text-blue-300">{ROLE_LABELS[profile.role]}</p>
        </div>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-blue-300 hover:bg-white/10 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </aside>
  )
}
