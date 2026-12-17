export const ORDER_STATUSES = [
  { key: 'all', label: 'All', tone: 'primary' },
  { key: 'pending', label: 'Pending', tone: 'primary' },
  { key: 'confirmed', label: 'Confirmed', tone: 'success' },
  { key: 'processing', label: 'Packaging', tone: 'warn' },
  { key: 'out_for_delivery', label: 'Out For Delivery', tone: 'warn' },
  { key: 'delivered', label: 'Delivered', tone: 'success' },
  { key: 'returned', label: 'Returned', tone: 'danger' },
  { key: 'failed', label: 'Failed to deliver', tone: 'danger' },
  { key: 'canceled', label: 'Canceled', tone: 'neutral' },
];

const REFUND_STATUSES = [
  ['pending', 'Pending', 'primary'],
  ['approved', 'Approved', 'success'],
  ['refunded', 'Refunded', 'success'],
  ['rejected', 'Rejected', 'danger'],
];

const AUCTION_LISTS = [
  ['all', 'All Auction'], ['upcoming', 'Upcoming'], ['live', 'Live'], ['ready_to_claim', 'Ready to Claim'],
  ['purchase_complete', 'Purchase Complete'], ['ready_to_deliver', 'Ready To Delivery'], ['on_the_way', 'On the Way'],
  ['delivered', 'Delivered'], ['unsold', 'Unsold'], ['canceled', 'Canceled'],
];

const item = (label, to, extra = {}) => ({ label, to, ...extra });

function orderSection(module, counts) {
  const base = `/admin/${module}`;
  return {
    key: 'orders', label: 'Orders', icon: 'bi-bag',
    groups: [{
      head: 'Sales',
      items: [
        item('Orders', null, {
          count: counts.orders?.pending, tone: 'primary',
          children: ORDER_STATUSES.map((s) => item(s.label, `${base}/orders/list/${s.key}`, { count: counts.orders?.[s.key], tone: s.tone, also: s.key === 'all' ? [`${base}/orders/details/`] : [] })),
        }),
        item('Refund Requests', null, {
          count: counts.refunds?.pending || undefined, tone: 'primary',
          children: REFUND_STATUSES.map(([k, l, tone]) => item(l, `${base}/refund-section/refund/list/${k}`, { count: counts.refunds?.[k], tone })),
        }),
      ],
    }],
  };
}

function organization(module) {
  const base = `/admin/${module}`;
  return {
    head: 'Organization',
    items: [
      item('Category Setup', null, {
        children: [
          item('Categories', `${base}/category/view`),
          item('Sub Categories', `${base}/sub-category/view`),
          item('Sub Sub Categories', `${base}/sub-sub-category/view`),
        ],
      }),
      item('Brand Setup', `${base}/brand/list`, { also: [`${base}/brand/add-new`] }),
      item('Product Attribute Setup', `${base}/attribute/view`),
      item('Product Gallery', `${base}/products/product-gallery`),
    ],
  };
}

