import { useEffect, useMemo, useState } from 'react';
import { useToast } from '../../components/Toast';
import { brands as shopBrands, categories as shopCategories, products as shopProducts } from '../../data/catalog';
import { Link, useRouter } from '../../router';
import { Confirm, Img } from '../components/ui';
import { money } from '../format';
import { WEBSITE_URL } from '../config';
import { useAdminData } from '../store';
import ComingSoonPage from './ComingSoonPage';

const LANGS = ['English(EN)', 'Arabic(AR)', 'Bangla(BN)', 'Hindi(HI)'];

export default function ProductViewPage({ id }) {
  const { products, orders, patch, remove } = useAdminData();
  const { navigate } = useRouter();
  const toast = useToast();
  const product = products.find((p) => String(p.id) === String(id));
  const meta = useMemo(() => (product ? shopProducts.find((p) => p.name.toLowerCase() === product.name.toLowerCase()) : null), [product]);
  const [details, setDetails] = useState(null);
  const [active, setActive] = useState(0);
  const [more, setMore] = useState(false);
  const [lang, setLang] = useState(0);
  const [toDelete, setToDelete] = useState(false);

  useEffect(() => { document.title = 'Product Details'; }, []);
  useEffect(() => {
    let alive = true;
    if (meta) import('../../data/productDetails').then((m) => { if (alive) setDetails(m.default[meta.slug] || null); });
    return () => { alive = false; };
  }, [meta]);

  const sold = useMemo(() => orders.flatMap((o) => (['canceled', 'failed', 'returned'].includes(o.status) ? [] : o.items)).filter((it) => String(it.productId) === String(id) || (product && it.name === product.name)), [orders, id, product]);

  if (!product) return <ComingSoonPage title="Product not found" text={`Product #${id} is not in the in-house product list.`} />;
  const images = [product.img, ...((details?.images) || [])].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).slice(0, 6);
  const category = shopCategories.find((c) => c.slug === meta?.category)?.name || product.category || '—';
  const brand = shopBrands.find((b) => b.slug === meta?.brand)?.name || product.brand || '—';
  const reviews = details?.reviews || [];

  return (
    <div className="a-page">
      <div className="a-page-title">
        <h1><span>Product Details</span></h1>
        <div className="a-page-actions">
          <Link to={`/admin/retail/products/update/${product.id}`} className="a-btn a-btn--outline"><i className="bi bi-pencil" /> Edit</Link>
          <button type="button" className="a-btn a-btn--danger" onClick={() => setToDelete(true)}><i className="bi bi-trash" /> Delete</button>
        </div>
      </div>
      <section className="a-card a-card--pad a-pv">
        <div className="a-pv__top">
          <div className="a-pv__media">
            <div className="a-pv__main"><Img src={images[active]} fallback="product" alt={product.name} />{meta && <a href={`${WEBSITE_URL}/product/${meta.slug}`} target="_blank" rel="noreferrer" className="a-pv__web"><i className="bi bi-globe2" /> View in Website</a>}</div>
            <div className="a-pv__thumbs">
              {images.map((src, i) => <button key={src} type="button" className={i === active ? 'active' : ''} onClick={() => setActive(i)} aria-label={`Image ${i + 1}`}><Img src={src} fallback="product" alt="" /></button>)}
            </div>
            <div className="a-pv__shop"><strong>VYOMA</strong><small>{products.length} Products</small><Link to="/admin/settings/business-settings/inhouse-shop" className="a-btn a-btn--primary">Visit Shop</Link></div>
          </div>
          <div className="a-pv__body">
            <div className="a-pv__langs">
              <div className="a-lang-tabs" role="tablist">{LANGS.map((l, i) => <button key={l} type="button" role="tab" aria-selected={lang === i} className={lang === i ? 'active' : ''} onClick={() => setLang(i)}>{l}</button>)}</div>
              <span className="a-pv__rating"><i className="bi bi-star-fill a-star" /> <b>{Number(details?.reviewAvg || 0).toFixed(2)}</b> <span><b>{reviews.length}</b> Reviews</span></span>
            </div>
            <h2>{product.name}</h2>
            <div className={`a-pv__desc ${more ? 'is-open' : ''}`}>
              {details?.description ? <div dangerouslySetInnerHTML={{ __html: details.description }} /> : <p>No description added for this product.</p>}
            </div>
            {details?.description && <button type="button" className="a-btn a-btn--outline a-pv__more" onClick={() => setMore(!more)}>{more ? 'See Less' : 'See More'}</button>}
          </div>
        </div>
        <div className="a-pv__info">
          <div className="a-pv__sold"><span>Total Quantity Sold :</span><strong>{sold.reduce((n, it) => n + it.qty, 0)}</strong><span>Total Order Amount :</span><strong>{money(sold.reduce((n, it) => n + it.total, 0))}</strong></div>
          <div><h3>General Information</h3><table className="a-kv"><tbody>
            <tr><td>Brand</td><td>:</td><td>{brand}</td></tr><tr><td>Category</td><td>:</td><td>{category}</td></tr>
            <tr><td>Product Type</td><td>:</td><td>{product.type}</td></tr><tr><td>Product Unit</td><td>:</td><td>{product.unit || 'pc'}</td></tr>
            <tr><td>Current Stock</td><td>:</td><td>{product.stock}</td></tr><tr><td>Product SKU</td><td>:</td><td>{product.sku || String(100000 + product.id)}</td></tr>
          </tbody></table></div>
          <div><h3>Price Information</h3><table className="a-kv"><tbody>
            <tr><td>Unit Price</td><td>:</td><td>{money(product.price)}</td></tr><tr><td>Shipping Cost</td><td>:</td><td>$10.00 (Multiply with quantity)</td></tr>
            <tr><td>Status</td><td>:</td><td><label className="a-check"><input type="checkbox" checked={product.active} onChange={(e) => { patch('products', product.id, { active: e.target.checked }); toast('Status updated successfully'); }} /> {product.active ? 'Active' : 'Inactive'}</label></td></tr>
            <tr><td>Featured</td><td>:</td><td><label className="a-check"><input type="checkbox" checked={product.featured} onChange={(e) => { patch('products', product.id, { featured: e.target.checked }); toast('Featured status updated successfully'); }} /> {product.featured ? 'Yes' : 'No'}</label></td></tr>
          </tbody></table></div>
        </div>
      </section>
      <section className="a-card">
        <div className="a-toolbar"><h2>Product Reviews <span className="a-count">{reviews.length}</span></h2></div>
        <div className="a-table-wrap">
          <table className="a-table">
            <thead><tr><th>SL</th><th>Reviewer</th><th>Rating</th><th>Review</th><th>Date</th></tr></thead>
            <tbody>
              {reviews.map((r, i) => (
                <tr key={i}><td>{i + 1}</td><td className="a-strong">{r.name || r.customer || 'Customer'}</td><td><i className="bi bi-star-fill a-star" /> {r.rating ?? r.stars ?? 5}</td><td>{r.comment || r.text || r.review || ''}</td><td>{r.date || ''}</td></tr>
              ))}
            </tbody>
          </table>
          {!reviews.length && <p className="a-pop__empty">No review yet</p>}
        </div>
      </section>
      <Confirm open={toDelete} title="Are you sure to delete this product?" text="Once deleted, you will not be able to recover this product." onConfirm={() => { remove('products', product.id); toast('Product removed successfully'); navigate('/admin/retail/products/list/in-house'); }} onClose={() => setToDelete(false)} />
    </div>
  );
}
