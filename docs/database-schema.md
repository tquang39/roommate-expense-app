# 🗄️ DATABASE SCHEMA & DATA MODEL
> Tài liệu chi tiết về 7 bảng CSDL Supabase (PostgreSQL), mối quan hệ và đoạn mã khởi tạo SQL hoàn chỉnh.

---

## 1. Sơ đồ Quan hệ Thực thể (ERD)

```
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

## 2. Chi tiết 7 Bảng Cốt lõi

### 2.1. `users` (Hồ sơ người dùng & Tài khoản nhận tiền)
- `id` (UUID, PK): Khóa chính, tham chiếu tới `auth.users(id)`.
- `name` (VARCHAR): Họ và tên hiển thị.
- `phone` (VARCHAR): Số điện thoại.
- `bank_code` (VARCHAR): Mã ngân hàng theo chuẩn VietQR (VD: `MB`, `VCB`, `TCB`).
- `bank_account` (VARCHAR): Số tài khoản ngân hàng.
- `bank_holder_name` (VARCHAR): Tên in hoa trên thẻ ngân hàng.
- `avatar_url` (TEXT): Link ảnh đại diện lấy từ Google OAuth.
- `created_at` (TIMESTAMPTZ): Thời gian tạo.

### 2.2. `groups` (Nhóm sinh hoạt / Chuyến đi)
- `id` (UUID, PK): Mã định danh nhóm.
- `name` (VARCHAR): Tên nhóm (VD: "Phòng Trọ 302").
- `created_by` (UUID, FK): Người tạo nhóm (trỏ về `users.id`).
- `created_at` (TIMESTAMPTZ): Thời gian tạo.

### 2.3. `group_members` (Quan hệ Thành viên - Nhóm)
- `group_id` (UUID, FK): Khóa ngoại trỏ về `groups.id`.
- `user_id` (UUID, FK): Khóa ngoại trỏ về `users.id`.
- `role` (VARCHAR): Quyền hạn (`ADMIN` hoặc `MEMBER`).
- `joined_at` (TIMESTAMPTZ): Thời gian tham gia.
- *PK:* `(group_id, user_id)`

### 2.4. `expenses` (Hóa đơn tổng cộng)
- `id` (UUID, PK): Mã hóa đơn.
- `group_id` (UUID, FK): Nhóm phát sinh chi tiêu.
- `paid_by` (UUID, FK): Người bỏ tiền túi thanh toán trước.
- `title` (VARCHAR): Tiêu đề (VD: "Siêu thị WinMart").
- `total_amount` (BIGINT): Tổng tiền (VNĐ).
- `expense_date` (DATE): Ngày chi tiêu.
- `created_at` (TIMESTAMPTZ): Thời gian nhập.

### 2.5. `expense_items` (Bóc tách từng món trong hóa đơn)
- `id` (UUID, PK): Mã món hàng.
- `expense_id` (UUID, FK): Thuộc hóa đơn nào.
- `name` (VARCHAR): Tên món (VD: "Dầu ăn", "Mỹ phẩm riêng").
- `amount` (BIGINT): Giá trị món hàng (VNĐ).
- `created_at` (TIMESTAMPTZ): Thời gian tạo.

### 2.6. `item_splits` (Chi tiết người chịu tiền cho từng món)
- `id` (UUID, PK): Mã lượt chia.
- `item_id` (UUID, FK): Thuộc món hàng nào.
- `user_id` (UUID, FK): Người chịu tiền món này.
- `amount_owed` (BIGINT): Số tiền phải chịu.
- *UNIQUE:* `(item_id, user_id)`

### 2.7. `settlements` (Ghi nhận trả nợ & Chuyển khoản VietQR)
- `id` (UUID, PK): Mã giao dịch.
- `group_id` (UUID, FK): Thuộc nhóm nào.
- `from_user` (UUID, FK): Người chuyển khoản trả (Người nợ).
- `to_user` (UUID, FK): Người nhận tiền (Chủ nợ).
- `amount` (BIGINT): Số tiền chuyển.
- `is_paid` (BOOLEAN): Trạng thái (False = Đang chờ, True = Đã xác nhận).
- `created_at` (TIMESTAMPTZ): Thời gian tạo lệnh.

---

## 3. SQL Script Khởi tạo Toàn bộ (Full Initializer)

```sql
-- 1. BẬT EXTENSION UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. BẢNG USERS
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

-- 3. BẢNG GROUPS
CREATE TABLE public.groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 4. BẢNG GROUP_MEMBERS
CREATE TABLE public.group_members (
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    role VARCHAR(20) DEFAULT 'MEMBER' CHECK (role IN ('ADMIN', 'MEMBER')),
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    PRIMARY KEY (group_id, user_id)
);

-- 5. BẢNG EXPENSES
CREATE TABLE public.expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    paid_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    title VARCHAR(255) NOT NULL,
    total_amount BIGINT NOT NULL CHECK (total_amount >= 0),
    expense_date DATE DEFAULT CURRENT_DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 6. BẢNG EXPENSE_ITEMS
CREATE TABLE public.expense_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    expense_id UUID NOT NULL REFERENCES public.expenses(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    amount BIGINT NOT NULL CHECK (amount >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 7. BẢNG ITEM_SPLITS
CREATE TABLE public.item_splits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_id UUID NOT NULL REFERENCES public.expense_items(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    amount_owed BIGINT NOT NULL CHECK (amount_owed >= 0),
    UNIQUE(item_id, user_id)
);

-- 8. BẢNG SETTLEMENTS
CREATE TABLE public.settlements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    from_user UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    to_user UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    amount BIGINT NOT NULL CHECK (amount > 0),
    is_paid BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 9. TRIGGER ĐỒNG BỘ AUTH USER
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, name, phone, avatar_url)
  VALUES (
    new.id,
    COALESCE(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      'Thành viên mới'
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
