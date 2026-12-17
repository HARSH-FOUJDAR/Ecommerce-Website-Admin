import { useEffect, useMemo, useState } from 'react';
import { useToast } from '../../components/Toast';
import { categories as shopCategories, products as shopProducts } from '../../data/catalog';
import { Link } from '../../router';
import { Img } from '../components/ui';
import { formatDate, money } from '../format';
import { useAdminData } from '../store';

const HOLD_KEY = 'adminPosHold';
const readHold = () => {
  try { return JSON.parse(localStorage.getItem(HOLD_KEY)) || []; } catch { return []; }
};

export default function PosPage() {
  const { products, customers, orders, add } = useAdminData();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('physical');
  const [cat, setCat] = useState('');
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState('walk');
  const [payBy, setPayBy] = useState('cash');
  const [paid, setPaid] = useState('');
  const [coupon, setCoupon] = useState(0);
  const [extra, setExtra] = useState(0);
  const [held, setHeld] = useState(readHold);
  const [showHeld, setShowHeld] = useState(false);
  const [placed, setPlaced] = useState(null);

  useEffect(() => { document.title = 'POS'; }, []);
  useEffect(() => { localStorage.setItem(HOLD_KEY, JSON.stringify(held)); }, [held]);

  const meta = useMemo(() => new Map(shopProducts.map((p) => [p.name.toLowerCase(), p])), []);
  const list = useMemo(() => products.filter((p) => {
    if (!p.active) return false;
    const m = meta.get(p.name.toLowerCase());
    if ((m?.type || p.type || 'physical').toLowerCase() !== kind) return false;
    if (cat && m?.category !== cat) return false;
    const t = q.trim().toLowerCase();
    return !t || p.name.toLowerCase().includes(t) || String(p.id) === t;
  }), [products, q, kind, cat, meta]);

  const addItem = (p) => {
    if (p.stock <= 0) { toast('This product is out of stock', 'info'); return; }
    setCart((c) => {
      const found = c.find((x) => x.id === p.id);
      if (found) return c.map((x) => (x.id === p.id ? { ...x, qty: Math.min(x.qty + 1, p.stock) } : x));
      return [...c, { id: p.id, name: p.name, img: p.img, price: p.price, qty: 1, stock: p.stock }];
    });
  };
  const setQty = (id, qty) => setCart((c) => c.map((x) => (x.id === id ? { ...x, qty: Math.max(1, Math.min(qty, x.stock)) } : x)));

  const subtotal = cart.reduce((n, x) => n + x.price * x.qty, 0);
  const tax = 0;
  const total = Math.max(0, subtotal - coupon - extra + tax);
  const change = (Number(paid) || 0) - total;
  const clear = () => { setCart([]); setPaid(''); setCoupon(0); setExtra(0); };

  const askAmount = (label, setter, max) => {
    const v = window.prompt(`${label} amount ($)`, '0');
    if (v == null) return;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) { toast('Please enter a valid amount', 'info'); return; }
    if (n > max) { toast(`${label} can not be more than the subtotal`, 'info'); return; }
    setter(n);
  };

  const hold = () => {
    if (!cart.length) { toast('Cart is empty', 'info'); return; }
    setHeld((h) => [{ id: Date.now(), at: formatDate(new Date()), customer, cart, coupon, extra }, ...h]);
    clear();
    toast('Order is on hold');
  };

  const placeOrder = () => {
    if (!cart.length) { toast('Please add a product to the cart first', 'info'); return; }
    if (payBy === 'cash' && (Number(paid) || 0) < total) { toast('Paid amount is less than the total', 'info'); return; }
    const c = customers.find((x) => String(x.id) === customer);
    const id = Math.max(...orders.map((o) => o.id)) + 1;
    const order = {
      id, date: formatDate(new Date()), customerId: c ? c.id : null, customer: c ? c.name : 'Walk-In-Customer', phone: c ? c.phone : '',
      store: 'VYOMA', vendorId: null, total, paid: true, status: 'delivered', pos: true, linked: [], note: null,
      items: cart.map((x) => ({ name: x.name, img: x.img, productId: x.id, unit: x.price, qty: x.qty, price: x.price * x.qty, discount: 0, total: x.price * x.qty, variation: '' })),
      summary: [['Item Price', money(subtotal)], ['Item Discount', '- $0.00'], ['Extra discount', `- ${money(extra)}`], ['Subtotal', money(subtotal - extra)], ['Coupon Discount', `- ${money(coupon)}`], ['VAT/Tax', money(tax)], ['Total', money(total)], ['Paid Amount', money(Number(paid) || total)], ['Change Amount', money(Math.max(0, change))]],
      paymentMethod: payBy === 'cash' ? 'Cash' : 'Card', paymentRef: null, deliveryType: null, deliveryMan: null, shipping: null, billing: null,
      customerInfo: { name: c ? c.name : 'Walk-In Customer', orders: 0, phone: c ? c.phone : '', email: c ? c.email : '', img: c ? c.img : '' },
      shop: { name: 'VYOMA', orders: 37, img: orders.find((o) => o.shop && o.store === 'VYOMA')?.shop.img || '' },
    };
    add('orders', order);
    setPlaced(order);
    clear();
    toast(`Order #${id} placed successfully`);
  };

  const physicalCount = products.filter((p) => p.active && (meta.get(p.name.toLowerCase())?.type || 'physical') === 'physical').length;

  return (
    <div className="a-page a-pos-page">
      <section className="a-card a-pos__products">
        <div className="a-pos__search">
          <div className="a-pos__input"><i className="bi bi-search" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or sku" aria-label="Search by name or sku" /></div>
          <select className="a-select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"><option value="">All categories</option>{shopCategories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
        </div>
        <div className="a-pos__bar">
          <div className="a-pos__kinds" role="tablist">
            <button type="button" role="tab" aria-selected={kind === 'physical'} className={kind === 'physical' ? 'active' : ''} onClick={() => setKind('physical')}>Physical Products</button>
            <button type="button" role="tab" aria-selected={kind === 'digital'} className={kind === 'digital' ? 'active' : ''} onClick={() => setKind('digital')}>Digital Products</button>
          </div>
          <span className="a-muted">{kind === 'physical' ? physicalCount : products.length - physicalCount} Products</span>
        </div>
        <div className="a-pos__grid">
          {list.map((p) => (
            <button key={p.id} type="button" className="a-pos__item" onClick={() => addItem(p)}>
              <span className="a-pos__img"><Img src={p.img} fallback="product" alt="" /><em>Stock: {p.stock}</em></span>
              <span className="a-pos__name">{p.name}</span>
              <strong>{money(p.price)}</strong>
            </button>
          ))}
          {!list.length && <p className="a-pos__empty">No products found</p>}
        </div>
      </section>

      <section className="a-card a-pos__bill">
        <div className="a-pos__bill-head">
          <h2>Billing Section</h2>
          <div className="a-dropdown">
            <button type="button" className="a-btn a-btn--outline a-btn--sm" onClick={() => setShowHeld(!showHeld)} aria-expanded={showHeld}>View All Hold Orders {held.length > 0 && <span className="a-count">{held.length}</span>}</button>
            {showHeld && (
              <div className="a-dropdown__menu a-menu a-pos__held">
                {held.length ? held.map((h) => (
                  <button key={h.id} type="button" onClick={() => { setCart(h.cart); setCustomer(h.customer); setCoupon(h.coupon); setExtra(h.extra); setHeld((x) => x.filter((y) => y.id !== h.id)); setShowHeld(false); }}>
                    <span>{h.cart.length} items · {h.at}</span><i className="bi bi-arrow-repeat" />
                  </button>
                )) : <p className="a-pop__empty">No hold orders</p>}
              </div>
            )}
          </div>
        </div>
        <div className="a-pos__bill-body">
          <select className="a-select" value={customer} onChange={(e) => setCustomer(e.target.value)} aria-label="Customer">
            <option value="walk">Walk-In-Customer</option>
            {customers.filter((c) => c.active).map((c) => <option key={c.id} value={String(c.id)}>{c.name} ({c.phone})</option>)}
          </select>
          <div className="a-pos__box">
            <h3>Cart Item List</h3>
            {cart.length ? (
              <div className="a-pos__cart">
                {cart.map((x) => (
                  <div key={x.id} className="a-pos__line">
                    <Img src={x.img} fallback="product" alt="" />
                    <span className="a-pos__line-name">{x.name}<small>{money(x.price)}</small></span>
                    <span className="a-qty">
                      <button type="button" onClick={() => setQty(x.id, x.qty - 1)} aria-label={`Decrease ${x.name}`}>−</button>
                      <input type="number" min="1" value={x.qty} onChange={(e) => setQty(x.id, Number(e.target.value) || 1)} aria-label={`Quantity of ${x.name}`} />
                      <button type="button" onClick={() => setQty(x.id, x.qty + 1)} aria-label={`Increase ${x.name}`}>+</button>
                    </span>
                    <strong>{money(x.price * x.qty)}</strong>
                    <button type="button" className="a-pos__remove" onClick={() => setCart((c) => c.filter((y) => y.id !== x.id))} aria-label={`Remove ${x.name}`}><i className="bi bi-trash" /></button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="a-pos__empty-cart"><i className="bi bi-cart" /><strong>Your cart is empty.</strong><span>Select a product to start a new sale</span></div>
            )}
          </div>
          <div className="a-pos__box">
            <h3>Billing Summary</h3>
            <dl className="a-pos__sum">
              <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
              <div><dt>Product Discount</dt><dd>{money(0)}</dd></div>
              <div><dt>Coupon Discount</dt><dd><button type="button" className="a-link" onClick={() => askAmount('Coupon discount', setCoupon, subtotal - extra)}><i className="bi bi-pencil" /> {money(coupon)}</button></dd></div>
              <div><dt>Extra discount</dt><dd><button type="button" className="a-link" onClick={() => askAmount('Extra discount', setExtra, subtotal - coupon)}><i className="bi bi-pencil" /> {money(extra)}</button></dd></div>
              <div><dt>VAT/TAX</dt><dd>{money(tax)}</dd></div>
              <div className="is-total"><dt>Total</dt><dd>{money(total)}</dd></div>
            </dl>
          </div>
          <div className="a-pos__box a-pos__pay">
            <span className="a-report-label">Paid By</span>
            <div className="a-pos__methods">
              <button type="button" className={payBy === 'cash' ? 'active' : ''} onClick={() => setPayBy('cash')}>Cash</button>
              <button type="button" className={payBy === 'card' ? 'active' : ''} onClick={() => setPayBy('card')}>Card</button>
            </div>
            {payBy === 'cash' && (
              <>
                <label className="a-pos__paid"><span>Paid Amount</span><span className="a-pos__money"><em>$</em><input type="number" min="0" value={paid} onChange={(e) => setPaid(e.target.value)} placeholder="0" aria-label="Paid amount" /></span></label>
                <div className="a-pos__change"><span>Change Amount</span><strong>{money(Math.max(0, change))}</strong></div>
              </>
            )}
          </div>
        </div>
        <div className="a-pos__actions">
          <button type="button" className="a-btn a-btn--light" onClick={clear}>Clear Cart</button>
          <button type="button" className="a-btn a-btn--outline" onClick={hold}><i className="bi bi-pause-fill" /> Hold</button>
          <button type="button" className="a-btn a-btn--primary" onClick={placeOrder}><i className="bi bi-bag-check" /> Place Order</button>
        </div>
      </section>

      {placed && (
        <div className="a-modal" role="dialog" aria-modal="true" aria-label="Order placed" onClick={() => setPlaced(null)}>
          <div className="a-modal__dialog--sm" onClick={(e) => e.stopPropagation()}>
            <img src="/admin/icons/modal-success-logo.png" alt="" width="56" />
            <h3>Order Placed Successfully!</h3>
            <p>Order #{placed.id} · Total {money(placed.total)}</p>
            <div className="a-modal__actions">
              <button type="button" className="a-btn a-btn--light" onClick={() => setPlaced(null)}>New Sale</button>
              <Link to={`/admin/retail/orders/details/${placed.id}?print=1`} className="a-btn a-btn--primary">Print Invoice</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
