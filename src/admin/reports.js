import { deliveryMen } from './data/dashboard';
import { money, parseDate } from './format';

const SUMMARY = (o, label) => {
  const row = o.summary.find(([k]) => k.toLowerCase() === label.toLowerCase());
  if (!row) return 0;
  const n = parseFloat(String(row[1]).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

export const PERIODS = [
  ['all', 'All time'],
  ['year', 'This year'],
  ['30', 'Last 30 days'],
  ['7', 'Last 7 days'],
];

export function filterByPeriod(orders, period, now = new Date()) {
  if (period === 'all') return orders;
  return orders.filter((o) => {
    const d = parseDate(o.date);
    if (!d) return false;
    if (period === 'year') return d.getFullYear() === now.getFullYear();
    return now - d <= Number(period) * 86400000;
  });
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function monthly(orders, fn) {
  const years = orders.map((o) => parseDate(o.date)?.getFullYear()).filter(Boolean);
  const year = years.length ? Math.max(...years) : new Date().getFullYear();
  const data = MONTHS.map(() => 0);
  orders.forEach((o) => {
    const d = parseDate(o.date);
    if (d && d.getFullYear() === year) data[d.getMonth()] += fn(o);
  });
  return { labels: MONTHS, data: data.map((v) => Math.round(v * 100) / 100), year };
}

const valid = (orders) => orders.filter((o) => !['canceled', 'failed', 'returned'].includes(o.status));
const sales = (list) => valid(list).reduce((n, o) => n + o.total, 0);
const commissionOf = (o) => (o.vendorId ? o.total * 0.1 : 0);

function byKey(list, key, value) {
  const m = new Map();
  list.forEach((o) => {
    const k = key(o);
    if (k == null) return;
    m.set(k, (m.get(k) || 0) + value(o));
  });
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

function productStats(orders) {
  const m = new Map();
  valid(orders).forEach((o) => o.items.forEach((it) => {
    const cur = m.get(it.name) || { name: it.name, img: it.img, qty: 0, amount: 0, discount: 0, orders: 0 };
    cur.qty += it.qty;
    cur.amount += it.total;
    cur.discount += it.discount;
    cur.orders += 1;
    m.set(it.name, cur);
  }));
  return [...m.values()];
}

const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : '0.0%');

export const REPORTS = {
  business: {
    title: 'Business Overview', sub: 'Get a quick view of overall business performance and key movements.', section: 'Business KPIs',
    kpis: (d) => {
      const s = sales(d.orders);
      const earn = d.orders.filter((o) => !o.vendorId).reduce((n, o) => n + o.total, 0) + d.orders.reduce((n, o) => n + commissionOf(o), 0);
      const exp = d.orders.reduce((n, o) => n + SUMMARY(o, 'Coupon Discount') + SUMMARY(o, 'Extra discount'), 0);
      return [
        { label: 'Total Sales', value: money(s), link: ['Sales Overview', '/admin/analytics/sales'] },
        { label: 'Total Orders', value: d.orders.length, link: ['Order Overview', '/admin/analytics/orders'] },
        { label: 'Platform Earnings', value: money(earn), tone: 'success', note: 'Admin plus vendor earnings', link: ['Earnings Overview', '/admin/analytics/earnings'] },
        { label: 'Expenses', value: money(exp), tone: 'danger', link: ['Expense Report', '/admin/analytics/expenses'] },
        { label: 'Profit / Loss', value: money(earn - exp), tone: 'success', note: 'Tax collected is not income', link: ['P&L Report', '/admin/analytics/profit-loss'], highlight: true },
      ];
    },
    strip: (d) => [
      ['Order Pending', d.orders.filter((o) => o.status === 'pending').length, 'danger'],
      ['Product Request', 0],
      ['Refund Request', 4],
      ['Vendor Payout', 4],
      ['Deliveryman Payout', 1],
    ],
    chart: (d) => ({ title: 'Business Trends', sub: 'Track how each major metric changes over time', metrics: {
      Sales: monthly(valid(d.orders), (o) => o.total),
      Orders: monthly(d.orders, () => 1),
      'Profit / Loss': monthly(valid(d.orders), (o) => (o.vendorId ? commissionOf(o) : o.total)),
    } }),
  },
  modules: {
    title: 'Module Performance', sub: 'Compare how each business module is performing.', section: 'Module KPIs',
    kpis: (d) => [
      { label: 'Retail Sales', value: money(sales(d.orders)) },
      { label: 'Retail Orders', value: d.orders.length },
      { label: 'Wholesale Orders', value: 30 },
      { label: 'Live Auctions', value: 28 },
    ],
    table: (d) => ({ title: 'Module Breakdown', th: ['Module', 'Orders', 'Sales', 'Share of Orders'], rows: [
      ['Retail', d.orders.length, money(sales(d.orders)), pct(d.orders.length, d.orders.length + 30)],
      ['Wholesale', 30, money(0), pct(30, d.orders.length + 30)],
      ['Auction', 0, money(0), '0.0%'],
    ] }),
  },
  sales: {
    title: 'Sales Overview', sub: 'Understand how much you are selling and where it comes from.', section: 'Sales KPIs',
    kpis: (d) => {
      const gross = d.orders.reduce((n, o) => n + o.total, 0);
      const disc = d.orders.reduce((n, o) => n + SUMMARY(o, 'Item Discount') + SUMMARY(o, 'Coupon Discount'), 0);
      return [
        { label: 'Gross Sales', value: money(gross) },
        { label: 'Net Sales', value: money(sales(d.orders)), tone: 'success' },
        { label: 'Discounts', value: money(disc), tone: 'danger' },
        { label: 'Tax Collected', value: money(d.orders.reduce((n, o) => n + SUMMARY(o, 'VAT/Tax'), 0)) },
        { label: 'Shipping Fees', value: money(d.orders.reduce((n, o) => n + SUMMARY(o, 'Shipping Fee'), 0)) },
      ];
    },
    chart: (d) => ({ title: 'Sales Trend', metrics: { Sales: monthly(valid(d.orders), (o) => o.total) } }),
    table: (d) => ({ title: 'Sales by Store', th: ['Store', 'Orders', 'Sales'], rows: byKey(valid(d.orders), (o) => o.store, (o) => o.total).map(([k, v]) => [k, valid(d.orders).filter((o) => o.store === k).length, money(v)]) }),
  },
  orders: {
    title: 'Order Overview', sub: 'See order volume and how orders move through each status.', section: 'Order KPIs',
    kpis: (d) => [
      { label: 'Total Orders', value: d.orders.length },
      { label: 'Delivered', value: d.orders.filter((o) => o.status === 'delivered').length, tone: 'success' },
      { label: 'Pending', value: d.orders.filter((o) => o.status === 'pending').length },
      { label: 'Canceled', value: d.orders.filter((o) => o.status === 'canceled').length, tone: 'danger' },
      { label: 'Average Order Value', value: money(d.orders.length ? sales(d.orders) / valid(d.orders).length : 0) },
    ],
    chart: (d) => ({ title: 'Orders Trend', metrics: { Orders: monthly(d.orders, () => 1) }, count: true }),
    table: (d) => ({ title: 'Orders by Status', th: ['Status', 'Orders', 'Share'], rows: byKey(d.orders, (o) => o.status, () => 1).map(([k, v]) => [k.replace(/_/g, ' '), v, pct(v, d.orders.length)]) }),
  },
  products: {
    title: 'Product Overview', sub: 'Find your best and slowest moving products.', section: 'Product KPIs',
    kpis: (d) => [
      { label: 'Total Products', value: d.products.length },
      { label: 'Active Products', value: d.products.filter((p) => p.active).length, tone: 'success' },
      { label: 'Featured Products', value: d.products.filter((p) => p.featured).length },
      { label: 'Products Sold', value: productStats(d.orders).reduce((n, p) => n + p.qty, 0) },
    ],
    table: (d) => ({ title: 'Top Selling Products', th: ['Product', 'Orders', 'Qty Sold', 'Sales'], rows: productStats(d.orders).sort((a, b) => b.amount - a.amount).slice(0, 20).map((p) => [{ img: p.img, t: p.name }, p.orders, p.qty, money(p.amount)]) }),
  },
  stock: {
    title: 'Stock Health', sub: 'Keep an eye on products that need restocking.', section: 'Stock KPIs',
    kpis: (d) => [
      { label: 'In Stock', value: d.products.filter((p) => p.stock > 10).length, tone: 'success' },
      { label: 'Low Stock (≤ 10)', value: d.products.filter((p) => p.stock > 0 && p.stock <= 10).length, tone: 'danger' },
      { label: 'Out of Stock', value: d.products.filter((p) => p.stock <= 0).length, tone: 'danger' },
      { label: 'Total Units', value: d.products.reduce((n, p) => n + p.stock, 0).toLocaleString('en-US') },
    ],
    table: (d) => ({ title: 'Lowest Stock Products', th: ['Product', 'Unit Price', 'Stock', 'Status'], rows: [...d.products].sort((a, b) => a.stock - b.stock).slice(0, 20).map((p) => [{ img: p.img, t: p.name }, money(p.price), p.stock, p.stock <= 10 ? 'Low' : 'Healthy']) }),
  },
  users: {
    title: 'User Overview', sub: 'See how many people use your platform.', section: 'User KPIs',
    kpis: (d) => [
      { label: 'Total Customers', value: d.customers.length },
      { label: 'Active Customers', value: d.customers.filter((c) => c.active).length, tone: 'success' },
      { label: 'Total Vendors', value: d.vendors.length },
      { label: 'Delivery Men', value: deliveryMen.length },
    ],
    table: (d) => ({ title: 'User Breakdown', th: ['User Type', 'Total', 'Active'], rows: [
      ['Customers', d.customers.length, d.customers.filter((c) => c.active).length],
      ['Vendors', d.vendors.length, d.vendors.filter((v) => v.status === 'Active').length],
      ['Delivery Men', deliveryMen.length, deliveryMen.length],
    ] }),
  },
  customers: {
    title: 'Customer Report', sub: 'Know who your best customers are.', section: 'Customer KPIs',
    kpis: (d) => [
      { label: 'Total Customers', value: d.customers.length },
      { label: 'Ordering Customers', value: new Set(d.orders.map((o) => o.customer)).size },
      { label: 'Walk-in Orders', value: d.orders.filter((o) => /walk/i.test(o.customer)).length },
    ],
    table: (d) => ({ title: 'Top Customers', th: ['Customer', 'Orders', 'Total Spent'], rows: byKey(valid(d.orders), (o) => o.customer, (o) => o.total).slice(0, 20).map(([k, v]) => [k, d.orders.filter((o) => o.customer === k).length, money(v)]) }),
  },
  vendors: {
    title: 'Vendor Report', sub: 'Compare vendors by orders and earnings.', section: 'Vendor KPIs',
    kpis: (d) => [
      { label: 'Total Vendors', value: d.vendors.length },
      { label: 'Verified Vendors', value: d.vendors.filter((v) => v.verified).length, tone: 'success' },
      { label: 'Vendor Sales', value: money(sales(d.orders.filter((o) => o.vendorId))) },
      { label: 'Commission Earned', value: money(d.orders.reduce((n, o) => n + commissionOf(o), 0)), tone: 'success' },
    ],
    table: (d) => ({ title: 'Vendor Performance', th: ['Vendor', 'Orders', 'Sales', 'Commission'], rows: d.vendors.map((v) => {
      const list = valid(d.orders.filter((o) => o.vendorId === v.id));
      return [{ img: v.img, t: v.shop }, list.length, money(list.reduce((n, o) => n + o.total, 0)), money(list.reduce((n, o) => n + commissionOf(o), 0))];
    }).sort((a, b) => b[1] - a[1]) }),
  },
  deliverymen: {
    title: 'Deliveryman Report', sub: 'Track delivery performance of your delivery men.', section: 'Delivery KPIs',
    kpis: () => [
      { label: 'Total Delivery Men', value: deliveryMen.length },
      { label: 'Orders Delivered', value: deliveryMen.reduce((n, m) => n + m.delivered, 0), tone: 'success' },
      { label: 'Top Rating', value: Math.max(...deliveryMen.map((m) => Number(m.rating))).toFixed(2) },
    ],
    table: () => ({ title: 'Delivery Men', th: ['Delivery Man', 'Rating', 'Orders Delivered'], rows: deliveryMen.map((m) => [{ img: m.img, t: m.name }, m.rating, m.delivered]) }),
  },
  financial: {
    title: 'Financial Overview', sub: 'A summary of money in and money out.', section: 'Financial KPIs',
    kpis: (d) => [
      { label: 'Revenue', value: money(sales(d.orders)) },
      { label: 'Commission', value: money(d.orders.reduce((n, o) => n + commissionOf(o), 0)), tone: 'success' },
      { label: 'Tax Collected', value: money(d.orders.reduce((n, o) => n + SUMMARY(o, 'VAT/Tax'), 0)) },
      { label: 'Delivery Charges', value: money(d.orders.reduce((n, o) => n + SUMMARY(o, 'Shipping Fee'), 0)) },
      { label: 'Discounts Given', value: money(d.orders.reduce((n, o) => n + SUMMARY(o, 'Coupon Discount') + SUMMARY(o, 'Extra discount'), 0)), tone: 'danger' },
    ],
    chart: (d) => ({ title: 'Revenue Trend', metrics: { Revenue: monthly(valid(d.orders), (o) => o.total) } }),
  },
  earnings: {
    title: 'Earnings', sub: 'See what the platform earns from sales, commission and delivery.', section: 'Earning KPIs',
    kpis: (d) => [
      { label: 'In-house Earning', value: money(sales(d.orders.filter((o) => !o.vendorId))), tone: 'success' },
      { label: 'Commission Earned', value: money(d.orders.reduce((n, o) => n + commissionOf(o), 0)), tone: 'success' },
      { label: 'Delivery Charge Earned', value: money(d.orders.reduce((n, o) => n + SUMMARY(o, 'Shipping Fee'), 0)) },
    ],
    chart: (d) => ({ title: 'Earning Trend', metrics: { 'In-house': monthly(valid(d.orders.filter((o) => !o.vendorId)), (o) => o.total), Commission: monthly(valid(d.orders), commissionOf) } }),
  },
  expenses: {
    title: 'Expenses', sub: 'Money spent on discounts and promotions.', section: 'Expense KPIs',
    kpis: (d) => [
      { label: 'Coupon Discount', value: money(d.orders.reduce((n, o) => n + SUMMARY(o, 'Coupon Discount'), 0)), tone: 'danger' },
      { label: 'Extra Discount', value: money(d.orders.reduce((n, o) => n + SUMMARY(o, 'Extra discount'), 0)), tone: 'danger' },
      { label: 'Free Delivery', value: money(0) },
    ],
    table: (d) => ({ title: 'Orders with Expenses', th: ['Order ID', 'Date', 'Coupon Discount', 'Extra Discount'], rows: d.orders.filter((o) => SUMMARY(o, 'Coupon Discount') || SUMMARY(o, 'Extra discount')).map((o) => [{ t: `#${o.id}`, to: `/admin/retail/orders/details/${o.id}` }, o.date, money(SUMMARY(o, 'Coupon Discount')), money(SUMMARY(o, 'Extra discount'))]) }),
  },
  'profit-loss': {
    title: 'Profit and Loss', sub: 'Your income minus your expenses for the selected period.', section: 'P&L KPIs',
    kpis: (d) => {
      const income = sales(d.orders.filter((o) => !o.vendorId)) + d.orders.reduce((n, o) => n + commissionOf(o), 0);
      const exp = d.orders.reduce((n, o) => n + SUMMARY(o, 'Coupon Discount') + SUMMARY(o, 'Extra discount'), 0);
      return [
        { label: 'Total Income', value: money(income), tone: 'success' },
        { label: 'Total Expenses', value: money(exp), tone: 'danger' },
        { label: 'Net Profit', value: money(income - exp), tone: 'success', highlight: true },
      ];
    },
    table: (d) => {
      const inhouse = sales(d.orders.filter((o) => !o.vendorId));
      const comm = d.orders.reduce((n, o) => n + commissionOf(o), 0);
      const coupon = d.orders.reduce((n, o) => n + SUMMARY(o, 'Coupon Discount'), 0);
      const extra = d.orders.reduce((n, o) => n + SUMMARY(o, 'Extra discount'), 0);
      return { title: 'Statement', th: ['Item', 'Type', 'Amount'], rows: [['In-house sales', 'Income', money(inhouse)], ['Vendor commission', 'Income', money(comm)], ['Coupon discounts', 'Expense', money(coupon)], ['Extra discounts', 'Expense', money(extra)], ['Net profit', 'Result', money(inhouse + comm - coupon - extra)]] };
    },
  },
  transactions: {
    title: 'Transactions', sub: 'Every payment recorded on the platform.', section: 'Transaction KPIs',
    kpis: (d) => [
      { label: 'Paid Orders', value: d.orders.filter((o) => o.paid).length, tone: 'success' },
      { label: 'Unpaid Orders', value: d.orders.filter((o) => !o.paid).length, tone: 'danger' },
      { label: 'Amount Received', value: money(d.orders.filter((o) => o.paid).reduce((n, o) => n + o.total, 0)) },
    ],
    table: (d) => ({ title: 'Transaction List', th: ['Order ID', 'Date', 'Customer', 'Payment Method', 'Amount', 'Status'], rows: d.orders.map((o) => [{ t: `#${o.id}`, to: `/admin/retail/orders/details/${o.id}` }, o.date, o.customer, o.paymentMethod || 'Cash on delivery', money(o.total), o.paid ? 'Paid' : 'Unpaid']) }),
  },
  disbursement: {
    title: 'Disbursement Overview', sub: 'Payouts to vendors and delivery men.', section: 'Disbursement KPIs',
    kpis: (d) => [
      { label: 'Vendor Payable', value: money(sales(d.orders.filter((o) => o.vendorId)) * 0.9) },
      { label: 'Pending Payouts', value: 4, tone: 'danger' },
      { label: 'Deliveryman Payable', value: money(deliveryMen.reduce((n, m) => n + m.delivered * 2, 0)) },
    ],
  },
  'vendor-disbursement': {
    title: 'Vendor Disbursement', sub: 'What each vendor should receive after commission.', section: 'Vendor Payout KPIs',
    kpis: (d) => [
      { label: 'Total Payable', value: money(sales(d.orders.filter((o) => o.vendorId)) * 0.9) },
      { label: 'Vendors', value: d.vendors.length },
    ],
    table: (d) => ({ title: 'Vendor Payouts', th: ['Vendor', 'Sales', 'Commission', 'Payable'], rows: d.vendors.map((v) => {
      const s = sales(d.orders.filter((o) => o.vendorId === v.id));
      return [{ img: v.img, t: v.shop }, money(s), money(s * 0.1), money(s * 0.9)];
    }) }),
  },
  'deliveryman-disbursement': {
    title: 'Deliveryman Disbursement', sub: 'What each delivery man should receive.', section: 'Deliveryman Payout KPIs',
    kpis: () => [
      { label: 'Total Payable', value: money(deliveryMen.reduce((n, m) => n + m.delivered * 2, 0)) },
      { label: 'Delivery Men', value: deliveryMen.length },
    ],
    table: () => ({ title: 'Deliveryman Payouts', th: ['Delivery Man', 'Orders Delivered', 'Payable'], rows: deliveryMen.map((m) => [{ img: m.img, t: m.name }, m.delivered, money(m.delivered * 2)]) }),
  },
  marketing: {
    title: 'Marketing Overview', sub: 'How your coupons and deals are doing.', section: 'Marketing KPIs',
    kpis: (d) => [
      { label: 'Coupons Used', value: d.orders.filter((o) => SUMMARY(o, 'Coupon Discount') > 0).length },
      { label: 'Coupon Discount', value: money(d.orders.reduce((n, o) => n + SUMMARY(o, 'Coupon Discount'), 0)), tone: 'danger' },
      { label: 'Featured Products', value: d.products.filter((p) => p.featured).length },
      { label: 'Discounted Items Sold', value: productStats(d.orders).filter((p) => p.discount > 0).reduce((n, p) => n + p.qty, 0) },
    ],
  },
  deals: {
    title: 'Promotional Deals', sub: 'Performance of flash deals, deal of the day and featured deals.', section: 'Deal KPIs',
    kpis: (d) => [
      { label: 'Featured Products', value: d.products.filter((p) => p.featured).length },
      { label: 'Discounted Sales', value: money(productStats(d.orders).filter((p) => p.discount > 0).reduce((n, p) => n + p.amount, 0)) },
    ],
    table: (d) => ({ title: 'Featured Products', th: ['Product', 'Unit Price', 'Stock'], rows: d.products.filter((p) => p.featured).map((p) => [{ img: p.img, t: p.name }, money(p.price), p.stock]) }),
  },
  coupons: {
    title: 'Coupon Performance', sub: 'See which orders used coupons and how much they saved.', section: 'Coupon KPIs',
    kpis: (d) => [
      { label: 'Orders with Coupon', value: d.orders.filter((o) => SUMMARY(o, 'Coupon Discount') > 0).length },
      { label: 'Total Coupon Discount', value: money(d.orders.reduce((n, o) => n + SUMMARY(o, 'Coupon Discount'), 0)), tone: 'danger' },
    ],
    table: (d) => ({ title: 'Orders with Coupon', th: ['Order ID', 'Date', 'Customer', 'Coupon Discount', 'Order Total'], rows: d.orders.filter((o) => SUMMARY(o, 'Coupon Discount') > 0).map((o) => [{ t: `#${o.id}`, to: `/admin/retail/orders/details/${o.id}` }, o.date, o.customer, money(SUMMARY(o, 'Coupon Discount')), money(o.total)]) }),
  },
  discounts: {
    title: 'Discount Performance', sub: 'Product discounts given and the sales they brought in.', section: 'Discount KPIs',
    kpis: (d) => [
      { label: 'Discount Given', value: money(productStats(d.orders).reduce((n, p) => n + p.discount, 0)), tone: 'danger' },
      { label: 'Discounted Products Sold', value: productStats(d.orders).filter((p) => p.discount > 0).length },
    ],
    table: (d) => ({ title: 'Discounted Products', th: ['Product', 'Qty Sold', 'Discount Given', 'Sales'], rows: productStats(d.orders).filter((p) => p.discount > 0).sort((a, b) => b.discount - a.discount).map((p) => [{ img: p.img, t: p.name }, p.qty, money(p.discount), money(p.amount)]) }),
  },
  tax: {
    title: 'Tax Overview', sub: 'VAT and tax collected on orders.', section: 'Tax KPIs',
    kpis: (d) => [
      { label: 'VAT / Tax Collected', value: money(d.orders.reduce((n, o) => n + SUMMARY(o, 'VAT/Tax'), 0)) },
      { label: 'Tax on Delivery', value: money(d.orders.reduce((n, o) => n + SUMMARY(o, 'Tax on delivery charge'), 0)) },
      { label: 'Taxed Orders', value: d.orders.filter((o) => SUMMARY(o, 'VAT/Tax') > 0).length },
    ],
    chart: (d) => ({ title: 'Tax Trend', metrics: { Tax: monthly(d.orders, (o) => SUMMARY(o, 'VAT/Tax')) } }),
  },
  'tax-report': {
    title: 'Generate Tax Report', sub: 'Pick a period to build a tax report of your orders.', section: 'Tax Report', generator: true,
    kpis: (d) => [
      { label: 'Orders', value: d.orders.length },
      { label: 'Tax Collected', value: money(d.orders.reduce((n, o) => n + SUMMARY(o, 'VAT/Tax'), 0)) },
    ],
    table: (d) => ({ title: 'Tax Report', th: ['Order ID', 'Date', 'Order Amount', 'VAT/Tax', 'Tax on Delivery'], rows: d.orders.filter((o) => SUMMARY(o, 'VAT/Tax') > 0).map((o) => [{ t: `#${o.id}`, to: `/admin/retail/orders/details/${o.id}` }, o.date, money(o.total), money(SUMMARY(o, 'VAT/Tax')), money(SUMMARY(o, 'Tax on delivery charge'))]) }),
  },
};