function retail(counts) {
  return [
    { key: 'home', label: 'Home', icon: 'bi-house', groups: [{ head: 'Overview', items: [item('Dashboard', '/admin/retail/dashboard'), item('POS', '/admin/retail/pos')] }] },
    orderSection('retail', counts),
    {
      key: 'catalog', label: 'Catalog', icon: 'bi-box-seam',
      groups: [
        {
          head: 'In-house Products',
          items: [
            item('Product List', '/admin/retail/products/list/in-house', { count: counts.products, tone: 'success', also: ['/admin/retail/products/view/', '/admin/retail/products/update/', '/admin/retail/products/barcode/'] }),
            item('Add New Product', '/admin/retail/products/add'),
            item('Limited Stock', '/admin/retail/products/stock-limit-list'),
            item('Request Restock List', '/admin/retail/products/request-restock-list'),
            item('Bulk Import', '/admin/retail/products/bulk-import'),
          ],
        },
        {
          head: 'Vendor Products',
          items: [
            item('New Products Requests', '/admin/retail/products/list/vendor?request_status=0', { count: 0, tone: 'danger' }),
            item('Product update requests', '/admin/retail/products/updated-product-list/vendor', { count: 3, tone: 'info' }),
            item('Approved Products', '/admin/retail/products/list/vendor?request_status=1', { count: 45, tone: 'success' }),
            item('Denied Products', '/admin/retail/products/list/vendor?request_status=2', { count: 0, tone: 'danger' }),
          ],
        },
        organization('retail'),
      ],
    },
    {
      key: 'marketing', label: 'Marketing', icon: 'bi-megaphone',
      groups: [
        {
          head: 'Promotions',
          items: [
            item('Banner Setup', '/admin/retail/banner/list'),
            item('Offers & Deals', null, {
              children: [
                item('Coupon', '/admin/retail/coupon/add'),
                item('Flash Deals', '/admin/retail/deal/flash'),
                item('Deal of the day', '/admin/retail/deal/day'),
                item('Featured Deal', '/admin/retail/deal/feature'),
                item('Clearance Sale', '/admin/retail/deal/clearance-sale'),
              ],
            }),
          ],
        },
        { head: 'Communication', items: [item('Send notification', '/admin/retail/notification/index'), item('Announcement', '/admin/retail/announcement')] },
      ],
    },
  ];
}

const WHOLESALE_COUNTS = {
  orders: { all: 30, pending: 4, confirmed: 3, processing: 3, out_for_delivery: 3, delivered: 14, returned: 0, failed: 0, canceled: 3 },
  refunds: { pending: 0, approved: 0, refunded: 0, rejected: 0 },
};

function wholesale() {
  return [
    { key: 'home', label: 'Home', icon: 'bi-house', groups: [{ head: 'Overview', items: [item('Dashboard', '/admin/wholesale/dashboard')] }] },
    orderSection('wholesale', WHOLESALE_COUNTS),
    {
      key: 'catalog', label: 'Catalog', icon: 'bi-box-seam',
      groups: [
        {
          head: 'In-house Products',
          items: [
            item('Product List', '/admin/wholesale/products/list', { count: 36, tone: 'success' }),
            item('Add New Product', '/admin/wholesale/products/add'),
            item('Limited Stock', '/admin/wholesale/products/stock-limit-list'),
          ],
        },
        {
          head: 'Vendor Products',
          items: [
            item('New product requests', '/admin/wholesale/products/vendor/new'),
            item('Product update requests', '/admin/wholesale/products/vendor/update'),
            item('Approved products', '/admin/wholesale/products/vendor/approved', { count: 105, tone: 'success' }),
            item('Denied products', '/admin/wholesale/products/vendor/denied'),
          ],
        },
        organization('wholesale'),
      ],
    },
    {
      key: 'marketing', label: 'Marketing', icon: 'bi-megaphone',
      groups: [
        {
          head: 'Promotions',
          items: [
            item('Banner Setup', '/admin/wholesale/banner/list'),
            item('Offers', null, { children: [item('Coupon', '/admin/wholesale/coupon/add'), item('Campaign', '/admin/wholesale/campaign')] }),
          ],
        },
        { head: 'Communication', items: [item('Send notification', '/admin/wholesale/notification/index'), item('Announcement', '/admin/wholesale/announcement')] },
      ],
    },
  ];
}

const AUCTION_INHOUSE = { all: 15, upcoming: 6, live: 9 };
const AUCTION_VENDOR = { all: 30, upcoming: 11, live: 19 };

