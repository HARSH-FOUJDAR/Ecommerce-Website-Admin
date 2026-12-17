import { useEffect, useRef, useState } from 'react';
import { useToast } from '../../components/Toast';
import { categories as shopCategories, products as shopProducts } from '../../data/catalog';
import { useRouter } from '../../router';
import { Toggle } from '../components/ui';
import { useAdminData } from '../store';

export const LANGS = [['en', 'English(EN)'], ['ar', 'Arabic(AR)'], ['bn', 'Bangla(BN)'], ['hi', 'Hindi(HI)']];
const UNITS = ['kg', 'pc', 'gms', 'ltrs', 'pair', 'oz', 'lbs'];

export function readImage(file, max = 400) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) { reject(new Error('Please choose an image file')); return; }
    if (file.size > 2 * 1024 * 1024) { reject(new Error('Image size must be less than 2MB')); return; }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not read the image'));
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function UploadBox({ value, onChange, onError, label = 'Click to upload', hint, wide }) {
  const ref = useRef(null);
  const [drag, setDrag] = useState(false);
  const take = async (file) => {
    try { onChange(await readImage(file)); } catch (e) { onError?.(e.message); }
  };
  return (
    <div
      className={`a-upload ${wide ? 'a-upload--wide' : ''} ${drag ? 'is-drag' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files[0]); }}
    >
      <button type="button" className="a-upload__box" onClick={() => ref.current.click()} aria-label={label}>
        {value ? <img src={value} alt="" /> : (
          <>
            <img src="/admin/icons/image-upload.svg" alt="" width="32" />
            <span className="a-upload__link">{label}</span>
            <span>Or drag and drop</span>
          </>
        )}
      </button>
      {value && <button type="button" className="a-upload__remove" onClick={() => onChange('')} aria-label="Remove image"><i className="bi bi-x" /></button>}
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { take(e.target.files[0]); e.target.value = ''; }} />
      {hint && <p className="a-upload__hint">{hint}</p>}
    </div>
  );
}

function Editor({ value, onChange, id }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value;
  }, [value]);
  const cmd = (c) => { document.execCommand(c); ref.current.focus(); onChange(ref.current.innerHTML); };
  const tools = [['bold', 'bi-type-bold'], ['italic', 'bi-type-italic'], ['underline', 'bi-type-underline'], ['strikeThrough', 'bi-type-strikethrough'], ['insertOrderedList', 'bi-list-ol'], ['insertUnorderedList', 'bi-list-ul'], ['justifyLeft', 'bi-text-left'], ['justifyCenter', 'bi-text-center'], ['removeFormat', 'bi-eraser']];
  return (
    <div className="a-editor">
      <div className="a-editor__bar">
        {tools.map(([c, icon]) => <button key={c} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => cmd(c)} aria-label={c}><i className={`bi ${icon}`} /></button>)}
      </div>
      <div id={id} ref={ref} className="a-editor__body" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" onInput={(e) => onChange(e.currentTarget.innerHTML)} />
    </div>
  );
}

const EMPTY = {
  names: { en: '', ar: '', bn: '', hi: '' }, descriptions: { en: '', ar: '', bn: '', hi: '' }, thumbnail: '',
  type: 'Physical', category: '', brand: '', sku: '', unit: 'kg', tags: [],
  price: '', minQty: '1', stock: '0', discount: '0', discountType: 'flat', shipping: '0', multiplyShipping: false,
  images: [], video: '', metaTitle: '', metaDescription: '', metaImage: '', index: 'index',
};

function Section({ title, sub, action, children }) {
  return (
    <section className="a-card a-card--pad a-form-section">
      <div className="a-form-section__head">
        <div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function ProductAddPage({ id }) {
  const { categories, brands, products, add, patch, nextId } = useAdminData();
  const editing = id ? products.find((p) => String(p.id) === String(id)) : null;
  const guessCategory = () => {
    if (!editing) return '';
    if (editing.category) return editing.category;
    const meta = shopProducts.find((p) => p.name.toLowerCase() === editing.name.toLowerCase());
    const name = shopCategories.find((c) => c.slug === meta?.category)?.name;
    return categories.find((c) => c.name === name)?.name || '';
  };
  const { navigate } = useRouter();
  const toast = useToast();
  const [lang, setLang] = useState('en');
  const [f, setF] = useState(() => (editing ? { ...EMPTY, names: { ...EMPTY.names, en: editing.name }, descriptions: { ...EMPTY.descriptions, en: editing.description || `<p>${editing.name}</p>` }, thumbnail: editing.img, category: guessCategory(), brand: editing.brand || '', sku: editing.sku || String(100000 + editing.id), unit: editing.unit || 'kg', price: String(editing.price), stock: String(editing.stock) } : EMPTY));
  const [tag, setTag] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => { document.title = editing ? 'Product Edit' : 'Add Product'; }, [editing]);

  const set = (k, v) => { setF((s) => ({ ...s, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };
  const setLangField = (k, v) => { setF((s) => ({ ...s, [k]: { ...s[k], [lang]: v } })); setErrors((e) => ({ ...e, [k]: undefined })); };

  const submit = () => {
    const e = {};
    if (!f.names.en.trim()) e.names = 'Product name (EN) is required';
    if (!f.descriptions.en.replace(/<[^>]+>/g, '').trim()) e.descriptions = 'Description (EN) is required';
    if (!f.thumbnail) e.thumbnail = 'Product thumbnail is required';
    if (!f.category) e.category = 'Please select a category';
    if (!f.sku.trim()) e.sku = 'Product SKU is required';
    if (!(Number(f.price) > 0)) e.price = 'Unit price must be greater than 0';
    if (!(Number(f.minQty) >= 1)) e.minQty = 'Minimum order qty must be at least 1';
    if (!(Number(f.stock) >= 0) || f.stock === '') e.stock = 'Stock qty is required';
    if (Number(f.discount) < 0) e.discount = 'Discount can not be negative';
    if (f.discountType === 'percent' && Number(f.discount) > 100) e.discount = 'Discount can not be more than 100%';
    if (f.discountType === 'flat' && Number(f.discount) >= Number(f.price) && Number(f.price) > 0) e.discount = 'Discount must be less than the unit price';
    setErrors(e);
    if (Object.keys(e).length) {
      if (e.names || e.descriptions) setLang('en');
      toast(Object.values(e)[0], 'info');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const values = { name: f.names.en.trim(), img: f.thumbnail, type: f.type, price: Number(f.price), stock: Number(f.stock), category: f.category, brand: f.brand, sku: f.sku, unit: f.unit, description: f.descriptions.en };
    if (editing) {
      patch('products', editing.id, values);
      toast('Product updated successfully');
    } else {
      add('products', { id: nextId('products'), ...values, featured: false, active: true, createdAt: new Date().toISOString() });
      toast('Product added successfully');
    }
    navigate('/admin/retail/products/list/in-house');
  };

  return (
    <div className="a-page a-product-form">
      <div className="a-page-title"><h1><span>{editing ? 'Update Product' : 'Add New Product'}</span></h1></div>

      <Section title="Basic Setup" sub="Here you can setup the product information for website.">
        <div className="a-basic">
          <div className="a-panel">
            <div className="a-lang-tabs" role="tablist">
              {LANGS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={lang === k} className={lang === k ? 'active' : ''} onClick={() => setLang(k)}>{l}</button>)}
            </div>
            <label className="a-label" htmlFor="p-name">Product Name ({lang.toUpperCase()}) {lang === 'en' && <span className="a-req">*</span>}</label>
            <input id="p-name" className={`a-input ${errors.names ? 'is-invalid' : ''}`} placeholder="Ex: New Product" value={f.names[lang]} onChange={(e) => setLangField('names', e.target.value)} />
            {errors.names && <p className="a-field-error">{errors.names}</p>}
            <label className="a-label" htmlFor="p-desc">Description ({lang.toUpperCase()}) {lang === 'en' && <span className="a-req">*</span>}</label>
            <Editor key={lang} id="p-desc" value={f.descriptions[lang]} onChange={(v) => setLangField('descriptions', v)} />
            {errors.descriptions && <p className="a-field-error">{errors.descriptions}</p>}
          </div>
          <div className="a-panel a-panel--center">
            <h3>Product thumbnail <span className="a-req">*</span></h3>
            <p>Upload image</p>
            <UploadBox value={f.thumbnail} onChange={(v) => set('thumbnail', v)} onError={(m) => toast(m, 'info')} hint={<>JPEG, PNG, JPG, WEBP Image size : Max 2MB <b>Ratio 1:1 (500 x 500 px)</b></>} />
            {errors.thumbnail && <p className="a-field-error">{errors.thumbnail}</p>}
          </div>
        </div>
      </Section>

      <Section title="General Setup" sub="Here you can setup the foundational details required for product creation.">
        <div className="a-panel a-form-grid a-form-grid--3">
          <div>
            <label className="a-label" htmlFor="p-type">Product Type <span className="a-req">*</span></label>
            <select id="p-type" className="a-select" value={f.type} onChange={(e) => set('type', e.target.value)}><option>Physical</option><option>Digital</option></select>
          </div>
          <div>
            <label className="a-label" htmlFor="p-cat">Category <span className="a-req">*</span></label>
            <select id="p-cat" className={`a-select ${errors.category ? 'is-invalid' : ''}`} value={f.category} onChange={(e) => set('category', e.target.value)}>
              <option value="">Select category</option>
              {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
            {errors.category && <p className="a-field-error">{errors.category}</p>}
          </div>
          <div>
            <label className="a-label" htmlFor="p-sub">Subcategory</label>
            <select id="p-sub" className="a-select" disabled><option>Select Sub Category</option></select>
          </div>
          <div>
            <label className="a-label" htmlFor="p-subsub">Sub Sub Category</label>
            <select id="p-subsub" className="a-select" disabled><option>Select Sub Sub Category</option></select>
          </div>
          <div>
            <label className="a-label" htmlFor="p-brand">Brand</label>
            <select id="p-brand" className="a-select" value={f.brand} onChange={(e) => set('brand', e.target.value)}>
              <option value="">Select Brand</option>
              {brands.filter((b) => b.active).map((b) => <option key={b.id} value={b.name}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <div className="a-label-row">
              <label className="a-label" htmlFor="p-sku">Product SKU <span className="a-req">*</span></label>
              <button type="button" className="a-link" onClick={() => set('sku', String(Math.floor(100000 + Math.random() * 900000)))}>Generate code</button>
            </div>
            <input id="p-sku" className={`a-input ${errors.sku ? 'is-invalid' : ''}`} placeholder="Ex: 161183" value={f.sku} onChange={(e) => set('sku', e.target.value)} />
            {errors.sku && <p className="a-field-error">{errors.sku}</p>}
          </div>
          <div>
            <label className="a-label" htmlFor="p-unit">Unit <span className="a-req">*</span></label>
            <select id="p-unit" className="a-select" value={f.unit} onChange={(e) => set('unit', e.target.value)}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select>
          </div>
          <div className="a-span-2">
            <label className="a-label" htmlFor="p-tags">Search Tags</label>
            <div className="a-tags">
              {f.tags.map((t) => <span key={t} className="a-tags__chip">{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => set('tags', f.tags.filter((x) => x !== t))}><i className="bi bi-x" /></button></span>)}
              <input
                id="p-tags" placeholder="Enter tag" value={tag} onChange={(e) => setTag(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ',') && tag.trim()) { e.preventDefault(); if (!f.tags.includes(tag.trim())) set('tags', [...f.tags, tag.trim()]); setTag(''); }
                  if (e.key === 'Backspace' && !tag && f.tags.length) set('tags', f.tags.slice(0, -1));
                }}
              />
            </div>
          </div>
        </div>
      </Section>

      <Section title="Pricing & Others" sub="Here you can setup the price and other information for the product.">
        <div className="a-panel a-form-grid a-form-grid--3">
          <div>
            <label className="a-label" htmlFor="p-price">Unit Price <span className="a-req">*</span> ($)</label>
            <input id="p-price" type="number" min="0" step="0.01" className={`a-input ${errors.price ? 'is-invalid' : ''}`} placeholder="Unit Price" value={f.price} onChange={(e) => set('price', e.target.value)} />
            {errors.price && <p className="a-field-error">{errors.price}</p>}
          </div>
          <div>
            <label className="a-label" htmlFor="p-min">Minimum Order Qty <span className="a-req">*</span></label>
            <input id="p-min" type="number" min="1" className={`a-input ${errors.minQty ? 'is-invalid' : ''}`} value={f.minQty} onChange={(e) => set('minQty', e.target.value)} />
            {errors.minQty && <p className="a-field-error">{errors.minQty}</p>}
          </div>
          <div>
            <label className="a-label" htmlFor="p-stock">Current Stock Qty <span className="a-req">*</span></label>
            <input id="p-stock" type="number" min="0" className={`a-input ${errors.stock ? 'is-invalid' : ''}`} value={f.stock} onChange={(e) => set('stock', e.target.value)} />
            {errors.stock && <p className="a-field-error">{errors.stock}</p>}
          </div>
          <div>
            <label className="a-label" htmlFor="p-disc">Discount Amount <span className="a-req">*</span> ({f.discountType === 'flat' ? '$' : '%'})</label>
            <div className="a-input-select">
              <input id="p-disc" type="number" min="0" className={`a-input ${errors.discount ? 'is-invalid' : ''}`} value={f.discount} onChange={(e) => set('discount', e.target.value)} />
              <select className="a-select" value={f.discountType} onChange={(e) => set('discountType', e.target.value)} aria-label="Discount type"><option value="flat">Flat</option><option value="percent">Percent</option></select>
            </div>
            {errors.discount && <p className="a-field-error">{errors.discount}</p>}
          </div>
          <div>
            <label className="a-label" htmlFor="p-ship">Shipping Cost <span className="a-req">*</span> ($)</label>
            <input id="p-ship" type="number" min="0" className="a-input" value={f.shipping} onChange={(e) => set('shipping', e.target.value)} />
          </div>
          <div>
            <span className="a-label">Shipping cost multiply with quantity</span>
            <div className="a-paybox a-paybox--flat"><span>Status</span><Toggle checked={f.multiplyShipping} label="Shipping cost multiply with quantity" onChange={(v) => set('multiplyShipping', v)} /></div>
          </div>
        </div>
      </Section>

      <Section title="Product Variation Setup" sub="Enable and manage different variations of a product." />

      <Section title="Product Additional Images" sub={<>Upload additional images for this product from here. <span className="a-text-primary">JPG, JPEG, PNG Image size : Max 2 MB (Ratio 1:1 (500 x 500 px))</span></>}>
        <div className="a-panel a-gallery">
          {f.images.map((src, i) => (
            <div key={i} className="a-gallery__item">
              <img src={src} alt="" />
              <button type="button" className="a-upload__remove" onClick={() => set('images', f.images.filter((_, j) => j !== i))} aria-label="Remove image"><i className="bi bi-x" /></button>
            </div>
          ))}
          {f.images.length < 8 && <UploadBox value="" onChange={(v) => v && set('images', [...f.images, v])} onError={(m) => toast(m, 'info')} />}
        </div>
      </Section>

      <Section title="Product video" sub="Only a YouTube embed link is supported.">
        <div className="a-panel">
          <label className="a-label" htmlFor="p-video">Youtube video link (Optional)</label>
          <input id="p-video" className="a-input" placeholder="Ex: https://www.youtube.com/embed/5R06LRdUCSE" value={f.video} onChange={(e) => set('video', e.target.value)} />
          <p className="a-help">Please provide embed link not direct link.</p>
        </div>
      </Section>

      <Section title="SEO Section" sub="Add meta titles descriptions and images for products, Helps people find them in search and when the link is shared.">
        <div className="a-basic">
          <div className="a-panel">
            <label className="a-label" htmlFor="p-mt">Meta Title</label>
            <input id="p-mt" className="a-input" placeholder="Meta Title" value={f.metaTitle} onChange={(e) => set('metaTitle', e.target.value)} />
            <label className="a-label" htmlFor="p-md">Meta Description</label>
            <textarea id="p-md" className="a-input" rows="4" maxLength="160" value={f.metaDescription} onChange={(e) => set('metaDescription', e.target.value)} />
            <p className="a-counter">{f.metaDescription.length}/160</p>
          </div>
          <div className="a-panel a-panel--center">
            <h3>Meta Image</h3>
            <p>Upload image</p>
            <UploadBox value={f.metaImage} onChange={(v) => set('metaImage', v)} onError={(m) => toast(m, 'info')} wide hint={<>JPEG, PNG, JPG, WEBP Image size : Max 2MB <b>(Ratio 2:1)</b></>} />
          </div>
        </div>
        <div className="a-seo-flags">
          <label className="a-radio"><input type="radio" name="p-index" checked={f.index === 'index'} onChange={() => set('index', 'index')} /> Index</label>
          <label className="a-radio"><input type="radio" name="p-index" checked={f.index === 'noindex'} onChange={() => set('index', 'noindex')} /> No Index</label>
          {['No Follow', 'No Archive', 'No Image Index', 'No Snippet'].map((l) => <label key={l} className="a-radio"><input type="checkbox" /> {l}</label>)}
        </div>
      </Section>

      <div className="a-sticky-actions">
        <button type="button" className="a-btn a-btn--light" onClick={() => { setF(EMPTY); setErrors({}); setLang('en'); }}>Reset</button>
        <button type="button" className="a-btn a-btn--primary" onClick={submit}>{editing ? 'Update' : 'Submit'}</button>
      </div>
    </div>
  );
}
