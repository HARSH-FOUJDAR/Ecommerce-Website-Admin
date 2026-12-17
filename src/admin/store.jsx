import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { seedBrands, seedCategories, seedProducts } from './data/catalog';
import { seedOrders } from './data/orders';
import { seedCustomers, seedVendors } from './data/people';
import { formatDate, money } from './format';

const KEY = 'adminData';
const WEB_KEY = 'orders';
const STEP_FOR = { pending: 0, confirmed: 1, processing: 2, out_for_delivery: 3, delivered: 4 };
const SEED_MAX = Math.max(...seedOrders.map((o) => o.id));

const readJson = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; }
};

const INHOUSE_SHOP = seedOrders.find((o) => o.store === 'VYOMA' && o.shop)?.shop || { name: 'VYOMA', orders: 0, img: '' };

function fromWebOrder(o, count) {
  const a = o.address || {};
  const t = o.totals || {};
  const raw = Number(o.id);
  return {
    id: raw > SEED_MAX ? raw : raw + 900000,
    webId: String(o.id),
    web: true,
    date: formatDate(new Date(o.createdAt)),
    customerId: null,
    customer: a.name || 'Website customer',
    phone: a.phone || '',
    store: 'VYOMA',
    vendorId: null,
    total: t.total || 0,
    paid: Boolean(o.paid),
    status: o.status || 'pending',
    pos: false,
    linked: [],
    note: o.note || null,
    items: (o.items || []).map((i) => ({
      name: i.name, img: i.img, productId: null, unit: i.price, qty: i.qty, price: i.price * i.qty,
      discount: Math.max(0, ((i.oldPrice || i.price) - i.price) * i.qty), total: i.price * i.qty, variation: i.variant || '',
    })),
    summary: [
      ['Item Price', money(t.itemPrice)], ['Item Discount', `- ${money(t.discount)}`], ['Subtotal', money(t.subtotal)],
      ['Coupon Discount', '- $0.00'], ['VAT/Tax', money(t.tax)], ['Shipping Fee', money(t.shipping)], ['Total', money(t.total)],
    ],
    paymentMethod: o.payment || 'Cash on delivery',
    paymentRef: null,
    deliveryType: null,
    deliveryMan: null,
    shipping: { Name: a.name, Contact: a.phone, Country: a.country, City: a.city, 'Zip Code': a.zip, Address: a.address },
    billing: a.sameBilling === false ? null : 'same',
    customerInfo: { name: a.name || 'Website customer', orders: count, phone: a.phone || '', email: a.email || '', img: '' },
    shop: INHOUSE_SHOP,
  };
}

const merge = (seed, slice = {}) => [...(slice.added || []), ...seed]
  .filter((x) => !(slice.removed || []).includes(x.id))
  .map((x) => (slice.patch?.[x.id] ? { ...x, ...slice.patch[x.id] } : x));

const AdminDataContext = createContext(null);

export function AdminDataProvider({ children }) {
  const [state, setState] = useState(() => readJson(KEY, {}));
  const [webOrders, setWebOrders] = useState(() => readJson(WEB_KEY, []));

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(state)); }, [state]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === WEB_KEY) setWebOrders(readJson(WEB_KEY, []));
      if (e.key === KEY) setState(readJson(KEY, {}));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const patch = useCallback((kind, id, values) => {
    setState((s) => {
      const slice = s[kind] || {};
      return { ...s, [kind]: { ...slice, patch: { ...slice.patch, [id]: { ...slice.patch?.[id], ...values } } } };
    });
  }, []);

  const add = useCallback((kind, values) => {
    setState((s) => {
      const slice = s[kind] || {};
      return { ...s, [kind]: { ...slice, added: [values, ...(slice.added || [])] } };
    });
  }, []);

  const remove = useCallback((kind, id) => {
    setState((s) => {
      const slice = s[kind] || {};
      return { ...s, [kind]: { ...slice, removed: [...(slice.removed || []), id] } };
    });
  }, []);

  const updateOrder = useCallback((order, values) => {
    if (order.web) {
      const list = readJson(WEB_KEY, []).map((o) => {
        if (String(o.id) !== order.webId) return o;
        const next = { ...o };
        if (values.status) {
          next.status = values.status;
          if (values.status in STEP_FOR) next.step = STEP_FOR[values.status];
        }
        if ('paid' in values) next.paid = values.paid;
        return next;
      });
      localStorage.setItem(WEB_KEY, JSON.stringify(list));
      setWebOrders(list);
      const rest = { ...values };
      delete rest.status;
      delete rest.paid;
      if (Object.keys(rest).length) patch('orders', order.id, rest);
      return;
    }
    patch('orders', order.id, values);
  }, [patch]);

  const value = useMemo(() => {
    const web = webOrders.map((o) => fromWebOrder(o, webOrders.length)).sort((a, b) => b.id - a.id);
    const orders = [...merge(web, { patch: state.orders?.patch }), ...merge(seedOrders, state.orders)];
    const nextId = (list) => Math.max(0, ...list.map((x) => x.id)) + 1;
    const products = merge(seedProducts, state.products);
    const categories = merge(seedCategories, state.categories);
    const brands = merge(seedBrands, state.brands);
    const customers = merge(seedCustomers, state.customers);
    return {
      orders, products, categories, brands, customers, vendors: seedVendors,
      patch, add, remove, updateOrder,
      nextId: (kind) => nextId({ products, categories, brands, customers }[kind] || []),
      orderCounts: orders.reduce((acc, o) => { acc[o.status] = (acc[o.status] || 0) + 1; acc.all += 1; return acc; }, { all: 0 }),
    };
  }, [state, webOrders, patch, add, remove, updateOrder]);

  return <AdminDataContext.Provider value={value}>{children}</AdminDataContext.Provider>;
}

export const useAdminData = () => useContext(AdminDataContext);
