import { useEffect, useMemo, useRef, useState } from 'react';
import useClickOutside from '../../hooks/useClickOutside';
import { Link } from '../../router';
import { Badge, EmptyState, Img, PageTitle, Pagination, SearchInput, usePaged } from '../components/ui';
import { exportCsv } from '../format';
import { useAdminData } from '../store';

function Menu({ label, icon, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  return (
    <div className="a-dropdown" ref={ref}>
      <button type="button" className="a-btn a-btn--outline" onClick={() => setOpen(!open)} aria-expanded={open}><i className={`bi ${icon}`} /> {label} <i className="bi bi-chevron-down a-caret" /></button>
      {open && (
        <div className="a-dropdown__menu a-menu">
          {options.map(([k, l]) => (
            <button key={k} type="button" className={value === k ? 'active' : ''} onClick={() => { onChange(k); setOpen(false); }}>
              {l}{value === k && <i className="bi bi-check2" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const SORTS = [['default', 'Default'], ['name', 'Shop name (A-Z)'], ['products', 'Most products'], ['orders', 'Most orders']];
const MODULES = [['all', 'All Modules'], ['retail', 'Retail'], ['wholesale', 'Wholesale'], ['auction', 'Auction']];

export default function VendorsPage() {
  const { vendors } = useAdminData();
  const [q, setQ] = useState('');
  const [module, setModule] = useState('all');
  const [sort, setSort] = useState('default');

  useEffect(() => { document.title = 'Vendor List'; }, []);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const out = vendors.filter((v) => (!t || `${v.shop} ${v.name}`.toLowerCase().includes(t)) && (module === 'all' || v.products[module] > 0 || v.orders[module] > 0));
    const total = (o) => o.retail + o.wholesale + o.auction;
    if (sort === 'name') return [...out].sort((a, b) => a.shop.localeCompare(b.shop));
    if (sort === 'products') return [...out].sort((a, b) => total(b.products) - total(a.products));
    if (sort === 'orders') return [...out].sort((a, b) => total(b.orders) - total(a.orders));
    return out;
  }, [vendors, q, module, sort]);
  const { rows, page, pages, setPage, offset } = usePaged(list, 25, [q, module, sort]);

  const doExport = () => exportCsv('vendors.csv', ['ID', 'Shop Name', 'Vendor Name', 'Email', 'Phone', 'Status', 'Retail Products', 'Wholesale Products', 'Auction Products', 'Retail Orders'],
    list.map((v) => [v.id, v.shop, v.name, v.email, v.phone, v.status, v.products.retail, v.products.wholesale, v.products.auction, v.orders.retail]));

  return (
    <div className="a-page">
      <PageTitle icon="/admin/icons/add-new-seller.png" title="Vendor List" count={vendors.length}>
        <span className="a-recommend"><i className="bi bi-patch-check-fill" /> Recommend <b>0</b> Provider for verification</span>
      </PageTitle>
      <section className="a-card">
        <div className="a-toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Search by shop name or vendor name" width={300} />
          <div className="a-toolbar__actions">
            <button type="button" className="a-btn a-btn--outline" onClick={doExport}><i className="bi bi-download" /> Export</button>
            <Menu label="Business Module" icon="bi-sliders" value={module} options={MODULES} onChange={setModule} />
            <Menu label="Sorting" icon="bi-arrow-down-up" value={sort} options={SORTS} onChange={setSort} />
            <Link to="/admin/people/vendors/add" className="a-btn a-btn--primary"><i className="bi bi-plus" /> Add New Vendor</Link>
          </div>
        </div>
        <div className="a-table-wrap">
          <table className="a-table">
            <thead><tr><th>Serial</th><th>Shop Name</th><th>Vendor Info</th><th>Status</th><th>Total Products</th><th>Total Orders</th><th className="text-center">Action</th></tr></thead>
            <tbody>
              {rows.map((v, i) => (
                <tr key={v.id}>
                  <td>{offset + i + 1}</td>
                  <td>
                    <Link to={`/admin/people/vendors/view/${v.id}`} className="a-shop-cell">
                      <Img src={v.img} alt="" />
                      <span>{v.shop}</span>
                      {v.verified && <i className="bi bi-patch-check-fill a-verified" title="Verified" />}
                    </Link>
                  </td>
                  <td>
                    <div className="a-strong-dark">{v.name}</div>
                    <div className="a-sub"><i className="bi bi-envelope" /> {v.email}</div>
                    <div className="a-sub"><i className="bi bi-telephone" /> {v.phone}</div>
                  </td>
                  <td><Badge tone={v.status === 'Active' ? 'success' : 'danger'}>{v.status}</Badge></td>
                  {['products', 'orders'].map((k) => (
                    <td key={k}>
                      <div className="a-mini-stats">
                        <span>Retail</span><b className="a-chip">{v[k].retail}</b>
                        <span>Wholesale</span><b className="a-chip">{v[k].wholesale}</b>
                        <span>Auction</span><b className="a-chip">{v[k].auction}</b>
                      </div>
                    </td>
                  ))}
                  <td><div className="a-actions"><Link to={`/admin/people/vendors/view/${v.id}`} className="a-action a-action--info" title="View" aria-label={`View ${v.shop}`}><i className="bi bi-eye" /></Link></div></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <EmptyState text="No vendor found" />}
        </div>
        <div className="a-table-foot"><Pagination page={page} pages={pages} onPage={setPage} /></div>
      </section>
    </div>
  );
}
