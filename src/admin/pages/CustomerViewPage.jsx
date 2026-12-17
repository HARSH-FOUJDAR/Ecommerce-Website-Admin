import { useEffect, useMemo, useState } from 'react';
import { Link } from '../../router';
import { Badge, EmptyState, Img, PageTitle, Pagination, SearchInput, usePaged } from '../components/ui';
import { exportCsv, money, ORDER_STATUS } from '../format';
import { useAdminData } from '../store';
import ComingSoonPage from './ComingSoonPage';

const KNOWN = { 2: { wallet: 13317, loyalty: 1846, joined: '16 March, 2022' } };

export default function CustomerViewPage({ id, tab = 'retail' }) {
  const { customers, orders } = useAdminData();
  const [q, setQ] = useState('');
  const [showAddresses, setShowAddresses] = useState(false);
  const info = orders.find((o) => String(o.customerId) === String(id))?.customerInfo;
  const customer = customers.find((c) => String(c.id) === String(id)) || (info ? { id, name: info.name, img: info.img, email: info.email, phone: info.phone, active: true } : null);

  useEffect(() => { document.title = 'Customer Details'; }, []);

  const mine = useMemo(() => (tab === 'retail' ? orders.filter((o) => String(o.customerId) === String(id)) : []), [orders, id, tab]);
  const list = useMemo(() => mine.filter((o) => !q.trim() || String(o.id).includes(q.trim())), [mine, q]);
  const { rows, page, pages, setPage, offset } = usePaged(list, 15, [q, tab]);
  const addresses = useMemo(() => {
    const seen = new Map();
    mine.forEach((o) => { if (o.shipping?.Address) seen.set(o.shipping.Address, o.shipping); });
    return [...seen.values()];
  }, [mine]);

  if (!customer) return <ComingSoonPage title="Customer not found" text={`Customer #${id} does not exist.`} />;
  const extra = KNOWN[id] || { wallet: 0, loyalty: 0, joined: customer.createdAt ? new Date(customer.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '16 March, 2022' };
  const count = (fn) => mine.filter(fn).length;
  const stats = [
    ['Total Orders', mine.length, '/admin/icons/all-orders.png'],
    ['Ongoing', count((o) => ['pending', 'confirmed', 'processing', 'out_for_delivery'].includes(o.status)), '/admin/icons/packaging.png'],
    ['Delivered', count((o) => o.status === 'delivered'), '/admin/icons/delivered.png'],
    ['Canceled', count((o) => o.status === 'canceled'), '/admin/icons/canceled.png'],
    ['Returned', count((o) => o.status === 'returned'), '/admin/icons/returned.png'],
  ];

  return (
    <div className="a-page">
      <PageTitle icon="/admin/icons/customer.png" title="Customer Details" />
      <div className="a-cv-top">
        <section className="a-card a-card--pad">
          <div className="a-cv-head"><h2>Customer # {customer.id}</h2><span>Join Date : <b>{extra.joined}</b></span></div>
          <div className="a-cv-info">
            <div className="a-cv-person">
              <Img src={customer.img} fallback="user" alt="" />
              <span><strong>{customer.name}</strong><small>{customer.phone}</small><small>{customer.email}</small></span>
            </div>
            <div className="a-cv-stat a-cv-stat--orange"><strong>{money(extra.wallet)}</strong><span>Wallet Balance</span></div>
            <div className="a-cv-stat a-cv-stat--green"><strong>{extra.loyalty}</strong><span>Loyalty point</span></div>
          </div>
        </section>
        <section className="a-card a-card--pad">
          <h2 className="a-cv-title">Saved Address</h2>
          <div className="a-cv-address">
            <span><strong>{addresses.length}</strong><small>Address Available</small></span>
            <button type="button" className="a-btn a-btn--primary" onClick={() => setShowAddresses(!showAddresses)} disabled={!addresses.length}>{showAddresses ? 'Hide Address' : 'View Address'}</button>
          </div>
          {showAddresses && (
            <ul className="a-cv-list">
              {addresses.map((a) => <li key={a.Address}><strong>{a.Name}</strong> · {a.Contact}<br />{a.Address}{a.City ? `, ${a.City}` : ''}</li>)}
            </ul>
          )}
        </section>
      </div>

      <div className="a-pill-tabs">
        {['retail', 'wholesale', 'auction'].map((t) => (
          <Link key={t} to={`/admin/people/customer/view/${id}${t === 'retail' ? '' : `/${t}`}`} className={tab === t ? 'active' : ''}>{t[0].toUpperCase() + t.slice(1)}</Link>
        ))}
      </div>

      <section className="a-card a-card--pad">
        <div className="a-cv-stats">
          {stats.map(([label, value, icon]) => (
            <div key={label} className="a-status-tile"><img src={icon} alt="" /><span>{label}</span><strong className="a-text-success">{value}</strong></div>
          ))}
        </div>
      </section>

      <section className="a-card">
        <div className="a-toolbar">
          <h2>Order list <span className="a-count">{list.length}</span></h2>
          <div className="a-toolbar__actions">
            <SearchInput value={q} onChange={setQ} placeholder="Search by Order ID" />
            <button type="button" className="a-btn a-btn--outline" onClick={() => exportCsv(`customer-${id}-orders.csv`, ['Order ID', 'Order Date', 'Store', 'Total', 'Payment', 'Status'], list.map((o) => [o.id, o.date, o.store, o.total, o.paid ? 'Paid' : 'Unpaid', ORDER_STATUS[o.status]?.label]))}><i className="bi bi-download" /> Export</button>
          </div>
        </div>
        <div className="a-table-wrap">
          <table className="a-table">
            <thead><tr><th>SL</th><th>Order Info</th><th>Order Date</th><th>Store</th><th className="text-end">Total Amount</th><th className="text-center">Order Status</th><th className="text-center">Action</th></tr></thead>
            <tbody>
              {rows.map((o, i) => (
                <tr key={o.id}>
                  <td>{offset + i + 1}</td>
                  <td><Link to={`/admin/retail/orders/details/${o.id}`} className="a-plain">{o.id}</Link><div className="a-sub">{o.items.length} {o.items.length === 1 ? 'Item' : 'Items'}</div></td>
                  <td className="a-nowrap-date">{o.date}</td>
                  <td>{o.store}</td>
                  <td className="text-end">{money(o.total)}<div className={o.paid ? 'a-text-success a-sm' : 'a-text-danger a-sm'}>{o.paid ? 'Paid' : 'Unpaid'}</div></td>
                  <td className="text-center"><Badge tone={ORDER_STATUS[o.status]?.tone}>{ORDER_STATUS[o.status]?.label}</Badge></td>
                  <td><div className="a-actions"><Link to={`/admin/retail/orders/details/${o.id}`} className="a-action a-action--info" aria-label={`View order ${o.id}`}><i className="bi bi-eye" /></Link><Link to={`/admin/retail/orders/details/${o.id}?print=1`} className="a-action a-action--success" aria-label={`Invoice for order ${o.id}`}><i className="bi bi-download" /></Link></div></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <EmptyState text="No order found" />}
        </div>
        <div className="a-table-foot"><Pagination page={page} pages={pages} onPage={setPage} /></div>
      </section>
    </div>
  );
}
