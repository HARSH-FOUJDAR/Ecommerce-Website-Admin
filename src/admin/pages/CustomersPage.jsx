import { useEffect, useMemo, useState } from 'react';
import { useToast } from '../../components/Toast';
import { Link } from '../../router';
import { Confirm, EmptyState, Img, PageTitle, Pagination, SearchInput, Toggle, usePaged } from '../components/ui';
import { exportCsv } from '../format';
import { useAdminData } from '../store';

export default function CustomersPage() {
  const { customers, patch, remove } = useAdminData();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('latest');
  const [toBlock, setToBlock] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => { document.title = 'Customer List'; }, []);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const out = customers.filter((c) => {
      if (t && !`${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(t)) return false;
      if (status !== 'all' && (status === 'active') !== c.active) return false;
      return true;
    });
    if (sort === 'orders') return [...out].sort((a, b) => b.retail + b.wholesale - (a.retail + a.wholesale));
    if (sort === 'name') return [...out].sort((a, b) => a.name.localeCompare(b.name));
    return out;
  }, [customers, q, status, sort]);
  const { rows, page, pages, setPage, offset } = usePaged(list, 25, [q, status, sort]);

  const overview = [
    { label: 'Total Customers', value: customers.length, icon: '/admin/icons/total-customer.png', tone: 'primary' },
    { label: 'Active', value: customers.filter((c) => c.active).length, icon: '/admin/icons/report-vendor-active.png', tone: 'success' },
    { label: 'Blocked', value: customers.filter((c) => !c.active).length, icon: '/admin/icons/cancel-icon.png', tone: 'danger' },
    { label: 'New This Month', value: customers.filter((c) => c.createdAt && new Date(c.createdAt).getMonth() === new Date().getMonth()).length, icon: '/admin/icons/add-new-employee.png', tone: 'info' },
  ];

  const doExport = () => exportCsv('customers.csv', ['ID', 'Customer Name', 'Email', 'Phone', 'Retail Orders', 'Wholesale Orders', 'Status'],
    list.map((c) => [c.id, c.name, c.email, c.phone, c.retail, c.wholesale, c.active ? 'Active' : 'Blocked']));

  return (
    <div className="a-page">
      <PageTitle icon="/admin/icons/customer.png" title="Customer List" count={customers.length} />
      <section className="a-card a-card--pad">
        <h2 className="a-block-title">Customer Overview</h2>
        <div className="a-status-grid">
          {overview.map((o) => (
            <div key={o.label} className="a-status-tile">
              <img src={o.icon} alt="" />
              <span>{o.label}</span>
              <strong className={`a-text-${o.tone}`}>{o.value}</strong>
            </div>
          ))}
        </div>
      </section>
      <section className="a-card">
        <div className="a-toolbar">
          <h2>Customer List <span className="a-count a-count--info">{list.length}</span></h2>
          <div className="a-toolbar__actions">
            <SearchInput value={q} onChange={setQ} placeholder="Search by Name or Email or Phone" />
            <button type="button" className="a-btn a-btn--outline" onClick={doExport}><i className="bi bi-download" /> Export</button>
            <button type="button" className="a-btn a-btn--primary" onClick={() => setShowFilter(!showFilter)} aria-expanded={showFilter}><i className="bi bi-sliders" /> Filter</button>
          </div>
        </div>
        {showFilter && (
          <div className="a-filter">
            <label>Status
              <select className="a-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="all">All</option><option value="active">Active</option><option value="blocked">Blocked</option>
              </select>
            </label>
            <label>Sort By
              <select className="a-select" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="latest">Latest</option><option value="orders">Most orders</option><option value="name">Name (A-Z)</option>
              </select>
            </label>
            <button type="button" className="a-btn a-btn--light" onClick={() => { setStatus('all'); setSort('latest'); }}>Reset</button>
          </div>
        )}
        <div className="a-table-wrap">
          <table className="a-table">
            <thead><tr><th>Serial</th><th>Customer Name</th><th>Contact Information</th><th>Total Order</th><th className="text-center">Block / Unblock</th><th className="text-center">Action</th></tr></thead>
            <tbody>
              {rows.map((c, i) => (
                <tr key={c.id}>
                  <td>{offset + i + 1}</td>
                  <td>
                    <Link to={`/admin/people/customer/view/${c.id}`} className="a-person-cell">
                      <Img src={c.img} fallback="user" alt="" />
                      <span>{c.name}</span>
                    </Link>
                  </td>
                  <td><div className="a-strong-dark">{c.email}</div><div className="a-sub">{c.phone}</div></td>
                  <td>
                    <div className="a-mini-stats">
                      <span>Retail</span><b className="a-chip">{c.retail}</b>
                      <span>Wholesale</span><b className="a-chip">{c.wholesale}</b>
                    </div>
                  </td>
                  <td className="text-center"><Toggle checked={c.active} label={`Block or unblock ${c.name}`} onChange={() => setToBlock(c)} /></td>
                  <td>
                    <div className="a-actions">
                      <Link to={`/admin/people/customer/view/${c.id}`} className="a-action a-action--info" title="View" aria-label={`View ${c.name}`}><i className="bi bi-eye" /></Link>
                      <button type="button" className="a-action a-action--danger" title="Delete" aria-label={`Delete ${c.name}`} onClick={() => setToDelete(c)}><i className="bi bi-trash" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <EmptyState text="No customer found" />}
        </div>
        <div className="a-table-foot"><Pagination page={page} pages={pages} onPage={setPage} /></div>
      </section>
      <Confirm
        open={Boolean(toBlock)}
        tone="primary"
        title={toBlock?.active ? 'Want to block this customer?' : 'Want to unblock this customer?'}
        text={toBlock?.active ? 'If enabled this customer will be blocked from login.' : 'If disabled this customer will be able to log in again.'}
        confirmLabel={toBlock?.active ? 'Yes, Block' : 'Yes, Unblock'}
        onConfirm={() => { patch('customers', toBlock.id, { active: !toBlock.active }); toast(toBlock.active ? 'Customer blocked successfully' : 'Customer unblocked successfully'); }}
        onClose={() => setToBlock(null)}
      />
      <Confirm
        open={Boolean(toDelete)}
        title="Are you sure to delete this customer?"
        text="Once deleted, the customer will be removed from the list."
        onConfirm={() => { remove('customers', toDelete.id); toast('Customer deleted successfully'); }}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
