import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../components/Toast';
import { Confirm, EmptyState, Img, Offcanvas, PageTitle, Pagination, SearchInput, Toggle, usePaged } from '../components/ui';
import { exportCsv } from '../format';
import { useAdminData } from '../store';
import { LANGS, UploadBox } from './ProductAddPage';

const EMPTY = { names: { en: '', ar: '', bn: '', hi: '' }, priority: '', img: '' };

export default function CategoryPage() {
  const { categories, add, patch, remove, nextId } = useAdminData();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const [lang, setLang] = useState('en');
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => { document.title = 'Category'; }, []);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return categories.filter((c) => !t || c.name.toLowerCase().includes(t) || String(c.id) === t.replace('#', ''));
  }, [categories, q]);
  const { rows, page, pages, setPage, offset } = usePaged(list, 25, [q]);

  const open = (c) => {
    setLang('en');
    setError('');
    setForm(c ? { id: c.id, names: { ...EMPTY.names, en: c.name }, priority: String(c.priority), img: c.img } : { ...EMPTY, names: { ...EMPTY.names } });
  };
  const close = useCallback(() => setForm(null), []);

  const save = () => {
    if (!form.names.en.trim()) { setLang('en'); setError('Category name (EN) is required'); return; }
    if (!form.priority) { setError('Please select a priority'); return; }
    if (!form.img) { setError('Category image is required'); return; }
    const values = { name: form.names.en.trim(), priority: Number(form.priority), img: form.img };
    if (form.id) {
      patch('categories', form.id, values);
      toast('Category updated successfully');
    } else {
      add('categories', { id: nextId('categories'), ...values, sub: 0, subSub: 0, products: 0, home: false, createdAt: new Date().toISOString() });
      toast('Category added successfully');
    }
    setForm(null);
  };

  const doExport = () => exportCsv('categories.csv', ['ID', 'Category Name', 'Sub Category', 'Sub Sub Category', 'Priority', 'Total Product', 'Home Category Status'],
    list.map((c) => [c.id, c.name, c.sub, c.subSub, c.priority, c.products, c.home ? 'On' : 'Off']));

  return (
    <div className="a-page">
      <PageTitle icon="/admin/icons/brand-setup.png" title="Category Setup" />
      <section className="a-card">
        <div className="a-toolbar">
          <h2>Category List <span className="a-count">{list.length}</span></h2>
          <div className="a-toolbar__actions">
            <SearchInput value={q} onChange={setQ} placeholder="Search by category name or id" width={300} />
            <button type="button" className="a-btn a-btn--outline" onClick={doExport}><i className="bi bi-download" /> Export</button>
            <button type="button" className="a-btn a-btn--primary" onClick={() => open(null)}>+ Add Category</button>
          </div>
        </div>
        <div className="a-table-wrap">
          <table className="a-table">
            <thead>
              <tr><th>Serial</th><th>Category Name</th><th className="text-center">Sub Category</th><th className="text-center">Sub Sub Category</th><th className="text-center">Priority</th><th className="text-center">Total Product</th><th className="text-center">Home Category Status</th><th className="text-center">Action</th></tr>
            </thead>
            <tbody>
              {rows.map((c, i) => (
                <tr key={c.id}>
                  <td>{offset + i + 1}</td>
                  <td>
                    <div className="a-product-cell a-product-cell--plain">
                      <Img src={c.img} alt="" />
                      <span><span className="a-strong-dark">{c.name}</span><small>ID #{c.id}</small></span>
                    </div>
                  </td>
                  <td className="text-center">{c.sub}</td>
                  <td className="text-center">{c.subSub}</td>
                  <td className="text-center">{c.priority}</td>
                  <td className="text-center">{c.products}</td>
                  <td className="text-center"><Toggle checked={c.home} label={`Home category: ${c.name}`} onChange={(v) => { patch('categories', c.id, { home: v }); toast('Home category status updated successfully'); }} /></td>
                  <td>
                    <div className="a-actions">
                      <button type="button" className="a-action a-action--info" title="Edit" aria-label={`Edit ${c.name}`} onClick={() => open(c)}><i className="bi bi-pencil" /></button>
                      <button type="button" className="a-action a-action--danger" title="Delete" aria-label={`Delete ${c.name}`} onClick={() => setToDelete(c)}><i className="bi bi-trash" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <EmptyState text="No category found" />}
        </div>
        <div className="a-table-foot"><Pagination page={page} pages={pages} onPage={setPage} /></div>
      </section>

      <Offcanvas
        open={Boolean(form)}
        title={form?.id ? 'Update Category' : 'Add Category'}
        onClose={close}
        footer={<><button type="button" className="a-btn a-btn--light" onClick={close}>Cancel</button><button type="button" className="a-btn a-btn--primary" onClick={save}>{form?.id ? 'Update' : 'Submit'}</button></>}
      >
        {form && (
          <>
            <div className="a-lang-tabs" role="tablist">
              {LANGS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={lang === k} className={lang === k ? 'active' : ''} onClick={() => setLang(k)}>{l}</button>)}
            </div>
            <label className="a-label" htmlFor="c-name">Category Name ({lang.toUpperCase()}) {lang === 'en' && <span className="a-req">*</span>}</label>
            <input id="c-name" className="a-input" placeholder="New Category" value={form.names[lang]} onChange={(e) => { setForm({ ...form, names: { ...form.names, [lang]: e.target.value } }); setError(''); }} />
            <label className="a-label" htmlFor="c-priority">Priority <span className="a-req">*</span></label>
            <select id="c-priority" className="a-select" value={form.priority} onChange={(e) => { setForm({ ...form, priority: e.target.value }); setError(''); }}>
              <option value="">Set Priority</option>
              {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i}</option>)}
            </select>
            <span className="a-label">Category Image <span className="a-req">*</span></span>
            <UploadBox value={form.img} onChange={(v) => { setForm({ ...form, img: v }); setError(''); }} onError={setError} hint={<>JPG, JPEG, PNG, WEBP Image size : Max 2 MB <b>(1:1)</b></>} />
            {error && <p className="a-form-error" role="alert">{error}</p>}
          </>
        )}
      </Offcanvas>

      <Confirm
        open={Boolean(toDelete)}
        title="Are you sure to delete this category?"
        text="Sub categories and products of this category will not be shown in the website."
        onConfirm={() => { remove('categories', toDelete.id); toast('Category deleted successfully'); }}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
