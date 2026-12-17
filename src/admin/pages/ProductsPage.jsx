import { useEffect, useMemo, useState } from 'react';
import { useToast } from '../../components/Toast';
import { Link } from '../../router';
import { Confirm, EmptyState, Img, PageTitle, Pagination, SearchInput, Toggle, usePaged } from '../components/ui';
import { exportCsv, money } from '../format';
import { useAdminData } from '../store';

export default function ProductsPage() {
  const { products, patch, remove } = useAdminData();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [filter, setFilter] = useState({ status: 'all', featured: 'all', stock: 'all' });
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => { document.title = 'Product List'; }, []);

  const list = useMemo(() => products.filter((p) => {
    const t = q.trim().toLowerCase();
    if (t && !p.name.toLowerCase().includes(t) && String(p.id) !== t) return false;
    if (filter.status !== 'all' && (filter.status === 'active') !== p.active) return false;
    if (filter.featured !== 'all' && (filter.featured === 'yes') !== p.featured) return false;
    if (filter.stock === 'low' && p.stock > 10) return false;
    return true;
  }), [products, q, filter]);
  const { rows, page, pages, setPage, offset } = usePaged(list, 25, [q, filter]);

  const doExport = () => exportCsv('in-house-products.csv', ['ID', 'Product Name', 'Product Type', 'Unit Price', 'Stock', 'Featured', 'Status'],
    list.map((p) => [p.id, p.name, p.type, p.price, p.stock, p.featured ? 'Yes' : 'No', p.active ? 'Active' : 'Inactive']));

  return (
    <div className="a-page">
      <PageTitle icon="/admin/icons/inhouse-product-list.png" title="In House Product List" count={list.length} />
      <section className="a-card">
        <div className="a-toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Search by Product Name" width={300} />
          <div className="a-toolbar__actions">
            <button type="button" className="a-btn a-btn--outline" onClick={doExport}><i className="bi bi-download" /> Export</button>
            <button type="button" className="a-btn a-btn--primary" onClick={() => setShowFilter(!showFilter)} aria-expanded={showFilter}><i className="bi bi-sliders" /> Filter</button>
            <Link to="/admin/retail/products/add" className="a-btn a-btn--primary"><i className="bi bi-plus-circle-fill" /> Add New Product</Link>
          </div>
        </div>
        {showFilter && (
          <div className="a-filter">
            <label>Status
              <select className="a-select" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })}>
                <option value="all">All</option><option value="active">Active</option><option value="inactive">Inactive</option>
              </select>
            </label>
            <label>Featured
              <select className="a-select" value={filter.featured} onChange={(e) => setFilter({ ...filter, featured: e.target.value })}>
                <option value="all">All</option><option value="yes">Featured</option><option value="no">Not featured</option>
              </select>
            </label>
            <label>Stock
              <select className="a-select" value={filter.stock} onChange={(e) => setFilter({ ...filter, stock: e.target.value })}>
                <option value="all">All</option><option value="low">Low stock (≤ 10)</option>
              </select>
            </label>
            <button type="button" className="a-btn a-btn--light" onClick={() => setFilter({ status: 'all', featured: 'all', stock: 'all' })}>Reset</button>
          </div>
        )}
        <div className="a-table-wrap">
          <table className="a-table">
            <thead>
              <tr>
                <th>Serial</th><th>Product Name</th><th className="text-center">Product Type</th><th className="text-center">Unit Price</th><th className="text-center">Stock</th>
                <th className="text-center">Show As Featured<br />On Homepage <i className="bi bi-info-circle-fill a-info-dot" title="Featured products are shown on the home page" /></th>
                <th className="text-center">Status</th><th className="text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p, i) => (
                <tr key={p.id}>
                  <td className="a-strong">{offset + i + 1}</td>
                  <td>
                    <Link to={`/admin/retail/products/view/in-house/${p.id}`} className="a-product-cell">
                      <Img src={p.img} fallback="product" alt="" />
                      <span><span className="a-line-1" title={p.name}>{p.name}</span><small>ID # {p.id}</small></span>
                    </Link>
                  </td>
                  <td className="text-center">{p.type}</td>
                  <td className="text-center">{money(p.price)}</td>
                  <td className="text-center">{p.stock}</td>
                  <td className="text-center">
                    <input type="checkbox" className="a-checkbox" checked={p.featured} aria-label={`Featured: ${p.name}`} onChange={(e) => { patch('products', p.id, { featured: e.target.checked }); toast('Featured status updated successfully'); }} />
                  </td>
                  <td className="text-center"><Toggle checked={p.active} label={`Status: ${p.name}`} onChange={(v) => { patch('products', p.id, { active: v }); toast('Status updated successfully'); }} /></td>
                  <td>
                    <div className="a-actions">
                      <Link to={`/admin/retail/products/barcode/${p.id}`} className="a-action a-action--warning" title="Barcode" aria-label={`Barcode for ${p.name}`}><i className="bi bi-upc" /></Link>
                      <Link to={`/admin/retail/products/view/in-house/${p.id}`} className="a-action a-action--success" title="View" aria-label={`View ${p.name}`}><i className="bi bi-eye" /></Link>
                      <Link to={`/admin/retail/products/update/${p.id}`} className="a-action a-action--info" title="Edit" aria-label={`Edit ${p.name}`}><i className="bi bi-pencil" /></Link>
                      <button type="button" className="a-action a-action--danger" title="Delete" aria-label={`Delete ${p.name}`} onClick={() => setToDelete(p)}><i className="bi bi-trash" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <EmptyState text="No product found" />}
        </div>
        <div className="a-table-foot"><Pagination page={page} pages={pages} onPage={setPage} /></div>
      </section>
      <Confirm
        open={Boolean(toDelete)}
        title="Are you sure to delete this product?"
        text="Once deleted, you will not be able to recover this product."
        onConfirm={() => { remove('products', toDelete.id); toast('Product removed successfully'); }}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
