# 📘 BÀI 1: HTML, CSS & BỐ CỤC GIAO DIỆN (FLEXBOX)
> **Mục tiêu:** Hiểu cách xây dựng khung xương cho ứng dụng web, phân biệt các thẻ, làm chủ mô hình Box Model và nắm chắc kỹ thuật Flexbox để sắp xếp giao diện.

---

## 1. 🧱 HTML là gì? Các thẻ quan trọng nhất trong Web hiện đại

HTML (HyperText Markup Language) là **bộ khung xương** của trang web. Bạn không cần học thuộc hàng trăm thẻ, chỉ cần làm chủ 6 nhóm thẻ cốt lõi sau:

### 1.1. Thẻ chứa (Containers): `<div>` và `<section>`
- `<div>` (Division): Giống như **chiếc hộp rỗng**. Nó không có hình thù hay màu sắc gì cho đến khi bạn thêm style. Dùng để gom nhóm các phần tử lại với nhau.
- *Ví dụ:* Một thẻ Card hóa đơn là 1 `<div>` bao bọc bên ngoài.

### 1.2. Thẻ tiêu đề: `<h1>`, `<h2>`, `<h3>`
- `<h1>`: Tiêu đề quan trọng nhất (thường là tên trang, ví dụ: "Phòng Trọ 302").
- `<h2>`, `<h3>`: Tiêu đề phụ (ví dụ: "Danh sách hóa đơn", "Bảng nợ").

### 1.3. Thẻ văn bản: `<p>` và `<span>`
- `<p>` (Paragraph): Đoạn văn bản (tự động xuống dòng sau khi hết đoạn).
- `<span>`: Chữ ngắn nằm trên cùng một dòng, dùng khi bạn muốn tô màu riêng cho một chữ (ví dụ: số tiền `+400.000đ`).

### 1.4. Thẻ tương tác: `<button>` và `<input>`
- `<button>`: Nút bấm (Ví dụ: "Tạo nhóm mới", "Thanh toán VietQR").
- `<input>`: Ô nhập liệu (nhập số tiền, tên người, chọn ngày).

---

## 2. 📦 Mô hình Box Model (Bản chất của việc căn chỉnh khoảng cách)

Mọi phần tử trên trang web đều là một **chiếc hộp chữ nhật** bao gồm 4 lớp từ trong ra ngoài:

```
+------------------------------------------+
|                  MARGIN                  |  <- Đẩy xa các hộp bên ngoài
|   +----------------------------------+   |
|   |              BORDER              |   |  <- Đường viền bao quanh
|   |   +--------------------------+   |   |
|   |   |         PADDING          |   |   |  <- Đệm phồng bên trong
|   |   |   +------------------+   |   |   |
|   |   |   |     CONTENT      |   |   |   |  <- Chữ, Ảnh, Icon...
|   |   |   +------------------+   |   |   |
|   |   +--------------------------+   |   |
|   +----------------------------------+   |
+------------------------------------------+
```

### 💡 Phân biệt nhanh Padding và Margin:
* **`Padding` (Đệm trong):** Tăng diện tích bên trong chiếc hộp. Chữ không bị dính sát vào đường viền.
* **`Margin` (Cách ngoài):** Đẩy các hộp khác ra xa hộp này, tránh dính chùm vào nhau.

---

## 3. 🎯 Flexbox — "Chìa khóa vàng" để sắp xếp bố cục

Flexbox giúp bạn dàn các phần tử theo hàng ngang hoặc cột dọc một cách linh hoạt, tự co giãn theo kích thước màn hình điện thoại/máy tính.

### 3.1. Kích hoạt Flexbox
```css
.container {
  display: flex; /* Biến hộp này thành một Flex Container */
}
```

### 3.2. Hướng sắp xếp (`flex-direction`)
- `row` (Mặc định): Xếp các phần tử con **nằm ngang** từ trái qua phải.
- `column`: Xếp các phần tử con **nằm dọc** từ trên xuống dưới.

### 3.3. Căn chỉnh theo chiều chính (`justify-content`)
- `flex-start`: Dồn về đầu dòng.
- `center`: Căn chính giữa.
- `space-between`: **Dạt đều sang hai đầu mép** (Rất hay dùng: Tên món bên trái, Giá tiền bên phải).

### 3.4. Căn chỉnh theo chiều dọc (`align-items`)
- `center`: Canh đều tâm theo chiều cao, tránh tình trạng icon bị lệch so với dòng chữ.

### 3.5. Khoảng cách (`gap`)
- `gap: 12px;`: Tự động tạo khoảng cách 12px đều nhau giữa tất cả các con bên trong mà không cần chỉnh margin từng cái.

---

## 4. 🛠️ Ví dụ thực tế: Dựng một Thẻ Chi Tiêu (Expense Card)

Hãy xem đoạn mã HTML/CSS kết hợp tạo ra một thẻ hóa đơn trong phòng trọ:

```html
<!-- Khung Card bao ngoài -->
<div class="expense-card">
  <!-- Cụm bên trái: Icon + Tên bill + Người trả -->
  <div class="left-group">
    <div class="icon">🛒</div>
    <div>
      <h3 class="title">Đi siêu thị WinMart</h3>
      <p class="subtitle">Quang đã thanh toán</p>
    </div>
  </div>

  <!-- Cụm bên phải: Số tiền -->
  <div class="amount">+500.000đ</div>
</div>

<style>
  .expense-card {
    display: flex;
    justify-content: space-between; /* Đẩy cụm trái sang trái, số tiền sang phải */
    align-items: center;            /* Căn giữa theo chiều dọc */
    padding: 16px;                  /* Đệm bên trong */
    margin-bottom: 12px;            /* Cách thẻ bên dưới */
    border: 1px solid #e5e7eb;      /* Viền xám mỏng */
    border-radius: 12px;            /* Bo góc mềm mại */
    background-color: #ffffff;
  }

  .left-group {
    display: flex;
    align-items: center;
    gap: 12px;                      /* Cách icon và chữ 12px */
  }

  .title {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
  }

  .subtitle {
    margin: 0;
    font-size: 13px;
    color: #6b7280;
  }

  .amount {
    font-weight: bold;
    color: #16a34a;                 /* Màu xanh lá cho số tiền */
  }
</style>
```

---

## ✍️ Bài tập thực hành tự đánh giá

1. **Câu hỏi 1:** Nếu muốn xếp 3 nút bấm: `[Tất cả]`, `[Chưa trả]`, `[Đã trả]` nằm trên 1 hàng ngang cách đều nhau 8px, bạn cần những thuộc tính CSS nào?
2. **Câu hỏi 2:** Sự khác nhau lớn nhất khi đặt `padding: 20px` và `margin: 20px` cho một chiếc thẻ là gì?
