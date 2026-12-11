const wholeRupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const withPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * 149900 → "₹1,499"; 123450 → "₹1,234.50". For amounts in INR.
 * Never rounds: the price shown must be exactly the amount charged.
 */
export function money(amountInPaise: number): string {
  const formatter = amountInPaise % 100 === 0 ? wholeRupees : withPaise;
  return formatter.format(amountInPaise / 100);
}

// Dates are shown in Indian time wherever the admin is, so they match the
// website's receipts and the financial year.
const dateTime = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});
const dateOnly = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

/** "10 Dec 2026, 4:05 pm" (IST). */
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
/** "10 Dec 2026" (IST). */
export const formatDate = (iso: string) => dateOnly.format(new Date(iso));
