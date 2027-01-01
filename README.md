<p align="center">
  <img src="./docs/assets/readme-banner.svg" alt="Sổ Chung — Cùng chia sẻ, cùng thoải mái." width="100%" />
</p>

# Roommate Expense App (Sổ Chung)

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-4-6E9F18?logo=vitest&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

A mobile-first web app that helps roommates and friend groups split shared bills, minimize bank transfers, and settle up fast with pre-filled **VietQR** codes — with **zero login friction**.

> **Live Demo:** https://roommate-expense-app-three.vercel.app
> **Instant Sandbox:** Open [/demo](https://roommate-expense-app-three.vercel.app/demo) to explore the 5-person counterexample (`Greedy` vs. `Bitmask DP`) and sample VietQR flow directly in the browser without touching the production database.

---

## Key Engineering Highlights

### 1. Hybrid Debt Simplifier (`Bitmask DP` + `Greedy Fallback`)
Standard greedy two-pointer simplification (`O(m log m)`) does not always minimize the number of bank transfers.

For `m` members with non-zero balances, partitioning them into the maximum number `k` of disjoint zero-sum subsets yields the exact global minimum of `m - k` transfers.

**Built-in Counterexample (in `/demo` and `calculator.test.ts`):**

| Member | Net Balance (VND) |
| :--- | ---: |
| An | `-50,000` |
| Bình | `-40,000` |
| Chi | `-40,000` |
| Dũng | `+80,000` |
| Hùng | `+50,000` |

| Strategy | Transfers | Count |
| :--- | :--- | :---: |
| **Greedy two-pointer** | `An → Dũng (50k)`, `Bình → Dũng (30k)`, `Bình → Hùng (10k)`, `Chi → Hùng (40k)` | **4** |
| **Optimal Bitmask DP** | `{An, Hùng}` + `{Bình, Chi, Dũng}` → `An → Hùng (50k)`, `Bình → Dũng (40k)`, `Chi → Dũng (40k)` | **3** |

- `m <= 15`: Runs Bitmask DP (`O(m · 2^m)`, `< 1ms` in JS using `number[]` to avoid `Int32Array` overflow on large VND totals).
- `m > 15`: Automatically falls back to Greedy (`O(m log m)`).
- Shares round **up** to the nearest `1,000 VND` (`Math.ceil`), crediting the payer with the sum of splits so group balances strictly satisfy `sum(balances) === 0`.

### 2. Atomic PostgreSQL RPC Writes
Multi-table bill creation (`expenses` → `expense_items` → `item_splits`) runs inside a single PL/pgSQL function (`public.create_expense_with_splits`) called via `supabase.rpc()`. Any failure rolls back the entire transaction atomically, preventing orphaned records and unbalanced ledgers.

### 3. Capability URL Privacy, Server-Side PIN Gate & RLS Lockdown
Instead of exposing a global `SELECT * FROM groups` listing on the home page (which would leak roommates' names and bank details), the app uses a **Capability URL** model inspired by Spliit.app:

- `/` serves a clean landing page with one-click entry to `/groups` or `/demo`, while `/groups` lists only groups opened or created on the current device (`localStorage` synced via `useSyncExternalStore`).
- Real groups live at unguessable UUID paths (`/groups/[id]`) with an optional **4-digit PIN** hashed using `scrypt` + per-group random salt.
- PIN verification issues an `httpOnly` HMAC-SHA256 session cookie bound to the group's current `pin_hash` and gates data rendering inside Next.js Server Components so locked groups never expose member PII to the client.
- **Database RLS lockdown:** All 7 tables enable PostgreSQL Row Level Security with default-deny for `anon`/`authenticated`, and `EXECUTE` on `create_expense_with_splits` is revoked from `PUBLIC`, `anon`, and `authenticated`. All database reads and writes run exclusively on the Next.js server via a server-only `SUPABASE_SERVICE_ROLE_KEY` after UUID and PIN validation.

### 4. VietQR Napas247 & Offline Snapshot
- Generates dynamic VietQR QuickLink URLs pre-filled with bank code, account number, rounded transfer amount, and transfer note.
- Persists the latest group dashboard snapshot to `localStorage` via `useOfflineSnapshot` so members can view balances and QR details while offline.

---

## Architecture

```mermaid
flowchart LR
    Landing["Landing (/)"] -->|"1-Click"| Demo["Sandbox (/demo — in-memory)"]
    Landing -->|"No Login"| Groups["Groups Workspace (/groups — localStorage)"]
    Groups -->|"Server Action"| Create["createGroup (scrypt PIN)"]
    Groups -->|"Recent UUID"| GroupPage["/groups/[id] (Server Component)"]
    Create --> GroupPage
    GroupPage -->|"If pin_hash set"| PinGate["PIN Gate (httpOnly HMAC cookie)"]
    PinGate --> Dashboard["Group Dashboard + Expense Details + VietQR + Offline Snapshot"]
    Dashboard -->|"New Expense"| Form["/groups/[id]/expenses/new"]
    Form -->|"supabase.rpc()"| RPC["PostgreSQL ACID RPC (create_expense_with_splits)"]
    RPC -->|"Server-only service_role key"| DB["Supabase PostgreSQL (RLS Default-Deny + FK B-Tree Indexes)"]
```

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript 5
- **Styling & Icons:** Tailwind CSS v4, Lucide React
- **Database:** Supabase (PostgreSQL, Row Level Security, PL/pgSQL RPC, `@supabase/supabase-js`)
- **Testing:** Vitest (unit tests, counterexample proof, 100-case randomized invariant tests)
- **Payments & PWA:** VietQR Napas247 QuickLink, Web App Manifest, GitHub Actions Keep-Alive

---

## Project Structure

```text
src/
├── app/
│   ├── actions/                # Server Actions (group creation, PIN, members, RPC expenses)
│   ├── demo/                   # Isolated 1-Click Sandbox (/demo)
│   ├── groups/                 # Device-local groups workspace (/groups)
│   │   └── [id]/               # Server-gated group dashboard, loading skeletons & expense form
│   ├── manifest.ts             # PWA Web App Manifest
│   └── page.tsx                # Landing page (/)
├── components/
│   ├── demo/                   # Sandbox client UI (Greedy vs Bitmask DP comparison)
│   ├── expense/                # Multi-item flexible bill form
│   ├── group/                  # Workspace, PIN gate, dashboard, expense detail & VietQR modals
│   ├── home/                   # Landing page client UI
│   └── ui/                     # Shared primitives (BottomSheet, SlideToConfirm, BrandLogo, LinkPendingIcon)
├── hooks/
│   ├── use-offline-snapshot.ts # Offline localStorage snapshot hook
│   └── use-recent-groups.ts    # Device-local recent groups store hook
├── lib/
│   ├── pin.ts                  # scrypt PIN hashing & HMAC session tokens
│   ├── supabase/               # Server-only service-role client & browser client
│   └── utils.ts                # VND currency & date formatters
├── modules/settlement/
│   ├── calculator.ts           # Pure domain engine (Hybrid Bitmask DP + Greedy + VietQR)
│   └── calculator.test.ts      # Unit & invariant tests
└── types/index.ts              # Shared database entity & UI types
supabase/migrations/            # Incremental SQL migrations & atomic RPC
.github/workflows/              # Scheduled Supabase keep-alive ping
```

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase credentials (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and server-only `SUPABASE_SERVICE_ROLE_KEY`):
   ```bash
   cp .env.example .env.local
   ```

3. **Apply database schema:**
   - Run the initial 7-table schema documented in [`docs/database-schema.md`](docs/database-schema.md) in the Supabase SQL Editor.
   - Run [`supabase/migrations/20261225000000_decouple_users_pin_and_expense_rpc.sql`](supabase/migrations/20261225000000_decouple_users_pin_and_expense_rpc.sql).
   - Run [`supabase/migrations/20261231000000_enable_rls_lockdown.sql`](supabase/migrations/20261231000000_enable_rls_lockdown.sql) (enables RLS on all 7 tables and restricts RPC execution to `service_role`).

4. **Run the development server:**
   ```bash
   npm run dev
   ```

5. **Run verification checks:**
   ```bash
   npm test
   npm run lint
   npm run build
   ```

---

## Preventing Supabase Free-Tier Auto-Pause

The workflow in [`.github/workflows/supabase-keepalive.yml`](.github/workflows/supabase-keepalive.yml) pings the Supabase REST API every 3 days. Add these repository secrets under **Settings → Secrets and variables → Actions**:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

With RLS enabled, the `anon`-key ping intentionally returns an empty `200 OK` (`[]`) response — keeping the project awake without exposing any data.

---

## Limitations & Roadmap

**Current MVP Limitations:**
- **No edit/delete for recorded expenses or members yet:** Once created, expenses and member bank details cannot be edited in-app yet; editing/deleting with automatic balance recalculation is planned next.
- **Device-bound recent groups:** Because the app avoids mandatory accounts, recent group shortcuts are stored per browser in `localStorage` (re-opening a shared group link restores access on any device).
- **VND only:** Ledger amounts are stored as integer VND (`BIGINT`) with individual shares rounded up to the nearest `1,000 VND`.
- **Direct settlement confirmation:** Repayments are recorded immediately upon confirmation rather than a two-step debtor *"Sent"* → creditor *"Received"* notification flow.

**Planned Roadmap:**
- [ ] Edit and delete expenses with confirmation dialog and automatic net-balance recalculation.
- [ ] Edit member bank details for VietQR and view confirmed settlement history.
- [ ] Optional Google OAuth sign-in (`/login`) for cross-device sync while preserving zero-login access.
- [ ] One-off **Quick Split** mode for casual outings without creating a group.

---

## License

This project is licensed under the [MIT License](./LICENSE).
