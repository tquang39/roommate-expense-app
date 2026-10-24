# 📌 PROJECT BRIEF & MASTER CHECKLIST — ROOMMATE EXPENSE APP
> Tài liệu tổng hợp toàn bộ bức tranh dự án: Ý tưởng & Phạm vi MVP, Tech Stack, Thiết kế hệ thống (User Flow & DB) và Tiến độ thực thi.
> Mỗi khi bắt đầu phiên làm việc mới, hãy nhìn vào file này để biết chúng ta đang ở đâu và cần làm gì tiếp theo.

---

## 1. 🎯 Định hình Ý tưởng & Phạm vi MVP (Chống Scope Creep)

### 1.1. Bài toán cốt lõi (Problem Statement)
Giải quyết sự rắc rối khi **chia tiền sinh hoạt chung (phòng trọ) hoặc đi ăn uống, du lịch, chơi thể thao theo nhóm**:
- Hóa đơn thực tế thường **pha trộn**: vừa có các khoản **chia đều cho cả nhóm**, vừa có những **món tách riêng** cho một vài người (VD: đi siêu thị chung nhưng có người mua ké đồ cá nhân; đi ăn chung nhưng tiền bia chỉ chia cho người uống).
- Khi có nhiều người ứng tiền qua lại nhiều lần, việc tính nhẩm "ai nợ ai bao nhiêu" rất rối — cần thuật toán **tối giản số lần chuyển khoản** và **tạo mã VietQR đúng số tiền** để thanh toán nhanh.

### 1.2. Danh sách Tính năng MVP v1.0 (Bắt buộc hoàn thành trước)
> Nguyên tắc: Chỉ tập trung hoàn thành 4 tính năng cốt lõi này để app chạy được trọn vẹn 1 vòng đời từ lúc tạo nhóm đến lúc trả nợ xong.

1. **Quản lý Nhóm & Thành viên (Group & Members):**
   - Đăng nhập, tạo nhóm sinh hoạt/chuyến đi, mời/thêm thành viên vào nhóm (Direct join).
   - Cập nhật thông tin ngân hàng cá nhân (`bank_code`, `bank_account`) để nhận tiền qua QR.
2. **Ghi nhận Khoản chi Linh hoạt 3 cấp độ (Flexible Expense Logging):**
   - **Cấp 1:** Nhập tổng bill, chọn người trả tiền trước (`paid_by`), chia đều cho cả nhóm.
   - **Cấp 2 & 3:** Bóc tách các món riêng trong bill (`expense_items`) và tích chọn đích danh những ai chịu tiền món đó (`item_splits`).
3. **Thuật toán Cân đối & Tối giản Công nợ (`calculator.ts`):**
   - Tự động tính cán cân ròng (**Net Balance**: ai đang dương tiền, ai đang âm tiền).
   - Rút gọn các khoản nợ chéo thành số giao dịch chuyển khoản ít nhất có thể.
4. **Đối soát Thanh toán & Tích hợp VietQR (Settlement):**
   - Tự động sinh mã QR chuyển khoản chuẩn Napas247 kèm sẵn số tiền và nội dung.
   - Xác nhận thanh toán 2 chiều: Người nợ bấm *"Đã chuyển"* (`pending`) ➔ Chủ nợ bấm *"Đã nhận tiền"* (`is_paid = true`).

### 1.3. Hộp chờ Ý tưởng Mở rộng — Backlog v1.5 & v2.0 (Để dành sau MVP)
> Các ý tưởng rất hay từ `Các ý tưởng tức thì.txt`, được cất vào đây để không làm chậm tiến độ v1.0:

- [ ] **Chế độ "Chia Bill Nhanh" (Quick Split - Không cần tài khoản/nhóm):** Dành cho buổi đi ăn/chơi thể thao vãng lai. Chủ bill nhập tên bill, ngày, số lượng/tên người, tùy chỉnh số tiền từng người và xuất nhanh mã VietQR (1 mã QR gắn sẵn tiền nếu chia đều, hoặc QR tài khoản kèm bảng kê nếu mỗi người một mức).
- [ ] **Quản lý Chi tiêu Cá nhân tích hợp (Personal Expense Dashboard):** Khi bạn trả bill chung hoặc tham gia chia bill, phần tiền thực tế của riêng bạn tự động được ghi nhận vào biểu đồ thống kê chi tiêu cá nhân theo danh mục (ăn uống, thể thao, sinh hoạt...).
- [ ] **Cài đặt PWA hoàn chỉnh & Thông báo (Push Notification):** Cài app ra màn hình chính iOS/Android, nhắc nợ tự động.
- [ ] **Quét hóa đơn tự động (OCR) & Đa tiền tệ (USD/VNĐ):** Dành cho giai đoạn thương mại hóa / du lịch nước ngoài.

