-- =============================================================================
-- Migration: Decouple users from Auth, add group PIN lock, FK indexes & atomic expense RPC
-- =============================================================================
-- Run this script in Supabase SQL Editor after the initial 7-table schema.

-- 1. Decouple public.users.id from auth.users(id) for auth-optional roommates
ALTER TABLE public.users 
    DROP CONSTRAINT IF EXISTS users_id_fkey;
ALTER TABLE public.users 
    ALTER COLUMN id SET DEFAULT uuid_generate_v4();
ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS auth_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (auth_id, name, phone, avatar_url)
    VALUES (
        NEW.id,
        COALESCE(
            NEW.raw_user_meta_data->>'full_name',
            NEW.raw_user_meta_data->>'name',
            'New Member'
        ),
        NEW.phone,
        NEW.raw_user_meta_data->>'avatar_url'
    )
    ON CONFLICT (auth_id) DO UPDATE SET 
        name = EXCLUDED.name,
        avatar_url = EXCLUDED.avatar_url;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Add optional hashed 4-digit PIN protection to public.groups
ALTER TABLE public.groups 
    ADD COLUMN IF NOT EXISTS pin_hash TEXT;

-- 3. Add B-Tree indexes on frequently queried foreign key columns
CREATE INDEX IF NOT EXISTS idx_group_members_user_id ON public.group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_expenses_group_id ON public.expenses(group_id);
CREATE INDEX IF NOT EXISTS idx_expenses_paid_by ON public.expenses(paid_by);
CREATE INDEX IF NOT EXISTS idx_expense_items_expense_id ON public.expense_items(expense_id);
CREATE INDEX IF NOT EXISTS idx_item_splits_item_id ON public.item_splits(item_id);
CREATE INDEX IF NOT EXISTS idx_item_splits_user_id ON public.item_splits(user_id);
CREATE INDEX IF NOT EXISTS idx_settlements_group_id ON public.settlements(group_id);

-- 4. Create atomic PL/pgSQL RPC function to insert an expense with its items and splits in one ACID transaction

CREATE OR REPLACE FUNCTION public.create_expense_with_splits(
    p_group_id UUID,
    p_paid_by UUID,
    p_title VARCHAR(255),
    p_total_amount BIGINT,
    p_expense_date DATE DEFAULT CURRENT_DATE,
    p_items JSONB DEFAULT '[]'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql 
AS $$
DECLARE
    v_expense_id UUID;
    v_item_id UUID;
    v_item JSONB;
    v_split JSONB;
BEGIN
    -- 1. Validate inputs
    IF p_title IS NULL OR BTRIM(p_title) = '' THEN
        RAISE EXCEPTION 'Expense title cannot be empty';
    END IF;

    IF p_total_amount IS NULL OR p_total_amount < 0 THEN
        RAISE EXCEPTION 'Total amount must be non-negative';
    END IF;

    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Expense items must be a non-empty JSON array';
    END IF;

    -- 2. Insert into expenses
    INSERT INTO public.expenses (group_id, paid_by, title, total_amount, expense_date)
    VALUES (
        p_group_id,
        p_paid_by, 
        BTRIM(p_title), 
        p_total_amount, 
        COALESCE(p_expense_date, CURRENT_DATE)
    )
    RETURNING id INTO v_expense_id;

    -- 3. Loop through items and their splits
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) 
    LOOP 
        IF v_item->'splits' IS NULL 
            OR jsonb_typeof(v_item->'splits') <> 'array' 
            OR jsonb_array_length(v_item->'splits') = 0 THEN
             RAISE EXCEPTION 'Each expense item must have a non-empty splits array';
        END IF;

        INSERT INTO public.expense_items (expense_id, name, amount)
        VALUES (
            v_expense_id,
            BTRIM(v_item->>'name'),
            (v_item->>'amount')::BIGINT
        ) 
        RETURNING id INTO v_item_id;

        FOR v_split IN SELECT * FROM jsonb_array_elements(v_item->'splits')
        LOOP
            INSERT INTO public.item_splits (item_id, user_id, amount_owed)
            VALUES (
                v_item_id,
                (v_split->>'user_id')::UUID,
                (v_split->>'amount_owed')::BIGINT
            );
        END LOOP;
    END LOOP;

    -- 4. Return newly created expense ID
    RETURN v_expense_id;
END;
$$;
