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

> ✅ **Đã chốt:** Làm tròn lên đến bội số **1.000đ** gần nhất (`Math.ceil`). Người thanh toán trước (`paid_by`) được hưởng phần chênh lệch dôi ra (coi như tiền công trả trước).

- **Công thức tính phần mỗi người:**
  `Math.ceil((amount / memberCount) / 1000) * 1000`
- **Ví dụ thực tế:**
  - Hóa đơn **100.000đ** chia cho **3 người**:
    - Mỗi người tính: `ceil(33.333 / 1000) * 1000` = **34.000đ**.
    - 3 người × 34.000đ = 102.000đ.
    - Người trả trước (`paid_by`) bỏ 100.000đ, thu về đủ thì được dôi **2.000đ**.
  - Nếu chia chẵn (VD: 90.000đ / 3 người = 30.000đ): Giữ nguyên đúng 30.000đ/người.

---

## 7. Các Quyết định Còn Đang Mở (Open Decisions)

| Chủ đề | Trạng thái |
|---|---|
| Quy tắc làm tròn tiền lẻ | ✅ Đã chốt (Làm tròn lên 1.000đ, người trả trước hưởng dôi) |
| Luồng đăng nhập (Google / Email OTP / Phone) | ⏳ Chưa chốt |
| Thông báo (Push notification / In-app only) | ⏳ Chưa chốt — Phase 2 |
| OCR chụp hóa đơn tự động | ⏳ Phase 2 |