---

## 2. 🛠️ Lựa chọn Tech Stack (Công nghệ sử dụng)

Dự án đã được khởi tạo với bộ công nghệ tối ưu cho tốc độ phát triển cá nhân, chi phí $0 ở giai đoạn đầu và dễ nâng cấp thương mại hóa sau này:

| Tầng (Layer) | Công nghệ đã chọn | Phiên bản / Trạng thái | Lý do lựa chọn cho dự án này |
|---|---|---|---|
| **Frontend & UI** | **Next.js (App Router)** + **React** + **Tailwind CSS** + **Lucide Icons** | Next `16.3.2`, React `19.2.8`, Tailwind `v4` | Dựng giao diện nhanh, hỗ trợ sẵn cấu trúc PWA cho cả iOS/Android mà không cần viết 2 app riêng biệt. |
| **Ngôn ngữ** | **TypeScript** | `v5` | Kiểm soát chặt kiểu dữ liệu tiền nong, hóa đơn (`src/types/index.ts`), hạn chế lỗi tính toán sai. |
| **Backend & Database** | **Supabase** (PostgreSQL + Auth + SSR) | `@supabase/supabase-js` & `@supabase/ssr` | Thay thế việc phải tự dựng server Spring Boot từ đầu; có sẵn PostgreSQL chuẩn quan hệ và Google Login/Auth. |
| **Tích hợp ngoài** | **VietQR QuickLink API** | Chuẩn Napas 247 (Miễn phí) | Tạo ảnh QR chuyển khoản động chỉ bằng URL, không cần đăng ký cổng thanh toán phức tạp. |
| **Hạ tầng & Hosting** | **GitHub** (Source) + **Vercel** (Deploy) | Gói Free Hobby | Tích hợp tự động với Next.js: mỗi lần push code lên GitHub là tự động cập nhật web. |

---

## 3. 📐 Thiết kế Khung Tài liệu Nhanh (Project Brief / Tech Spec)

### 3.1. Luồng Người Dùng (User Flow & Sơ đồ Màn hình)
Khớp trực tiếp với cấu trúc thư mục trong `src/app/`:

```mermaid
flowchart LR
    A["1. Đăng nhập\n/login"] --> B["2. Trang chủ (Danh sách Nhóm)\n/"]
    B -- "Tạo nhóm mới" --> B
    B -- "Chọn 1 nhóm" --> C["3. Dashboard Nhóm\n/groups/[id]"]
    C -- "Xem Net Balance & Gợi ý trả nợ" --> D["4. Modal VietQR & Xác nhận trả nợ"]
    C -- "Bấm '+ Thêm khoản chi'" --> E["5. Tạo Khoản Chi Mới\n/groups/[id]/expenses/new"]
    E -- "Nhập bill chung + Tách món riêng" --> C
```

### 3.2. Sơ đồ Cơ sở Dữ liệu (Database Schema — 7 Bảng)
> Chi tiết từng cột và SQL Script khởi tạo nằm tại: [docs/database-schema.md](./database-schema.md)
> Các TypeScript Interface tương ứng nằm tại: [src/types/index.ts](../src/types/index.ts)

1. **`users`**: Hồ sơ người dùng + Thông tin nhận tiền (`bank_code`, `bank_account`, `bank_holder_name`).
2. **`groups`**: Thông tin nhóm phòng trọ / chuyến đi.
3. **`group_members`**: Bảng trung gian gắn `users` vào `groups` kèm quyền `ADMIN` hoặc `MEMBER`.
4. **`expenses`**: Hóa đơn tổng (`title`, `total_amount`, `paid_by`, `expense_date`).
5. **`expense_items`**: Các món hàng con bên trong hóa đơn (dùng khi cần tách món riêng hoặc chia đều).
6. **`item_splits`**: Chi tiết từng người phải chịu bao nhiêu tiền (`amount_owed`) cho từng `expense_item`.
7. **`settlements`**: Lịch sử trả nợ giữa 2 người (`from_user`, `to_user`, `amount`, `is_paid`).

### 3.3. Các Quy tắc Nghiệp vụ & Điểm Cần Chốt Trước Khi Code
> Chi tiết xem tại: [docs/product-decisions.md](./product-decisions.md)

