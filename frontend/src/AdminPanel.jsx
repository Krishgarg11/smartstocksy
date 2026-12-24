import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  UserCheck,
  UserMinus,
  Users
} from 'lucide-react';
import api from './api.js';
import { CountUpNumber, EmptyState, PageHeader, Pagination } from './components/ui.jsx';
import { formatAdminGreeting } from './utils/greeting.js';

function AdminGuard({ user, children }) {
  if (!user) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="card h-28 p-5"><div className="skeleton h-full w-full" /></div>
          ))}
        </div>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="card border-rose-500/30 bg-rose-500/10 p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-500/15 text-rose-300">
          <ShieldAlert size={22} />
        </div>
        <h2 className="text-xl font-bold text-white">Administrator access required</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-rose-200/80">
          This area is restricted to workspace administrators.
        </p>
        <Link to="/dashboard" className="button-secondary mt-5 inline-flex">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return children;
}

export function AdminDashboard({ user }) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    api
      .get('/admin/overview')
      .then((res) => setOverview(res.data.overview))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load admin overview'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user?.role === 'admin') load();
  }, [user?.role]);

  const cards = overview
    ? [
        {
          label: 'Total users',
          value: overview.totalUsers ?? overview.users ?? 0,
          caption: 'Registered accounts',
          icon: Users,
          iconStyle: 'from-violet-500/25 to-violet-500/5 text-violet-300 border-violet-400/25',
          cardGlow: 'hover:border-violet-400/35 hover:shadow-[0_16px_40px_-14px_rgba(124,58,237,0.4)]'
        },
        {
          label: 'Active users',
          value: overview.activeUsers ?? 0,
          caption: 'Seen in last 5 min',
          icon: UserCheck,
          iconStyle: 'from-emerald-500/25 to-emerald-500/5 text-emerald-300 border-emerald-400/25',
          cardGlow: 'hover:border-emerald-400/35 hover:shadow-[0_16px_40px_-14px_rgba(16,185,129,0.38)]'
        },
        {
          label: 'Offline users',
          value: overview.offlineUsers ?? 0,
          caption: 'Inactive or signed out',
          icon: UserMinus,
          iconStyle: 'from-slate-500/25 to-slate-500/5 text-slate-300 border-slate-400/25',
          cardGlow: 'hover:border-slate-400/35'
        },
        {
          label: 'Administrators',
          value: overview.admins ?? 0,
          caption: 'Admin role accounts',
          icon: Shield,
          iconStyle: 'from-cyan-500/25 to-cyan-500/5 text-cyan-300 border-cyan-400/25',
          cardGlow: 'hover:border-cyan-400/35 hover:shadow-[0_16px_40px_-14px_rgba(6,182,212,0.4)]'
        },
        {
          label: 'Normal users',
          value: overview.normalUsers ?? 0,
          caption: 'Standard workspace users',
          icon: Activity,
          iconStyle: 'from-indigo-500/25 to-indigo-500/5 text-indigo-300 border-indigo-400/25',
          cardGlow: 'hover:border-indigo-400/35 hover:shadow-[0_16px_40px_-14px_rgba(99,102,241,0.4)]'
        }
      ]
    : [];

  return (
    <AdminGuard user={user}>
      <div className="page-enter space-y-6">
        <PageHeader
          eyebrow="Admin Control Center"
          title={formatAdminGreeting(user)}
          description="Monitor registered accounts, real-time user activity, and role distribution."
          actions={
            <>
              <button type="button" className="button-secondary" onClick={load} disabled={loading}>
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
              </button>
              <Link to="/admin/users" className="button-primary">
                <Users size={16} /> Manage users
              </Link>
            </>
          }
        />

        {error && <p className="alert-error">{error}</p>}

        {loading && !overview ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="card h-32 p-5"><div className="skeleton h-full w-full" /></div>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {cards.map(({ label, value, caption, icon: Icon, iconStyle, cardGlow }) => (
              <div
                key={label}
                className={`card flex flex-col justify-between p-5 transition-all duration-200 hover:-translate-y-1 ${cardGlow}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                      {label}
                    </p>
                    <p className="mt-2.5 font-mono text-3xl font-bold text-white">
                      <CountUpNumber value={value} />
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-xl border bg-gradient-to-br p-2.5 ${iconStyle}`}>
                    <Icon size={18} />
                  </span>
                </div>
                <p className="mt-3 text-xs text-slate-500">{caption}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminGuard>
  );
}

export function AdminUsers({ user }) {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({ q: '', role: '', status: '', page: 1, limit: 10 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    api
      .get('/admin/users', { params: filters })
      .then((res) => {
        setUsers(res.data.users || []);
        setPagination(res.data.pagination || {});
      })
      .catch((err) => setError(err.response?.data?.message || 'Unable to load users'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user?.role === 'admin') load();
  }, [user?.role, filters.q, filters.role, filters.status, filters.page]);

  const formatDate = (value) => (value ? new Date(value).toLocaleString() : 'Never');

  return (
    <AdminGuard user={user}>
      <div className="page-enter">
        <PageHeader
          eyebrow="Admin Directory"
          title="User management"
          description="Search accounts, inspect roles, and monitor real-time online/offline status."
          actions={
            <Link to="/admin" className="button-secondary">
              Back to Admin Overview
            </Link>
          }
        />

        <div className="card mb-5 grid gap-3 p-4 md:grid-cols-[1fr_170px_170px]">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 text-slate-500" size={17} />
            <input
              className="input mt-0 pl-10"
              placeholder="Search by name or email"
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value, page: 1 })}
            />
          </div>
          <select
            className="input mt-0"
            aria-label="Filter by role"
            value={filters.role}
            onChange={(e) => setFilters({ ...filters, role: e.target.value, page: 1 })}
          >
            <option value="">All roles</option>
            <option value="admin">Admin</option>
            <option value="user">User</option>
          </select>
          <select
            className="input mt-0"
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
          >
            <option value="">All statuses</option>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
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
          ) : users.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No users match these filters"
              description="Try adjusting your search query, role, or status filter."
            />
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Registered users">
              <table>
                <thead>
                  <tr>
                    <th>Full name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Last seen</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((item) => (
                    <tr key={item.id}>
                      <td className="font-semibold text-white">{item.name}</td>
                      <td className="font-mono text-xs text-slate-300">{item.email}</td>
                      <td>
                        <span className={item.role === 'admin' ? 'badge-purple' : 'badge-blue'}>
                          {item.role === 'admin' ? 'Admin' : 'User'}
                        </span>
                      </td>
                      <td>
                        <span className={item.isOnline ? 'badge-green' : 'badge-red'}>
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              item.isOnline ? 'bg-emerald-400' : 'bg-rose-400'
                            }`}
                          />
                          {item.isOnline ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-400">
                        {formatDate(item.lastSeenAt)}
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-400">
                        {new Date(item.createdAt).toLocaleDateString()}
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
            label="users"
            onPageChange={(nextPage) => setFilters({ ...filters, page: nextPage })}
          />
        </div>
      </div>
    </AdminGuard>
  );
}
