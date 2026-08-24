# 🚀 BÀI 4 (MỨC 2): SUPABASE THỰC CHIẾN (CRUD & AUTHENTICATION)
> **Mục tiêu:** Biết cách thao tác với Cơ sở dữ liệu Supabase bằng JavaScript (Thêm, Đọc, Sửa, Xóa) và tích hợp luồng Đăng nhập tài khoản bằng Google/Email.

---

## 1. 🔌 Khởi tạo Client Supabase

Trong dự án của bạn, client đã được cấu hình tại [src/lib/supabase.ts](file:///d:/Projects/roommate-expense-app/src/lib/supabase.ts):

```typescript
import { createBrowserClient } from '@supabase/ssr'

export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)
```

---

## 2. 🗄️ 4 Thao tác Dữ liệu cốt lõi (CRUD)

### 2.1. Đọc dữ liệu (READ / SELECT)
```typescript
// 1. Lấy tất cả các nhóm
const { data: groups, error } = await supabase
  .from('groups')
  .select('*')
  .order('created_at', { ascending: false }); // Xếp mới nhất lên đầu

// 2. Lấy chi tiết 1 hóa đơn kèm theo tên người trả
const { data: expense } = await supabase
  .from('expenses')
  .select(`
    id,
    title,
    total_amount,
    paid_by,
    users ( name, avatar_url )
  `)
  .eq('id', 'exp_winmart')
  .single(); // Lấy 1 bản ghi duy nhất
```

---

### 2.2. Thêm dữ liệu mới (CREATE / INSERT)
```typescript
// Thêm 1 hóa đơn mới vào bảng expenses
const { data, error } = await supabase
  .from('expenses')
  .insert({
    group_id: 'grp_302',
    paid_by: 'usr_quang',
    title: 'Tiền mạng Internet tháng 8',
    total_amount: 250000,
    expense_date: '2026-08-24'
  })
  .select(); // Trả về bản ghi vừa tạo
```

---

### 2.3. Cập nhật dữ liệu (UPDATE)
```typescript
// Cập nhật trạng thái trả nợ đã hoàn tất
const { error } = await supabase
  .from('settlements')
  .update({ is_paid: true })
  .eq('id', 'set_1');
```

---

### 2.4. Xóa dữ liệu (DELETE)
```typescript
// Xóa một hóa đơn (nhờ ON DELETE CASCADE, các món con trong expense_items sẽ tự xóa theo)
const { error } = await supabase
  .from('expenses')
  .delete()
  .eq('id', 'exp_winmart');
```

---

## 3. 🔐 Tích hợp Xác thực (Supabase Authentication)

### 3.1. Đăng nhập bằng Google (1 dòng lệnh duy nhất)
```typescript
const handleGoogleLogin = async () => {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`
    }
  });
};
```

### 3.2. Lấy thông tin người dùng đang đăng nhập
```typescript
const { data: { user } } = await supabase.auth.getUser();

if (user) {
  console.log("User ID:", user.id);
  console.log("Email:", user.email);
}
```

### 3.3. Đăng xuất (Sign Out)
```typescript
const handleLogout = async () => {
  await supabase.auth.signOut();
  window.location.href = '/login';
};
```

---

## 💡 Tóm tắt quy tắc làm việc với Supabase:
1. Luôn kiểm tra `error`: `if (error) console.error(error.message);`
2. Tận dụng tính năng `select('*, related_table(*)')` để lấy nhiều bảng lồng nhau trong 1 lần gọi.
3. Không bao giờ lưu mã bí mật `service_role_key` ở phía trình duyệt (chỉ dùng `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
