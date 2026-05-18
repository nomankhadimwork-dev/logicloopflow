'use client'

import { useState, useTransition, useEffect, Suspense } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Workflow, AlertCircle, CheckCircle, X } from 'lucide-react'

function LoginToast({ name, onDismiss }: { name: string; onDismiss: () => void }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 10)
    return () => clearTimeout(t)
  }, [])

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-white border border-emerald-100 shadow-xl shadow-emerald-100/40 rounded-2xl px-4 py-3 min-w-[260px] transition-all duration-500 ease-out ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
    >
      <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center shrink-0 shadow-sm shadow-emerald-300">
        <CheckCircle className="w-4.5 h-4.5 text-white" strokeWidth={2.5} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-slate-800 leading-tight">Welcome back! 👋</p>
        <p className="text-xs text-slate-400 mt-0.5 truncate">Signed in as {name}</p>
      </div>
      <button onClick={onDismiss} className="text-slate-300 hover:text-slate-500 transition-colors shrink-0 ml-1">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = searchParams.get('next') || '/clients'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [successName, setSuccessName] = useState('')
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    startTransition(async () => {
      const supabase = createClient()
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        const msg = error.message.toLowerCase()
        if (msg.includes('invalid') || msg.includes('credentials') || msg.includes('password') || msg.includes('user')) {
          setError('Incorrect email or password. Please try again.')
        } else if (msg.includes('email')) {
          setError('Please enter a valid email address.')
        } else {
          setError('Something went wrong. Please try again.')
        }
      } else {
        const name = data.user?.email?.split('@')[0] ?? 'you'
        setSuccessName(name)
        setTimeout(() => {
          router.push(next)
          router.refresh()
        }, 1500)
      }
    })
  }

  return (
    <div className="min-h-screen flex bg-white">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #1d4ed8 100%)' }}>

        {/* Glowing orbs */}
        <div className="absolute top-[-80px] right-[-60px] w-[340px] h-[340px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.35) 0%, transparent 70%)' }} />
        <div className="absolute bottom-[-60px] left-[-80px] w-[360px] h-[360px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.3) 0%, transparent 70%)' }} />
        <div className="absolute top-[40%] left-[30%] w-[200px] h-[200px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 70%)' }} />

        {/* Decorative rings */}
        <div className="absolute -right-20 top-1/4 w-72 h-72 rounded-full border border-white/5 pointer-events-none" />
        <div className="absolute -right-12 top-1/4 w-56 h-56 rounded-full border border-white/5 pointer-events-none" />
        <div className="absolute -left-16 bottom-1/4 w-64 h-64 rounded-full border border-white/5 pointer-events-none" />

        {/* Dot pattern */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.07) 1px, transparent 1px)', backgroundSize: '28px 28px' }} />

        {/* Content */}
        <div className="relative flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-sm">
            <Workflow className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-white">LogicLoop Flow</span>
        </div>
        <div className="relative">
          <h2 className="text-4xl font-bold text-white leading-tight mb-4">
            Close more deals.<br />Track every lead.
          </h2>
          <p className="text-blue-200/70 text-lg">Your complete sales pipeline in one place.</p>
        </div>
        <p className="relative text-white/30 text-sm">© {new Date().getFullYear()} LogicLoop Flow</p>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-6 lg:hidden">
              <div className="w-8 h-8 rounded-lg bg-blue-900 flex items-center justify-center">
                <Workflow className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-blue-900">LogicLoop Flow</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Welcome back</h1>
            <p className="text-slate-500 mt-1 text-sm">Sign in to your account to continue</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => { setEmail(e.target.value); setError('') }}
                className={`w-full border rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 bg-white placeholder:text-slate-400 transition-colors ${
                  error ? 'border-red-400 focus:ring-red-400' : 'border-slate-200 focus:ring-blue-500'
                }`}
                placeholder="you@company.com"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={e => { setPassword(e.target.value); setError('') }}
                className={`w-full border rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 bg-white placeholder:text-slate-400 transition-colors ${
                  error ? 'border-red-400 focus:ring-red-400' : 'border-slate-200 focus:ring-blue-500'
                }`}
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p className="text-sm text-red-600 font-medium">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isPending}
              className="w-full bg-blue-600 text-white rounded-lg py-2.5 text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors mt-2"
            >
              {isPending ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-5">
            New to LogicLoop Flow?{' '}
            <Link href="/signup" className="text-blue-600 hover:text-blue-700 font-semibold">Create an account</Link>
          </p>
        </div>
      </div>

      {successName && (
        <LoginToast name={successName} onDismiss={() => setSuccessName('')} />
      )}
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
