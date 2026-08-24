# 📘 BÀI 2: JAVASCRIPT HIỆN ĐẠI (ES6+) & CÁC HÀM XỬ LÝ TÍNH TIỀN
> **Mục tiêu:** Nắm vững các cú pháp JavaScript hiện đại bắt buộc phải dùng trong React/Next.js, làm chủ các hàm duyệt mảng (`map`, `filter`, `reduce`) để thực hiện các bài toán chia tiền và tính nợ.

---

## 1. 🔑 Các cú pháp ES6+ bắt buộc phải biết

### 1.1. Khai báo biến: `const` vs `let` (Tuyệt đối không dùng `var`)
- `const` (Constant): Dùng cho dữ liệu **không bị gán lại**. Trong React, 90% biến bạn khai báo sẽ là `const`.
- `let`: Dùng khi giá trị của biến cần thay đổi (ví dụ: biến đếm trong vòng lặp).

```javascript
const appName = "Roommate Expense"; // Không thể gán appName = "Khác"
let totalCount = 0;
totalCount = totalCount + 1; // Hợp lệ
```

---

### 1.2. Arrow Function (Hàm mũi tên `() => {}`)
Cách viết hàm ngắn gọn, trực quan và dễ truyền vào các hàm khác:

```javascript
// Cách viết truyền thống:
function calculateShare(total, memberCount) {
  return total / memberCount;
}

// Cách viết hiện đại (Arrow Function):
const calculateShare = (total, memberCount) => total / memberCount;

console.log(calculateShare(300000, 3)); // 100000
```

---

### 1.3. Destructuring (Bóc tách dữ liệu nhanh)
Giúp bạn lấy các thuộc tính ra khỏi Object hoặc Mảng mà không cần gõ lặp đi lặp lại:

```javascript
const user = {
  id: "usr_quang",
  name: "Đỗ Nhật Quang",
  bankCode: "MB",
  accountNo: "0987654321"
};

// Thay vì: const name = user.name; const bankCode = user.bankCode;
// Ta bóc tách một dòng duy nhất:
const { name, bankCode, accountNo } = user;

console.log(`Chuyển khoản cho ${name} qua ngân hàng ${bankCode}: ${accountNo}`);
```

---

### 1.4. Template Literals (Ghép chuỗi bằng dấu huyền `` ` ``)
Dùng dấu phím số 1 (Backtick `` ` ``) và cú pháp `${biến}` để ghép chuỗi và tạo link VietQR cực kỳ nhanh:

```javascript
const bankCode = "MB";
const accountNo = "0987654321";
const amount = 500000;
const note = "Tien phong thang 8";

// Tạo link QR động:
const qrUrl = `https://img.vietqr.io/image/${bankCode}-${accountNo}-compact.png?amount=${amount}&addInfo=${encodeURIComponent(note)}`;
```

---

### 1.5. Spread Operator (`...` - Toán tử rải)
Dùng để sao chép mảng/object hoặc cập nhật thêm phần tử mà không làm thay đổi mảng gốc:

```javascript
const members = ["Quang", "Bình"];
// Thêm "Chi" vào danh sách:
const updatedMembers = [...members, "Chi"]; // ["Quang", "Bình", "Chi"]
```

---

## 2. 🧮 4 Hàm xử lý Mảng (Array Methods) - Trái tim của ứng dụng chia tiền

Giả sử chúng ta có danh sách chi tiêu trong phòng trọ như sau:

```javascript
const expenses = [
  { id: 1, title: "Siêu thị WinMart", amount: 500000, payer: "Quang", isSettled: false },
  { id: 2, title: "Tiền điện nước", amount: 900000, payer: "Bình", isSettled: true },
  { id: 3, title: "Nước ngọt & Snack", amount: 150000, payer: "Chi", isSettled: false }
];
```

---

### 2.1. `.map()` — Biến đổi từng phần tử trong danh sách
> Dùng để biến đổi dữ liệu thô thành một mảng mới (Trong React, dùng để vẽ ra danh sách thẻ Card).

```javascript
// Lấy ra danh sách các tiêu đề hóa đơn:
const titles = expenses.map(item => item.title);
console.log(titles); // ["Siêu thị WinMart", "Tiền điện nước", "Nước ngọt & Snack"]
```

---

### 2.2. `.filter()` — Lọc dữ liệu theo điều kiện
> Dùng để tìm kiếm hoặc lọc ra danh sách thỏa mãn điều kiện.

```javascript
// Lọc ra các hóa đơn CHƯA thanh toán xong:
const pendingExpenses = expenses.filter(item => item.isSettled === false);
console.log(pendingExpenses.length); // 2 hóa đơn
```

---

### 2.3. `.reduce()` — Tính tổng gom tất cả về một giá trị duy nhất
> Dùng để tính tổng tiền cả phòng đã tiêu trong tháng.

```javascript
// Tính tổng tiền: sum bắt đầu từ 0, qua mỗi vòng cộng dồn item.amount
const totalSpent = expenses.reduce((sum, item) => sum + item.amount, 0);

console.log(`Tổng tiền phòng đã tiêu: ${totalSpent.toLocaleString('vi-VN')} VNĐ`);
// "Tổng tiền phòng đã tiêu: 1.550.000 VNĐ"
```

---

### 2.4. `.find()` — Tìm kiếm phần tử đầu tiên khớp điều kiện
```javascript
// Tìm thông tin hóa đơn có id = 2:
const bill = expenses.find(item => item.id === 2);
console.log(bill.title); // "Tiền điện nước"
```

---

## 3. ⏳ Xử lý bất đồng bộ (`async / await`)

Khi bạn gửi yêu cầu lên Database Supabase, máy chủ cần một khoảng thời gian (vài mili-giây) để xử lý và phản hồi. Cú pháp `async / await` giúp code chạy theo thứ tự tuần tự dễ hiểu:

```javascript
// Hàm bất đồng bộ có chữ async ở đầu:
const fetchGroupExpenses = async (groupId) => {
  try {
    console.log("Đang lấy dữ liệu từ Supabase...");
    
    // await: Máy tính sẽ dừng ở dòng này chờ Supabase trả về dữ liệu xong mới chạy tiếp
    const response = await supabase.from('expenses').select('*').eq('group_id', groupId);
    
    console.log("Đã nhận dữ liệu:", response.data);
    return response.data;
  } catch (error) {
    console.error("Lỗi khi tải dữ liệu:", error);
  }
};
```

---

## ✍️ Bài tập thực hành tự đánh giá

Cho mảng dữ liệu các thành viên:
```javascript
const roommates = [
  { name: "Quang", balance: 400000 },
  { name: "Bình", balance: -100000 },
  { name: "Chi", balance: -300000 }
];
```

1. Dùng hàm `.filter()` để lấy ra danh sách **những người đang nợ tiền** (`balance < 0`).
2. Dùng hàm `.map()` để in ra câu thông báo cho mỗi người nợ dạng: `"Bình đang nợ 100.000đ"`.
