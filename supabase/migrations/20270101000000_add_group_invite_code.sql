-- =============================================================================
-- Migration: Add 8-character unique invite_code to public.groups
-- =============================================================================

ALTER TABLE public.groups ADD COLUMN IF NOT EXISTS invite_code VARCHAR(8); 

CREATE OR REPLACE FUNCTION public.generate_group_invite_code()
RETURNS VARCHAR(8)
LANGUAGE plpgsql
VOLATILE
AS $$
DECLARE
    v_alphabet CONSTANT TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- loai bo cac ky tu de tranh nham lan (khong co I, O, 0, 1)
    v_bytes BYTEA;
    v_code TEXT;
    v_i INT;
BEGIN
    LOOP
        v_bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex'); -- tao 16 byte ngau nhien
        v_code := '';
        FOR v_i IN 0..7 LOOP
            v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, v_i) % 32) + 1, 1); -- tao ma 8 ky tu
        END LOOP;
        IF NOT EXISTS (SELECT 1 FROM public.groups WHERE invite_code = v_code) THEN
            EXIT; -- thoat vong lap neu ma khong trung
        END IF;
    END LOOP;

    RETURN v_code;
END;
$$;

UPDATE public.groups
SET invite_code = public.generate_group_invite_code() -- sinh ma moi cho cac nhom chua co ma
WHERE invite_code IS NULL;

ALTER TABLE public.groups
ALTER COLUMN invite_code SET NOT NULL, -- dat rang buoc not null cho cot invite_code
ALTER COLUMN invite_code SET DEFAULT public.generate_group_invite_code(); -- dat gia tri mac dinh cho cot invite_code


CREATE UNIQUE INDEX IF NOT EXISTS idx_groups_invite_code ON public.groups(invite_code); -- tao index duy nhat tren invite_code de tranh trung lap khi sinh ma moi
