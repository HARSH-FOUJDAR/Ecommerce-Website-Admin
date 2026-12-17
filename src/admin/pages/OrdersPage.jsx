import { useEffect, useMemo, useRef, useState } from 'react';
import useClickOutside from '../../hooks/useClickOutside';
import { Link } from '../../router';
import { Badge, EmptyState, Img, PageTitle, Pagination, SearchInput, usePaged } from '../components/ui';
import { exportCsv, money, ORDER_STATUS, STATUS_CARDS } from '../format';
import { ORDER_STATUSES } from '../nav';
import { useAdminData } from '../store';

function ItemsPopover({ order }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  const n = order.items.length;
  return (
    <span className="a-items" ref={ref}>
      <button type="button" className="a-link" onClick={() => setOpen(!open)} aria-expanded={open}>{n} {n === 1 ? 'Item' : 'Items'}</button>
      {open && (
        <span className="a-items__pop">
          <strong>Product List</strong>
          {order.items.map((it, i) => (
            <span key={i} className="a-items__row">
              <Img src={it.img} fallback="product" alt="" />
              <span>{it.name}<small>x {it.qty}</small></span>
              <b>{money(it.total)}</b>
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

const STORE_OPTIONS = ['all', 'in-house', 'vendor'];

export default function OrdersPage({ status }) {
  const { orders, vendors } = useAdminData();
  const meta = ORDER_STATUSES.find((s) => s.key === status);
  const [q, setQ] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [filter, setFilter] = useState({ store: 'all', vendor: 'all', payment: 'all', type: 'all' });

  useEffect(() => { document.title = 'Order List'; }, []);

  const list = useMemo(() => orders.filter((o) => {
    if (status !== 'all' && o.status !== status) return false;
    if (q && !String(o.id).includes(q.trim())) return false;
    if (filter.store === 'in-house' && o.vendorId) return false;
    if (filter.store === 'vendor' && !o.vendorId) return false;
    if (filter.vendor !== 'all' && String(o.vendorId) !== filter.vendor) return false;
    if (filter.payment !== 'all' && (filter.payment === 'paid') !== o.paid) return false;
    if (filter.type === 'pos' && !o.pos) return false;
    if (filter.type === 'default' && o.pos) return false;
    return true;
  }), [orders, status, q, filter]);

  const { rows, page, pages, setPage, offset } = usePaged(list, 25, [status, q, filter]);
  const counts = useMemo(() => orders.reduce((a, o) => ({ ...a, [o.status]: (a[o.status] || 0) + 1 }), {}), [orders]);
  const title = status === 'all' ? 'All Orders' : `${meta?.label || 'All'} Orders`;
  const filtered = filter.store !== 'all' || filter.vendor !== 'all' || filter.payment !== 'all' || filter.type !== 'all';

  const doExport = () => exportCsv(`orders-${status}.csv`, ['Order ID', 'Order Date', 'Customer', 'Store', 'Total Amount', 'Payment Status', 'Order Status'],
    list.map((o) => [o.id, o.date, o.customer, o.store, o.total, o.paid ? 'Paid' : 'Unpaid', ORDER_STATUS[o.status]?.label]));

  return (
    <div className="a-page">
      <PageTitle icon="/admin/icons/all-orders.png" title={title} count={list.length} />

      {status === 'all' && (
        <section className="a-card a-card--pad">
          <h2 className="a-block-title">Current Order Summary</h2>
          <div className="a-status-grid">
            {STATUS_CARDS.map((s) => (
              <Link key={s.key} to={`/admin/retail/orders/list/${s.key}`} className="a-status-tile">
                <img src={s.icon} alt="" />
                <span>{s.label}</span>
                <strong className={`a-text-${s.tone}`}>{counts[s.key] || 0}</strong>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="a-card">
        <div className="a-toolbar">
          <h2>Order List <span className="a-count">{list.length}</span></h2>
          <div className="a-toolbar__actions">
            <SearchInput value={q} onChange={setQ} placeholder="Search by Order ID" />
            <button type="button" className="a-btn a-btn--outline" onClick={doExport}><i className="bi bi-download" /> Export</button>
            <button type="button" className={`a-btn a-btn--primary ${filtered ? 'has-dot' : ''}`} onClick={() => setShowFilter(!showFilter)} aria-expanded={showFilter}><i className="bi bi-sliders" /> Filter</button>
          </div>
        </div>
        {showFilter && (
          <div className="a-filter">
            <label>Store
              <select className="a-select" value={filter.store} onChange={(e) => setFilter({ ...filter, store: e.target.value, vendor: 'all' })}>
                {STORE_OPTIONS.map((s) => <option key={s} value={s}>{s === 'all' ? 'All Store' : s === 'in-house' ? 'In-House' : 'Vendor'}</option>)}
              </select>
            </label>
            {filter.store === 'vendor' && (
              <label>Vendor
                <select className="a-select" value={filter.vendor} onChange={(e) => setFilter({ ...filter, vendor: e.target.value })}>
                  <option value="all">All Vendors</option>
                  {vendors.map((v) => <option key={v.id} value={String(v.id)}>{v.shop}</option>)}
                </select>
              </label>
            )}
            <label>Payment Status
              <select className="a-select" value={filter.payment} onChange={(e) => setFilter({ ...filter, payment: e.target.value })}>
                <option value="all">All</option><option value="paid">Paid</option><option value="unpaid">Unpaid</option>
              </select>
            </label>
            <label>Order Type
              <select className="a-select" value={filter.type} onChange={(e) => setFilter({ ...filter, type: e.target.value })}>
                <option value="all">All</option><option value="default">Default</option><option value="pos">POS</option>
              </select>
            </label>
            <button type="button" className="a-btn a-btn--light" onClick={() => setFilter({ store: 'all', vendor: 'all', payment: 'all', type: 'all' })}>Reset</button>
          </div>
        )}
        <div className="a-table-wrap">
          <table className="a-table">
            <thead>
              <tr><th>Serial</th><th>Order ID</th><th>Order Date</th><th>Customer Information</th><th>Store</th><th className="text-end">Total Amount</th><th className="text-center">Order Status</th><th className="text-center">Action</th></tr>
            </thead>
            <tbody>
              {rows.map((o, i) => (
                <tr key={o.id}>
                  <td>{offset + i + 1}</td>
                  <td>
                    <Link to={`/admin/retail/orders/details/${o.id}`} className="a-plain">{o.id}</Link>
                    {o.pos && <span className="a-pos">POS</span>}
                    {o.web && <span className="a-pos a-pos--web">Website</span>}
                    <div><ItemsPopover order={o} /></div>
                  </td>
                  <td className="a-nowrap-date">{o.date.split(', ')[0]},<br />{o.date.split(', ')[1]}</td>
                  <td>
                    {o.customerId ? <Link to={`/admin/people/customer/view/${o.customerId}`} className="a-strong">{o.customer}</Link> : <span className="a-strong">{o.customer}</span>}
                    {o.phone && <div className="a-sub">{o.phone}</div>}
                  </td>
                  <td>{o.vendorId ? <Link to={`/admin/people/vendors/view/${o.vendorId}`} className="a-plain">{o.store}</Link> : o.store}</td>
                  <td className="text-end">
                    <div>{money(o.total)}</div>
                    <div className={o.paid ? 'a-text-success a-sm' : 'a-text-danger a-sm'}>{o.paid ? 'Paid' : 'Unpaid'}</div>
                  </td>
                  <td className="text-center"><Badge tone={ORDER_STATUS[o.status]?.tone}>{ORDER_STATUS[o.status]?.label}</Badge></td>
                  <td>
                    <div className="a-actions">
                      <Link to={`/admin/retail/orders/details/${o.id}`} className="a-action a-action--info" title="View" aria-label={`View order ${o.id}`}><i className="bi bi-eye" /></Link>
                      <Link to={`/admin/retail/orders/details/${o.id}?print=1`} className="a-action a-action--success" title="Invoice" aria-label={`Invoice for order ${o.id}`}><i className="bi bi-download" /></Link>
                    </div>
                  </td>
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
