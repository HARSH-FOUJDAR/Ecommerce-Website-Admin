import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../components/Toast';
import { Confirm, EmptyState, Img, Offcanvas, PageTitle, Pagination, SearchInput, Toggle, usePaged } from '../components/ui';
import { exportCsv } from '../format';
import { useAdminData } from '../store';
import { LANGS, UploadBox } from './ProductAddPage';

const EMPTY = { names: { en: '', ar: '', bn: '', hi: '' }, alt: '', img: '' };

export default function BrandsPage() {
  const { brands, add, patch, remove, nextId } = useAdminData();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [lang, setLang] = useState('en');
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => { document.title = 'Brand List'; }, []);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return brands.filter((b) => !t || b.name.toLowerCase().includes(t) || String(b.id) === t.replace('#', ''));
  }, [brands, q]);
  const { rows, page, pages, setPage, offset } = usePaged(list, 25, [q]);

  const open = (b) => {
    setLang('en');
    setError('');
    setForm(b ? { id: b.id, names: { ...EMPTY.names, en: b.name }, alt: b.alt || '', img: b.img } : { ...EMPTY, names: { ...EMPTY.names } });
  };
  const close = useCallback(() => setForm(null), []);
  const closeView = useCallback(() => setView(null), []);

  const save = () => {
    if (!form.names.en.trim()) { setLang('en'); setError('Brand name (EN) is required'); return; }
    if (!form.img) { setError('Brand logo is required'); return; }
    const values = { name: form.names.en.trim(), alt: form.alt, img: form.img };
    if (form.id) {
      patch('brands', form.id, values);
      toast('Brand updated successfully');
    } else {
      add('brands', { id: nextId('brands'), ...values, products: 0, orders: 0, active: true, createdAt: new Date().toISOString() });
      toast('Brand added successfully');
    }
    setForm(null);
  };

  const doExport = () => exportCsv('brands.csv', ['ID', 'Brand Name', 'Total Product', 'Total Order', 'Status'],
    list.map((b) => [b.id, b.name, b.products, b.orders, b.active ? 'Active' : 'Inactive']));

  return (
    <div className="a-page">
      <PageTitle icon="/admin/icons/brand.png" title="Brand Setup" />
      <section className="a-card">
        <div className="a-toolbar">
          <h2>Brand List <span className="a-count">{list.length}</span></h2>
          <div className="a-toolbar__actions">
            <SearchInput value={q} onChange={setQ} placeholder="Search by brand name" />
            <button type="button" className="a-btn a-btn--outline" onClick={doExport}><i className="bi bi-download" /> Export</button>
            <button type="button" className="a-btn a-btn--primary" onClick={() => open(null)}>+ Add New</button>
          </div>
        </div>
        <div className="a-table-wrap">
          <table className="a-table">
            <thead>
              <tr><th>Serial</th><th>Brand Name</th><th className="text-center">Total Product</th><th className="text-center">Total Order</th><th className="text-center">Status</th><th className="text-center">Action</th></tr>
            </thead>
            <tbody>
              {rows.map((b, i) => (
                <tr key={b.id}>
                  <td>{offset + i + 1}</td>
                  <td>
                    <div className="a-product-cell a-product-cell--plain a-product-cell--lg">
                      <Img src={b.img} alt={b.alt || ''} />
                      <span><span className="a-strong-dark">{b.name}</span><small>ID #{b.id}</small></span>
                    </div>
                  </td>
                  <td className="text-center">{b.products}</td>
                  <td className="text-center">{b.orders}</td>
                  <td className="text-center"><Toggle checked={b.active} label={`Status: ${b.name}`} onChange={(v) => { patch('brands', b.id, { active: v }); toast('Status updated successfully'); }} /></td>
                  <td>
                    <div className="a-actions">
                      <button type="button" className="a-action a-action--success" title="View" aria-label={`View ${b.name}`} onClick={() => setView(b)}><i className="bi bi-eye" /></button>
                      <button type="button" className="a-action a-action--info" title="Edit" aria-label={`Edit ${b.name}`} onClick={() => open(b)}><i className="bi bi-pencil" /></button>
                      <button type="button" className="a-action a-action--danger" title="Delete" aria-label={`Delete ${b.name}`} onClick={() => setToDelete(b)}><i className="bi bi-trash" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <EmptyState text="No brand found" />}
        </div>
        <div className="a-table-foot"><Pagination page={page} pages={pages} onPage={setPage} /></div>
      </section>

      <Offcanvas
        open={Boolean(form)}
        title={form?.id ? 'Update Brand' : 'Add Brand'}
        onClose={close}
        footer={<><button type="button" className="a-btn a-btn--light" onClick={close}>Cancel</button><button type="button" className="a-btn a-btn--primary" onClick={save}>{form?.id ? 'Update' : 'Submit'}</button></>}
      >
        {form && (
          <>
            <div className="a-lang-tabs" role="tablist">
              {LANGS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={lang === k} className={lang === k ? 'active' : ''} onClick={() => setLang(k)}>{l}</button>)}
            </div>
            <label className="a-label" htmlFor="b-name">Brand Name ({lang.toUpperCase()}) {lang === 'en' && <span className="a-req">*</span>}</label>
            <input id="b-name" className="a-input" placeholder="Ex: LUX" value={form.names[lang]} onChange={(e) => { setForm({ ...form, names: { ...form.names, [lang]: e.target.value } }); setError(''); }} />
            <label className="a-label" htmlFor="b-alt">Image alt text</label>
            <input id="b-alt" className="a-input" placeholder="Ex: Apex Brand" value={form.alt} onChange={(e) => setForm({ ...form, alt: e.target.value })} />
            <span className="a-label">Brand Logo <span className="a-req">*</span></span>
            <UploadBox value={form.img} onChange={(v) => { setForm({ ...form, img: v }); setError(''); }} onError={setError} hint={<>JPG, JPEG, PNG, WEBP Image size : Max 2 MB <b>(1:1)</b></>} />
            {error && <p className="a-form-error" role="alert">{error}</p>}
          </>
        )}
      </Offcanvas>

      <Offcanvas open={Boolean(view)} title="Brand Details" onClose={closeView}>
        {view && (
          <div className="a-detail">
            <Img src={view.img} alt={view.alt || ''} className="a-detail__img" />
            <h3>{view.name}</h3>
            <table className="a-kv">
              <tbody>
                <tr><td>Brand ID</td><td>:</td><td>#{view.id}</td></tr>
                <tr><td>Image alt text</td><td>:</td><td>{view.alt || view.name}</td></tr>
                <tr><td>Total Product</td><td>:</td><td>{view.products}</td></tr>
                <tr><td>Total Order</td><td>:</td><td>{view.orders}</td></tr>
                <tr><td>Status</td><td>:</td><td>{view.active ? 'Active' : 'Inactive'}</td></tr>
              </tbody>
            </table>
          </div>
        )}
      </Offcanvas>

      <Confirm
        open={Boolean(toDelete)}
        title="Are you sure to delete this brand?"
        text="Products of this brand will no longer show the brand."
        onConfirm={() => { remove('brands', toDelete.id); toast('Brand deleted successfully'); }}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
