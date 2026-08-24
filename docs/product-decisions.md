# PRODUCT DECISIONS — Roommate Expense App
> Tài liệu ghi lại các quyết định sản phẩm đã được chốt. Mỗi khi code liên quan đến nghiệp vụ, hãy đọc file này trước để đảm bảo không mâu thuẫn.

---

## 1. Phân quyền Thành viên (Role & Permissions)

| Hành động | MEMBER | ADMIN |
|---|---|---|
| Xem tổng quan công nợ | ✅ | ✅ |
| Thêm khoản chi mới | ✅ | ✅ |
| Sửa / Xóa khoản chi của mình | ✅ | ✅ |
| Sửa / Xóa khoản chi của người khác | ❌ | ✅ |
| Mời thêm thành viên | ✅ | ✅ |
| Xóa thành viên khỏi nhóm | ❌ | ✅ |
| Đổi tên / Xóa nhóm | ❌ | ✅ |
| Xác nhận đã nhận thanh toán của người khác | ❌ | ✅ (*) |

> (*) Xem thêm mục 3 bên dưới.

---

## 2. Luồng Mời Thành viên (Invite Flow)

- **Phase 1 (Nội bộ):** Direct join — Được mời là vào nhóm ngay, không cần Admin duyệt.
- **Phase 2 (Thương mại hóa):** Xem xét thêm luồng Admin approval nếu có nhu cầu từ phản hồi người dùng thật.

---

## 3. Luồng Xác nhận Thanh toán (Settlement Confirmation)

- Khi **người nợ (VD: Chi)** chuyển khoản xong và bấm "Đã chuyển":
  - Trạng thái chuyển sang `pending` (Đang chờ xác nhận).
  - Hệ thống gửi thông báo đến **người nhận (VD: Quang)**.
- **Người nhận (Quang)** là người bấm xác nhận "Đã nhận tiền".
  - Lúc đó `is_paid = true`, công nợ mới được tính là hoàn tất.
- **Lý do:** Tránh trường hợp người nợ tự đánh dấu "đã trả" trong khi thực tế chưa chuyển khoản.

---

## 4. Sửa / Xóa Khoản chi Cũ (Edit & Delete Expense)

- Khi người dùng thao tác Sửa hoặc Xóa một khoản chi **đã tồn tại**:
  - Hệ thống hiển thị **hộp thoại cảnh báo** xác nhận trước khi thực hiện.
  - Nội dung cảnh báo gợi ý: *"Thay đổi này sẽ tính toán lại toàn bộ công nợ của nhóm. Bạn có chắc chắn không?"*
- Sau khi xác nhận, hệ thống **tự động tính lại Net Balance** của tất cả thành viên.
- Không có tính năng "undo" ở Phase 1.

---

## 5. Đơn vị Tiền tệ (Currency)

- **Phase 1:** Chỉ hỗ trợ **VNĐ (Việt Nam Đồng)**.
  - Lưu trữ bằng kiểu `BIGINT` (số nguyên, không có số thập phân).
  - Đơn vị nhỏ nhất: **1.000đ** (làm tròn khi chia tiền lẻ).
- **Phase 2:** Xem xét mở rộng sang USD hoặc đa tiền tệ nếu có nhu cầu từ nhóm đi du lịch nước ngoài.

---

## 6. Quy tắc Làm tròn Tiền lẻ (Rounding Rule)

> ⚠️ Chưa chốt — Cần quyết định trước khi viết `calculator.ts`

Ví dụ: 100.000đ chia đều cho 3 người = 33.333,33đ/người.

**Các phương án:**
- **A:** Làm tròn xuống đến 1.000đ, phần dư gán cho **người tạo hóa đơn**.
- **B:** Làm tròn xuống đến 1.000đ, phần dư gán cho **người trả tiền trước (paid_by)**.
- **C:** Phân bổ phần dư ngẫu nhiên cho 1 người trong danh sách.

---

## 7. Các Quyết định Còn Đang Mở (Open Decisions)

| Chủ đề | Trạng thái |
|---|---|
| Quy tắc làm tròn tiền lẻ | ⏳ Chưa chốt |
| Luồng đăng nhập (Google / Email OTP / Phone) | ⏳ Chưa chốt |
| Thông báo (Push notification / In-app only) | ⏳ Chưa chốt — Phase 2 |
| OCR chụp hóa đơn tự động | ⏳ Phase 2 |
