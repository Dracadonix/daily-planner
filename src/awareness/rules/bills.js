// Bill rule: a gentle heads-up before something is due. No banking, just dates.
import { daysBetween, shortDate, plural } from '../time.js';

/**
 * The next due date (YYYY-MM-DD) to give a heads-up about, or null.
 * Monthly bills: this month's due date if it's today or later and not yet paid
 * (paid = marked paid within 20 days before it), otherwise next month's.
 * A due day past the month's end uses the month's last day.
 * Yearly bills (renewals): the month and day of dueDate, every year.
 * One-off bills: their date until they're marked paid.
 */
export function nextDue(bill, today) {
  if (bill.repeat === 'none') return bill.dueDate && !bill.lastPaidAt ? bill.dueDate : null;
  if (bill.repeat === 'yearly') {
    if (!bill.dueDate) return null;
    const mmdd = bill.dueDate.slice(5);
    const y = Number(today.slice(0, 4));
    for (const yy of [y, y + 1]) {
      const last = new Date(yy, Number(mmdd.slice(0, 2)), 0).getDate();
      const due = `${yy}-${mmdd.slice(0, 2)}-${String(Math.min(Number(mmdd.slice(3)), last)).padStart(2, '0')}`;
      if (due < today) continue;
      // Paid within 60 days before this year's date counts as paid.
      const paid = bill.lastPaidAt && daysBetween(bill.lastPaidAt.slice(0, 10), due) <= 60 && bill.lastPaidAt.slice(0, 10) <= due;
      if (!paid) return due;
    }
    return null;
  }
  const [y, m] = today.split('-').map(Number);
  for (const offset of [0, 1, 2]) {
    const yy = y + Math.floor((m - 1 + offset) / 12);
    const mm = ((m - 1 + offset) % 12) + 1;
    const last = new Date(yy, mm, 0).getDate();
    const due = `${yy}-${String(mm).padStart(2, '0')}-${String(Math.min(bill.dueDay, last)).padStart(2, '0')}`;
    if (due < today) continue;
    const paid = bill.lastPaidAt && daysBetween(bill.lastPaidAt.slice(0, 10), due) <= 20;
    if (!paid) return due;
  }
  return null;
}

export function billsDue({ bills }, { today, settings }) {
  const out = [];
  for (const b of bills.filter((x) => !x.deletedAt)) {
    const due = nextDue(b, today);
    if (!due) continue;
    const days = daysBetween(today, due);
    if (days > settings.billDays || days < -settings.billDays) continue;
    out.push({
      key: `bill:${b.id}:${due}`,
      rule: 'bill',
      section: days < 0 ? 'attention' : 'coming',
      title: b.amount ? `${b.name} (${b.amount})` : b.name,
      detail: days < 0 ? `Was due ${shortDate(due)}` : days === 0 ? 'Due today' : `Due ${shortDate(due)}, in ${plural(days, 'day')}`,
      record: { store: 'bills', id: b.id },
      areas: [b.area],
      fingerprint: `${due}|${b.lastPaidAt ?? ''}`,
      sort: due,
    });
  }
  return out;
}
