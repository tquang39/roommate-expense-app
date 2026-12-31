-- migration: Enable Row Level Security (RLS) lockdown for server-only access
-- =============================================================================
-- all database reads/writes go through Next.js Server Components & Server Actions
-- authenticated with SUPABASE_SERVICE_ROLE_KEY after UUID + PIN validation.
-- enabling RLS with no anon/authenticated policies enforces default-deny on PostgREST.

-- 1. enable RLS on all 7 public tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;

-- 2. restrict atomic expense RPC strictly to service_role (revoke default PUBLIC execute)
REVOKE EXECUTE ON FUNCTION public.create_expense_with_splits(
    UUID,
    UUID,
    VARCHAR,
    BIGINT,
    DATE,
    JSONB
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_expense_with_splits(
    UUID,
    UUID,
    VARCHAR,
    BIGINT,
    DATE,
    JSONB
) TO service_role;