function auction() {
  const list = (owner, counts) => AUCTION_LISTS.map(([k, l]) => item(l, `/admin/auction/products/${owner}/list/${k}`, { count: counts[k] || 0, tone: counts[k] ? 'primary' : 'neutral' }));
  return [
    { key: 'home', label: 'Home', icon: 'bi-house', groups: [{ head: 'Overview', items: [item('Dashboard', '/admin/auction/dashboard')] }] },
    { key: 'auction-inhouse', label: 'In House Auction Products', icon: 'bi-hammer', groups: [{ items: [item('Create Auction', '/admin/auction/products/add'), ...list('inhouse', AUCTION_INHOUSE)] }] },
    {
      key: 'auction-catalog', label: 'Catalog', icon: 'bi-box-seam',
      groups: [{ head: 'Organization', items: [item('Category Setup', '/admin/auction/category/view', { count: 10, tone: 'neutral' }), item('Brand Setup', '/admin/auction/brand/list', { count: 13, tone: 'neutral' })] }],
    },
    { key: 'auction-vendor', label: 'Customer & Vendor Auction Products', icon: 'bi-shop', groups: [{ items: [item('Auctions Request List', '/admin/auction/products/vendors/list/pending', { count: 0, tone: 'danger' }), ...list('vendors', AUCTION_VENDOR)] }] },
    { key: 'auction-marketing', label: 'Marketing', icon: 'bi-megaphone', groups: [{ head: 'Communication', items: [item('Announcement', '/admin/auction/announcement')] }] },
    { key: 'auction-finance', label: 'Entry Fee Payments', icon: 'bi-wallet2', groups: [{ items: [item('Digital Payments', '/admin/auction/entry-fee-payments/digital'), item('Offline Payments', '/admin/auction/entry-fee-payments/offline')] }] },
  ];
}

function people() {
  const p = '/admin/people';
  return [
    {
      key: 'people-customer', label: 'Customer', icon: 'bi-person',
      groups: [
        {
          head: 'Customer Management',
          items: [
            item('Customer List', `${p}/customer/list`, { also: [`${p}/customer/view/`] }),
            item('Customer Reviews', `${p}/retail/reviews/list`),
            item('Wallet', `${p}/customer/wallet/report`),
            item('Wallet Bonus Setup', `${p}/customer/wallet/bonus-setup`),
            item('Loyalty Points', `${p}/customer/loyalty/report`),
            item('Subscriber', `${p}/customer/subscriber-list`),
          ],
        },
        { head: 'Withdraw', items: [item('Withdraws', `${p}/customer/withdraw/list`), item('Withdraw Methods', `${p}/customer/withdraw/method-list`), item('Commission Due Payments', `${p}/customer/offline-commission-payments`)] },
      ],
    },
    {
      key: 'people-vendors', label: 'Vendors', icon: 'bi-shop-window',
      groups: [
        { head: 'Vendors Management', items: [item('Add New Vendor', `${p}/vendors/add`), item('Vendor List', `${p}/vendors/list`, { also: [`${p}/vendors/view/`] })] },
        { head: 'Withdraw', items: [item('Withdraws', `${p}/vendors/withdraw-list`), item('Withdraw Methods', `${p}/vendors/withdraw-method/list`), item('Commission Due Payments', `${p}/vendors/commission-due-payments`)] },
      ],
    },
    {
      key: 'people-deliveryman', label: 'Deliveryman', icon: 'bi-bicycle',
      groups: [{ items: [item('Deliveryman', `${p}/delivery-man/list`), item('Add New Deliveryman', `${p}/delivery-man/add`), item('Withdraws', `${p}/delivery-man/withdraw-list`), item('Emergency Contact', `${p}/delivery-man/emergency-contact`)] }],
    },
    { key: 'people-team', label: 'Team', icon: 'bi-people', groups: [{ items: [item('Employees', `${p}/employee/list`), item('Roles & Permission', `${p}/custom-role/list`)] }] },
    { key: 'people-support', label: 'Support', icon: 'bi-chat-square-text', groups: [{ items: [item('Inbox', `${p}/messages/index/customer`), item('Support Ticket', `${p}/support-ticket/view`), item('Contact Form', `${p}/contact/list`)] }] },
  ];
}

