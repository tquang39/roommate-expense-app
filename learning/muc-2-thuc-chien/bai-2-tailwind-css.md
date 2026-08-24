# 🚀 BÀI 2 (MỨC 2): TAILWIND CSS THỰC CHIẾN - TỐI ƯU MOBILE-FIRST
> **Mục tiêu:** Hiểu tư duy Utility-First của Tailwind CSS, ghi nhớ các nhóm class phổ biến nhất để tự tay dựng giao diện ứng dụng chia tiền chuẩn đẹp trên điện thoại.

---

## 1. 🎨 Tư duy "Utility-First" của Tailwind CSS

Thay vì bạn phải nghĩ tên class như `.my-custom-expense-box-container` rồi mở file CSS viết 10 dòng, Tailwind cung cấp sẵn hàng nghìn **viên gạch nhỏ (Utility classes)**. Bạn chỉ việc ghép chúng thẳng vào `className`.

---

## 2. 📐 Bảng tra cứu các Class Tailwind thường dùng nhất trong dự án

### 2.1. Bố cục & Flexbox (Layout)
| Class Tailwind | CSS tương đương | Giải thích thực tế |
|---|---|---|
| `flex` | `display: flex;` | Bật dàn hàng |
| `flex-col` | `flex-direction: column;` | Xếp dọc từ trên xuống |
| `items-center` | `align-items: center;` | Căn giữa theo chiều cao |
| `justify-between` | `justify-content: space-between;` | Dạt đều 2 đầu (trái/phải) |
| `justify-center` | `justify-content: center;` | Căn chính giữa |
| `gap-3` | `gap: 12px;` | Khoảng cách đều 12px giữa các phần tử con |

### 2.2. Khoảng cách & Kích thước (Spacing & Sizing)
| Class Tailwind | Giải thích | Ví dụ sử dụng |
|---|---|---|
| `p-4` | Padding 16px (đệm trong) | Đệm viền trong của thẻ Card |
| `px-4 py-2` | Đệm ngang 16px, đệm dọc 8px | Chuẩn đẹp cho các nút bấm (Button) |
| `mb-4` | Margin-bottom 16px (đẩy dưới) | Cách các khối ra xa nhau |
| `w-full` | `width: 100%;` | Nút bấm tràn hết chiều ngang điện thoại |
| `max-w-md` | Chiều rộng tối đa 448px | Giúp giao diện co gọn đẹp như app di động trên màn hình máy tính |

### 2.3. Màu sắc & Chữ (Colors & Typography)
| Class Tailwind | Giải thích |
|---|---|
| `text-lg font-bold` | Chữ to (18px) và in đậm |
| `text-sm text-gray-500` | Chữ nhỏ (14px) màu xám mờ (phù hợp dòng chú thích, ngày tháng) |
| `text-emerald-600` | Chữ màu xanh lá (dành cho người được nhận lại tiền) |
| `text-rose-600` | Chữ màu đỏ hồng (dành cho người đang nợ tiền) |
| `bg-indigo-600 text-white` | Nền xanh tím nổi bật, chữ trắng (dành cho nút hành động chính) |

### 2.4. Viền, Bo góc & Đổ bóng (Borders & Shadows)
| Class Tailwind | Giải thích |
|---|---|
| `rounded-2xl` | Bo tròn góc mượt mà kiểu iOS / Android hiện đại |
| `border border-gray-100` | Viền xám siêu mỏng tạo cảm giác tinh tế |
| `shadow-sm` hoặc `shadow-md` | Đổ bóng nhẹ làm nổi khối thẻ Card lên khỏi nền |

---

## 3. 📱 Thiết kế Mobile-First (Tối ưu cho màn hình điện thoại)

Trong dự án Roommate Expense, người dùng chủ yếu mở app bằng điện thoại để quét mã QR hoặc ghi hóa đơn ngay tại quán.

### Mẫu khung chuẩn cho màn hình Mobile-First:
```tsx
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    // Nền xám nhạt toàn màn hình, căn giữa nội dung vào khung điện thoại (max-w-md)
    <div className="min-h-screen bg-slate-50 flex justify-center">
      <main className="w-full max-w-md bg-white min-h-screen p-4 pb-24 shadow-lg flex flex-col">
        {children}
      </main>
    </div>
  );
}
```

---

## 4. ✨ Hiệu ứng tương tác: `hover`, `active`, `transition`
- `hover:bg-indigo-700`: Đổi màu khi rê chuột.
- `active:scale-95`: Tạo hiệu ứng **lún nhẹ** khi ngón tay bấm vào nút bấm trên điện thoại.
- `transition`: Giúp mọi chuyển động đổi màu/co giãn diễn ra êm ái.

```tsx
<button className="w-full bg-indigo-600 hover:bg-indigo-700 active:scale-95 transition text-white font-bold py-3.5 rounded-xl shadow-md flex items-center justify-center gap-2">
  ➕ Tạo khoản chi mới
</button>
```
