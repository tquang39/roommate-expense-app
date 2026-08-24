/**
 * Format so tien sang dinh dang VND co dau phan cach.
 * Vi du: 100000 -> "100.000 d"
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(amount) + ' d'
}

/**
 * Format ngay thang sang dinh dang dd/mm/yyyy.
 * Vi du: "2026-08-20" -> "20/08/2026"
 */
export function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-')
  return `${day}/${month}/${year}`
}

/**
 * Tinh so tien tuyet doi (bo dau am).
 */
export function absoluteAmount(amount: number): number {
  return Math.abs(amount)
}
