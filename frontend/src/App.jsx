import { cloneElement, isValidElement, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Bell,
  Boxes,
  Building2,
  ClipboardList,
  Eye,
  EyeOff,
  FileBarChart,
  HelpCircle,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Search,
  Shield,
  ShoppingCart,
  Tags,
  Trash2,
  UserRound,
  Users,
  X
} from 'lucide-react';
import api from './api.js';
import { AdminDashboard, AdminUsers } from './AdminPanel.jsx';
import Dashboard from './Dashboard.jsx';
import Landing from './Landing.jsx';
import Reports from './Reports.jsx';
import OnboardingTour from './components/OnboardingTour.jsx';
import { EmptyState, Modal, PageHeader, Pagination } from './components/ui.jsx';

const HEARTBEAT_INTERVAL_MS = 2 * 60 * 1000;
const HEARTBEAT_MIN_GAP_MS = 90 * 1000;

function Shell({ children }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [alertCount, setAlertCount] = useState(0);
  const [user, setUser] = useState(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourKey, setTourKey] = useState(() => {
    const uid = localStorage.getItem('smartstocksy_user_id');
    return uid ? `smartstocksy_tour_done_${uid}` : null;
  });
  const path = useLocation().pathname;

  const refreshAlerts = () =>
    api
      .get('/alerts')
      .then((response) => setAlertCount(response.data.counts.total))
      .catch(() => setAlertCount(0));

  useEffect(() => {
    refreshAlerts();
    const listener = () => refreshAlerts();
    window.addEventListener('smartstocksy:alerts-refresh', listener);
    return () => window.removeEventListener('smartstocksy:alerts-refresh', listener);
  }, []);

  useEffect(() => {
    let active = true;
    const loadProfileAndTour = async () => {
      let key = tourKey;
      try {
        const { data } = await api.get('/auth/me');
        if (active && data.user) {
          setUser(data.user);
          localStorage.setItem('smartstocksy_user_id', data.user.id);
          key = `smartstocksy_tour_done_${data.user.id}`;
          setTourKey(key);
        }
      } catch {
        key = key || 'smartstocksy_tour_done_default';
      }
      if (active && key && !localStorage.getItem(key)) {
        setTourOpen(true);
      }
    };
    loadProfileAndTour();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const sendHeartbeat = () => {
      if (document.visibilityState !== 'visible') return;
      if (!localStorage.getItem('smartstocksy_token')) return;
      const last = Number(localStorage.getItem('smartstocksy_last_heartbeat') || 0);
      const now = Date.now();
      if (now - last < HEARTBEAT_MIN_GAP_MS) return;
      localStorage.setItem('smartstocksy_last_heartbeat', String(now));
      api.post('/auth/heartbeat').catch(() => {});
    };

    sendHeartbeat();
    const interval = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') sendHeartbeat();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const completeTour = () => {
    const key = tourKey || 'smartstocksy_tour_done_default';
    localStorage.setItem(key, 'true');
    setTourOpen(false);
  };

  useEffect(() => {
    setOpen(false);
  }, [path]);

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      localStorage.removeItem('smartstocksy_token');
      localStorage.removeItem('smartstocksy_user_id');
      localStorage.removeItem('smartstocksy_last_heartbeat');
      navigate('/login');
    }
  };

  const navGroups = [
    {
      label: 'Overview',
      items: [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/reports', label: 'Reports', icon: FileBarChart }
      ]
    },
    {
      label: 'Inventory',
      items: [
        { to: '/products', label: 'Products', icon: Package },
        { to: '/categories', label: 'Categories', icon: Tags },
        { to: '/stock', label: 'Stock management', icon: ArrowDownToLine },
        { to: '/transactions', label: 'Transactions', icon: History },
        { to: '/alerts', label: 'Alerts', icon: AlertTriangle, badge: alertCount }
      ]
    },
    {
      label: 'Operations',
      items: [
        { to: '/suppliers', label: 'Suppliers', icon: Building2 },
        { to: '/purchase-orders', label: 'Purchase orders', icon: ClipboardList },
        { to: '/customers', label: 'Customers', icon: UserRound },
        { to: '/sales-orders', label: 'Sales orders', icon: ShoppingCart }
      ]
    },
    ...(user?.role === 'admin'
      ? [
          {
            label: 'Admin',
            items: [
              { to: '/admin', label: 'Admin Dashboard', icon: Shield, end: true },
              { to: '/admin/users', label: 'User Management', icon: Users }
            ]
          }
        ]
      : [])
  ];

  const pageTitle = path.startsWith('/admin/users')
    ? 'User management'
    : path.startsWith('/admin')
      ? 'Admin dashboard'
      : path.includes('categories')
    ? 'Categories'
    : path.includes('suppliers')
      ? 'Suppliers'
      : path.includes('customers')
        ? 'Customers'
        : path.includes('purchase-orders')
          ? 'Purchase orders'
          : path.includes('sales-orders')
            ? 'Sales orders'
            : path.includes('reports')
              ? 'Reports'
              : path.includes('transactions')
                ? 'Transaction history'
                : path.includes('alerts')
                  ? 'Alerts'
                  : path.includes('stock')
                    ? 'Stock management'
                    : path.includes('dashboard')
                      ? 'Dashboard'
                      : 'Products';

  return (
    <div className="min-h-screen bg-[#05070e] text-slate-100">
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-white/[0.07] bg-[#080c17]/95 p-4 backdrop-blur-xl transition-transform duration-200 md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="mb-6 flex items-center justify-between px-2 pt-1">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 text-white shadow-[0_0_20px_-4px_rgba(124,58,237,0.7)]">
              <Boxes size={18} />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-white">SmartStocksy</span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-400">
                Command OS
              </span>
            </div>
          </Link>
          <button
            type="button"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white md:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto pr-1">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map(({ to, label, icon: Icon, badge, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    data-tour={`nav-${to.replace(/^\//, '').replace(/\//g, '-')}`}
                    className={({ isActive }) =>
                      `group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                        isActive
                          ? 'border border-violet-400/30 bg-gradient-to-r from-violet-600/25 via-indigo-600/15 to-cyan-500/10 text-white shadow-[0_0_24px_-8px_rgba(124,58,237,0.65)] before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-r-full before:bg-gradient-to-b before:from-violet-400 before:to-cyan-400'
                          : 'border border-transparent text-slate-400 hover:translate-x-0.5 hover:border-white/[0.06] hover:bg-white/[0.04] hover:text-slate-100'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-3">
                          <Icon
                            size={17}
                            className={`shrink-0 transition-colors ${
                              isActive ? 'text-cyan-300' : 'text-slate-500 group-hover:text-slate-200'
                            }`}
                          />
                          <span>{label}</span>
                        </span>
                        {badge > 0 && (
                          <span className="rounded-full border border-rose-400/30 bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                            {badge > 99 ? '99+' : badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-4 space-y-1 border-t border-white/[0.07] pt-3">
          {user && (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{user.name || 'Workspace User'}</p>
                <p className="truncate font-mono text-[10px] text-slate-400">{user.email}</p>
              </div>
              <span className={user.role === 'admin' ? 'badge-purple shrink-0' : 'badge-blue shrink-0'}>
                {user.role === 'admin' ? 'Admin' : 'User'}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setTourOpen(true);
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-white/[0.04] hover:text-cyan-300"
          >
            <HelpCircle size={17} />
            Help / Restart Tour
          </button>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut size={17} />
            Log out
          </button>
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-white/[0.07] bg-[#05070e]/80 px-5 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-300 hover:bg-white/10 md:hidden"
              onClick={() => setOpen(!open)}
              aria-label="Toggle navigation"
            >
              <Menu size={18} />
            </button>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-400">
                Inventory workspace
              </p>
              <h1 className="text-base font-bold text-white">{pageTitle}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              className="hidden items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-cyan-400/40 hover:bg-white/[0.08] hover:text-white sm:inline-flex"
              aria-label="Open workspace tour"
            >
              <HelpCircle size={15} className="text-cyan-400" />
              Tour
            </button>
            <Link
              to="/alerts"
              className="relative rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-slate-300 transition hover:border-violet-400/40 hover:bg-white/[0.08] hover:text-white"
              aria-label="View inventory alerts"
            >
              <Bell size={18} />
              {alertCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[10px] font-bold text-white shadow-[0_0_12px_rgba(244,63,94,0.8)]">
                  {alertCount > 99 ? '99+' : alertCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-5 md:p-8">
          {isValidElement(children) ? cloneElement(children, { user }) : children}
        </main>
      </div>

      <OnboardingTour open={tourOpen} onClose={completeTour} onFinish={completeTour} user={user} />
    </div>
  );
}

function Protected({ children }) {
  return localStorage.getItem('smartstocksy_token') ? <Shell>{children}</Shell> : <Navigate to="/login" replace />;
}

function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#05070e] p-5">
      <div className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-violet-600/20 blur-[110px]" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-cyan-500/15 blur-[110px]" />

      <div className="card relative w-full max-w-md p-8 animate-fade-up">
        <Link to="/" className="mb-7 inline-flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 text-white shadow-[0_0_24px_-4px_rgba(124,58,237,0.7)]">
            <Boxes size={20} />
          </span>
          <div>
            <span className="block text-base font-bold text-white">SmartStocksy</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-400">
              Command OS
            </span>
          </div>
        </Link>

        <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
        <p className="mt-1.5 mb-6 text-sm text-slate-400">{subtitle}</p>
        {children}
        {footer && <div className="mt-6 border-t border-white/[0.07] pt-5 text-center text-sm text-slate-400">{footer}</div>}
      </div>
    </div>
  );
}

function PasswordInput({ label, value, onChange, autoComplete, name = 'password', placeholder = '••••••••', minLength }) {
  const [visible, setVisible] = useState(false);
  return (
    <label>
      {label}
      <div className="relative mt-1.5">
        <input
          className="input mt-0 pr-11"
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          minLength={minLength}
          onChange={onChange}
          required
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </label>
  );
}

function Login() {
  const navigate = useNavigate();
  const remembered = localStorage.getItem('smartstocksy_remembered_email') || '';
  const [form, setForm] = useState({ email: remembered, password: '' });
  const [rememberEmail, setRememberEmail] = useState(Boolean(remembered));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const normalizedEmail = form.email.trim();
    if (!normalizedEmail) return setError('Please enter your email address.');
    if (!form.password) return setError('Please enter your password.');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/login', { email: normalizedEmail, password: form.password });
      if (rememberEmail) localStorage.setItem('smartstocksy_remembered_email', normalizedEmail);
      else localStorage.removeItem('smartstocksy_remembered_email');
      localStorage.setItem('smartstocksy_token', data.token);
      if (data.user?.id) localStorage.setItem('smartstocksy_user_id', data.user.id);
      sessionStorage.setItem('smartstocksy_just_logged_in', '1');
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.errors?.[0]?.message || err.response?.data?.message || 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to access your inventory command center."
      footer={
        <>
          Need a workspace?{' '}
          <Link className="font-semibold text-cyan-400 hover:text-cyan-300" to="/register">
            Create account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} method="post">
        {error && <p className="alert-error" role="alert">{error}</p>}
        <label>
          Email
          <input
            className="input"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="you@company.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
        </label>
        <PasswordInput
          label="Password"
          autoComplete="current-password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <div className="mb-5 flex items-center justify-between">
          <label className="mb-0 inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium normal-case tracking-normal text-slate-300">
            <input
              type="checkbox"
              checked={rememberEmail}
              onChange={(e) => setRememberEmail(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-[#060913] text-violet-500 focus:ring-violet-500/30"
            />
            Remember email
          </label>
        </div>
        <button className="button-primary w-full" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  );
}

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) return setError('Name must be at least 2 characters.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/register', {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password
      });
      localStorage.setItem('smartstocksy_token', data.token);
      if (data.user?.id) localStorage.setItem('smartstocksy_user_id', data.user.id);
      sessionStorage.setItem('smartstocksy_just_logged_in', '1');
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.errors?.[0]?.message || err.response?.data?.message || 'Unable to create account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your workspace"
      subtitle="Start managing SKUs, orders, and stock telemetry."
      footer={
        <>
          Already have an account?{' '}
          <Link className="font-semibold text-cyan-400 hover:text-cyan-300" to="/login">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} method="post">
        {error && <p className="alert-error" role="alert">{error}</p>}
        <label>
          Name
          <input
            className="input"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Alex Rivera"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            minLength="2"
            required
          />
        </label>
        <label>
          Email
          <input
            className="input"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
        </label>
        <PasswordInput
          label="Password"
          autoComplete="new-password"
          placeholder="Minimum 8 characters"
          minLength={8}
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <button className="button-primary mt-2 w-full" disabled={submitting}>
          {submitting ? 'Creating workspace…' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
}

const emptyProduct = {
  name: '',
  SKU: '',
  description: '',
  category: '',
  purchasePrice: 0,
  sellingPrice: 0,
  stock: 0,
  minStockLevel: 0,
  supplier: ''
};

function ProductModal({ product, categories, onClose, onSaved }) {
  const [form, setForm] = useState(product || emptyProduct);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = {
        ...form,
        purchasePrice: Number(form.purchasePrice),
        sellingPrice: Number(form.sellingPrice),
        stock: Number(form.stock),
        minStockLevel: Number(form.minStockLevel),
        category: form.category?._id || form.category || null
      };
      if (product) await api.put(`/products/${product._id}`, body);
      else await api.post('/products', body);
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save product');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      subtitle="Catalog item"
      title={product ? 'Edit product' : 'Add product'}
    >
      <form onSubmit={save}>
        {error && <p className="alert-error">{error}</p>}
        <div className="grid gap-x-4 sm:grid-cols-2">
          {[
            ['name', 'Product name'],
            ['SKU', 'SKU'],
            ['supplier', 'Supplier'],
            ['purchasePrice', 'Purchase price'],
            ['sellingPrice', 'Selling price'],
            ['stock', 'Current stock'],
            ['minStockLevel', 'Minimum stock']
          ].map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                className="input"
                value={form[key]}
                type={key.includes('Price') || ['stock', 'minStockLevel'].includes(key) ? 'number' : 'text'}
                step={key.includes('Price') ? '0.01' : '1'}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                required={['name', 'SKU', 'purchasePrice', 'sellingPrice', 'stock', 'minStockLevel'].includes(key)}
              />
            </label>
          ))}
          <label>
            Category
            <select
              className="input"
              value={form.category?._id || form.category || ''}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="">Uncategorized</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="sm:col-span-2">
            Description
            <textarea
              className="input min-h-20"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
        </div>
        <button className="button-primary mt-2 w-full" disabled={saving}>
          {saving ? 'Saving…' : 'Save product'}
        </button>
      </form>
    </Modal>
  );
}

function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [query, setQuery] = useState({ q: '', category: '', stockStatus: '', page: 1, limit: 8 });
  const [pagination, setPagination] = useState({});
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([api.get('/products', { params: query }), api.get('/categories')]);
      setProducts(p.data.products);
      setPagination(p.data.pagination);
      setCategories(c.data.categories);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [query.q, query.category, query.stockStatus, query.page]);

  const remove = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    await api.delete(`/products/${id}`);
    load();
    window.dispatchEvent(new Event('smartstocksy:alerts-refresh'));
  };

  const status = (p) =>
    p.stock === 0
      ? ['Out of stock', 'badge-red']
      : p.stock <= p.minStockLevel
        ? ['Low stock', 'badge-amber']
        : ['In stock', 'badge-green'];

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Catalog"
        title="Products"
        description="Manage SKUs, pricing, categories, and reorder thresholds."
        actions={
          <button type="button" data-tour="add-product-btn" className="button-primary" onClick={() => setModal('new')}>
            <Plus size={17} /> Add product
          </button>
        }
      />

      <div className="card mb-5 grid gap-3 p-4 md:grid-cols-[1fr_200px_180px]">
        <div className="relative">
          <Search className="absolute left-3.5 top-3 text-slate-500" size={17} />
          <input
            className="input mt-0 pl-10"
            placeholder="Search name, SKU, or supplier"
            value={query.q}
            onChange={(e) => setQuery({ ...query, q: e.target.value, page: 1 })}
          />
        </div>
        <select
          className="input mt-0"
          value={query.category}
          onChange={(e) => setQuery({ ...query, category: e.target.value, page: 1 })}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          className="input mt-0"
          value={query.stockStatus}
          onChange={(e) => setQuery({ ...query, stockStatus: e.target.value, page: 1 })}
        >
          <option value="">All stock status</option>
          <option value="inStock">In stock</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
      </div>

      {error && <p className="alert-error">{error}</p>}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-12 w-full" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No products match these filters"
            description="Adjust your search filters or add a new SKU to your catalog."
            action={
              <button type="button" className="button-primary" onClick={() => setModal('new')}>
                <Plus size={16} /> Add product
              </button>
            }
          />
        ) : (
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Products catalog">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Stock</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const [label, klass] = status(p);
                  return (
                    <tr key={p._id}>
                      <td>
                        <p className="font-semibold text-white">{p.name}</p>
                        <p className="text-xs text-slate-500">{p.supplier || 'No supplier'}</p>
                      </td>
                      <td className="font-mono text-xs text-slate-300">{p.SKU}</td>
                      <td>{p.category?.name || 'Uncategorized'}</td>
                      <td className="font-mono">
                        <span className="font-bold text-white">{p.stock}</span>{' '}
                        <span className="text-xs text-slate-500">/ min {p.minStockLevel}</span>
                      </td>
                      <td className="font-mono text-cyan-300">${Number(p.sellingPrice).toFixed(2)}</td>
                      <td>
                        <span className={klass}>{label}</span>
                      </td>
                      <td>
                        <div className="flex justify-end gap-1.5">
                          <button type="button" className="icon-button" onClick={() => setModal(p)}>
                            Edit
                          </button>
                          <button
                            type="button"
                            className="icon-button text-rose-400 hover:text-rose-300"
                            onClick={() => remove(p._id)}
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={pagination.page || 1}
          pages={pagination.pages || 1}
          total={pagination.total || 0}
          label="products"
          onPageChange={(nextPage) => setQuery({ ...query, page: nextPage })}
        />
      </div>

      {modal && (
        <ProductModal
          product={modal === 'new' ? null : modal}
          categories={categories}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            load();
            window.dispatchEvent(new Event('smartstocksy:alerts-refresh'));
          }}
        />
      )}
    </div>
  );
}

function PurchaseOrders() {
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({});
  const [query, setQuery] = useState({ q: '', status: '', page: 1, limit: 8 });
  const [form, setForm] = useState({ supplierId: '', expectedDeliveryDate: '', notes: '', items: [] });
  const [productChoice, setProductChoice] = useState('');
  const [itemDraft, setItemDraft] = useState({ orderedQuantity: 1, unitCost: 0 });
  const [details, setDetails] = useState(null);
  const [receiveQuantities, setReceiveQuantities] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [orderResponse, supplierResponse, productResponse] = await Promise.all([
        api.get('/purchase-orders', { params: query }),
        api.get('/suppliers', { params: { limit: 100 } }),
        api.get('/products', { params: { limit: 100, sortBy: 'name', order: 'asc' } })
      ]);
      setOrders(orderResponse.data.purchaseOrders);
      setPagination(orderResponse.data.pagination);
      setSuppliers(supplierResponse.data.suppliers);
      setProducts(productResponse.data.products);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load purchase orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [query.q, query.status, query.page]);

  const addItem = () => {
    const product = products.find((item) => item._id === productChoice);
    if (!product || form.items.some((item) => item.productId === product._id)) return;
    setForm({
      ...form,
      items: [
        ...form.items,
        {
          productId: product._id,
          name: product.name,
          SKU: product.SKU,
          orderedQuantity: Number(itemDraft.orderedQuantity),
          unitCost: Number(itemDraft.unitCost)
        }
      ]
    });
    setProductChoice('');
    setItemDraft({ orderedQuantity: 1, unitCost: 0 });
  };

  const updateItem = (id, key, value) =>
    setForm({ ...form, items: form.items.map((item) => (item.productId === id ? { ...item, [key]: value } : item)) });

  const total = form.items.reduce(
    (sum, item) => sum + Number(item.orderedQuantity || 0) * Number(item.unitCost || 0),
    0
  );

  const save = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.supplierId || !form.items.length) return setError('Choose a supplier and add at least one product.');
    if (form.items.some((item) => Number(item.orderedQuantity) < 1 || Number(item.unitCost) < 0))
      return setError('Quantities must be positive and unit costs cannot be negative.');
    setSaving(true);
    try {
      await api.post('/purchase-orders', {
        supplierId: form.supplierId,
        expectedDeliveryDate: form.expectedDeliveryDate || undefined,
        notes: form.notes,
        items: form.items.map(({ productId, orderedQuantity, unitCost }) => ({
          productId,
          orderedQuantity: Number(orderedQuantity),
          unitCost: Number(unitCost)
        }))
      });
      setForm({ supplierId: '', expectedDeliveryDate: '', notes: '', items: [] });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create purchase order');
    } finally {
      setSaving(false);
    }
  };

  const openDetails = async (id) => {
    try {
      const response = await api.get(`/purchase-orders/${id}`);
      setDetails(response.data.purchaseOrder);
      setReceiveQuantities({});
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load order details');
    }
  };

  const changeStatus = async (status) => {
    try {
      await api.patch(`/purchase-orders/${details._id}/status`, { status });
      await load();
      await openDetails(details._id);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update order status');
    }
  };

  const receive = async () => {
    const items = details.items
      .map((item) => ({ productId: item.product._id, quantity: Number(receiveQuantities[item._id] || 0) }))
      .filter((item) => item.quantity > 0);
    if (!items.length) return setError('Enter a quantity to receive.');
    try {
      await api.post(`/purchase-orders/${details._id}/receive`, { items });
      await load();
      await openDetails(details._id);
      window.dispatchEvent(new Event('smartstocksy:alerts-refresh'));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to receive stock');
    }
  };

  const badge = (status) =>
    status === 'RECEIVED'
      ? 'badge-green'
      : status === 'CANCELLED'
        ? 'badge-red'
        : status === 'PARTIALLY_RECEIVED'
          ? 'badge-amber'
          : 'badge-blue';

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Procurement"
        title="Purchase orders"
        description="Coordinate supplier replenishment and receive stock into inventory."
      />

      {error && <p className="alert-error">{error}</p>}

      <div className="grid gap-6 xl:grid-cols-[410px_1fr]">
        <form data-tour="po-form" onSubmit={save} className="card h-fit p-6">
          <h3 className="mb-5 text-base font-bold text-white">Create purchase order</h3>
          <label>
            Supplier
            <select
              className="input"
              value={form.supplierId}
              onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
              required
            >
              <option value="">Select supplier</option>
              {suppliers.map((supplier) => (
                <option key={supplier._id} value={supplier._id}>
                  {supplier.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Expected delivery
            <input
              className="input"
              type="date"
              value={form.expectedDeliveryDate}
              onChange={(e) => setForm({ ...form, expectedDeliveryDate: e.target.value })}
            />
          </label>

          <div className="mb-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-300">Add products</p>
            <select
              className="input mt-0"
              value={productChoice}
              onChange={(e) => setProductChoice(e.target.value)}
            >
              <option value="">Select product</option>
              {products
                .filter((product) => !form.items.some((item) => item.productId === product._id))
                .map((product) => (
                  <option key={product._id} value={product._id}>
                    {product.name} · {product.SKU}
                  </option>
                ))}
            </select>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <input
                className="input mt-0"
                type="number"
                min="1"
                step="1"
                value={itemDraft.orderedQuantity}
                onChange={(e) => setItemDraft({ ...itemDraft, orderedQuantity: e.target.value })}
                placeholder="Qty"
              />
              <input
                className="input mt-0"
                type="number"
                min="0"
                step="0.01"
                value={itemDraft.unitCost}
                onChange={(e) => setItemDraft({ ...itemDraft, unitCost: e.target.value })}
                placeholder="Unit cost"
              />
            </div>
            <button
              type="button"
              className="button-secondary mt-3 w-full py-2 text-xs"
              onClick={addItem}
              disabled={!productChoice}
            >
              Add line item
            </button>
          </div>

          {form.items.length > 0 && (
            <div className="mb-4 space-y-2">
              {form.items.map((item) => (
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3" key={item.productId}>
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="font-semibold text-white">{item.name}</span>
                    <button
                      type="button"
                      className="text-xs font-semibold text-rose-400 hover:text-rose-300"
                      onClick={() =>
                        setForm({ ...form, items: form.items.filter((line) => line.productId !== item.productId) })
                      }
                    >
                      Remove
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <input
                      className="input mt-0"
                      type="number"
                      min="1"
                      value={item.orderedQuantity}
                      onChange={(e) => updateItem(item.productId, 'orderedQuantity', e.target.value)}
                    />
                    <input
                      className="input mt-0"
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unitCost}
                      onChange={(e) => updateItem(item.productId, 'unitCost', e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <label>
            Notes
            <textarea
              className="input min-h-16"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </label>

          <div className="mb-4 flex items-center justify-between rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-3 text-sm font-bold text-violet-200">
            <span>Estimated total</span>
            <span className="font-mono text-cyan-300">${total.toFixed(2)}</span>
          </div>

          <button className="button-primary w-full" disabled={saving}>
            {saving ? 'Creating…' : 'Create purchase order'}
          </button>
        </form>

        <div className="card overflow-hidden">
          <div className="grid gap-3 border-b border-white/[0.07] p-4 md:grid-cols-[1fr_190px]">
            <div className="relative">
              <Search className="absolute left-3.5 top-3 text-slate-500" size={17} />
              <input
                className="input mt-0 pl-10"
                placeholder="Search order number"
                value={query.q}
                onChange={(e) => setQuery({ ...query, q: e.target.value, page: 1 })}
              />
            </div>
            <select
              className="input mt-0"
              value={query.status}
              onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}
            >
              <option value="">All statuses</option>
              {['DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'].map((st) => (
                <option key={st} value={st}>
                  {st.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-12 w-full" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No purchase orders found"
              description="Create a purchase order on the left to replenish inventory."
            />
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Purchase orders">
              <table>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Supplier</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th className="text-right">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td className="font-mono font-semibold text-white">{order.orderNumber}</td>
                      <td>{order.supplier?.name || '—'}</td>
                      <td className="font-mono text-cyan-300">${Number(order.totalAmount).toFixed(2)}</td>
                      <td>
                        <span className={badge(order.status)}>{order.status.replaceAll('_', ' ')}</span>
                      </td>
                      <td className="text-xs text-slate-400">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </td>
                      <td className="text-right">
                        <button type="button" className="icon-button" onClick={() => openDetails(order._id)}>
                          <Eye size={15} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={pagination.page || 1}
            pages={pagination.pages || 1}
            total={pagination.total || 0}
            label="orders"
            onPageChange={(nextPage) => setQuery({ ...query, page: nextPage })}
          />
        </div>
      </div>

      {details && (
        <Modal
          open
          onClose={() => setDetails(null)}
          subtitle="Purchase order"
          title={details.orderNumber}
          maxWidth="max-w-3xl"
        >
          <p className="mb-4 text-sm text-slate-400">
            {details.supplier?.name || 'Supplier'} ·{' '}
            <span className="font-mono text-cyan-300">${Number(details.totalAmount).toFixed(2)}</span>
          </p>
          <div className="mb-5 flex flex-wrap items-center gap-2.5">
            <span className={badge(details.status)}>{details.status.replaceAll('_', ' ')}</span>
            {details.status === 'DRAFT' && (
              <button type="button" className="button-primary px-3 py-1.5 text-xs" onClick={() => changeStatus('ORDERED')}>
                Mark ordered
              </button>
            )}
            {['DRAFT', 'ORDERED'].includes(details.status) && (
              <button type="button" className="button-danger px-3 py-1.5 text-xs" onClick={() => changeStatus('CANCELLED')}>
                Cancel order
              </button>
            )}
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Ordered</th>
                  <th>Received</th>
                  <th>Remaining</th>
                  <th>Unit cost</th>
                  <th>Receive now</th>
                </tr>
              </thead>
              <tbody>
                {details.items.map((item) => {
                  const remaining = item.orderedQuantity - item.receivedQuantity;
                  return (
                    <tr key={item._id}>
                      <td>
                        <p className="font-semibold text-white">{item.product?.name}</p>
                        <p className="font-mono text-xs text-slate-500">{item.product?.SKU}</p>
                      </td>
                      <td className="font-mono">{item.orderedQuantity}</td>
                      <td className="font-mono">{item.receivedQuantity}</td>
                      <td className="font-mono">{remaining}</td>
                      <td className="font-mono text-cyan-300">${Number(item.unitCost).toFixed(2)}</td>
                      <td>
                        {['ORDERED', 'PARTIALLY_RECEIVED'].includes(details.status) && remaining > 0 ? (
                          <input
                            className="input mt-0 w-24"
                            type="number"
                            min="0"
                            max={remaining}
                            value={receiveQuantities[item._id] || ''}
                            onChange={(e) =>
                              setReceiveQuantities({ ...receiveQuantities, [item._id]: e.target.value })
                            }
                          />
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {['ORDERED', 'PARTIALLY_RECEIVED'].includes(details.status) && (
            <button type="button" className="button-primary mt-5 w-full" onClick={receive}>
              Receive stock
            </button>
          )}
        </Modal>
      )}
    </div>
  );
}

function Customers() {
  const empty = { name: '', email: '', phone: '', company: '', address: '', notes: '' };
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({});
  const [query, setQuery] = useState({ q: '', page: 1, limit: 8 });
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/customers', { params: query });
      setCustomers(data.customers);
      setPagination(data.pagination);
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [query.q, query.page]);

  const save = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editing) await api.put(`/customers/${editing._id}`, form);
      else await api.post('/customers', form);
      setForm(empty);
      setEditing(null);
      load();
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to save customer');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this customer?')) return;
    try {
      await api.delete(`/customers/${id}`);
      load();
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to delete customer');
    }
  };

  const edit = (c) => {
    setEditing(c);
    setDetails(null);
    setForm({
      name: c.name,
      email: c.email || '',
      phone: c.phone || '',
      company: c.company || '',
      address: c.address || '',
      notes: c.notes || ''
    });
  };

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Relationships"
        title="Customers"
        description="Manage buyer contacts, companies, and delivery addresses."
      />

      {error && <p className="alert-error">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <form data-tour="customer-form" onSubmit={save} className="card h-fit p-6">
          <h3 className="mb-5 text-base font-bold text-white">{editing ? 'Edit customer' : 'Add customer'}</h3>
          {[
            ['name', 'Name'],
            ['company', 'Company'],
            ['email', 'Email'],
            ['phone', 'Phone']
          ].map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                className="input"
                type={key === 'email' ? 'email' : 'text'}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                required={key === 'name'}
              />
            </label>
          ))}
          <label>
            Address
            <textarea
              className="input min-h-16"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </label>
          <label>
            Notes
            <textarea
              className="input min-h-16"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </label>
          <div className="flex gap-2">
            <button className="button-primary flex-1">{editing ? 'Update customer' : 'Add customer'}</button>
            {editing && (
              <button
                type="button"
                className="button-secondary"
                onClick={() => {
                  setEditing(null);
                  setForm(empty);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="card overflow-hidden">
          <div className="border-b border-white/[0.07] p-4">
            <div className="relative">
              <Search className="absolute left-3.5 top-3 text-slate-500" size={17} />
              <input
                className="input mt-0 pl-10"
                placeholder="Search customers"
                value={query.q}
                onChange={(e) => setQuery({ ...query, q: e.target.value, page: 1 })}
              />
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-12 w-full" />
              ))}
            </div>
          ) : !customers.length ? (
            <EmptyState
              icon={UserRound}
              title="No customers found"
              description="Add a customer profile to start creating sales orders."
            />
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Customers directory">
              <table>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Contact</th>
                    <th>Company</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr key={c._id}>
                      <td>
                        <p className="font-semibold text-white">{c.name}</p>
                        <p className="text-xs text-slate-500">{c.address || 'No address'}</p>
                      </td>
                      <td>
                        <p>{c.email || '—'}</p>
                        <p className="text-xs text-slate-500">{c.phone || '—'}</p>
                      </td>
                      <td>{c.company || '—'}</td>
                      <td>
                        <div className="flex justify-end gap-1.5">
                          <button type="button" className="icon-button" onClick={() => setDetails(c)} aria-label={`View ${c.name}`}>
                            <Eye size={15} />
                          </button>
                          <button type="button" className="icon-button" onClick={() => edit(c)}>
                            Edit
                          </button>
                          <button
                            type="button"
                            className="icon-button text-rose-400 hover:text-rose-300"
                            onClick={() => remove(c._id)}
                            aria-label={`Delete ${c.name}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={pagination.page || 1}
            pages={pagination.pages || 1}
            total={pagination.total || 0}
            label="customers"
            onPageChange={(nextPage) => setQuery({ ...query, page: nextPage })}
          />
        </div>
      </div>

      {details && (
        <Modal
          open
          onClose={() => setDetails(null)}
          subtitle="Customer details"
          title={details.name}
          maxWidth="max-w-lg"
        >
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Company</p>
              <p className="mt-1 font-semibold text-white">{details.company || '—'}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Contact</p>
              <p className="mt-1 font-semibold text-white">
                {details.email || '—'} · {details.phone || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Address</p>
              <p className="mt-1 font-semibold text-white">{details.address || '—'}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Notes</p>
              <p className="mt-1 font-semibold text-white">{details.notes || '—'}</p>
            </div>
          </div>
          <button type="button" className="button-primary mt-6 w-full" onClick={() => edit(details)}>
            Edit customer
          </button>
        </Modal>
      )}
    </div>
  );
}

function SalesOrders() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({});
  const [query, setQuery] = useState({ q: '', status: '', page: 1, limit: 8 });
  const [form, setForm] = useState({ customerId: '', notes: '', items: [] });
  const [choice, setChoice] = useState('');
  const [draft, setDraft] = useState({ orderedQuantity: 1, unitPrice: 0 });
  const [details, setDetails] = useState(null);
  const [fulfill, setFulfill] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [o, c, p] = await Promise.all([
        api.get('/sales-orders', { params: query }),
        api.get('/customers', { params: { limit: 100 } }),
        api.get('/products', { params: { limit: 100, sortBy: 'name', order: 'asc' } })
      ]);
      setOrders(o.data.salesOrders);
      setPagination(o.data.pagination);
      setCustomers(c.data.customers);
      setProducts(p.data.products);
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to load sales orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [query.q, query.status, query.page]);

  const add = () => {
    const p = products.find((x) => x._id === choice);
    if (!p || form.items.some((x) => x.productId === p._id)) return;
    setForm({
      ...form,
      items: [
        ...form.items,
        {
          productId: p._id,
          name: p.name,
          SKU: p.SKU,
          orderedQuantity: Number(draft.orderedQuantity),
          unitPrice: Number(draft.unitPrice)
        }
      ]
    });
    setChoice('');
    setDraft({ orderedQuantity: 1, unitPrice: 0 });
  };

  const total = form.items.reduce(
    (s, x) => s + Number(x.orderedQuantity || 0) * Number(x.unitPrice || 0),
    0
  );

  const save = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/sales-orders', {
        customerId: form.customerId,
        notes: form.notes,
        items: form.items.map(({ productId, orderedQuantity, unitPrice }) => ({
          productId,
          orderedQuantity: Number(orderedQuantity),
          unitPrice: Number(unitPrice)
        }))
      });
      setForm({ customerId: '', notes: '', items: [] });
      load();
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to create sales order');
    }
  };

  const open = async (id) => {
    try {
      setDetails((await api.get(`/sales-orders/${id}`)).data.salesOrder);
      setFulfill({});
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to load sales order');
    }
  };

  const status = async (s) => {
    try {
      await api.patch(`/sales-orders/${details._id}/status`, { status: s });
      load();
      open(details._id);
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to update status');
    }
  };

  const doFulfill = async () => {
    const items = details.items
      .map((i) => ({ productId: i.product._id, quantity: Number(fulfill[i._id] || 0) }))
      .filter((i) => i.quantity > 0);
    if (!items.length) return setError('Enter fulfilment quantities.');
    try {
      await api.post(`/sales-orders/${details._id}/fulfill`, { items });
      load();
      open(details._id);
      window.dispatchEvent(new Event('smartstocksy:alerts-refresh'));
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to fulfil order');
    }
  };

  const badge = (s) =>
    s === 'FULFILLED'
      ? 'badge-green'
      : s === 'CANCELLED'
        ? 'badge-red'
        : s === 'PARTIALLY_FULFILLED'
          ? 'badge-amber'
          : 'badge-blue';

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Fulfilment"
        title="Sales orders"
        description="Create customer orders and fulfil stock with real-time ledger updates."
      />

      {error && <p className="alert-error">{error}</p>}

      <div className="grid gap-6 xl:grid-cols-[400px_1fr]">
        <form data-tour="sales-form" onSubmit={save} className="card h-fit p-6">
          <h3 className="mb-5 text-base font-bold text-white">Create sales order</h3>
          <label>
            Customer
            <select
              className="input"
              value={form.customerId}
              onChange={(e) => setForm({ ...form, customerId: e.target.value })}
              required
            >
              <option value="">Select customer</option>
              {customers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-300">Add products</p>
            <select className="input mt-0" value={choice} onChange={(e) => setChoice(e.target.value)}>
              <option value="">Select product</option>
              {products
                .filter((p) => !form.items.some((i) => i.productId === p._id))
                .map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} · {p.SKU}
                  </option>
                ))}
            </select>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <input
                className="input mt-0"
                type="number"
                min="1"
                value={draft.orderedQuantity}
                onChange={(e) => setDraft({ ...draft, orderedQuantity: e.target.value })}
              />
              <input
                className="input mt-0"
                type="number"
                min="0"
                step="0.01"
                value={draft.unitPrice}
                onChange={(e) => setDraft({ ...draft, unitPrice: e.target.value })}
              />
            </div>
            <button
              type="button"
              className="button-secondary mt-3 w-full py-2 text-xs"
              onClick={add}
              disabled={!choice}
            >
              Add line
            </button>
          </div>

          {form.items.map((i) => (
            <div className="mt-2.5 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3 text-sm" key={i.productId}>
              <div className="flex justify-between">
                <b className="text-white">{i.name}</b>
                <button
                  type="button"
                  className="text-xs font-semibold text-rose-400 hover:text-rose-300"
                  onClick={() => setForm({ ...form, items: form.items.filter((x) => x.productId !== i.productId) })}
                >
                  Remove
                </button>
              </div>
              <p className="mt-1 font-mono text-xs text-slate-400">
                {i.orderedQuantity} units · ${Number(i.unitPrice).toFixed(2)}
              </p>
            </div>
          ))}

          <label className="mt-4">
            Notes
            <textarea
              className="input min-h-16"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </label>

          <div className="mb-4 flex justify-between rounded-xl border border-violet-400/20 bg-violet-500/10 p-3.5 text-sm font-bold text-violet-200">
            <span>Total</span>
            <span className="font-mono text-cyan-300">${total.toFixed(2)}</span>
          </div>

          <button className="button-primary w-full" disabled={!form.customerId || !form.items.length}>
            Create order
          </button>
        </form>

        <div className="card overflow-hidden">
          <div className="grid gap-3 border-b border-white/[0.07] p-4 md:grid-cols-[1fr_190px]">
            <div className="relative">
              <Search className="absolute left-3.5 top-3 text-slate-500" size={17} />
              <input
                className="input mt-0 pl-10"
                placeholder="Search order number"
                value={query.q}
                onChange={(e) => setQuery({ ...query, q: e.target.value, page: 1 })}
              />
            </div>
            <select
              className="input mt-0"
              value={query.status}
              onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}
            >
              <option value="">All statuses</option>
              {['DRAFT', 'CONFIRMED', 'PARTIALLY_FULFILLED', 'FULFILLED', 'CANCELLED'].map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-12 w-full" />
              ))}
            </div>
          ) : !orders.length ? (
            <EmptyState
              icon={ShoppingCart}
              title="No sales orders found"
              description="Create a customer sales order to track fulfilment."
            />
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Sales orders">
              <table>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th className="text-right">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o._id}>
                      <td className="font-mono font-semibold text-white">{o.orderNumber}</td>
                      <td>{o.customer?.name}</td>
                      <td className="font-mono text-cyan-300">${Number(o.totalAmount).toFixed(2)}</td>
                      <td>
                        <span className={badge(o.status)}>{o.status.replaceAll('_', ' ')}</span>
                      </td>
                      <td className="text-right">
                        <button type="button" className="icon-button" onClick={() => open(o._id)}>
                          <Eye size={15} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={pagination.page || 1}
            pages={pagination.pages || 1}
            total={pagination.total || 0}
            label="orders"
            onPageChange={(nextPage) => setQuery({ ...query, page: nextPage })}
          />
        </div>
      </div>

      {details && (
        <Modal
          open
          onClose={() => setDetails(null)}
          subtitle="Sales order"
          title={details.orderNumber}
          maxWidth="max-w-3xl"
        >
          <p className="mb-4 text-sm text-slate-400">{details.customer?.name}</p>
          <div className="mb-4 flex flex-wrap gap-2">
            <span className={badge(details.status)}>{details.status.replaceAll('_', ' ')}</span>
            {details.status === 'DRAFT' && (
              <button type="button" className="button-primary px-3 py-1.5 text-xs" onClick={() => status('CONFIRMED')}>
                Confirm
              </button>
            )}
            {['DRAFT', 'CONFIRMED'].includes(details.status) && (
              <button type="button" className="button-danger px-3 py-1.5 text-xs" onClick={() => status('CANCELLED')}>
                Cancel
              </button>
            )}
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Ordered</th>
                  <th>Fulfilled</th>
                  <th>Remaining</th>
                  <th>Fulfil now</th>
                </tr>
              </thead>
              <tbody>
                {details.items.map((i) => {
                  const remaining = i.orderedQuantity - i.fulfilledQuantity;
                  return (
                    <tr key={i._id}>
                      <td>
                        <b className="text-white">{i.product?.name}</b>
                        <p className="font-mono text-xs text-slate-500">{i.product?.SKU}</p>
                      </td>
                      <td className="font-mono">{i.orderedQuantity}</td>
                      <td className="font-mono">{i.fulfilledQuantity}</td>
                      <td className="font-mono">{remaining}</td>
                      <td>
                        {['CONFIRMED', 'PARTIALLY_FULFILLED'].includes(details.status) && remaining ? (
                          <input
                            className="input mt-0 w-24"
                            type="number"
                            min="0"
                            max={remaining}
                            value={fulfill[i._id] || ''}
                            onChange={(e) => setFulfill({ ...fulfill, [i._id]: e.target.value })}
                          />
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {['CONFIRMED', 'PARTIALLY_FULFILLED'].includes(details.status) && (
            <button type="button" className="button-primary mt-5 w-full" onClick={doFulfill}>
              Fulfil stock
            </button>
          )}
        </Modal>
      )}
    </div>
  );
}

function Suppliers() {
  const empty = { name: '', email: '', phone: '', company: '', address: '', notes: '' };
  const [suppliers, setSuppliers] = useState([]);
  const [pagination, setPagination] = useState({});
  const [query, setQuery] = useState({ q: '', page: 1, limit: 8 });
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/suppliers', { params: query });
      setSuppliers(data.suppliers);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load suppliers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [query.q, query.page]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editing) await api.put(`/suppliers/${editing._id}`, form);
      else await api.post('/suppliers', form);
      setForm(empty);
      setEditing(null);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save supplier');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this supplier?')) return;
    try {
      await api.delete(`/suppliers/${id}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to delete supplier');
    }
  };

  const edit = (supplier) => {
    setEditing(supplier);
    setDetails(null);
    setForm({
      name: supplier.name,
      email: supplier.email || '',
      phone: supplier.phone || '',
      company: supplier.company || '',
      address: supplier.address || '',
      notes: supplier.notes || ''
    });
  };

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Vendors"
        title="Suppliers"
        description="Manage vendor relationships, contacts, and procurement notes."
      />

      {error && <p className="alert-error">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <form data-tour="supplier-form" onSubmit={save} className="card h-fit p-6">
          <h3 className="mb-5 text-base font-bold text-white">{editing ? 'Edit supplier' : 'Add supplier'}</h3>
          {[
            ['name', 'Name'],
            ['company', 'Company'],
            ['email', 'Email'],
            ['phone', 'Phone']
          ].map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                className="input"
                type={key === 'email' ? 'email' : 'text'}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                required={key === 'name'}
              />
            </label>
          ))}
          <label>
            Address
            <textarea
              className="input min-h-16"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </label>
          <label>
            Notes
            <textarea
              className="input min-h-16"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </label>
          <div className="flex gap-2">
            <button className="button-primary flex-1" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Update supplier' : 'Add supplier'}
            </button>
            {editing && (
              <button
                type="button"
                className="button-secondary"
                onClick={() => {
                  setEditing(null);
                  setForm(empty);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="card overflow-hidden">
          <div className="border-b border-white/[0.07] p-4">
            <div className="relative">
              <Search className="absolute left-3.5 top-3 text-slate-500" size={17} />
              <input
                className="input mt-0 pl-10"
                placeholder="Search suppliers"
                value={query.q}
                onChange={(e) => setQuery({ ...query, q: e.target.value, page: 1 })}
              />
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-12 w-full" />
              ))}
            </div>
          ) : suppliers.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No suppliers found"
              description="Add a vendor on the left to start creating purchase orders."
            />
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Suppliers directory">
              <table>
                <thead>
                  <tr>
                    <th>Supplier</th>
                    <th>Contact</th>
                    <th>Company</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map((supplier) => (
                    <tr key={supplier._id}>
                      <td>
                        <p className="font-semibold text-white">{supplier.name}</p>
                        <p className="text-xs text-slate-500">{supplier.address || 'No address'}</p>
                      </td>
                      <td>
                        <p>{supplier.email || '—'}</p>
                        <p className="text-xs text-slate-500">{supplier.phone || '—'}</p>
                      </td>
                      <td>{supplier.company || '—'}</td>
                      <td>
                        <div className="flex justify-end gap-1.5">
                          <button type="button" className="icon-button" onClick={() => setDetails(supplier)} aria-label={`View ${supplier.name}`}>
                            <Eye size={15} />
                          </button>
                          <button type="button" className="icon-button" onClick={() => edit(supplier)}>
                            Edit
                          </button>
                          <button
                            type="button"
                            className="icon-button text-rose-400 hover:text-rose-300"
                            onClick={() => remove(supplier._id)}
                            aria-label={`Delete ${supplier.name}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={pagination.page || 1}
            pages={pagination.pages || 1}
            total={pagination.total || 0}
            label="suppliers"
            onPageChange={(nextPage) => setQuery({ ...query, page: nextPage })}
          />
        </div>
      </div>

      {details && (
        <Modal
          open
          onClose={() => setDetails(null)}
          subtitle="Supplier details"
          title={details.name}
          maxWidth="max-w-lg"
        >
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Company</p>
              <p className="mt-1 font-semibold text-white">{details.company || '—'}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Email and phone</p>
              <p className="mt-1 font-semibold text-white">
                {details.email || '—'} · {details.phone || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Address</p>
              <p className="mt-1 font-semibold text-white">{details.address || '—'}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Notes</p>
              <p className="mt-1 font-semibold text-white">{details.notes || '—'}</p>
            </div>
          </div>
          <button type="button" className="button-primary mt-6 w-full" onClick={() => edit(details)}>
            Edit supplier
          </button>
        </Modal>
      )}
    </div>
  );
}

function Alerts() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/alerts')
      .then((response) => setData(response.data))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load alerts'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-10 w-56" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card h-72 p-5"><div className="skeleton h-full w-full" /></div>
          <div className="card h-72 p-5"><div className="skeleton h-full w-full" /></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert-error">
        <h2 className="text-lg font-bold">Alerts unavailable</h2>
        <p className="mt-1 text-xs">{error}</p>
      </div>
    );
  }

  const AlertList = ({ title, items, out }) => (
    <div className="card overflow-hidden">
      <div className="border-b border-white/[0.07] px-6 py-4">
        <div className="flex items-center gap-3">
          <span
            className={`rounded-xl border p-2 ${
              out
                ? 'border-rose-400/25 bg-rose-500/10 text-rose-300'
                : 'border-amber-400/25 bg-amber-500/10 text-amber-300'
            }`}
          >
            <AlertTriangle size={17} />
          </span>
          <div>
            <h3 className="font-bold text-white">{title}</h3>
            <p className="text-xs text-slate-400">
              {items.length} product{items.length === 1 ? '' : 's'} require attention
            </p>
          </div>
        </div>
      </div>

      {items.length ? (
        <div className="divide-y divide-white/[0.05]">
          {items.map((product) => (
            <div
              className="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-white/[0.03]"
              key={product._id}
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-white">{product.name}</p>
                <p className="font-mono text-xs text-slate-500">{product.SKU}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right text-sm">
                  <p className={`font-mono font-bold ${out ? 'text-rose-300' : 'text-amber-300'}`}>
                    {product.stock} units
                  </p>
                  <p className="text-xs text-slate-500">Min {product.minStockLevel}</p>
                </div>
                <Link to={`/stock?productId=${product._id}`} className="button-secondary whitespace-nowrap px-3 py-1.5 text-xs">
                  Stock IN
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={AlertTriangle}
          title={`No ${out ? 'out-of-stock' : 'low-stock'} products`}
          description="Your inventory levels look healthy here."
        />
      )}
    </div>
  );

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Monitoring"
        title="Inventory alerts"
        description="Spot low-stock and depleted SKUs before they block fulfilment."
        actions={
          <span className="badge-red px-3.5 py-2 text-xs">
            {data.counts.total} active alert{data.counts.total === 1 ? '' : 's'}
          </span>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <AlertList title="Low stock" items={data.lowStock} out={false} />
        <AlertList title="Out of stock" items={data.outOfStock} out />
      </div>
    </div>
  );
}

function TransactionHistory() {
  const [transactions, setTransactions] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({
    q: '',
    type: '',
    productId: '',
    from: '',
    to: '',
    page: 1,
    limit: 10,
    sortBy: 'createdAt',
    order: 'desc'
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [history, productList] = await Promise.all([
        api.get('/stock/transactions', { params: filters }),
        api.get('/products', { params: { limit: 100, sortBy: 'name', order: 'asc' } })
      ]);
      setTransactions(history.data.transactions);
      setPagination(history.data.pagination);
      setProducts(productList.data.products);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load transaction history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filters.q, filters.type, filters.productId, filters.from, filters.to, filters.page, filters.sortBy, filters.order]);

  const update = (key, value) =>
    setFilters((current) => ({ ...current, [key]: value, page: key === 'page' ? value : 1 }));

  const sort = (key) =>
    setFilters((current) => ({
      ...current,
      sortBy: key,
      order: current.sortBy === key && current.order === 'desc' ? 'asc' : 'desc',
      page: 1
    }));

  const formatDate = (value) => (value ? new Date(value).toLocaleString() : '—');

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Audit Ledger"
        title="Transaction history"
        description="Inspect every Stock IN and Stock OUT movement with before/after balances."
      />

      <div data-tour="transactions-filters" className="card mb-5 grid gap-3 p-4 md:grid-cols-[1fr_140px_190px_145px_145px]">
        <div className="relative">
          <Search className="absolute left-3.5 top-3 text-slate-500" size={17} />
          <input
            className="input mt-0 pl-10"
            placeholder="Search product or SKU"
            value={filters.q}
            onChange={(e) => update('q', e.target.value)}
          />
        </div>
        <select className="input mt-0" value={filters.type} onChange={(e) => update('type', e.target.value)}>
          <option value="">All types</option>
          <option value="IN">Stock IN</option>
          <option value="OUT">Stock OUT</option>
        </select>
        <select className="input mt-0" value={filters.productId} onChange={(e) => update('productId', e.target.value)}>
          <option value="">All products</option>
          {products.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
        <input className="input mt-0" type="date" value={filters.from} onChange={(e) => update('from', e.target.value)} />
        <input className="input mt-0" type="date" value={filters.to} onChange={(e) => update('to', e.target.value)} />
      </div>

      {error && <p className="alert-error">{error}</p>}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-12 w-full" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={History}
            title="No transactions match these filters"
            description="Record a stock movement or clear your filters to inspect the ledger."
          />
        ) : (
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Transaction history">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Type</th>
                  <th>
                    <button type="button" className="hover:text-white" onClick={() => sort('quantity')}>
                      Quantity ↕
                    </button>
                  </th>
                  <th>Previous</th>
                  <th>Updated</th>
                  <th>Notes</th>
                  <th>
                    <button type="button" className="hover:text-white" onClick={() => sort('createdAt')}>
                      Date ↕
                    </button>
                  </th>
                  <th className="text-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction) => (
                  <tr key={transaction._id}>
                    <td>
                      <p className="font-semibold text-white">{transaction.product?.name || 'Deleted product'}</p>
                      <p className="font-mono text-xs text-slate-500">{transaction.product?.SKU || '—'}</p>
                    </td>
                    <td>
                      <span className={transaction.type === 'IN' ? 'badge-green' : 'badge-red'}>
                        {transaction.type}
                      </span>
                    </td>
                    <td className="font-mono font-bold text-white">{transaction.quantity}</td>
                    <td className="font-mono text-slate-400">{transaction.previousStock}</td>
                    <td className="font-mono text-cyan-300">{transaction.updatedStock}</td>
                    <td className="max-w-44 truncate text-slate-400">{transaction.notes || '—'}</td>
                    <td className="whitespace-nowrap text-xs text-slate-400">{formatDate(transaction.createdAt)}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => setSelected(transaction)}
                        title="View details"
                        aria-label="View transaction details"
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={pagination.page || 1}
          pages={pagination.pages || 1}
          total={pagination.total || 0}
          label="transactions"
          onPageChange={(nextPage) => update('page', nextPage)}
        />
      </div>

      {selected && (
        <Modal
          open
          onClose={() => setSelected(null)}
          subtitle="Transaction details"
          title={selected.product?.name || 'Deleted product'}
          maxWidth="max-w-lg"
        >
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Type</p>
              <span className={`mt-1 ${selected.type === 'IN' ? 'badge-green' : 'badge-red'}`}>{selected.type}</span>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Quantity</p>
              <p className="mt-1 font-mono font-bold text-white">{selected.quantity}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Previous stock</p>
              <p className="mt-1 font-mono font-bold text-slate-300">{selected.previousStock}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Updated stock</p>
              <p className="mt-1 font-mono font-bold text-cyan-300">{selected.updatedStock}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">SKU</p>
              <p className="mt-1 font-mono font-semibold text-white">{selected.product?.SKU || '—'}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Date</p>
              <p className="mt-1 text-xs font-semibold text-slate-300">{formatDate(selected.createdAt)}</p>
            </div>
            <div className="col-span-2">
              <p className="text-xs uppercase tracking-wider text-slate-500">Notes</p>
              <p className="mt-1 font-semibold text-white">{selected.notes || 'No notes'}</p>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function StockManagement() {
  const location = useLocation();
  const [products, setProducts] = useState([]);
  const [mode, setMode] = useState('IN');
  const [form, setForm] = useState({ productId: '', quantity: '', notes: '' });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/products', { params: { limit: 100, sortBy: 'name', order: 'asc' } });
      setProducts(data.products);
      setForm((current) => ({
        ...current,
        productId: current.productId || new URLSearchParams(location.search).get('productId') || data.products[0]?._id || ''
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load stock');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const selected = products.find((p) => p._id === form.productId);
  const quantity = Number(form.quantity);
  const validQuantity = Number.isInteger(quantity) && quantity > 0;
  const exceedsStock = mode === 'OUT' && selected && validQuantity && quantity > selected.stock;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!validQuantity) return setError('Quantity must be a positive integer.');
    if (!selected) return setError('Select a product.');
    if (exceedsStock) return setError(`Only ${selected.stock} units are available.`);
    setSubmitting(true);
    try {
      const { data } = await api.post(`/stock/${mode.toLowerCase()}`, {
        productId: form.productId,
        quantity,
        notes: form.notes
      });
      setSuccess(data.message);
      setForm((current) => ({ ...current, quantity: '', notes: '' }));
      await load();
      window.dispatchEvent(new Event('smartstocksy:alerts-refresh'));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update stock');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Stock Engine"
        title="Stock management"
        description="Adjust inventory levels with instant validation and audit logging."
      />

      <div className="grid gap-6 lg:grid-cols-[390px_1fr]">
        <form onSubmit={submit} className="card h-fit p-6">
          <div data-tour="stock-mode-toggle" className="mb-6 flex rounded-xl border border-white/[0.08] bg-[#060913] p-1">
            <button
              type="button"
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${
                mode === 'IN'
                  ? 'bg-emerald-500/20 text-emerald-300 shadow-[0_0_16px_-4px_rgba(16,185,129,0.5)]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              onClick={() => {
                setMode('IN');
                setError('');
              }}
            >
              <ArrowDownToLine size={15} /> Stock IN
            </button>
            <button
              type="button"
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${
                mode === 'OUT'
                  ? 'bg-rose-500/20 text-rose-300 shadow-[0_0_16px_-4px_rgba(244,63,94,0.5)]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              onClick={() => {
                setMode('OUT');
                setError('');
              }}
            >
              <ArrowUpFromLine size={15} /> Stock OUT
            </button>
          </div>

          <h3 className="mb-5 text-base font-bold text-white">
            {mode === 'IN' ? 'Add inventory' : 'Deduct inventory'}
          </h3>
          {error && <p className="alert-error">{error}</p>}
          {success && <p className="alert-success">{success}</p>}

          <label>
            Product
            <select
              className="input"
              value={form.productId}
              onChange={(e) => setForm({ ...form, productId: e.target.value })}
              required
            >
              <option value="">Select a product</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} · {p.SKU}
                </option>
              ))}
            </select>
          </label>

          {selected && (
            <div className="mb-4 flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5 text-sm">
              <span className="text-slate-400">Available stock</span>
              <strong
                className={`font-mono ${
                  selected.stock <= selected.minStockLevel ? 'text-amber-300' : 'text-cyan-300'
                }`}
              >
                {selected.stock} units
              </strong>
            </div>
          )}

          <label>
            Quantity
            <input
              className="input"
              type="number"
              min="1"
              step="1"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              required
            />
            <span className="mt-1.5 block text-[11px] font-normal normal-case tracking-normal text-slate-500">
              Enter a whole number greater than zero.
            </span>
          </label>

          <label>
            Notes <span className="font-normal normal-case text-slate-500">(optional)</span>
            <textarea
              className="input min-h-20"
              maxLength="500"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder={mode === 'IN' ? 'Supplier delivery, restock…' : 'Sale, damaged goods…'}
            />
          </label>

          <button
            className={`w-full ${mode === 'IN' ? 'button-primary' : 'button-danger'}`}
            disabled={submitting || loading || !selected || exceedsStock}
          >
            {submitting ? 'Saving…' : mode === 'IN' ? 'Add stock' : 'Deduct stock'}
          </button>
        </form>

        <div className="card overflow-hidden">
          <div className="border-b border-white/[0.07] px-6 py-4">
            <h3 className="font-bold text-white">Current stock</h3>
            <p className="text-xs text-slate-400">{products.length} products in your inventory</p>
          </div>
          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton h-12 w-full" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={Boxes}
              title="No products available"
              description="Add a product first before recording stock movements."
            />
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Current stock levels">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Current stock</th>
                    <th>Minimum level</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const status =
                      p.stock === 0
                        ? ['Out of stock', 'badge-red']
                        : p.stock <= p.minStockLevel
                          ? ['Low stock', 'badge-amber']
                          : ['In stock', 'badge-green'];
                    return (
                      <tr key={p._id}>
                        <td className="font-semibold text-white">{p.name}</td>
                        <td className="font-mono text-xs text-slate-400">{p.SKU}</td>
                        <td className="font-mono font-bold text-white">{p.stock}</td>
                        <td className="font-mono text-slate-400">{p.minStockLevel}</td>
                        <td>
                          <span className={status[1]}>{status[0]}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Categories() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', description: '' });
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.get('/categories').then((r) => setCategories(r.data.categories));

  useEffect(() => {
    load();
  }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing) await api.put(`/categories/${editing._id}`, form);
      else await api.post('/categories', form);
      setForm({ name: '', description: '' });
      setEditing(null);
      setError('');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save category');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this category? Products must be reassigned first.')) return;
    try {
      await api.delete(`/categories/${id}`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete category');
    }
  };

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Taxonomy"
        title="Categories"
        description="Organize your product catalog into structured groups."
      />

      {error && <p className="alert-error">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-[350px_1fr]">
        <form data-tour="category-form" onSubmit={save} className="card h-fit p-6">
          <h3 className="mb-5 text-base font-bold text-white">{editing ? 'Edit category' : 'New category'}</h3>
          <label>
            Category name
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              minLength="2"
            />
          </label>
          <label>
            Description
            <textarea
              className="input min-h-24"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <div className="flex gap-2">
            <button className="button-primary flex-1">{editing ? 'Update' : 'Create'} category</button>
            {editing && (
              <button
                type="button"
                className="button-secondary"
                onClick={() => {
                  setEditing(null);
                  setForm({ name: '', description: '' });
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="card overflow-hidden">
          {categories.length ? (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Categories list">
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Products</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c._id}>
                      <td>
                        <p className="font-semibold text-white">{c.name}</p>
                        <p className="text-xs text-slate-500">{c.description || 'No description'}</p>
                      </td>
                      <td>
                        <span className="badge-purple font-mono">{c.productCount}</span>
                      </td>
                      <td>
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            className="icon-button"
                            onClick={() => {
                              setEditing(c);
                              setForm({ name: c.name, description: c.description });
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="icon-button text-rose-400 hover:text-rose-300"
                            onClick={() => remove(c._id)}
                            aria-label={`Delete ${c.name}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={Tags}
              title="No categories yet"
              description="Create your first category on the left to group products."
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
      <Route path="/reports" element={<Protected><Reports /></Protected>} />
      <Route path="/products" element={<Protected><Products /></Protected>} />
      <Route path="/categories" element={<Protected><Categories /></Protected>} />
      <Route path="/suppliers" element={<Protected><Suppliers /></Protected>} />
      <Route path="/customers" element={<Protected><Customers /></Protected>} />
      <Route path="/purchase-orders" element={<Protected><PurchaseOrders /></Protected>} />
      <Route path="/sales-orders" element={<Protected><SalesOrders /></Protected>} />
      <Route path="/stock" element={<Protected><StockManagement /></Protected>} />
      <Route path="/transactions" element={<Protected><TransactionHistory /></Protected>} />
      <Route path="/alerts" element={<Protected><Alerts /></Protected>} />
      <Route path="/admin" element={<Protected><AdminDashboard /></Protected>} />
      <Route path="/admin/users" element={<Protected><AdminUsers /></Protected>} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
