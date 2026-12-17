import { useEffect, useMemo, useState } from 'react';
import { useToast } from '../../components/Toast';
import { stores } from '../../data/catalog';
import { Link } from '../../router';
import { Badge, Confirm, EmptyState, Img, Pagination, usePaged } from '../components/ui';
import { money, ORDER_STATUS } from '../format';
import { useAdminData } from '../store';
import ComingSoonPage from './ComingSoonPage';

export default function VendorViewPage({ id, tab = 'overview' }) {
  const { vendors, orders } = useAdminData();
  const toast = useToast();
  const vendor = vendors.find((v) => String(v.id) === String(id));
  const [verified, setVerified] = useState(vendor?.verified);
  const [suspended, setSuspended] = useState(false);
  const [ask, setAsk] = useState(null);

  useEffect(() => { document.title = 'Vendor Details'; }, []);
  const mine = useMemo(() => orders.filter((o) => String(o.vendorId) === String(id)), [orders, id]);
  const { rows, page, pages, setPage, offset } = usePaged(mine, 15, [id]);
  if (!vendor) return <ComingSoonPage title="Vendor not found" text={`Vendor #${id} does not exist.`} />;

  const store = Object.values(stores || {}).find((s) => s.name === vendor.shop) || {};
  const sales = mine.filter((o) => !['canceled', 'failed', 'returned'].includes(o.status)).reduce((n, o) => n + o.total, 0);
  const module = (title, a, b) => (
    <div className="a-vv-module">
      <div className="a-vv-module__head"><strong>{title}</strong><Badge tone="info">Active</Badge></div>
      <table className="a-kv"><tbody>{[a, b].map(([k, v]) => <tr key={k}><td>{k}</td><td>:</td><td className="a-text-primary a-strong">{v}</td></tr>)}</tbody></table>
    </div>
  );

  return (
    <div className="a-page">
      <div className="a-page-title"><h1><span>Vendor details - <span className="a-light">Common</span></span></h1></div>
      <div className="a-pill-tabs">
        <Link to={`/admin/people/vendors/view/${id}`} className={tab === 'overview' ? 'active' : ''}>Vendor Overview</Link>
        <Link to={`/admin/people/vendors/view/${id}/retail/order`} className={tab === 'order' ? 'active' : ''}>Orders</Link>
        <Link to={`/admin/people/vendors/view/${id}/common/transaction`} className={tab === 'transaction' ? 'active' : ''}>Transaction</Link>
      </div>

      {tab === 'overview' && (
        <section className="a-card a-vv">
          <div className="a-vv__top">
            <div className="a-vv__logo"><Img src={vendor.img} alt="" /></div>
            <div>
              <h2>{vendor.shop} {verified && <i className="bi bi-patch-check-fill a-verified" />} <Badge tone={suspended ? 'danger' : 'success'}>{suspended ? 'Suspended' : 'Open'}</Badge></h2>
              <p className="a-vv__meta"><span><i className="bi bi-telephone" /> {vendor.phone}</span>{store.address && <span><i className="bi bi-geo-alt" /> {store.address}</span>}</p>
            </div>
          </div>
          <div className="a-vv__btns">
            <button type="button" className="a-btn a-btn--success" onClick={() => setAsk('verify')}>{verified ? 'Remove Verified Badge' : 'Give Verified Badge'}</button>
            <button type="button" className="a-btn a-btn--danger" onClick={() => setAsk('suspend')}>{suspended ? 'Activate this vendor' : 'Suspend this vendor'}</button>
          </div>
          <div className="a-vv__modules">
            {module('Retail', ['Products', vendor.products.retail], ['Orders', mine.length || vendor.orders.retail])}
            {module('Wholesale', ['Products', vendor.products.wholesale], ['Orders', vendor.orders.wholesale])}
            {module('Auction', ['Auction', vendor.products.auction], ['Delivered', vendor.orders.auction])}
          </div>
          <div className="a-vv__info">
            <div><h3>Vendor information</h3><table className="a-kv"><tbody><tr><td>Name</td><td>:</td><td>{vendor.name}</td></tr><tr><td>Email</td><td>:</td><td>{vendor.email}</td></tr><tr><td>Phone</td><td>:</td><td>{vendor.phone}</td></tr></tbody></table></div>
            <div><h3>Sales information</h3><table className="a-kv"><tbody><tr><td>Total Sales</td><td>:</td><td>{money(sales)}</td></tr><tr><td>Commission (10%)</td><td>:</td><td>{money(sales * 0.1)}</td></tr><tr><td>Vendor Earning</td><td>:</td><td>{money(sales * 0.9)}</td></tr></tbody></table></div>
            <div><h3>TIN information</h3><table className="a-kv"><tbody><tr><td>Retail</td><td>:</td><td>No TIN added</td></tr><tr><td>Wholesale</td><td>:</td><td>No TIN added</td></tr><tr><td>Auction</td><td>:</td><td>No TIN added</td></tr></tbody></table></div>
          </div>
        </section>
      )}

      {(tab === 'order' || tab === 'transaction') && (
        <section className="a-card">
          <div className="a-toolbar"><h2>{tab === 'order' ? 'Order list' : 'Transaction list'} <span className="a-count">{mine.length}</span></h2></div>
          <div className="a-table-wrap">
            <table className="a-table">
              <thead><tr><th>SL</th><th>Order ID</th><th>Order Date</th><th>Customer</th><th className="text-end">{tab === 'order' ? 'Total Amount' : 'Vendor Earning'}</th><th className="text-center">{tab === 'order' ? 'Order Status' : 'Payment'}</th></tr></thead>
              <tbody>
                {rows.map((o, i) => (
                  <tr key={o.id}>
                    <td>{offset + i + 1}</td>
                    <td><Link to={`/admin/retail/orders/details/${o.id}`} className="a-plain a-strong">{o.id}</Link></td>
                    <td>{o.date}</td>
                    <td>{o.customer}</td>
                    <td className="text-end">{money(tab === 'order' ? o.total : o.total * 0.9)}</td>
                    <td className="text-center">{tab === 'order' ? <Badge tone={ORDER_STATUS[o.status]?.tone}>{ORDER_STATUS[o.status]?.label}</Badge> : <Badge tone={o.paid ? 'success' : 'danger'}>{o.paid ? 'Paid' : 'Unpaid'}</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <EmptyState text="No order found" />}
          </div>
          <div className="a-table-foot"><Pagination page={page} pages={pages} onPage={setPage} /></div>
        </section>
      )}

      <Confirm
        open={Boolean(ask)}
        tone={ask === 'suspend' && !suspended ? 'danger' : 'primary'}
        title={ask === 'verify' ? (verified ? 'Remove verified badge?' : 'Give verified badge?') : (suspended ? 'Activate this vendor?' : 'Suspend this vendor?')}
        text={ask === 'suspend' && !suspended ? 'The vendor will not be able to sell until activated again.' : ''}
        confirmLabel="Yes, Confirm"
        onConfirm={() => {
          if (ask === 'verify') { setVerified(!verified); toast(verified ? 'Verified badge removed' : 'Verified badge given'); }
          else { setSuspended(!suspended); toast(suspended ? 'Vendor activated' : 'Vendor suspended'); }
        }}
        onClose={() => setAsk(null)}
      />
    </div>
  );
}
