import { useEffect, useMemo, useState } from 'react';
import { Link } from '../../router';
import { DonutChart, LineChart } from '../components/Charts';
import { Img } from '../components/ui';
import { charts } from '../data/charts';
import { deliveryMen, DELIVERY_MEN_COUNT, inHouseEarning, popularStores, products as topProducts, topCustomers, topStores, wallet } from '../data/dashboard';
import { money, parseDate, STATUS_CARDS } from '../format';
import { useAdminData } from '../store';

const PERIODS = [
  ['overall', 'Overall Statistics'],
  ['today', 'Today Statistics'],
  ['this_week', 'This Week Statistics'],
  ['this_month', 'This Month Statistics'],
  ['this_year', 'This Year Statistics'],
];

function inPeriod(date, period, now) {
  if (period === 'overall') return true;
  if (!date) return false;
  if (period === 'this_year') return date.getFullYear() === now.getFullYear();
  if (period === 'this_month') return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  if (period === 'today') return date.toDateString() === now.toDateString();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(now.getDate() - now.getDay());
  return date >= start && date <= now;
}

function Tabs({ value, onChange }) {
  return (
    <div className="a-seg" role="tablist">
      {[['year', 'This Year'], ['month', 'This Month'], ['week', 'This Week']].map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} className={value === k ? 'active' : ''} onClick={() => onChange(k)}>{l}</button>
      ))}
    </div>
  );
}

function SectionHead({ icon, title, children }) {
  return (
    <div className="a-sec-head">
      <h2>{icon && <img src={icon} alt="" width="20" />}{title}</h2>
      {children}
    </div>
  );
}

function ListHead({ icon, title, to }) {
  return (
    <div className="a-list-head">
      <h3>{icon}{title}</h3>
      <Link to={to}>View All</Link>
    </div>
  );
}