function report() {
  const a = '/admin/analytics';
  return [
    { key: 'analytics-overview', label: 'Overview', icon: 'bi-grid-1x2', groups: [{ items: [item('Business overview', `${a}/business`), item('Module performance', `${a}/modules`)] }] },
    { key: 'analytics-sales', label: 'Sales and products', icon: 'bi-graph-up-arrow', groups: [{ items: [item('Sales overview', `${a}/sales`), item('Order overview', `${a}/orders`), item('Product overview', `${a}/products`), item('Stock health', `${a}/stock`)] }] },
    { key: 'analytics-people', label: 'People', icon: 'bi-people', groups: [{ items: [item('User overview', `${a}/users`), item('Customer report', `${a}/customers`), item('Vendor report', `${a}/vendors`), item('Deliveryman report', `${a}/deliverymen`)] }] },
    {
      key: 'analytics-finance', label: 'Finance', icon: 'bi-cash-stack',
      groups: [{
        items: [
          item('Financial overview', `${a}/financial`), item('Earnings', `${a}/earnings`), item('Expenses', `${a}/expenses`),
          item('Profit and loss', `${a}/profit-loss`), item('Transactions', `${a}/transactions`),
          item('Disbursement', null, { children: [item('Overview', `${a}/disbursement`), item('Vendor', `${a}/vendor-disbursement`), item('Deliveryman', `${a}/deliveryman-disbursement`)] }),
        ],
      }],
    },
    { key: 'analytics-marketing', label: 'Marketing', icon: 'bi-megaphone', groups: [{ items: [item('Marketing overview', `${a}/marketing`), item('Promotional deals', `${a}/deals`), item('Coupon performance', `${a}/coupons`), item('Discount performance', `${a}/discounts`)] }] },
    { key: 'analytics-tax', label: 'Tax', icon: 'bi-receipt', groups: [{ items: [item('Tax overview', `${a}/tax`), item('Generate tax report', `${a}/tax-report`)] }] },
  ];
}

function settings() {
  const s = '/admin/settings';
  return [
    {
      key: 'settings-business', label: 'Business Settings', icon: 'bi-briefcase',
      groups: [{
        head: 'Business Settings',
        items: [
          item('Business Setup', `${s}/business-settings/web-config`),
          item('In-house Shop', `${s}/business-settings/inhouse-shop`),
          item('Vat tax setup', null, { children: [item('Create Vat/Tax', `${s}/vat-tax/retail`), item('Setup Vat/Tax', `${s}/vat-tax/system-vat-tax/retail`)] }),
          item('Vendor Registration', `${s}/pages-and-media/vendor-registration-settings/index`),
          item('Priority Setup', `${s}/business-settings/priority-setup`),
          item('SEO Settings', `${s}/seo-settings/web-master-tool`),
        ],
      }],
    },
    {
      key: 'settings-content', label: 'Content Setup', icon: 'bi-file-earmark-richtext',
      groups: [{
        head: 'Content Setup',
        items: [
          item('Pages & Media', null, { children: [item('Common', `${s}/pages-and-media/list`), item('Wholesale', `${s}/wholesale/pages-and-media`), item('Auction', `${s}/auction/hero-section`)] }),
          item('Blog setup', null, { children: [item('Add Blog', `${s}/content/blog/add`), item('Blog List', `${s}/content/blog/view`), item('Blog Configuration', `${s}/content/blog/configuration`)] }),
          item('Social Media Links', `${s}/pages-and-media/social-media`),
        ],
      }],
    },
    {
      key: 'settings-system', label: 'System Settings', icon: 'bi-gear',
      groups: [{
        head: 'System Settings',
        items: [
          item('System Setup', `${s}/system-setup/environment-setup`),
          item('Login Settings', `${s}/system-setup/login-settings/customer-login-setup`),
          item('Push notifications setup', `${s}/system-setup/push-notification/index`),
          item('Email Template', `${s}/system-setup/email-templates/admin/order-received`),
          item('Gallery', `${s}/system-setup/file-manager/index`),
        ],
      }],
    },
    {
      key: 'settings-third-party', label: '3rd Party Setup', icon: 'bi-plug',
      groups: [{
        head: '3rd Party Setup',
        items: [
          item('Payment Methods', `${s}/third-party/payment-method`),
          item('Firebase', `${s}/third-party/firebase-configuration/setup`),
          item('Marketing Tools', `${s}/third-party/analytics-index`),
          item('AI Setup', `${s}/third-party/ai-setting`),
          item('Other Configuration', `${s}/third-party/social-login/view`),
          item('3rd Party Delivery Partner', `${s}/courier/config?business_module=retail`),
        ],
      }],
    },
    {
      key: 'settings-themes', label: 'Themes & Addons', icon: 'bi-palette',
      groups: [{ head: 'Themes & Addons', items: [item('Theme Setup', `${s}/system-setup/theme/setup`), item('System Addons', `${s}/system-setup/addon`), item('Addon Activation', `${s}/system-setup/addon-activation`)] }],
    },
  ];
}

