# 🚀 BÀI 3 (MỨC 2): NEXT.JS APP ROUTER & ĐIỀU HƯỚNG TRANG
> **Mục tiêu:** Hiểu cách Next.js quản lý trang bằng thư mục (File-system Routing), phân biệt Server Components và Client Components (`"use client"`), và cách chuyển trang mượt mà.

---

## 1. 📁 Cấu trúc thư mục định tuyến (File-system Routing)

Trong Next.js App Router (thư mục `app/`), **tên thư mục chính là đường dẫn URL** trên trình duyệt:

| Cấu trúc file | Đường dẫn URL tương ứng | Chức năng |
|---|---|---|
| `app/page.tsx` | `/` (Trang chủ) | Danh sách các nhóm & Tổng quan nợ |
| `app/login/page.tsx` | `/login` | Trang đăng nhập tài khoản |
| `app/groups/new/page.tsx` | `/groups/new` | Trang tạo nhóm phòng trọ mới |
| `app/groups/[id]/page.tsx` | `/groups/123` | Chi tiết phòng trọ cụ thể (ID động) |
| `app/layout.tsx` | Toàn bộ ứng dụng | Khung bọc chung (chứa Navbar, Font chữ, Theme) |

---

## 2. ⚡ Server Components vs Client Components (`"use client"`)

Đây là điểm cải tiến quan trọng nhất của Next.js:

### 2.1. Server Components (Mặc định trong Next.js)
- **Chạy ở đâu:** Chạy trực tiếp trên máy chủ (Server) rồi gửi HTML hoàn chỉnh về trình duyệt.
- **Ưu điểm:** Tải trang siêu nhanh, bảo mật tuyệt đối (có thể truy vấn thẳng database mà không sợ lộ key).
- **Hạn chế:** **Không thể** dùng `useState`, `useEffect`, hoặc bắt sự kiện `onClick`.

### 2.2. Client Components (Khai báo `"use client"` ở dòng đầu tiên)
- **Chạy ở đâu:** Chạy trên trình duyệt của người dùng.
- **Khi nào bắt buộc phải dùng:** Khi bạn cần tương tác với người dùng (bấm nút `onClick`, gõ ô nhập liệu `onChange`, dùng `useState`, mở Popup modal).

```tsx
"use client"; // 👈 Bắt buộc phải có dòng này ở đầu file nếu dùng useState / onClick

import { useState } from "react";

export default function AddExpenseButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <button onClick={() => setIsOpen(true)}>
      Thêm hóa đơn
    </button>
  );
}
```

---

## 3. 🧭 Chuyển trang mượt mà với `<Link>`

Tuyệt đối **không dùng thẻ `<a href="...">`** truyền thống vì nó sẽ reload lại toàn bộ trang làm mất trạng thái. Hãy dùng component `<Link>` của Next.js:

```tsx
import Link from "next/link";

export function GroupItem({ id, name }: { id: string; name: string }) {
  return (
    <Link 
      href={`/groups/${id}`}
      className="p-4 border rounded-xl hover:bg-slate-50 flex justify-between items-center transition"
    >
      <span className="font-semibold text-gray-800">{name}</span>
      <span className="text-gray-400">➔</span>
    </Link>
  );
}
```

---

## 4. 🔀 Trang động (Dynamic Route: `app/groups/[id]/page.tsx`)

Khi người dùng bấm vào một nhóm bất kỳ, URL sẽ có dạng `/groups/grp_302` hoặc `/groups/grp_dalat`. 
Next.js truyền `id` này vào qua thuộc tính `params`:

```tsx
export default async function GroupDetailPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params;

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold">Chi tiết Nhóm ID: {id}</h1>
      {/* Tải dữ liệu các hóa đơn thuộc nhóm này từ Supabase */}
    </div>
  );
}
```
