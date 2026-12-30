export default function NewExpenseLoading() {
  return (
    <main className="min-h-screen bg-[var(--sc-bg)] text-[var(--sc-ink)]">
      <div
        className="mx-auto max-w-md px-5 pb-44 pt-6"
        aria-busy="true"
        aria-label="Đang tải biểu mẫu thêm khoản chi"
      >
        {/* Header */}
        <div className="mb-6">
          <div className="mb-4 h-9 w-9 animate-pulse rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)]" />
          <div className="h-7 w-44 animate-pulse rounded-lg bg-[var(--sc-muted-bg)]" />
          <div className="mt-2 h-3.5 w-52 animate-pulse rounded bg-[var(--sc-muted-bg)]/80" />
        </div>

        {/* Bill metadata card */}
        <div className="space-y-3.5 rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-4">
          <div className="space-y-1.5">
            <div className="h-3 w-20 animate-pulse rounded bg-[var(--sc-muted-bg)]/80" />
            <div className="h-10 w-full animate-pulse rounded-xl bg-[var(--sc-bg)]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="h-3 w-16 animate-pulse rounded bg-[var(--sc-muted-bg)]/80" />
              <div className="h-10 w-full animate-pulse rounded-xl bg-[var(--sc-bg)]" />
            </div>
            <div className="space-y-1.5">
              <div className="h-3 w-14 animate-pulse rounded bg-[var(--sc-muted-bg)]/80" />
              <div className="h-10 w-full animate-pulse rounded-xl bg-[var(--sc-bg)]" />
            </div>
          </div>
        </div>

        {/* Line item card */}
        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="h-4 w-32 animate-pulse rounded bg-[var(--sc-muted-bg)]" />
            <div className="h-7 w-24 animate-pulse rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)]" />
          </div>

          <div className="space-y-3 rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-4">
            <div className="h-3.5 w-12 animate-pulse rounded bg-[var(--sc-muted-bg)]" />
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="h-10 w-full animate-pulse rounded-xl bg-[var(--sc-bg)]" />
              <div className="h-10 w-full animate-pulse rounded-xl bg-[var(--sc-bg)]" />
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <div className="h-7 w-16 animate-pulse rounded-full bg-[var(--sc-muted-bg)]/80" />
              <div className="h-7 w-16 animate-pulse rounded-full bg-[var(--sc-muted-bg)]/80" />
              <div className="h-7 w-16 animate-pulse rounded-full bg-[var(--sc-muted-bg)]/80" />
            </div>
          </div>
        </div>
      </div>

      {/* Sticky frosted total + submit bar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-5">
        <div className="liquid-glass-surface w-full max-w-[390px] rounded-[26px] p-3.5">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <div className="h-3.5 w-24 animate-pulse rounded bg-[var(--sc-muted-bg)]" />
            <div className="h-5 w-20 animate-pulse rounded bg-[var(--sc-muted-bg)]" />
          </div>
          <div className="h-[44px] w-full animate-pulse rounded-full bg-[var(--sc-accent)]/75" />
        </div>
      </div>
    </main>
  )
}
