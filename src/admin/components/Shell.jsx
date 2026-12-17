import { useEffect, useMemo, useRef, useState } from 'react';
import data from '../../data/siteData';
import useClickOutside from '../../hooks/useClickOutside';
import { Link, useRouter } from '../../router';
import { ADMIN_PROFILE, signOut } from '../auth';
import { WEBSITE_URL } from '../config';
import { money } from '../format';
import { allLinks, AREA_LINKS, areaFor, buildNav, findActive, MODULES } from '../nav';
import { useAdminData } from '../store';

const LAST_MODULE_KEY = 'adminModule';

function useDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  return { open, setOpen, ref };
}

function ModuleSwitcher({ area, compact }) {
  const { open, setOpen, ref } = useDropdown();
  const current = MODULES.find((m) => m.key === area);
  return (
    <div className={`a-switcher ${open ? 'is-open' : ''}`} ref={ref}>
      <button type="button" className={`a-switcher__btn ${compact ? 'a-switcher__btn--icon' : ''}`} onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Switch Business">
        <img src={current ? current.icon : '/admin/icons/select-business.svg'} alt="" width="24" height="24" />
        {!compact && <span>{current ? current.label : 'Select Business'}</span>}
        {!compact && <i className="bi bi-caret-down-fill" />}
      </button>
      {open && (
        <div className="a-switcher__menu">
          {MODULES.map((m) => (
            <Link key={m.key} to={m.home} className={`a-switcher__opt ${m.key === area ? 'active' : ''}`} onClick={() => setOpen(false)}>
              <img src={m.icon} alt="" width="28" height="28" />
              <span><strong>{m.label}</strong><small>{m.desc}</small></span>
              {m.key === area && <i className="bi bi-check-circle-fill" />}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function PendingOrders() {
  const { orders, orderCounts } = useAdminData();
  const { open, setOpen, ref } = useDropdown();
  const pending = useMemo(() => orders.filter((o) => o.status === 'pending').slice(0, 5), [orders]);
  return (
    <div className="a-dropdown" ref={ref}>
      <button type="button" className="a-icon-btn" onClick={() => setOpen(!open)} aria-label="Pending Orders" aria-expanded={open}>
        <i className="bi bi-bag-fill" />
        {orderCounts.pending > 0 && <span className="a-dot-badge">{orderCounts.pending}</span>}
      </button>
      {open && (
        <div className="a-dropdown__menu a-pop">
          <div className="a-pop__head">
            <strong>Pending Orders <span className="a-count">{orderCounts.pending || 0}</span></strong>
            <Link to="/admin/retail/orders/list/pending" onClick={() => setOpen(false)}>View All</Link>
          </div>
          {pending.length ? pending.map((o) => (
            <Link key={o.id} to={`/admin/retail/orders/details/${o.id}`} className="a-pop__row" onClick={() => setOpen(false)}>
              <span className="a-pop__thumbs">{o.items.slice(0, 2).map((it, i) => <img key={i} src={it.img || '/admin/icons/product.png'} alt="" />)}</span>
              <span className="a-pop__info"><strong>#{o.id}</strong><small>{o.date}</small></span>
              <span className="a-pop__value">{money(o.total)}</span>
            </Link>
          )) : <p className="a-pop__empty">No pending orders</p>}
        </div>
      )}
    </div>
  );
}

function ProfileMenu({ onLogout }) {
  const { open, setOpen, ref } = useDropdown();
  return (
    <div className="a-dropdown a-profile" ref={ref}>
      <button type="button" className="a-rail__avatar" onClick={() => setOpen(!open)} aria-label="Admin" aria-expanded={open}>
        <img src={ADMIN_PROFILE.avatar} alt="" />
      </button>
      {open && (
        <div className="a-dropdown__menu a-profile__card">
          <div className="a-profile__head">
            <img src={ADMIN_PROFILE.avatar} alt="" />
            <span><strong>{ADMIN_PROFILE.name}</strong><small>{ADMIN_PROFILE.role}</small></span>
          </div>
          <Link to="/admin/profile/update/1" className="a-profile__item" onClick={() => setOpen(false)}><i className="bi bi-person" /> Profile</Link>
          <button type="button" className="a-profile__item a-profile__item--danger" onClick={onLogout}><i className="bi bi-box-arrow-right" /> Logout</button>
        </div>
      )}
    </div>
  );
}

function CommandPalette({ open, onClose }) {
  const { navigate } = useRouter();
  const [q, setQ] = useState('');
  const [index, setIndex] = useState(0);
  const links = useMemo(() => allLinks(), []);
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = t ? links.filter((l) => `${l.label} ${l.section} ${l.area}`.toLowerCase().includes(t)) : links;
    return list.slice(0, 40);
  }, [q, links]);
  useEffect(() => { setIndex(0); }, [q]);
  useEffect(() => { if (open) setQ(''); }, [open]);
  if (!open) return null;
  const go = (l) => { navigate(l.to); onClose(); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(results.length - 1, i + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(0, i - 1)); }
    if (e.key === 'Enter' && results[index]) go(results[index]);
    if (e.key === 'Escape') onClose();
  };
  return (
    <div className="a-palette" role="dialog" aria-modal="true" aria-label="Search menu" onClick={onClose}>
      <div className="a-palette__box" onClick={(e) => e.stopPropagation()}>
        <div className="a-palette__head">
          <i className="bi bi-search" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Search pages, settings…" aria-label="Search pages" />
          <kbd>Esc</kbd>
        </div>
        <ul className="a-palette__list">
          {results.map((l, i) => (
            <li key={`${l.area}${l.to}${l.label}`}>
              <button type="button" className={i === index ? 'active' : ''} onMouseEnter={() => setIndex(i)} onClick={() => go(l)}>
                <span>{l.label}</span>
                <small>{l.area} · {l.section}</small>
              </button>
            </li>
          ))}
          {!results.length && <li className="a-palette__empty">No results for “{q}”</li>}
        </ul>
      </div>
    </div>
  );
}

function NavCount({ count, tone }) {
  if (count == null) return null;
  return <span className="a-tag" data-tone={tone || 'neutral'}>{count}</span>;
}

function NavItem({ it, active, onNavigate }) {
  const hasActiveChild = it.children?.some((c) => c === active);
  const [open, setOpen] = useState(hasActiveChild);
  useEffect(() => { if (hasActiveChild) setOpen(true); }, [hasActiveChild]);
  if (!it.children) {
    return (
      <Link to={it.to} className={`a-nav__item ${active === it ? 'active' : ''}`} onClick={onNavigate} title={it.label}>
        <span className="a-nav__label">{it.label}</span>
        <NavCount count={it.count} tone={it.tone} />
      </Link>
    );
  }
  return (
    <div className={`a-nav__group ${open ? 'is-open' : ''} ${hasActiveChild ? 'has-active' : ''}`}>
      <button type="button" className={`a-nav__item ${hasActiveChild ? 'active' : ''}`} onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="a-nav__label">{it.label}</span>
        <NavCount count={it.count} tone={it.tone} />
        <i className="bi bi-chevron-down a-nav__chev" />
      </button>
      {open && (
        <div className="a-nav__children">
          {it.children.map((c) => (
            <Link key={c.to} to={c.to} className={`a-nav__child ${active === c ? 'active' : ''}`} onClick={onNavigate} title={c.label}>
              <i className="a-nav__dot" data-tone={c.tone || 'primary'} />
              <span className="a-nav__label">{c.label}</span>
              <NavCount count={c.count} tone={c.tone} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function SetupGuide() {
  return (
    <div className="a-setup">
      <span className="a-setup__icon"><img src="/admin/icons/setup_guide.png" alt="" /></span>
      <span className="a-setup__body"><strong>Setup Guide</strong><small>57% Complete</small></span>
      <i className="bi bi-chevron-right a-setup__chev" />
    </div>
  );
}

export default function Shell({ children, onLogout }) {
  const { path, search, navigate } = useRouter();
  const { orderCounts, products } = useAdminData();
  const area = areaFor(path) || localStorage.getItem(LAST_MODULE_KEY) || 'retail';
  const isModule = MODULES.some((m) => m.key === area);
  const sections = useMemo(() => buildNav(area, {
    orders: orderCounts,
    refunds: { pending: 4, approved: 2, refunded: 3, rejected: 3 },
    products: products.length,
  }), [area, orderCounts, products.length]);
  const active = useMemo(() => findActive(sections, path, search), [sections, path, search]);
  const [sectionKey, setSectionKey] = useState(active?.section || sections[0].key);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('adminSidebar') === 'collapsed');
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef(null);
  useClickOutside(moreRef, () => setMoreOpen(false));

  useEffect(() => { if (isModule) localStorage.setItem(LAST_MODULE_KEY, area); }, [area, isModule]);
  useEffect(() => { setSectionKey(active?.section || sections[0].key); }, [active?.section, sections]);
  useEffect(() => { setDrawer(false); setMoreOpen(false); }, [path, search]);
  useEffect(() => { localStorage.setItem('adminSidebar', collapsed ? 'collapsed' : 'open'); }, [collapsed]);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    document.body.style.overflow = drawer || palette ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [drawer, palette]);

  const section = sections.find((s) => s.key === sectionKey) || sections[0];
  const home = isModule ? MODULES.find((m) => m.key === area).home : '/admin/retail/dashboard';
  const logout = () => { signOut(); onLogout(); navigate('/login/admin', { replace: true }); };

  return (
    <div className={`adm ${collapsed ? 'adm--collapsed' : ''} ${drawer ? 'adm--drawer' : ''}`}>
      <header className="a-header">
        <div className="a-header__brand">
          <Link to={home} className="a-brand" title="Dashboard"><img src={data.logo} alt="Logo" /></Link>
          <button type="button" className="a-sidebar-toggle" onClick={() => (window.innerWidth < 992 ? setDrawer(true) : setCollapsed(!collapsed))} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <i className={`bi ${collapsed ? 'bi-layout-sidebar-inset' : 'bi-layout-sidebar'}`} />
          </button>
        </div>
        <div className="a-header__nav">
          <ModuleSwitcher area={area} />
          {AREA_LINKS.map((l) => (
            <Link key={l.key} to={l.home} className={`a-area-link ${area === l.key ? 'active' : ''}`} title={l.label}>
              <i className={`bi ${l.icon}`} /><span>{l.label}</span>
            </Link>
          ))}
        </div>
        <div className="a-header__right">
          <button type="button" className="a-search-btn" onClick={() => setPalette(true)} aria-label="Search">
            <i className="bi bi-search" />
            <span>Search…</span>
            <span className="a-kbd"><kbd>⌘</kbd><kbd>K</kbd></span>
          </button>
          <a href={WEBSITE_URL} target="_blank" rel="noreferrer" className="a-icon-btn a-desktop" aria-label="Website" title="Website"><i className="bi bi-globe2" /></a>
          <PendingOrders />
          <Link to="/admin/people/messages/index/customer" className="a-icon-btn" aria-label="Message" title="Message"><i className="bi bi-chat-square-dots" /></Link>
          <div className="a-mobile-only"><ModuleSwitcher area={area} compact /></div>
          <div className="a-dropdown a-mobile-only" ref={moreRef}>
            <button type="button" className="a-icon-btn" onClick={() => setMoreOpen(!moreOpen)} aria-label="Common Menu" aria-expanded={moreOpen}><i className="bi bi-three-dots-vertical" /></button>
            {moreOpen && (
              <div className="a-dropdown__menu a-more">
                {AREA_LINKS.map((l) => <Link key={l.key} to={l.home} className="a-profile__item"><i className={`bi ${l.icon}`} /> {l.label}</Link>)}
                <a href={WEBSITE_URL} target="_blank" rel="noreferrer" className="a-profile__item"><i className="bi bi-globe2" /> Website</a>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="a-drawer-backdrop" onClick={() => setDrawer(false)} />
      <aside className="a-rail" aria-label="Sections">
        <div className="a-rail__items">
          {sections.map((s) => (
            <button key={s.key} type="button" className={`a-rail__btn ${s.key === section.key ? 'active' : ''}`} onClick={() => { setSectionKey(s.key); setCollapsed(false); }} aria-label={s.label} title={s.label}>
              <i className={`bi ${s.icon}`} />
            </button>
          ))}
        </div>
        <div className="a-rail__foot">
          <span className="a-rail__setup" title="Setup Guide · 57%"><img src="/admin/icons/setup_guide.png" alt="" /><em>57%</em></span>
          <ProfileMenu onLogout={logout} />
        </div>
      </aside>
      <nav className="a-ctx" aria-label={section.label}>
        <div className="a-ctx__scroll">
          <h2 className="a-ctx__title">{section.label}</h2>
          {section.groups.map((g, gi) => (
            <div key={g.head || gi} className="a-ctx__group">
              {g.head && <div className="a-ctx__head">{g.head}</div>}
              {g.items.map((it) => <NavItem key={it.label} it={it} active={active?.item} onNavigate={() => setDrawer(false)} />)}
            </div>
          ))}
        </div>
        <div className="a-ctx__foot"><SetupGuide /></div>
      </nav>

      <main className="a-main">{children}</main>
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </div>
  );
}
