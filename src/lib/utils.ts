/**
 * Formats a numeric amount as a VND string with thousands separators.
 * Example: 100000 -> "100.000 ₫"
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(amount) + '\u00A0₫'
}

/**
 * Formats an ISO date string (yyyy-mm-dd) as dd/mm/yyyy.
 * Example: "2026-08-20" -> "20/08/2026"
 */
export function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-')
  return `${day}/${month}/${year}`
}

/**
 * Returns the absolute value of a numeric amount.
 */
export function absoluteAmount(amount: number): number {
  return Math.abs(amount)
}
