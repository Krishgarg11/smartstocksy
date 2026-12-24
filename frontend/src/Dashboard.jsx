import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  Layers,
  Package,
  Plus,
  ShieldAlert
} from 'lucide-react';
import api from './api.js';
import { CountUpNumber, EmptyState, PageHeader } from './components/ui.jsx';

function StockDonut({ statusData }) {
  const total = statusData.reduce((sum, item) => sum + item.count, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  const colorMap = {
    'In stock': '#10b981',
    'Low stock': '#f59e0b',
    'Out of stock': '#f43f5e'
  };

  let offset = 0;
  const segments = statusData.map((item) => {
    const fraction = total > 0 ? item.count / total : 0;
    const dash = fraction * circumference;
    const seg = { ...item, dash, offset, color: colorMap[item.status] || '#8b5cf6' };
    offset += dash;
    return seg;
  });

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
        <svg className="h-40 w-40 -rotate-90" viewBox="0 0 128 128" aria-label="Stock status distribution">
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="12"
          />
          {segments.map((seg) => (
            <circle
              key={seg.status}
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={`${seg.dash} ${circumference}`}
              strokeDashoffset={-seg.offset}
              className="transition-all duration-700 ease-out"
            />
          ))}
        </svg>
        <div className="absolute text-center">
          <p className="font-mono text-2xl font-bold text-white">{total}</p>
          <p className="text-[11px] uppercase tracking-wider text-slate-400">SKUs</p>
        </div>
      </div>

      <div className="w-full space-y-2.5">
        {statusData.map((item) => {
          const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
          const dotColor =
            item.status === 'In stock'
              ? 'bg-emerald-400 shadow-[0_0_10px_#10b981]'
              : item.status === 'Low stock'
                ? 'bg-amber-400 shadow-[0_0_10px_#f59e0b]'
                : 'bg-rose-400 shadow-[0_0_10px_#f43f5e]';
          return (
            <div
              key={item.status}
              className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2.5">
                <span className={`h-2.5 w-2.5 rounded-full ${dotColor}`} />
                <span className="text-sm font-medium text-slate-200">{item.status}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-sm font-bold text-white">{item.count}</span>
                <span className="font-mono text-xs text-slate-500">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard')
      .then((response) => setData(response.data))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <div className="skeleton mb-2 h-4 w-36" />
          <div className="skeleton h-9 w-64" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="card h-28 p-5">
              <div className="skeleton h-full w-full" />
            </div>
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card h-80 p-5"><div className="skeleton h-full w-full" /></div>
          <div className="card h-80 p-5"><div className="skeleton h-full w-full" /></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card border-rose-500/30 bg-rose-500/10 p-6 text-rose-200">
        <h2 className="text-xl font-bold">Dashboard unavailable</h2>
        <p className="mt-1 text-sm text-rose-300">{error}</p>
      </div>
    );
  }

  const summary = data.summary;
  const categoryData = data.analytics.categoryDistribution;
  const statusData = data.analytics.stockStatusDistribution;
  const movementData = data.analytics.movementSummary;
  const maxCategoryUnits = Math.max(...categoryData.map((item) => item.units), 1);
  const maxMovementUnits = Math.max(...movementData.map((item) => item.units), 1);
  const recent = data.recentActivity || [];
  const formatDate = (value) => (value ? new Date(value).toLocaleString() : '—');

  const kpis = [
    {
      label: 'Total products',
      value: summary.totalProducts,
      caption: 'Active catalog SKUs',
      icon: Package,
      glow: 'from-violet-500/20 to-transparent text-violet-300 border-violet-400/20'
    },
    {
      label: 'Categories',
      value: summary.totalCategories,
      caption: 'Catalog groups',
      icon: Layers,
      glow: 'from-indigo-500/20 to-transparent text-indigo-300 border-indigo-400/20'
    },
    {
      label: 'Stock units',
      value: summary.totalUnits,
      caption: 'Total units on hand',
      icon: Boxes,
      glow: 'from-cyan-500/20 to-transparent text-cyan-300 border-cyan-400/20'
    },
    {
      label: 'Low stock',
      value: summary.lowStockProducts,
      caption: 'Needs replenishment',
      icon: AlertTriangle,
      glow: 'from-amber-500/20 to-transparent text-amber-300 border-amber-400/20'
    },
    {
      label: 'Out of stock',
      value: summary.outOfStockProducts,
      caption: 'Currently empty',
      icon: ShieldAlert,
      glow: 'from-rose-500/20 to-transparent text-rose-300 border-rose-400/20'
    }
  ];

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Command Center"
        title="Inventory overview"
        description="Real-time stock telemetry, category distribution, and ledger activity."
        actions={
          <>
            <Link to="/products" className="button-secondary">
              <Plus size={16} /> Add product
            </Link>
            <Link to="/stock" className="button-primary">
              <ArrowDownToLine size={16} /> Update stock
            </Link>
          </>
        }
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.map(({ label, value, caption, icon: Icon, glow }) => (
          <div key={label} className="card card-hover relative overflow-hidden p-5">
            <div className={`pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b opacity-50 ${glow}`} />
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
                <p className="mt-2.5 font-mono text-3xl font-bold tracking-tight text-white">
                  <CountUpNumber value={value} />
                </p>
              </div>
              <span className={`rounded-xl border bg-gradient-to-br p-2.5 ${glow}`}>
                <Icon size={18} />
              </span>
            </div>
            <p className="relative mt-2 text-xs text-slate-500">{caption}</p>
          </div>
        ))}
      </div>

      {summary.totalProducts === 0 ? (
        <div className="card mt-6">
          <EmptyState
            icon={Boxes}
            title="Your inventory command center is ready"
            description="Add your first product to unlock category distribution, stock health charts, and movement analytics."
            action={
              <Link to="/products" className="button-primary">
                <Plus size={16} /> Add your first product
              </Link>
            }
          />
        </div>
      ) : (
        <>
          {/* Analytics Row 1 */}
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="card p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Inventory by category</h3>
                  <p className="text-xs text-slate-400">Units currently held in each catalog group</p>
                </div>
                <span className="badge-purple">{categoryData.length} groups</span>
              </div>
              {categoryData.length ? (
                <div className="space-y-4">
                  {categoryData.map((item) => (
                    <div key={item.name}>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-200">{item.name}</span>
                        <span className="font-mono text-slate-400">
                          {item.units.toLocaleString()} units · {item.productCount} SKUs
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 transition-all duration-700"
                          style={{ width: `${Math.max((item.units / maxCategoryUnits) * 100, 4)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-10 text-center text-sm text-slate-500">No category data yet.</p>
              )}
            </div>

            <div className="card p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Stock health</h3>
                  <p className="text-xs text-slate-400">SKU availability breakdown</p>
                </div>
                <Link to="/alerts" className="text-xs font-semibold text-cyan-400 transition hover:text-cyan-300">
                  Inspect alerts →
                </Link>
              </div>
              {statusData.length ? (
                <StockDonut statusData={statusData} />
              ) : (
                <p className="py-10 text-center text-sm text-slate-500">No stock statuses yet.</p>
              )}
            </div>
          </div>

          {/* Analytics Row 2 */}
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
            <div className="card p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Stock movement flow</h3>
                  <p className="text-xs text-slate-400">Cumulative units moved by type</p>
                </div>
                <Activity size={17} className="text-violet-400" />
              </div>

              {movementData.length ? (
                <div className="space-y-6">
                  {movementData.map((item) => {
                    const isIn = item.type === 'IN';
                    return (
                      <div key={item.type} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                        <div className="mb-2.5 flex items-center justify-between text-sm">
                          <span className={`flex items-center gap-2 font-bold ${isIn ? 'text-emerald-300' : 'text-rose-300'}`}>
                            {isIn ? <ArrowDownToLine size={15} /> : <ArrowUpFromLine size={15} />}
                            Stock {item.type}
                          </span>
                          <span className="font-mono text-xs text-slate-400">
                            {item.units.toLocaleString()} units · {item.transactionCount} txns
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${
                              isIn
                                ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                                : 'bg-gradient-to-r from-rose-500 to-amber-400'
                            }`}
                            style={{ width: `${Math.max((item.units / maxMovementUnits) * 100, 4)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="py-10 text-center text-sm text-slate-500">No stock movement recorded yet.</p>
              )}
            </div>

            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-4">
                <div>
                  <h3 className="text-base font-bold text-white">Recent ledger activity</h3>
                  <p className="text-xs text-slate-400">Latest inventory movements</p>
                </div>
                <Link to="/transactions" className="text-xs font-semibold text-cyan-400 transition hover:text-cyan-300">
                  View all →
                </Link>
              </div>
              {recent.length ? (
                <div className="divide-y divide-white/[0.05]">
                  {recent.slice(0, 5).map((transaction) => {
                    const isIn = transaction.type === 'IN';
                    return (
                      <div
                        key={transaction._id}
                        className="flex items-center justify-between gap-4 px-6 py-3.5 transition hover:bg-white/[0.03]"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span
                            className={`rounded-xl border p-2 ${
                              isIn
                                ? 'border-emerald-400/20 bg-emerald-500/10 text-emerald-300'
                                : 'border-rose-400/20 bg-rose-500/10 text-rose-300'
                            }`}
                          >
                            {isIn ? <ArrowDownToLine size={16} /> : <ArrowUpFromLine size={16} />}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">
                              {transaction.product?.name || 'Deleted product'}
                            </p>
                            <p className="text-xs text-slate-500">{formatDate(transaction.createdAt)}</p>
                          </div>
                        </div>
                        <div className="whitespace-nowrap text-right">
                          <p className={`font-mono text-sm font-bold ${isIn ? 'text-emerald-300' : 'text-rose-300'}`}>
                            {isIn ? '+' : '-'}{transaction.quantity}
                          </p>
                          <p className="text-[11px] text-slate-500">units</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="p-10 text-center text-sm text-slate-500">No stock activity yet.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
