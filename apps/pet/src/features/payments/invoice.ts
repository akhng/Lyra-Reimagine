/**
 * Monthly tax invoices for Lyra Pet's service fees (ADR 0004). Statement months are calendar
 * months in UTC ("YYYY-MM"). A month's tax invoice is issued on the 1st of the next month, once
 * its fees are final; until then the salon sees its fees so far.
 */
const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** The month after `month`, as "YYYY-MM". */
export function nextMonth(month: string): string {
  const m = MONTH.exec(month);
  if (!m) throw new Error("invalid month");
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]), 1));
  return d.toISOString().slice(0, 7);
}

/** The tax invoice's date of issue for `month`: the 1st of the next month, as "YYYY-MM-DD". */
export function invoiceIssueDate(month: string): string {
  return `${nextMonth(month)}-01`;
}

/** Whether the tax invoice for `month` has been issued, i.e. the month is over. */
export function invoiceIssued(month: string, thisMonth: string): boolean {
  return month < thisMonth;
}

/** "1 January 2027" for a "YYYY-MM-DD" calendar date. */
export function formatIssueDate(date: string): string {
  return new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}
