import { useEffect, useMemo, useState } from 'react';

export const PLACEHOLDER = { product: '/admin/icons/product.png', user: '/admin/icons/user.png', square: '/admin/icons/placeholder-1-1.png' };

export function Img({ src, fallback = 'square', alt = '', ...rest }) {
  const [failed, setFailed] = useState(false);
  return <img src={!src || failed ? PLACEHOLDER[fallback] : src} alt={alt} onError={() => setFailed(true)} {...rest} />;
}

export function PageTitle({ icon, title, count, children }) {
  return (
    <div className="a-page-title">
      <h1>
        {icon && <img src={icon} alt="" width="24" height="24" />}
        <span>{title}</span>
        {count != null && <span className="a-count">{count}</span>}
      </h1>
      {children}
    </div>
  );
}

export function Badge({ tone = 'info', children }) {
  return <span className={`a-badge a-badge--${tone}`}>{children}</span>;
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="a-switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-label={label} />
      <span />
    </label>
  );
}

export function SearchInput({ value, onChange, placeholder, width }) {
  return (
    <form className="a-search" style={width ? { width } : undefined} onSubmit={(e) => e.preventDefault()} role="search">
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      <button type="submit" aria-label="Search"><i className="bi bi-search" /></button>
    </form>
  );
}

export function usePaged(list, perPage = 25, deps = []) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(list.length / perPage));
  useEffect(() => { setPage(1); }, deps);
  useEffect(() => { if (page > pages) setPage(pages); }, [page, pages]);
  const rows = useMemo(() => list.slice((page - 1) * perPage, page * perPage), [list, page, perPage]);
  return { rows, page, pages, setPage, offset: (page - 1) * perPage };
}

export function Pagination({ page, pages, onPage }) {
  if (pages <= 1) return null;
  const nums = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 2) nums.push(i);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }
  return (
    <nav className="a-pagination" aria-label="Pagination">
      <button type="button" disabled={page === 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><i className="bi bi-chevron-left" /></button>
      {nums.map((n, i) => (n === '…'
        ? <span key={`gap${i}`} className="a-pagination__gap">…</span>
        : <button key={n} type="button" className={n === page ? 'active' : ''} onClick={() => onPage(n)} aria-current={n === page ? 'page' : undefined}>{n}</button>))}
      <button type="button" disabled={page === pages} onClick={() => onPage(page + 1)} aria-label="Next page"><i className="bi bi-chevron-right" /></button>
    </nav>
  );
}

export function EmptyState({ text = 'No data found' }) {
  return (
    <div className="a-empty">
      <img src="/admin/icons/no-result-found.svg" alt="" width="64" />
      <p>{text}</p>
    </div>
  );
}

export function Confirm({ open, title, text, confirmLabel = 'Yes, Delete', tone = 'danger', onConfirm, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="a-modal" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="a-modal__dialog a-modal__dialog--sm" onClick={(e) => e.stopPropagation()}>
        <img src={tone === 'danger' ? '/admin/icons/delete.png' : '/admin/icons/warning-new.png'} alt="" width="56" />
        <h3>{title}</h3>
        {text && <p>{text}</p>}
        <div className="a-modal__actions">
          <button type="button" className="a-btn a-btn--light" onClick={onClose}>Cancel</button>
          <button type="button" className={`a-btn ${tone === 'danger' ? 'a-btn--danger' : 'a-btn--primary'}`} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

export function Card({ title, icon, actions, children, className = '', bodyClass = '' }) {
  return (
    <section className={`a-card ${className}`}>
      {(title || actions) && (
        <div className="a-card__head">
          {title && <h2>{icon && <img src={icon} alt="" width="20" />}{title}</h2>}
          {actions && <div className="a-card__actions">{actions}</div>}
        </div>
      )}
      <div className={`a-card__body ${bodyClass}`}>{children}</div>
    </section>
  );
}

export function Offcanvas({ open, title, onClose, footer, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="a-offcanvas" role="dialog" aria-modal="true" aria-label={title}>
      <div className="a-offcanvas__backdrop" onClick={onClose} />
      <div className="a-offcanvas__panel">
        <div className="a-offcanvas__head">
          <h2>{title}</h2>
          <button type="button" className="a-offcanvas__close" onClick={onClose} aria-label="Close"><i className="bi bi-x-lg" /></button>
        </div>
        <div className="a-offcanvas__body">{children}</div>
        {footer && <div className="a-offcanvas__foot">{footer}</div>}
      </div>
    </div>
  );
}
