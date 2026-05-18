export default function ClientsLoading() {
  return (
    <div className="p-6 max-w-7xl mx-auto animate-pulse">
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="h-5 w-28 bg-slate-200 rounded-lg mb-2" />
          <div className="h-3.5 w-44 bg-slate-100 rounded" />
        </div>
        <div className="h-10 w-32 bg-blue-100 rounded-xl" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="glass rounded-2xl px-5 py-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-slate-100 shrink-0" />
            <div className="flex-1">
              <div className="h-6 w-20 bg-slate-200 rounded mb-1.5" />
              <div className="h-3 w-16 bg-slate-100 rounded" />
            </div>
          </div>
        ))}
      </div>

      <div className="glass rounded-2xl mb-6 h-56" />

      <div className="glass rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/40 flex gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-3 w-14 bg-slate-200 rounded" />
          ))}
        </div>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-4 border-b border-white/20">
            <div className="h-3.5 w-8 bg-slate-100 rounded hidden md:block" />
            <div className="flex-1">
              <div className="h-4 w-36 bg-slate-200 rounded mb-1.5" />
              <div className="h-3 w-24 bg-slate-100 rounded" />
            </div>
            <div className="h-3.5 w-20 bg-slate-100 rounded hidden sm:block" />
            <div className="h-6 w-24 bg-slate-100 rounded hidden lg:block" />
            <div className="h-6 w-16 bg-blue-100 rounded-full" />
            <div className="h-8 w-16 bg-slate-100 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  )
}
