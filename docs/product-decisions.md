# Product Decisions — Roommate Expense App

Record of finalized product and domain rules. Consult this document before implementing business logic to keep behavior consistent.

---

## 1. Roles & Permissions

| Action | MEMBER | ADMIN |
| --- | --- | --- |
| View group balance overview | Yes | Yes |
| Add a new expense | Yes | Yes |
| Edit / delete own expenses | Yes | Yes |
| Edit / delete other members' expenses | No | Yes |
| Invite additional members | Yes | Yes |
| Remove a member from the group | No | Yes |
| Rename / delete the group | No | Yes |
| Confirm receipt of another member's payment | No | Yes (*) |

> (*) See Section 3 for the two-step settlement confirmation flow.

---

## 2. Invite Flow

- **Phase 1 (Private groups):** Direct join — invited members join the group immediately without admin approval.
- **Phase 2 (Public release):** Revisit admin approval if requested by real-world user feedback.

---

## 3. Settlement Confirmation Flow

- When a **debtor** completes a bank transfer and marks it as *"Sent"*:
  - Status becomes `pending` (awaiting confirmation).
  - The **creditor** is notified.
- Only the **creditor** confirms *"Received"*:
  - At that point `is_paid = true`, and the transfer is deducted from net balances.
- **Rationale:** Prevents debtors from unilaterally clearing balances before funds actually arrive.

---

## 4. Edit & Delete Expense

- Editing or deleting an existing expense displays a confirmation dialog:
  - *"This change will recalculate all group balances. Are you sure you want to continue?"*
- After confirmation, all member net balances are recalculated automatically.
- Undo is out of scope for Phase 1.

---

## 5. Currency

- **Phase 1:** **VND (Vietnamese Dong)** only.
  - Stored as `BIGINT` (integer values, no decimals).
  - Minimum rounding unit: **1,000 VND**.
- **Phase 2:** Consider multi-currency support (e.g., USD) for international group trips.

---

## 6. Rounding Rule

> **Finalized:** Round individual shares **up** to the nearest **1,000 VND** (`Math.ceil`). The member who paid upfront (`paid_by`) keeps any rounding surplus.

- **Formula:** `Math.ceil((amount / memberCount) / 1000) * 1000`
- **Example:**
  - **100,000 VND** split among **3 members**:
    - Each share: `ceil(33.333 / 1000) * 1000` = **34,000 VND**.
    - Total collected: `3 × 34,000` = **102,000 VND**.
    - The payer (`paid_by`) fronts 100,000 VND and retains the **2,000 VND** rounding surplus.
  - Exact multiples (e.g., `90,000 / 3 = 30,000 VND`) remain unchanged.

---

## 7. Open Decisions

| Topic | Status |
| --- | --- |
| Fractional rounding rule | Finalized (round up to 1,000 VND; payer keeps surplus) |
| Authentication method (Google / Email OTP / Phone) | Open |
| Notifications (push vs. in-app only) | Deferred — Phase 2 |
| Receipt OCR parsing | Deferred — Phase 2 |