export default function DashboardPage() {
  const { orders, vendors, products, customers } = useAdminData();
  const [period, setPeriod] = useState('overall');
  const [orderTab, setOrderTab] = useState('year');
  const [earnTab, setEarnTab] = useState('year');

  useEffect(() => { document.title = 'Dashboard'; }, []);

  const stats = useMemo(() => {
    const now = new Date();
    const list = orders.filter((o) => inPeriod(parseDate(o.date), period, now));
    const count = (s) => list.filter((o) => o.status === s).length;
    const overall = period === 'overall';
    return {
      cards: [
        { label: 'Total Order', value: list.length, icon: '/admin/icons/all-orders.png', to: '/admin/retail/orders/list/all' },
        { label: 'Total Stores', value: overall ? vendors.length : 0, icon: '/admin/icons/total-stores.png', to: '/admin/people/vendors/list' },
        { label: 'Total Products', value: overall ? products.length : products.filter((p) => p.createdAt && inPeriod(new Date(p.createdAt), period, now)).length, icon: '/admin/icons/total-product.png', to: '/admin/retail/products/list/in-house' },
        { label: 'Total Customers', value: overall ? customers.length : 0, icon: '/admin/icons/total-customer.png', to: '/admin/people/customer/list' },
      ],
      status: STATUS_CARDS.map((s) => ({ ...s, value: count(s.key) })),
    };
  }, [orders, vendors, products, customers, period]);

  const orderChart = charts['order-statistics'][orderTab];
  const earnChart = charts['earning-statistics'][earnTab];

  return (
    <div className="a-page a-dashboard">
      <div className="a-welcome">
        <h1>Welcome Admin</h1>
        <p>Monitor your business analytics and statistics.</p>
      </div>

      <section className="a-card a-card--pad">
        <SectionHead icon="/admin/icons/business_analytics.png" title="Business Analytics">
          <select className="a-select a-select--sm" value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Statistics type">
            {PERIODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </SectionHead>
        <div className="a-ba-grid">
          {stats.cards.map((c) => (
            <Link key={c.label} to={c.to} className="a-ba-card">
              <img src={c.icon} alt="" />
              <span>{c.label}</span>
              <strong>{c.value}</strong>
            </Link>
          ))}
        </div>
        <div className="a-status-grid">
          {stats.status.map((s) => (
            <Link key={s.key} to={`/admin/retail/orders/list/${s.key}`} className="a-status-tile">
              <img src={s.icon} alt="" />
              <span>{s.label}</span>
              <strong className={`a-text-${s.tone}`}>{s.value}</strong>
            </Link>
          ))}
        </div>
      </section>

      <section className="a-card a-card--pad">
        <SectionHead icon="/admin/icons/admin-wallet.png" title="Admin Wallet" />
        <div className="a-wallet">
          <div className="a-wallet__main">
            <img src="/admin/icons/inhouse-earning.png" alt="" width="48" />
            <strong>{money(inHouseEarning)}</strong>
            <span>In-House Earning</span>
          </div>
          <div className="a-wallet__grid">
            {wallet.map((w) => (
              <div key={w.label} className="a-wallet__tile">
                <div><strong>{money(w.value)}</strong><span>{w.label}</span></div>
                <img src={w.icon} alt="" width="40" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="a-dash-row">
        <section className="a-card a-card--pad">
          <SectionHead icon="/admin/icons/order-statistics.png" title="Order Statistics"><Tabs value={orderTab} onChange={setOrderTab} /></SectionHead>
          <LineChart labels={orderChart.label} series={[
            { name: 'In-house', color: '#4fa7ff', data: orderChart['inhouse-order-earn'] },
            { name: 'Vendor', color: '#82c662', data: orderChart['vendor-order-earn'] },
          ]} />
        </section>
        <section className="a-card">
          <div className="a-card__head"><h2>User Overview</h2></div>
          <div className="a-card__body">
            <DonutChart
              total={customers.length + vendors.length + DELIVERY_MEN_COUNT}
              label="Total User"
              parts={[
                { label: 'Total Customers', value: customers.length, color: '#7bc4ff' },
                { label: 'Total Vendor', value: vendors.length, color: '#f9b530' },
                { label: 'Total Delivery Man', value: DELIVERY_MEN_COUNT, color: '#1c1a93' },
              ]}
            />
          </div>
        </section>
      </div>

      <section className="a-card a-card--pad">
        <SectionHead icon="/admin/icons/order-statistics.png" title="Earning Statistics"><Tabs value={earnTab} onChange={setEarnTab} /></SectionHead>
        <LineChart labels={earnChart.label} series={[
          { name: 'In-house', color: '#4fa7ff', data: earnChart['inhouse-earn'] },
          { name: 'Vendor', color: '#82c662', data: earnChart['vendor-earn'] },
          { name: 'Commission', color: '#c1c662', data: earnChart['commission-earn'] },
        ]} />
      </section>

      <section className="a-card a-card--pad">
        <h2 className="a-block-title">Users</h2>
        <div className="a-two-col">
          <div className="a-list-box">
            <ListHead icon={<i className="bi bi-person-fill a-muted-icon" />} title="Top Customers" to="/admin/people/customer/list" />
            <div className="a-list-box__body a-stack">
              {topCustomers.map((c) => (
                <Link key={c.id} to={`/admin/people/customer/view/${c.id}`} className="a-person">
                  <Img src={c.img} fallback="user" alt="" />
                  <span><strong>{c.name}</strong><small>{c.email}</small></span>
                  <em className="a-soft-badge">Orders : <b>{c.orders}</b></em>
                </Link>
              ))}
            </div>
          </div>
          <div className="a-list-box">
            <ListHead icon={<img src="/admin/icons/top-deliveryman.png" alt="" width="20" />} title="Top Delivery Man" to="/admin/people/delivery-man/list" />
            <div className="a-list-box__body a-grid-2">
              {deliveryMen.map((d) => (
                <div key={d.name} className="a-dm-card">
                  <span className="a-dm-card__img"><Img src={d.img} fallback="user" alt="" /></span>
                  <strong>{d.name}</strong>
                  <span>Rating : <b>{d.rating}</b> <i className="bi bi-star-fill a-star" /></span>
                  <span>Order Delivered : <b>{d.delivered}</b></span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="a-card a-card--pad">
        <h2 className="a-block-title">Stores</h2>
        <div className="a-two-col">
          <div className="a-list-box a-list-box--line">
            <ListHead icon={<img src="/admin/icons/most-popular.png" alt="" width="20" />} title="Most Popular Stores" to="/admin/people/vendors/list" />
            <div className="a-list-box__body a-grid-2">
              {popularStores.map((s, i) => (
                <Link key={s.id} to={`/admin/people/vendors/view/${s.id}`} className="a-store-card">
                  <em>{String(i + 1).padStart(2, '0')}</em>
                  <Img src={s.img} alt="" />
                  <span><strong>{s.name}{s.verified && <i className="bi bi-patch-check-fill a-verified" />}</strong><small><i className="bi bi-heart-fill a-heart" /> Wishlists: <b>{s.wishlists}</b></small></span>
                </Link>
              ))}
            </div>
          </div>
          <div className="a-list-box a-list-box--line">
            <ListHead icon={<img src="/admin/icons/top-selling.png" alt="" width="20" />} title="Top Selling Stores" to="/admin/people/vendors/list" />
            <div className="a-list-box__body a-grid-2">
              {topStores.map((s, i) => (
                <Link key={s.id} to={`/admin/people/vendors/view/${s.id}`} className="a-store-card">
                  <em>{String(i + 1).padStart(2, '0')}</em>
                  <Img src={s.img} alt="" />
                  <span><strong>{s.name}{s.verified && <i className="bi bi-patch-check-fill a-verified" />}</strong><small><i className="bi bi-cart-fill a-text-primary" /> Earning:</small><b className="a-earning">{money(s.earning)}</b></span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {[['inhouse', 'In-house Products', 'in-house'], ['vendor', 'Vendor Products', 'vendor']].map(([key, title, kind]) => (
        <section key={key} className="a-card a-card--pad">
          <h2 className="a-block-title">{title}</h2>
          <div className="a-two-col">
            <div className="a-list-box">
              <ListHead icon={<i className="bi bi-star-fill a-star" />} title="Most Rated Products" to={key === 'inhouse' ? '/admin/retail/products/list/in-house' : '/admin/retail/products/list/vendor?request_status=1'} />
              <div className="a-list-box__body a-grid-2 a-grid-2--top">
                {topProducts[key].rated.map((p) => (
                  <Link key={p.id} to={`/admin/retail/products/view/${kind}/${p.id}`} className="a-rated">
                    <Img src={p.img} fallback="product" alt="" />
                    <span><strong>{p.name}</strong><small><i className="bi bi-star-fill a-star" /> <b>{p.rating}</b> ({p.count} Ratings)</small></span>
                  </Link>
                ))}
              </div>
            </div>
            <div className="a-list-box">
              <ListHead icon={<img src="/admin/icons/top-selling.png" alt="" width="20" />} title="Top Selling Products" to={key === 'inhouse' ? '/admin/retail/products/list/in-house' : '/admin/retail/products/list/vendor?request_status=1'} />
              <div className="a-list-box__body a-grid-2 a-grid-2--top">
                {topProducts[key].selling.map((p) => (
                  <Link key={p.id} to={`/admin/retail/products/view/${kind}/${p.id}`} className="a-selling">
                    <Img src={p.img} fallback="product" alt="" />
                    <strong>{p.name}</strong>
                    <small>Total Sold Price</small>
                    <span>{money(p.total)}</span>
                    <em className="a-soft-badge">Sold : <b>{p.sold}</b></em>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
