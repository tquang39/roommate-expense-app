# HƯỚNG DẪN ĐỊNH HƯỚNG & LỘ TRÌNH PHÁT TRIỂN DỰ ÁN
## ROOMMATE EXPENSE (CHIA TIỀN SINH HOẠT & DU LỊCH)

---

## 1. 📊 Đánh giá hiện trạng dự án

Dự án hiện tại ở trạng thái **khởi tạo nền móng cơ bản** (`create-next-app`):

- `app/page.tsx` — Vẫn là giao diện mặc định của Next.js, chưa có UI/logic nghiệp vụ.
- `src/lib/supabase.ts` — Đã cấu hình khởi tạo client Supabase ở mức cơ bản.
- `src/lib/calculator.ts` — File trống, chưa có thuật toán tính toán chia tiền/rút gọn công nợ.
- **Database:** Chưa tạo Schema, Table hay Row Level Security (RLS) trên Supabase.
- **Components & Pages:** Chưa xây dựng luồng xác thực (Auth), quản lý nhóm hay tạo hóa đơn.

> **Tổng kết:** Bạn đã có bản đặc tả nghiệp vụ rất chi tiết và đúng trọng tâm, nhưng phần mã nguồn thực thi đang ở vạch xuất phát (zero code).

---

## 2. 🎯 Phương pháp tiếp cận: "Học trước hay vừa làm vừa học?"

### 👉 Câu trả lời: **VỪA LÀM VỪA HỌC — CÓ CHIẾN LƯỢC**

1. **Không học lý thuyết dàn trải trước:** Không ai học thuộc hết tài liệu của toàn bộ Tech Stack rồi mới làm. Học lý thuyết không qua thực hành sẽ quên ngay sau vài ngày.
2. **Cần chuẩn bị kiến thức nền tảng tối thiểu:** Giúp bạn đọc hiểu code, không bị hoảng loạn khi debug hay copy-paste mà không hiểu bản chất.
3. **Độ phức tạp phù hợp:** Dự án này có độ phức tạp vừa vặn (State management + Database quan hệ + Logic thuật toán thuần), rất lý tưởng để rèn luyện tư duy lập trình thực tế.

---

## 3. 📚 Khung kiến thức tối thiểu cần chuẩn bị

### 🟢 Mức 1 — Bắt buộc phải hiểu khái niệm (Dành 2 - 3 ngày đọc lướt & hiểu tư duy)

