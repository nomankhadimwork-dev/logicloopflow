export default function AdminLoading() {
  return (
    <div className="p-4 max-w-7xl mx-auto space-y-3 animate-pulse">
      <div className="flex items-center justify-between pb-1">
        <div>
          <div className="h-4 w-24 bg-slate-200 rounded mb-1.5" />
          <div className="h-3 w-32 bg-slate-100 rounded" />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="glass rounded-xl px-4 py-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-100 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="h-3 w-16 bg-slate-100 rounded mb-1.5" />
              <div className="h-5 w-20 bg-slate-200 rounded mb-1" />
              <div className="h-3 w-14 bg-slate-100 rounded" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2 glass rounded-xl h-52" />
        <div className="flex flex-col gap-3">
          <div className="glass rounded-xl flex-1" />
          <div className="glass rounded-xl flex-1" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="glass rounded-xl h-48" />
        <div className="col-span-2 glass rounded-xl h-48" />
      </div>

      <div className="glass rounded-2xl h-48" />
      <div className="glass rounded-2xl h-48" />
    </div>
  )
}
