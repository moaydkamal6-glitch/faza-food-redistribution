"use client"

export function DashboardSkeleton({ statsCount = 4 }: { statsCount?: number }) {
  return (
    <div className="min-h-[calc(100vh-4.25rem)] bg-slate-50/60 py-8 px-4 sm:px-6 lg:px-8 animate-pulse">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2.5">
            <div className="h-4 w-36 rounded-md bg-emerald-100/80" />
            <div className="h-8 w-64 rounded-lg bg-slate-200" />
            <div className="h-4 w-80 max-w-full rounded-md bg-slate-200/70" />
          </div>
          <div className="h-10 w-36 rounded-xl bg-slate-200" />
        </div>

        {/* Stats Skeleton */}
        <div
          className={`grid gap-4 ${
            statsCount === 3
              ? "grid-cols-1 sm:grid-cols-3"
              : "grid-cols-2 lg:grid-cols-4"
          }`}
        >
          {Array.from({ length: statsCount }).map((_, i) => (
            <div
              key={i}
              className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="h-4 w-24 rounded bg-slate-200" />
                <div className="h-5 w-5 rounded-md bg-slate-200" />
              </div>
              <div className="h-8 w-14 rounded-lg bg-slate-200" />
            </div>
          ))}
        </div>

        {/* Tabs Skeleton */}
        <div className="flex gap-2">
          <div className="h-9 w-32 rounded-xl bg-slate-200" />
          <div className="h-9 w-32 rounded-xl bg-slate-200/70" />
        </div>

        {/* Cards Grid Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
            >
              <div className="h-44 w-full bg-slate-200/80" />
              <div className="p-5 space-y-3">
                <div className="flex justify-between">
                  <div className="h-5 w-24 rounded-full bg-emerald-100/70" />
                  <div className="h-5 w-20 rounded-full bg-slate-200" />
                </div>
                <div className="h-6 w-3/4 rounded bg-slate-200" />
                <div className="h-4 w-full rounded bg-slate-100" />
                <div className="h-4 w-2/3 rounded bg-slate-100" />
                <div className="pt-3 border-t border-slate-100 flex gap-2">
                  <div className="h-9 flex-1 rounded-lg bg-slate-200" />
                  <div className="h-9 flex-1 rounded-lg bg-slate-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}