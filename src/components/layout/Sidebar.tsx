'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'
import { Users, LayoutDashboard, LogOut, TrendingUp, ArrowUpCircle, UserCog, LayoutList, Home, Workflow, Menu, X } from 'lucide-react'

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
  const [mobileOpen, setMobileOpen] = useState(false)

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="flex items-center justify-between gap-2.5 px-5 py-5 border-b border-white/[0.07]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
            <Workflow className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-white tracking-wide">LogicLoop Flow</span>
        </div>
        {/* Mobile close button */}
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-white/40 hover:text-white/80 hover:bg-white/8 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Role badge */}
      <div className="px-5 pt-4 pb-1">
        <span className="text-xs font-semibold uppercase tracking-widest text-blue-300/70">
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
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-white/15 text-white shadow-sm'
                  : 'text-white/50 hover:bg-white/8 hover:text-white/90'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Profile + sign out */}
      <div className="px-3 py-4 border-t border-white/[0.07]">
        <div className="px-3 py-2 mb-1">
          <p className="text-xs font-semibold text-white/80 truncate">{profile.full_name || profile.email}</p>
          <p className="text-xs text-white/35">{ROLE_LABELS[profile.role]}</p>
        </div>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm text-white/40 hover:bg-white/8 hover:text-white/80 transition-all"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </>
  )

  return (
    <>
      {/* Mobile hamburger — floating button when sidebar is closed */}
      <button
        onClick={() => setMobileOpen(true)}
        className={`fixed top-4 left-4 z-30 lg:hidden p-2.5 rounded-xl glass-dark shadow-lg shadow-black/20 transition-all duration-300 ${
          mobileOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5 text-white" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar — fixed on mobile, static on desktop */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50
          w-56 shrink-0 glass-dark flex flex-col h-full
          transform transition-transform duration-300 ease-in-out
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {sidebarContent}
      </aside>
    </>
  )
}