| Chủ đề | Trọng tâm cần nắm | Tài liệu tham khảo |
|---|---|---|
| **HTML + CSS cơ bản** | Thẻ ngữ nghĩa, Flexbox, Grid, Responsive cơ bản | W3Schools, FreeCodeCamp |
| **JavaScript hiện đại (ES6+)** | Biến (`let`/`const`), Array methods (`map`, `filter`, `reduce`), Object destructuring, `async/await`, Arrow function | [javascript.info](https://javascript.info) (Phần 1 & 2) |
| **React Fundamentals** | Khái niệm Component, Props (truyền dữ liệu), State (`useState`), Side Effects (`useEffect`), Xử lý sự kiện (Event Handlers) | [react.dev](https://react.dev/learn) |

---

### 🟡 Mức 2 — Học tới đâu tra cứu tới đó (Trong quá trình làm)

| Công nghệ | Khi nào cần tra cứu |
|---|---|
| **TypeScript** | Khi bắt gặp interface, type, cú pháp khai báo kiểu (hiểu đơn giản là "rào chắn" tránh lỗi sai kiểu dữ liệu). |
| **Tailwind CSS** | Khi viết giao diện (UI) — tra cứu tên class trực tiếp trên [tailwindcss.com](https://tailwindcss.com). |
| **Next.js App Router** | Khi phân trang và cấu trúc layout (`page.tsx`, `layout.tsx`, Server/Client Components). |
| **Supabase** | Khi thao tác CRUD dữ liệu (`select`, `insert`, `update`, `delete`). |
| **Lucide Icons / PWA / VietQR** | Để sau cùng khi các tính năng cốt lõi (Core) đã chạy hoàn chỉnh. |

---

## 4. 🗺️ Lộ trình triển khai từng bước (Step-by-step Roadmap)

```
Bước 1: Thiết kế Database (Supabase)
  ↓
Bước 2: Xây dựng UI & Đọc dữ liệu mẫu
  ↓
Bước 3: Form tạo nhóm & Thêm thành viên
  ↓
Bước 4: Nhập khoản chi (Expense Core)
  ↓
Bước 5: Thuật toán Net Balance & Rút gọn nợ
  ↓
Bước 6: Hoàn tất thanh toán & QR Code
  ↓
Bước 7: Tối ưu PWA & Trải nghiệm
```

### 🔹 Bước 1: Thiết kế Database trên Supabase Dashboard
- Tạo các bảng theo đặc tả: `users`, `groups`, `group_members`, `expenses`, `expense_items`, `item_splits`, `settlements`.
- Thiết lập khóa ngoại (Foreign Keys) để liên kết các bảng.
- **Mục tiêu học tập:** Hiểu về cơ sở dữ liệu quan hệ (RDBMS), quan hệ 1-N, N-N.

### 🔹 Bước 2: Hiển thị danh sách nhóm (Read Flow)
- Tạo trang danh sách nhóm với dữ liệu giả (mock data) trước để dựng khung UI bằng Tailwind.
- Thay thế bằng truy vấn lấy dữ liệu thật từ Supabase.
- **Mục tiêu học tập:** Hiểu cách React gọi API, quản lý trạng thái loading/error, cấu trúc layout Next.js.

### 🔹 Bước 3: Tạo nhóm mới & Thêm thành viên (Write Flow)
- Xây dựng Form nhập liệu, xử lý validate và lưu dữ liệu vào Supabase.
- **Mục tiêu học tập:** Xử lý sự kiện Form, Two-way binding, INSERT mutation.

### 🔹 Bước 4: Nghiệp vụ ghi nhận khoản chi (Flexible Expense Logging - Cốt lõi)
Chia nhỏ thành 3 cấp độ:
1. **Cấp 1:** Nhập hóa đơn tổng, chia đều cho tất cả thành viên trong nhóm.
2. **Cấp 2:** Thêm danh sách các món hàng riêng (`expense_items`).
3. **Cấp 3:** Chọn đích danh ai cùng chia tiền cho từng món (`item_splits`).
- **Mục tiêu học tập:** Quản lý State phức tạp (Nested State), tính toán động trên giao diện trước khi submit.

### 🔹 Bước 5: Thuật toán Cân đối tài chính & Tối giản công nợ
- Triển khai logic tính cán cân ròng (**Net Balance**) của từng người trong `src/lib/calculator.ts`.
- Áp dụng thuật toán Greedy / Min-Cost Flow để rút gọn giao dịch về mức tối thiểu (N - 1).
- **Mục tiêu học tập:** Tư duy thuật toán, xử lý mảng và toán tử trong TypeScript thuần (không phụ thuộc UI).

### 🔹 Bước 6: Đối soát (Settlement) & Tích hợp VietQR
- Xây dựng chức năng ghi nhận trả nợ giữa 2 người.
- Tự động tạo link ảnh VietQR chuẩn Napas 247 theo cú pháp:
  `https://img.vietqr.io/image/<BANK_CODE>-<ACCOUNT_NO>-compact.png?amount=<AMOUNT>&addInfo=<CONTENT>`
- **Mục tiêu học tập:** Tích hợp Third-party API, hiển thị Dynamic Media.

### 🔹 Bước 7: Nâng cấp PWA & Hoàn thiện
- Cấu hình file `manifest.json` và Service Worker để cài đặt được trên điện thoại.
- Hoàn thiện Responsive cho mobile.

---

## 5. ⚠️ Các điểm còn thiếu cần bổ sung trong Tài liệu Đặc tả

| Hạng mục thiếu | Rủi ro / Tác động | Giải pháp đề xuất |
|---|---|---|
| **Cơ chế Xác thực (Authentication)** | Đặc tả có bảng `users` nhưng chưa chốt luồng đăng nhập (Email OTP / Google OAuth / Phone). | Khuyên dùng **Supabase Auth (Google Login hoặc Magic Link)** vì dễ triển khai nhất. |
| **Chính sách Row Level Security (RLS)** | Thiếu RLS thì dữ liệu giữa các nhóm phòng trọ có thể bị lộ chéo cho nhau. | Viết RLS rule: *User chỉ được đọc/ghi dữ liệu của nhóm mà họ là thành viên*. |
| **Sơ đồ luồng người dùng (User Flow)** | Dễ bị lạc hướng khi code giao diện vì không rõ màn hình nào điều hướng sang màn hình nào. | Phác thảo sơ đồ flow: *Mở app ➔ Login ➔ Chọn nhóm ➔ Dashboard nhóm ➔ Nút Thêm chi tiêu / Thanh toán*. |
| **Quy tắc làm tròn tiền lẻ** | Ví dụ: 100.000 VNĐ chia 3 người = 33.333,33... VNĐ. Ai là người gánh 1 đồng dư? | Định nghĩa quy tắc: *Làm tròn đến 1.000đ hoặc gán phần dư cho người tạo hóa đơn / người trả tiền*. |
| **Quản lý dữ liệu Offline** | PWA đòi hỏi trải nghiệm liền mạch nhưng Supabase cần kết nối mạng. | Ưu tiên chạy tốt Online trước, xem Offline caching là tính năng nâng cao giai đoạn 2. |

---

## 6. 💡 Lời khuyên dành cho bạn

1. **Không cầu toàn ngay từ đầu:** Code chạy được và đúng nghiệp vụ quan trọng hơn code đẹp ở giai đoạn đầu. Bạn sẽ tự biết cách tối ưu khi hiểu sâu hơn.
2. **Tập trung đơn nhiệm:** Mỗi buổi chỉ tập trung vào đúng một việc (VD: hôm nay chỉ làm xong bảng Supabase, ngày mai chỉ làm form tạo nhóm). Tránh vừa học style Tailwind vừa loay hoay cấu hình database.
3. **Chủ động đặt câu hỏi:** Khi bị nghẽn (stuck) ở một lỗi quá 30 phút, hãy tra cứu hoặc yêu cầu giải thích cơ chế thay vì ngồi đoán mò.
4. **Giữ tinh thần "Core first":** Tính năng chia tiền và tính nợ là trái tim của ứng dụng. Hãy hoàn thành nó trước khi nghĩ đến giao diện lộng lẫy hay tính năng phụ trợ.
