# 🚀 BÀI 1 (MỨC 2): TYPESCRIPT THỰC CHIẾN CHO DỰ ÁN
> **Mục tiêu:** Hiểu bản chất của TypeScript, không bị rối mắt trước các cú pháp kiểu dữ liệu (`type`, `interface`), và biết cách định nghĩa kiểu cho các bảng dữ liệu của Roommate Expense App.

---

## 1. 🛡️ TypeScript thực chất là gì?

- **JavaScript thuần:** Bạn có thể gán nhầm số tiền thành một đoạn chữ: `let amount = 500000; amount = "nam tram nghin";` ➔ Chương trình không báo lỗi ngay, nhưng khi đem đi cộng trừ thì app bị sập (bug).
- **TypeScript:** Giống như một **"người bảo vệ" (Type Checker)** đứng kè kè bên cạnh bạn. Nếu bạn định nghĩa `amount: number` mà vô tình gán chữ vào, trình soạn thảo sẽ **báo lỗi đỏ gạch chân ngay lập tức** trước cả khi bạn chạy app!

---

## 2. 🔤 Các kiểu dữ liệu nguyên thủy cơ bản

```typescript
const appName: string = "Roommate Expense"; // Chuỗi văn bản
const totalMembers: number = 3;             // Số nguyên hoặc số thực
const isSettled: boolean = false;           // Đúng / Sai
const tags: string[] = ["Ăn uống", "Nhà trọ"]; // Mảng các chuỗi
```

---

## 3. 📋 `interface` và `type` — Định nghĩa cấu trúc Bảng dữ liệu

Khi làm việc với các bảng Database Supabase, chúng ta tạo các `interface` để TypeScript biết chính xác bảng đó có những cột nào:

```typescript
// 1. Kiểu dữ liệu cho Thành viên (users)
export interface User {
  id: string;
  name: string;
  phone?: string;          // Dấu ? nghĩa là trường này có thể có hoặc null
  bank_code?: string;
  bank_account?: string;
  bank_holder_name?: string;
  avatar_url?: string;
}

// 2. Kiểu dữ liệu cho Hóa đơn (expenses)
export interface Expense {
  id: string;
  group_id: string;
  paid_by: string;         // ID của người trả tiền
  title: string;
  total_amount: number;
  expense_date: string;
  created_at: string;
}

// 3. Kiểu dữ liệu cho một lượt Chia tiền (item_splits)
export interface ItemSplit {
  id: string;
  item_id: string;
  user_id: string;
  amount_owed: number;
}
```

---

## 4. 🧩 Khai báo kiểu cho Props của React Component

Khi viết Component, việc định nghĩa kiểu cho `Props` giúp bạn luôn biết chắc chắn Component đó cần truyền vào những dữ liệu gì:

```tsx
interface ExpenseCardProps {
  title: string;
  amount: number;
  payerName: string;
  date: string;
  onDelete?: () => void; // Hàm không nhận tham số, không trả về giá trị
}

export function ExpenseCard({ title, amount, payerName, date, onDelete }: ExpenseCardProps) {
  return (
    <div className="p-4 border rounded-xl flex justify-between items-center">
      <div>
        <h4 className="font-bold text-gray-800">{title}</h4>
        <p className="text-xs text-gray-500">{payerName} • {date}</p>
      </div>
      <div className="text-right">
        <span className="font-bold text-emerald-600">{amount.toLocaleString('vi-VN')} đ</span>
      </div>
    </div>
  );
}
```

---

## 💡 Bí quyết học TypeScript không bị nản:
> Đừng cố gắng viết những kiểu dữ liệu phức tạp, nâng cao. Hãy xem TypeScript đơn thuần là **bản mô tả rõ ràng xem biến này là số, chữ hay một bảng dữ liệu nào**.
