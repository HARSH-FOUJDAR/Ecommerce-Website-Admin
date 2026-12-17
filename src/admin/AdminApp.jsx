import { useEffect, useState } from 'react';
import '@fontsource-variable/inter';
import './admin.css';
import { useRouter } from '../router';
import { getSession } from './auth';
import Shell from './components/Shell';
import { areaFor, labelFor } from './nav';
import { AdminDataProvider } from './store';
import BrandsPage from './pages/BrandsPage';
import CategoryPage from './pages/CategoryPage';
import ComingSoonPage from './pages/ComingSoonPage';
import CustomersPage from './pages/CustomersPage';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import OrderDetailsPage from './pages/OrderDetailsPage';
import OrdersPage from './pages/OrdersPage';
import ProductAddPage from './pages/ProductAddPage';
import ProductsPage from './pages/ProductsPage';
import ReportPage from './pages/ReportPage';
import CustomerViewPage from './pages/CustomerViewPage';
import InboxPage from './pages/InboxPage';
import PosPage from './pages/PosPage';
import ProductViewPage from './pages/ProductViewPage';
import VendorViewPage from './pages/VendorViewPage';
import VendorsPage from './pages/VendorsPage';
import SpecPage from './spec/SpecPage';

const SPEC_FILES = import.meta.glob('./specs/*.json', { import: 'default' });
const specCache = {};

async function loadSpecs(area) {
  const file = `./specs/${area}.json`;
  if (!SPEC_FILES[file]) return {};
  if (!specCache[area]) specCache[area] = SPEC_FILES[file]();
  return specCache[area];
}

function SpecRoute({ path, search, fallback }) {
  const [state, setState] = useState({ key: null, spec: undefined });
  const key = path + search;
  useEffect(() => {
    let alive = true;
    Promise.all([loadSpecs(areaFor(path) || 'retail'), loadSpecs('extra'), loadSpecs('tab-titles')]).then(([a, extra, titles]) => {
      if (!alive) return;
      const spec = a[key] || a[path] || extra[key] || extra[path] || null;
      setState({ key, spec, tab: titles[key] || titles[path] });
    });
    return () => { alive = false; };
  }, [key, path]);
  if (state.key !== key) return <div className="a-page-loading"><span className="spinner" /></div>;
  return state.spec ? <SpecPage key={key} spec={state.spec} pageKey={key} /> : fallback(state.tab);
}

const ORDER_KEYS = ['all', 'pending', 'confirmed', 'processing', 'out_for_delivery', 'delivered', 'returned', 'failed', 'canceled'];

const ROUTES = [
  ['dashboard', /^\/admin\/retail\/dashboard\/?$/],
  ['orders', /^\/admin\/retail\/orders\/list\/([a-z_]+)\/?$/],
  ['order', /^\/admin\/retail\/orders\/details\/(\d+)\/?$/],
  ['products', /^\/admin\/retail\/products\/list\/in-house\/?$/],
  ['productAdd', /^\/admin\/retail\/products\/add\/?$/],
  ['categories', /^\/admin\/retail\/category\/view\/?$/],
  ['brands', /^\/admin\/retail\/brand\/list\/?$/],
  ['customers', /^\/admin\/people\/customer\/list\/?$/],
  ['vendors', /^\/admin\/people\/vendors\/list\/?$/],
  ['report', /^\/admin\/analytics\/([a-z-]+)\/?$/],
  ['pos', /^\/admin\/retail\/pos\/?$/],
  ['customerView', /^\/admin\/people\/customer\/view\/(\d+)(?:\/(wholesale|auction))?\/?$/],
  ['vendorView', /^\/admin\/people\/vendors\/view\/(\d+)(?:\/(.+))?\/?$/],
  ['productView', /^\/admin\/retail\/products\/view\/in-house\/(\d+)\/?$/],
  ['productEdit', /^\/admin\/retail\/products\/update\/(\d+)\/?$/],
  ['inbox', /^\/admin\/people\/messages\/index\/(customer|delivery-man)\/?$/],
];

function matchAdminRoute(path) {
  if (/^\/login\/admin\/?$/.test(path)) return { name: 'login' };
  if (/^\/(admin\/?)?$/.test(path)) return { name: 'home' };
  for (const [name, re] of ROUTES) {
    const m = path.match(re);
    if (m) return { name, param: m[1], sub: m[2] };
  }
  return { name: 'soon' };
}

function titleFromPath(path) {
  const parts = path.split('/').filter((p) => p && p !== 'admin' && !/^\d+$/.test(p));
  const last = parts.slice(-2).join(' ').replace(/[-_]/g, ' ');
  return last.replace(/\b\w/g, (c) => c.toUpperCase()) || 'Admin';
}

function Redirect({ to }) {
  const { navigate } = useRouter();
  useEffect(() => { navigate(to, { replace: true }); }, [to, navigate]);
  return null;
}

function Page({ route }) {
  const { path, search } = useRouter();
  switch (route.name) {
    case 'dashboard': return <DashboardPage />;
    case 'orders': return ORDER_KEYS.includes(route.param) ? <OrdersPage key={route.param} status={route.param} /> : <ComingSoonPage title="Order List" />;
    case 'order': return <OrderDetailsPage key={route.param} id={route.param} />;
    case 'products': return <ProductsPage />;
    case 'productAdd': return <ProductAddPage />;
    case 'categories': return <CategoryPage />;
    case 'brands': return <BrandsPage />;
    case 'customers': return <CustomersPage />;
    case 'vendors': return <VendorsPage />;
    case 'report': return <ReportPage key={route.param} slug={route.param} />;
    case 'pos': return <PosPage />;
    case 'customerView': return <CustomerViewPage key={path} id={route.param} tab={route.sub || 'retail'} />;
    case 'vendorView': return <VendorViewPage key={path} id={route.param} tab={!route.sub ? 'overview' : /transaction/.test(route.sub) ? 'transaction' : 'order'} />;
    case 'productView': return <ProductViewPage key={route.param} id={route.param} />;
    case 'productEdit': return <ProductAddPage key={route.param} id={route.param} />;
    case 'inbox': return <InboxPage key={route.param} kind={route.param} />;
    default: return <SpecRoute path={path} search={search} fallback={(tab) => <ComingSoonPage key={path + search} title={tab?.title || labelFor(path, search) || titleFromPath(path)} heading={tab?.parent} tabs={tab?.tabs} />} />;
  }
}

export default function AdminApp() {
  const { path } = useRouter();
  const [session, setSession] = useState(getSession);
  const route = matchAdminRoute(path);

  useEffect(() => {
    const html = document.documentElement;
    const theme = html.getAttribute('data-theme');
    html.removeAttribute('data-theme');
    document.body.classList.add('adm-body');
    return () => {
      document.body.classList.remove('adm-body');
      if (theme) html.setAttribute('data-theme', theme);
    };
  }, []);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [path]);

  if (route.name === 'login') return session ? <Redirect to="/admin/retail/dashboard" /> : <LoginPage onLogin={setSession} />;
  if (!session) return <Redirect to={`/login/admin?next=${encodeURIComponent(path)}`} />;
  if (route.name === 'home') return <Redirect to="/admin/retail/dashboard" />;

  return (
    <AdminDataProvider>
      <Shell onLogout={() => setSession(null)}>
        <Page route={route} />
      </Shell>
    </AdminDataProvider>
  );
}
