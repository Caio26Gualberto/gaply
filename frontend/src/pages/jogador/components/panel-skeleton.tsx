import { cn } from '../../../lib/utils'

export const panelTitleClass = 'font-display text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase'

function Bar({ className }: { className?: string }) {
  return <span className={cn('block animate-pulse bg-accent motion-reduce:animate-none', className)} />
}

export function SummarySkeleton() {
  return (
    <div aria-busy="true" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex flex-col gap-3 border bg-card px-4.5 py-4 sm:col-span-2">
        <div className="flex justify-between">
          <Bar className="h-3 w-32" />
          <Bar className="h-3 w-20" />
        </div>
        <div className="grid grid-cols-[repeat(20,minmax(0,1fr))] gap-[3px]">
          {Array.from({ length: 20 }, (_, index) => (
            <span key={index} className="flex flex-col gap-0.5">
              <Bar className="aspect-square w-full" />
              <Bar className="h-1" />
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2.5 border bg-card px-4.5 py-4">
        <Bar className="h-3 w-20" />
        <Bar className="h-7 w-16" />
        <Bar className="h-3 w-24" />
      </div>
      <div className="flex flex-col gap-2.5 border bg-card px-4.5 py-4">
        <Bar className="h-3 w-20" />
        {Array.from({ length: 3 }, (_, index) => (
          <Bar key={index} className="h-2 w-full" />
        ))}
      </div>
    </div>
  )
}

export function ChampionsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <Bar className="h-3 w-60" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex items-center gap-3 border bg-card px-4 py-3.5">
            <Bar className="size-13 shrink-0" />
            <div className="flex flex-1 flex-col gap-2">
              <Bar className="h-3.5 w-16" />
              <Bar className="h-2.5 w-24" />
              <Bar className="h-2.5 w-14" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function DuosSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <Bar className="h-3 w-60" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex flex-col gap-3 border bg-card px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <Bar className="size-10 shrink-0" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Bar className="h-3.5 w-24" />
                <Bar className="h-2.5 w-12" />
              </div>
            </div>
            <div className="flex items-end justify-between gap-2">
              <div className="flex flex-col gap-1.5">
                <Bar className="h-2 w-24" />
                <Bar className="h-2.5 w-28" />
              </div>
              <Bar className="h-5 w-11" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function MasterySkeleton() {
  return (
    <div aria-busy="true" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
      {Array.from({ length: 10 }, (_, index) => (
        <div key={index} className="flex items-center gap-3 border bg-card px-3 py-2">
          <Bar className="size-9 shrink-0" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Bar className="h-3 w-16" />
            <Bar className="h-2.5 w-24" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function RankHistorySkeleton() {
  return (
    <div aria-busy="true" className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_240px]">
      <div className="flex flex-col gap-3 border bg-card px-4.5 py-4">
        <div className="flex justify-between">
          <Bar className="h-3 w-32" />
          <Bar className="h-8 w-56" />
        </div>
        <Bar className="h-[260px] w-full" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex flex-col gap-2 border bg-card px-4.5 py-3.5">
            <Bar className="h-3 w-16" />
            <Bar className="h-5 w-28" />
            <Bar className="h-3 w-20" />
          </div>
        ))}
      </div>
    </div>
  )
}
