# 📘 BÀI 3: TƯ DUY CỐT LÕI CỦA REACT (COMPONENTS, PROPS, STATE, EFFECTS)
> **Mục tiêu:** Hiểu cơ chế hoạt động của React, cách chia nhỏ giao diện thành các Component, truyền dữ liệu bằng Props, quản lý trạng thái tương tác với `useState` và tải dữ liệu với `useEffect`.

---

## 1. 🧩 Tư duy Component: "Xây dựng Web như lắp Lego"

Trong lập trình web truyền thống, bạn viết 1 file HTML dài hàng nghìn dòng. 
Trong **React**, bạn chia giao diện thành nhiều **mảnh ghép nhỏ độc lập** gọi là **Component**.

### Đặc điểm của Component:
- Là một hàm JavaScript trả về giao diện JSX (`return <div>...</div>`).
- **Tên Component bắt buộc phải viết hoa chữ cái đầu** (VD: `ExpenseCard`, `Navbar`, `GroupList`).
- Có thể tái sử dụng nhiều lần ở nhiều nơi khác nhau.

```tsx
// Định nghĩa 1 Component nút bấm:
function PrimaryButton({ label, onClick }) {
  return (
    <button 
      onClick={onClick}
      className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-blue-700"
    >
      {label}
    </button>
  );
}

// Tái sử dụng ở nơi khác:
<PrimaryButton label="Tạo nhóm mới" onClick={handleCreateGroup} />
<PrimaryButton label="Xác nhận trả nợ" onClick={handlePay} />
```

---

## 2. 📬 Props (Properties): Truyền dữ liệu từ Cha xuống Con

Props giống như việc bạn **truyền tham số vào một hàm**. Component cha có thể gửi bất kỳ dữ liệu nào (chữ, số, mảng, object) xuống cho Component con hiển thị.

```tsx
// 1. Component Con: Nhận dữ liệu thông qua tham số (props)
function MemberCard({ name, role, amount }) {
  return (
    <div className="border p-3 rounded-lg flex justify-between">
      <div>
        <p className="font-bold">{name}</p>
        <span className="text-xs text-gray-500">{role}</span>
      </div>
      <p className={amount >= 0 ? "text-green-600" : "text-red-600"}>
        {amount.toLocaleString('vi-VN')} VNĐ
      </p>
    </div>
  );
}

// 2. Component Cha: Truyền dữ liệu vào như thuộc tính HTML
export default function RoommateList() {
  return (
    <div className="space-y-2">
      <MemberCard name="Đỗ Nhật Quang" role="Trưởng phòng" amount={400000} />
      <MemberCard name="Nguyễn Linh Chi" role="Thành viên" amount={-300000} />
    </div>
  );
}
```

---

## 3. 🧠 State (`useState`): "Bộ nhớ tương tác" của giao diện

Giao diện web tĩnh chỉ đọc thông tin. Nhưng khi người dùng **bấm nút**, **gõ bàn phím** hay **tick chọn món**, dữ liệu sẽ thay đổi.
`useState` chính là **bộ nhớ** giúp React biết khi nào dữ liệu đổi để **tự động vẽ lại màn hình**.

### Cú pháp:
```tsx
import { useState } from 'react';

const [stateValue, setStateFunction] = useState(initialValue);
```

### Ví dụ thực tế: Bộ đếm số lượng người chia tiền:
```tsx
import { useState } from 'react';

export default function SplitCounter() {
  // Khởi tạo state memberCount = 3
  const [memberCount, setMemberCount] = useState(3);

  return (
    <div className="p-4 border rounded-xl flex items-center gap-4">
      <p>Số người chia tiền: <strong>{memberCount}</strong></p>
      
      {/* Khi bấm nút, gọi setMemberCount để cập nhật số mới */}
      <button 
        onClick={() => setMemberCount(memberCount + 1)}
        className="px-3 py-1 bg-gray-200 rounded"
      >
        + Thêm người
      </button>
      
      <button 
        onClick={() => setMemberCount(memberCount > 1 ? memberCount - 1 : 1)}
        className="px-3 py-1 bg-gray-200 rounded"
      >
        - Bớt người
      </button>
    </div>
  );
}
```

---

## 4. ⚡ Xử lý sự kiện (Event Handling)

Trong React, bạn gán hành động trực tiếp vào thẻ HTML:
- `onClick={fn}`: Khi người dùng bấm chuột / chạm màn hình.
- `onChange={fn}`: Khi người dùng gõ vào ô `<input>`.
- `onSubmit={fn}`: Khi người dùng bấm nút Gửi Form.

```tsx
function AmountInput() {
  const [amount, setAmount] = useState("");

  const handleChange = (e) => {
    // e.target.value là chữ người dùng vừa gõ vào ô input
    setAmount(e.target.value);
  };

  return (
    <div>
      <input 
        type="number" 
        placeholder="Nhập số tiền..." 
        value={amount}
        onChange={handleChange}
        className="border p-2 rounded"
      />
      <p>Số tiền bạn nhập: {amount ? Number(amount).toLocaleString('vi-VN') : 0} VNĐ</p>
    </div>
  );
}
```

---

## 5. 🔄 Side Effects (`useEffect`): Tải dữ liệu tự động

`useEffect` là nơi bạn đặt các đoạn code chạy **tự động sau khi Component xuất hiện trên màn hình** (phổ biến nhất là gọi API kéo dữ liệu từ Supabase về).

```tsx
import { useState, useEffect } from 'react';

export default function GroupDashboard() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Đoạn code này sẽ tự động kích hoạt 1 lần duy nhất khi vừa mở trang
    async function loadData() {
      setLoading(true);
      // Giả lập gọi API Supabase:
      const dataFromDb = [
        { id: 1, name: "Phòng Trọ 302" },
        { id: 2, name: "Chuyến đi Đà Lạt" }
      ];
      setGroups(dataFromDb);
      setLoading(false);
    }

    loadData();
  }, []); // Mảng rỗng [] nghĩa là: "Chỉ chạy 1 lần khi trang vừa tải"

  if (loading) return <p>Đang tải danh sách nhóm...</p>;

  return (
    <ul>
      {groups.map(g => <li key={g.id}>{g.name}</li>)}
    </ul>
  );
}
```

---

## ✍️ Tóm tắt 4 trụ cột của React:
1. **Component:** Chia nhỏ giao diện thành hàm.
2. **Props:** Truyền dữ liệu từ trên xuống dưới.
3. **State (`useState`):** Lưu trữ dữ liệu động, thay đổi là UI tự cập nhật.
4. **Effect (`useEffect`):** Kéo dữ liệu từ database khi khởi động trang.