- **Đơn vị tiền tệ:** VNĐ (`BIGINT`), làm tròn đến đơn vị `1.000đ`.
- **Xác nhận trả nợ:** Bắt buộc **Người nhận tiền (Chủ nợ)** hoặc **Admin** bấm xác nhận đã nhận thì công nợ mới hoàn tất (`is_paid = true`).
- **Sửa/Xóa khoản chi cũ:** Hiển thị cảnh báo và tự động tính lại toàn bộ Net Balance của nhóm.
- **Quy tắc làm tròn:** ✅ Đã chốt — Làm tròn lên đến bội số 1.000đ gần nhất (`Math.ceil`), phần dôi ra người thanh toán trước (`paid_by`) được hưởng.
- ⚠️ **Điểm còn mở cần chốt khi làm `/login`:** Dùng *Google OAuth* hay *Email/Password (Magic Link)* trên Supabase?

---

## 4. 🗺️ Lộ trình Thực thi & Bảng Theo dõi Tiến độ (Execution Roadmap)

### 🟢 Pha 1: Setup, Khung Dự Án & Kiến Thức Nền
- [x] Khởi tạo dự án Next.js + TypeScript + Tailwind CSS + Supabase SDK.
- [x] Thiết kế 7 bảng CSDL và viết sẵn câu lệnh SQL khởi tạo (`docs/database-schema.md`).
- [x] Định nghĩa toàn bộ TypeScript Interfaces (`src/types/index.ts`).
- [x] Viết các hàm tiện ích định dạng tiền tệ & ngày tháng (`src/lib/utils.ts`).
- [x] Cấu hình Supabase Client cho Browser & Server (`src/lib/supabase/client.ts`, `server.ts`) và biến môi trường `.env.local`.
- [x] Thiết lập quy tắc AI kèm cặp lập trình (`.agents/skills/pair-programming/SKILL.md` & `AGENTS.md`).
- [x] **Bước 1.1:** Khởi tạo 7 bảng trên Supabase Dashboard & kiểm tra kết nối qua `.env.local` thành công.
- [x] **Bước 1.2:** Ôn tập và nắm vững 3 bài nền tảng trong `learning/muc-1-nen-tang/` (HTML/CSS Flexbox, JS ES6 Array methods, React Component/Props/State/Effect).

### 🟡 Pha 2: Logic Thuần, Kết nối Dữ liệu & Nghiệp vụ Cốt lõi (Làm theo chế độ Kèm cặp)
- [ ] **Bước 2.1 — Thuật toán Cốt lõi (Logic thuần, chưa cần UI):**
  - Chốt quy tắc làm tròn tiền lẻ.
  - Viết hàm tính Net Balance và thuật toán rút gọn nợ trong `src/modules/settlement/calculator.ts`.
  - Chạy thử với dữ liệu mẫu (Mock data) để hiểu rõ dòng chảy dữ liệu.
- [ ] **Bước 2.2 — Luồng Đọc/Ghi Nhóm (Group Read/Write Flow):**
  - Xây dựng giao diện Trang chủ (`src/app/page.tsx`) hiển thị danh sách nhóm và Form tạo nhóm mới.
  - Xây dựng trang Dashboard Nhóm (`src/app/groups/[id]/page.tsx`) hiển thị thành viên và tổng quan công nợ.
- [ ] **Bước 2.3 — Luồng Xác thực (Authentication):**
  - Hoàn thiện trang Đăng nhập (`src/app/(auth)/login/page.tsx`) và cập nhật thông tin ngân hàng cá nhân.
- [ ] **Bước 2.4 — Nghiệp vụ Tạo Khoản Chi 3 cấp độ (`src/app/groups/[id]/expenses/new/page.tsx`):**
  - Cấp 1: Nhập bill chia đều.
  - Cấp 2 & 3: Thêm món lẻ (`expense_items`) và chọn người chia riêng (`item_splits`).
- [ ] **Bước 2.5 — Đối soát Trả nợ & VietQR:**
  - Tạo component hiển thị mã VietQR tự động từ kết quả của `calculator.ts`.
  - Xử lý nút *"Đã chuyển"* và *"Xác nhận đã nhận"* lưu vào bảng `settlements`.

### 🔵 Pha 3: Bảo mật, Tối ưu PWA & Deploy Thực tế
- [ ] Thiết lập Row Level Security (RLS) trên Supabase để bảo mật dữ liệu giữa các nhóm.
- [ ] Cấu hình `manifest.json` & icon chuẩn PWA để cài ra màn hình chính điện thoại.
- [ ] Đưa ứng dụng lên **Vercel**, dùng thử thực tế với các bạn cùng phòng/nhóm bạn và thu thập phản hồi.