export const MODULES = [
  { key: 'retail', label: 'Retail', home: '/admin/retail/dashboard', icon: '/admin/icons/retails-icon.svg', desc: 'Manage retail business' },
  { key: 'wholesale', label: 'Wholesale', home: '/admin/wholesale/dashboard', icon: '/admin/icons/wholesale-icon.svg', desc: 'Manage wholesale business' },
  { key: 'auction', label: 'Auction', home: '/admin/auction/dashboard', icon: '/admin/icons/auction-icon.svg', desc: 'Manage auction business' },
];

export const AREA_LINKS = [
  { key: 'people', label: 'People', icon: 'bi-people', home: '/admin/people/customer/list' },
  { key: 'report', label: 'Report', icon: 'bi-file-earmark-bar-graph', home: '/admin/analytics/business' },
  { key: 'settings', label: 'Settings', icon: 'bi-sliders', home: '/admin/settings/business-settings/web-config' },
];

export function areaFor(path) {
  const seg = path.split('/')[2] || 'retail';
  if (seg === 'analytics') return 'report';
  if (['retail', 'wholesale', 'auction', 'people', 'settings'].includes(seg)) return seg;
  return null;
}

export function buildNav(area, counts) {
  switch (area) {
    case 'wholesale': return wholesale();
    case 'auction': return auction();
    case 'people': return people();
    case 'report': return report();
    case 'settings': return settings();
    default: return retail(counts);
  }
}

const strip = (to) => (to || '').split('?')[0];

export function allLinks(counts = {}) {
  const out = [];
  const areas = ['retail', 'wholesale', 'auction', 'people', 'report', 'settings'];
  for (const area of areas) {
    for (const section of buildNav(area, counts)) {
      for (const g of section.groups) {
        for (const it of g.items) {
          if (it.to) out.push({ area, section: section.label, label: it.label, to: it.to });
          (it.children || []).forEach((c) => out.push({ area, section: section.label, label: `${it.label} · ${c.label}`, short: c.label, to: c.to }));
        }
      }
    }
  }
  return out;
}

export function matchItem(to, path, search) {
  if (!to) return false;
  const [p, q] = to.split('?');
  if (p !== path) return false;
  if (!q) return true;
  const want = new URLSearchParams(q);
  const have = new URLSearchParams(search);
  return [...want.entries()].every(([k, v]) => have.get(k) === v);
}

export function findActive(sections, path, search) {
  let best = null;
  for (const section of sections) {
    for (const g of section.groups) {
      for (const it of g.items) {
        const cands = it.children ? it.children.map((c) => [c, it]) : [[it, null]];
        for (const [c, parent] of cands) {
          if (matchItem(c.to, path, search)) return { section: section.key, item: c, parent };
          if (!best && (c.also || []).some((pre) => path.startsWith(pre))) best = { section: section.key, item: c, parent };
        }
      }
    }
  }
  return best;
}

export function labelFor(path, search) {
  const area = areaFor(path);
  if (!area) return null;
  const hit = findActive(buildNav(area, {}), path, search);
  if (!hit || !strip(hit.item.to)) return null;
  return hit.parent ? `${hit.item.label === 'All' ? `All ${hit.parent.label}` : hit.item.label}` : hit.item.label;
}
