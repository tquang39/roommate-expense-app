export default function GroupDetailLoading() {
  return (
    <main className="min-h-screen bg-[var(--sc-bg)] text-[var(--sc-ink)]">
      <div
        className="mx-auto max-w-md px-5 pb-32 pt-6"
        aria-busy="true"
        aria-label="Đang tải thông tin nhóm"
      >
        {/* Top bar */}
        <div className="mb-6">
          <div className="mb-5 flex items-center justify-between gap-2">
            <div className="h-9 w-9 animate-pulse rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)]" />
            <div className="h-9 w-[112px] animate-pulse rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)]" />
          </div>

          {/* Group title and total spent */}
          <div className="h-7 w-40 animate-pulse rounded-lg bg-[var(--sc-muted-bg)]" />
          <div className="mt-2.5 h-9 w-48 animate-pulse rounded-lg bg-[var(--sc-muted-bg)]" />
          <div className="mt-2 h-3.5 w-36 animate-pulse rounded bg-[var(--sc-muted-bg)]/80" />
        </div>

        {/* Segmented 3-tab control */}
        <div className="mb-5 grid grid-cols-3 gap-1 rounded-[14px] bg-[var(--sc-muted-bg)] p-1">
          <div className="h-8 rounded-[10px] bg-[var(--sc-surface)] shadow-[0_2px_6px_rgba(28,25,23,0.08)]" />
          <div className="h-8 rounded-[10px]" />
          <div className="h-8 rounded-[10px]" />
        </div>

        {/* Payments list card */}
        <div className="divide-y divide-[var(--sc-border)] overflow-hidden rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)]">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="flex items-center justify-between gap-3 px-4 py-3.5"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-3.5 w-32 animate-pulse rounded bg-[var(--sc-muted-bg)]" />
                <div className="h-5 w-24 animate-pulse rounded bg-[var(--sc-muted-bg)]/80" />
              </div>
              <div className="h-8 w-20 shrink-0 animate-pulse rounded-full bg-[var(--sc-accent-soft)]" />
            </div>
          ))}
        </div>
      </div>

      {/* Floating bottom dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-5">
        <div className="liquid-glass-surface w-full max-w-[390px] rounded-full p-2">
          <div className="h-[46px] w-full animate-pulse rounded-full bg-[var(--sc-accent)]/75" />
        </div>
      </div>
    </main>
  )
}
