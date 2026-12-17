export const money = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(d) {
  const h = d.getHours() % 12 || 12;
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${pad(h)}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
}

export function parseDate(s) {
  const m = /^(\d{1,2}) (\w{3}) (\d{4}), (\d{1,2}):(\d{2}) ([AP]M)$/.exec(s || '');
  if (!m) return null;
  const hour = (Number(m[4]) % 12) + (m[6] === 'PM' ? 12 : 0);
  return new Date(Number(m[3]), MONTHS.indexOf(m[2]), Number(m[1]), hour, Number(m[5]));
}

export const ORDER_STATUS = {
  pending: { label: 'Pending', tone: 'info' },
  confirmed: { label: 'Confirmed', tone: 'success' },
  processing: { label: 'Packaging', tone: 'warning' },
  out_for_delivery: { label: 'Out For Delivery', tone: 'warning' },
  delivered: { label: 'Delivered', tone: 'success' },
  returned: { label: 'Returned', tone: 'danger' },
  failed: { label: 'Failed To Deliver', tone: 'danger' },
  canceled: { label: 'Canceled', tone: 'danger' },
};

export const STATUS_CARDS = [
  { key: 'pending', label: 'Pending', icon: '/admin/icons/pending.png', tone: 'primary' },
  { key: 'confirmed', label: 'Confirmed', icon: '/admin/icons/confirmed.png', tone: 'success' },
  { key: 'processing', label: 'Packaging', icon: '/admin/icons/packaging.png', tone: 'danger' },
  { key: 'out_for_delivery', label: 'Out For Delivery', icon: '/admin/icons/out-of-delivery.png', tone: 'success' },
  { key: 'delivered', label: 'Delivered', icon: '/admin/icons/delivered.png', tone: 'primary' },
  { key: 'canceled', label: 'Canceled', icon: '/admin/icons/canceled.png', tone: 'danger' },
  { key: 'returned', label: 'Returned', icon: '/admin/icons/returned.png', tone: 'warning' },
  { key: 'failed', label: 'Failed to deliver', icon: '/admin/icons/failed-to-deliver.png', tone: 'danger' },
];

export function exportCsv(filename, header, rows) {
  const esc = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
