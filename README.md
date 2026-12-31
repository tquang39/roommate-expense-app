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

A mobile-first PWA for splitting shared household expenses, minimizing bank transfers with a **Hybrid Debt Simplifier (Bitmask DP + Greedy Fallback)**, ensuring atomic ledger writes via **PostgreSQL RPC transactions**, and generating pre-filled **VietQR Napas247** payment codes — with **zero login friction**.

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

### 3. Capability URL Privacy & Server-Side PIN Gate
Instead of exposing a global `SELECT * FROM groups` listing on the home page (which would leak roommates' names and bank details), the app uses a **Capability URL** model inspired by Spliit.app:

- `/` serves a clean landing page with one-click entry to `/groups` or `/demo`, while `/groups` lists only groups opened or created on the current device (`localStorage` synced via `useSyncExternalStore`).
- Real groups live at unguessable UUID paths (`/groups/[id]`) with an optional **4-digit PIN** hashed using `scrypt` + per-group random salt.
- PIN verification issues an `httpOnly` HMAC-SHA256 session cookie bound to the group's current `pin_hash` and gates data rendering inside Next.js Server Components so locked groups never expose member PII to the client.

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
    RPC --> DB["Supabase PostgreSQL (FK B-Tree Indexes)"]
```

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript 5
- **Styling & Icons:** Tailwind CSS v4, Lucide React
- **Database:** Supabase (PostgreSQL, PL/pgSQL RPC, `@supabase/ssr`)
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
│   ├── supabase/               # Browser and Server Supabase clients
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
   Copy `.env.example` to `.env.local` and fill in your Supabase credentials:
   ```bash
   cp .env.example .env.local
   ```

3. **Apply database schema:**
   - Run the initial 7-table schema documented in [`docs/database-schema.md`](docs/database-schema.md) in the Supabase SQL Editor.
   - Run [`supabase/migrations/20261225000000_decouple_users_pin_and_expense_rpc.sql`](supabase/migrations/20261225000000_decouple_users_pin_and_expense_rpc.sql).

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

---

## License

This project is licensed under the [MIT License](./LICENSE).
