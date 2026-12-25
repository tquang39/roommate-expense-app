# Database Schema & Data Model

Reference documentation for the 7 core Supabase (PostgreSQL) tables, their relationships, and the initial SQL setup script.

---

## 1. Entity Relationship Diagram (ERD)

```text
[auth.users] (Supabase Auth)
     │ (1 - 1)
     ▼
[public.users] ──────────────────────┐ (1 - N)
     │                               │
     │ (1 - N)                       ▼
     ▼                        [public.expenses] (paid_by)
[public.groups]                      │
     │                               │ (1 - N)
     ├──────────────────┐            ▼
     │ (1 - N)          │ (1 - N) [public.expense_items]
     ▼                  ▼            │
[public.group_members] [public.settlements] (1 - N)
                                     ▼
                              [public.item_splits]
```

---

## 2. Core Tables

### 2.1. `users` (Profiles & Receiving Bank Details)
- `id` (UUID, PK): Primary key referencing `auth.users(id)`.
- `name` (VARCHAR): Display name.
- `phone` (VARCHAR): Phone number.
- `bank_code` (VARCHAR): VietQR bank code (e.g., `MB`, `VCB`, `TCB`).
- `bank_account` (VARCHAR): Bank account number.
- `bank_holder_name` (VARCHAR): Account holder name (uppercase, as printed on the card).
- `avatar_url` (TEXT): Avatar URL from Google OAuth.
- `created_at` (TIMESTAMPTZ): Creation timestamp.

### 2.2. `groups` (Shared Expense Groups)
- `id` (UUID, PK): Group identifier.
- `name` (VARCHAR): Group name (e.g., "Room 302").
- `created_by` (UUID, FK): Creator referencing `users.id`.
- `created_at` (TIMESTAMPTZ): Creation timestamp.

### 2.3. `group_members` (Group Membership)
- `group_id` (UUID, FK): References `groups.id`.
- `user_id` (UUID, FK): References `users.id`.
- `role` (VARCHAR): Member role (`ADMIN` or `MEMBER`).
- `joined_at` (TIMESTAMPTZ): Join timestamp.
- *PK:* `(group_id, user_id)`

### 2.4. `expenses` (Top-Level Bills)
- `id` (UUID, PK): Expense identifier.
- `group_id` (UUID, FK): Group where the expense occurred.
- `paid_by` (UUID, FK): Member who paid upfront.
- `title` (VARCHAR): Expense title (e.g., "WinMart groceries").
- `total_amount` (BIGINT): Total amount in VND.
- `expense_date` (DATE): Date of the expense.
- `created_at` (TIMESTAMPTZ): Record creation timestamp.

### 2.5. `expense_items` (Line Items Within a Bill)
- `id` (UUID, PK): Item identifier.
- `expense_id` (UUID, FK): Parent expense.
- `name` (VARCHAR): Item name (e.g., "Cooking oil", "Personal items").
- `amount` (BIGINT): Item amount in VND.
- `created_at` (TIMESTAMPTZ): Creation timestamp.

### 2.6. `item_splits` (Per-Member Shares per Item)
- `id` (UUID, PK): Split identifier.
- `item_id` (UUID, FK): Parent item.
- `user_id` (UUID, FK): Member responsible for this share.
- `amount_owed` (BIGINT): Amount owed by this member in VND.
- *UNIQUE:* `(item_id, user_id)`

### 2.7. `settlements` (Direct Repayments & VietQR Transfers)
- `id` (UUID, PK): Settlement identifier.
- `group_id` (UUID, FK): Related group.
- `from_user` (UUID, FK): Sender (debtor).
- `to_user` (UUID, FK): Recipient (creditor).
- `amount` (BIGINT): Transfer amount in VND.
- `is_paid` (BOOLEAN): Confirmation status (`FALSE` = pending, `TRUE` = confirmed).
- `created_at` (TIMESTAMPTZ): Creation timestamp.

---

## 3. Initial SQL Setup Script

```sql
-- 1. Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. users table
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    bank_code VARCHAR(50),
    bank_account VARCHAR(50),
    bank_holder_name VARCHAR(255),
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. groups table
CREATE TABLE public.groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 4. group_members table
CREATE TABLE public.group_members (
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    role VARCHAR(20) DEFAULT 'MEMBER' CHECK (role IN ('ADMIN', 'MEMBER')),
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    PRIMARY KEY (group_id, user_id)
);

-- 5. expenses table
CREATE TABLE public.expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    paid_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    title VARCHAR(255) NOT NULL,
    total_amount BIGINT NOT NULL CHECK (total_amount >= 0),
    expense_date DATE DEFAULT CURRENT_DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 6. expense_items table
CREATE TABLE public.expense_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    expense_id UUID NOT NULL REFERENCES public.expenses(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    amount BIGINT NOT NULL CHECK (amount >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 7. item_splits table
CREATE TABLE public.item_splits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_id UUID NOT NULL REFERENCES public.expense_items(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    amount_owed BIGINT NOT NULL CHECK (amount_owed >= 0),
    UNIQUE(item_id, user_id)
);

-- 8. settlements table
CREATE TABLE public.settlements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    from_user UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    to_user UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    amount BIGINT NOT NULL CHECK (amount > 0),
    is_paid BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 9. Trigger to sync newly created Supabase Auth users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, name, phone, avatar_url)
  VALUES (
    new.id,
    COALESCE(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      'New Member'
    ),
    new.phone,
    new.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    avatar_url = EXCLUDED.avatar_url;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
```
