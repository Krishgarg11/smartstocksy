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
  ShieldAlert,
  TrendingUp
} from 'lucide-react';
import api from './api.js';
import { CountUpNumber, EmptyState, PageHeader } from './components/ui.jsx';
import { formatTimeGreeting, formatWelcomeBack } from './utils/greeting.js';

const STATUS_META = {
  'In stock': {
    stroke: '#10b981',
    dot: 'bg-emerald-400 shadow-[0_0_10px_#10b981]',
    text: 'text-emerald-300'
  },
  'Low stock': {
    stroke: '#f59e0b',
    dot: 'bg-amber-400 shadow-[0_0_10px_#f59e0b]',
    text: 'text-amber-300'
  },
  'Out of stock': {
    stroke: '#f43f5e',
    dot: 'bg-rose-400 shadow-[0_0_10px_#f43f5e]',
    text: 'text-rose-300'
  }
};

function StockDonut({ statusData }) {
  const [animated, setAnimated] = useState(false);
  const total = statusData.reduce((sum, item) => sum + item.count, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimated(true));
    return () => cancelAnimationFrame(id);
  }, [total]);

  let offset = 0;
  const segments = statusData.map((item) => {
    const fraction = total > 0 ? item.count / total : 0;
    const dash = fraction * circumference;
    const meta = STATUS_META[item.status] || {
      stroke: '#8b5cf6',
      dot: 'bg-violet-400',
      text: 'text-violet-300'
    };
    const seg = { ...item, dash, offset, ...meta };
    offset += dash;
    return seg;
  });

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
        <svg className="h-44 w-44 -rotate-90" viewBox="0 0 128 128" aria-label="Stock status distribution">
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
              stroke={seg.stroke}
              strokeWidth="12"
              strokeLinecap={seg.dash > 6 ? 'round' : 'butt'}
              strokeDasharray={`${animated ? seg.dash : 0} ${circumference}`}
              strokeDashoffset={-seg.offset}
              style={{ transition: 'stroke-dasharray 850ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            />
          ))}
        </svg>
        <div className="absolute text-center">
          <p className="font-mono text-2xl font-bold text-white">
            <CountUpNumber value={total} />
          </p>
          <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            Total SKUs
          </p>
        </div>
      </div>

      <div className="w-full min-w-0 space-y-3">
        {statusData.map((item) => {
          const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
          const meta = STATUS_META[item.status] || {
            dot: 'bg-violet-400',
            text: 'text-violet-300'
          };
          return (
            <div
              key={item.status}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 transition hover:border-white/[0.12] hover:bg-white/[0.05]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`} />
                <span className="truncate text-sm font-medium text-slate-200">{item.status}</span>
              </div>
              <div className="flex shrink-0 items-baseline gap-2.5">
                <span className={`font-mono text-sm font-bold ${meta.text}`}>{item.count}</span>
                <span className="w-9 text-right font-mono text-xs text-slate-500">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Dashboard({ user }) {
  const [data, setData] = useState(null);
  const [topProducts, setTopProducts] = useState([]);
  const [alerts, setAlerts] = useState({ lowStock: [], outOfStock: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [justLoggedIn, setJustLoggedIn] = useState(() => {
    const flag = sessionStorage.getItem('smartstocksy_just_logged_in');
    if (flag) sessionStorage.removeItem('smartstocksy_just_logged_in');
    return Boolean(flag);
  });

  useEffect(() => {
    Promise.all([
      api.get('/dashboard'),
      api.get('/products', { params: { limit: 5, sortBy: 'stock', order: 'desc' } }),
      api.get('/alerts')
    ])
      .then(([dashRes, prodRes, alertRes]) => {
        setData(dashRes.data);
        setTopProducts(prodRes.data.products || []);
        setAlerts({
          lowStock: alertRes.data.lowStock || [],
          outOfStock: alertRes.data.outOfStock || []
        });
      })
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {[1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="card h-32 p-5">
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
  const totalCategoryUnits = categoryData.reduce((sum, item) => sum + item.units, 0);
  const maxMovementUnits = Math.max(...movementData.map((item) => item.units), 1);
  const maxTopStock = Math.max(...topProducts.map((item) => item.stock), 1);
  const recent = data.recentActivity || [];
  const attentionItems = [
    ...alerts.outOfStock.map((item) => ({ ...item, isOut: true })),
    ...alerts.lowStock.map((item) => ({ ...item, isOut: false }))
  ].slice(0, 5);
  const formatDate = (value) => (value ? new Date(value).toLocaleString() : '—');

  const kpis = [
    {
      label: 'Total products',
      value: summary.totalProducts,
      caption: 'Active catalog SKUs',
      icon: Package,
      iconStyle: 'from-violet-500/25 to-violet-500/5 text-violet-300 border-violet-400/25',
      cardGlow: 'hover:border-violet-400/35 hover:shadow-[0_16px_40px_-14px_rgba(124,58,237,0.4)]',
      topAura: 'from-violet-500/20'
    },
    {
      label: 'Categories',
      value: summary.totalCategories,
      caption: 'Catalog groups',
      icon: Layers,
      iconStyle: 'from-indigo-500/25 to-indigo-500/5 text-indigo-300 border-indigo-400/25',
      cardGlow: 'hover:border-indigo-400/35 hover:shadow-[0_16px_40px_-14px_rgba(99,102,241,0.4)]',
      topAura: 'from-indigo-500/20'
    },
    {
      label: 'Stock units',
      value: summary.totalUnits,
      caption: 'Total units on hand',
      icon: Boxes,
      iconStyle: 'from-cyan-500/25 to-cyan-500/5 text-cyan-300 border-cyan-400/25',
      cardGlow: 'hover:border-cyan-400/35 hover:shadow-[0_16px_40px_-14px_rgba(6,182,212,0.4)]',
      topAura: 'from-cyan-500/20'
    },
    {
      label: 'Low stock',
      value: summary.lowStockProducts,
      caption: 'Needs replenishment',
      icon: AlertTriangle,
      iconStyle: 'from-amber-500/25 to-amber-500/5 text-amber-300 border-amber-400/25',
      cardGlow: 'hover:border-amber-400/35 hover:shadow-[0_16px_40px_-14px_rgba(245,158,11,0.35)]',
      topAura: 'from-amber-500/20'
    },
    {
      label: 'Out of stock',
      value: summary.outOfStockProducts,
      caption: 'Currently empty',
      icon: ShieldAlert,
      iconStyle: 'from-rose-500/25 to-rose-500/5 text-rose-300 border-rose-400/25',
      cardGlow: 'hover:border-rose-400/35 hover:shadow-[0_16px_40px_-14px_rgba(244,63,94,0.38)]',
      topAura: 'from-rose-500/20'
    }
  ];

  return (
    <div className="page-enter space-y-6">
      {justLoggedIn && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-violet-400/25 bg-gradient-to-r from-violet-500/15 to-cyan-500/10 px-4 py-3 text-sm text-violet-100">
          <span className="font-semibold">{formatWelcomeBack(user)}</span>
          <button
            type="button"
            onClick={() => setJustLoggedIn(false)}
            className="text-xs font-semibold text-slate-400 transition hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}
      <PageHeader
        eyebrow="Command Center"
        title={formatTimeGreeting(user)}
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
      <div data-tour="kpi-grid" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {kpis.map(({ label, value, caption, icon: Icon, iconStyle, cardGlow, topAura }) => (
          <div
            key={label}
            className={`card relative flex flex-col justify-between overflow-hidden p-5 transition-all duration-200 hover:-translate-y-1 ${cardGlow}`}
          >
            <div className={`pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b ${topAura} to-transparent opacity-60`} />
            <div className="relative flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {label}
                </p>
                <p className="mt-2.5 font-mono text-3xl font-bold tracking-tight text-white">
                  <CountUpNumber value={value} />
                </p>
              </div>
              <span className={`shrink-0 rounded-xl border bg-gradient-to-br p-2.5 ${iconStyle}`}>
                <Icon size={18} />
              </span>
            </div>
            <p className="relative mt-3 text-xs text-slate-500">{caption}</p>
          </div>
        ))}
      </div>

      {summary.totalProducts === 0 ? (
        <div className="card">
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
          {/* Analytics Row 1: Category Distribution + Stock Health */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card flex flex-col justify-between p-6">
              <div>
                <div className="mb-6 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-white">Inventory by category</h3>
                    <p className="mt-0.5 text-xs text-slate-400">Units currently held in each catalog group</p>
                  </div>
                  <span className="badge-purple shrink-0">
                    {`${categoryData.length} ${categoryData.length === 1 ? 'group' : 'groups'}`}
                  </span>
                </div>

                {categoryData.length ? (
                  <div className="space-y-4">
                    {categoryData.map((item) => {
                      const share = totalCategoryUnits > 0 ? Math.round((item.units / totalCategoryUnits) * 100) : 0;
                      return (
                        <div
                          key={item.name}
                          className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5 transition hover:border-white/[0.12]"
                        >
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-white">{item.name}</span>
                            <span className="font-mono text-slate-400">
                              {item.units.toLocaleString()} units · {item.productCount}{' '}
                              {item.productCount === 1 ? 'SKU' : 'SKUs'} ·{' '}
                              <span className="text-cyan-300">{share}%</span>
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 transition-all duration-700"
                              style={{ width: `${Math.max((item.units / maxCategoryUnits) * 100, 4)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="py-10 text-center text-sm text-slate-500">No category data yet.</p>
                )}
              </div>

              {categoryData.length > 0 && (
                <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4 text-xs text-slate-400">
                  <span>Total categorized stock</span>
                  <Link to="/categories" className="font-semibold text-cyan-400 transition hover:text-cyan-300">
                    Manage categories →
                  </Link>
                </div>
              )}
            </div>

            <div className="card flex flex-col justify-between p-6">
              <div>
                <div className="mb-6 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-white">Stock health</h3>
                    <p className="mt-0.5 text-xs text-slate-400">SKU availability breakdown</p>
                  </div>
                  <Link to="/alerts" className="shrink-0 text-xs font-semibold text-cyan-400 transition hover:text-cyan-300">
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
          </div>

          {/* Analytics Row 2: Top Products + Low-Stock Preview */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-4">
                <div className="flex items-center gap-2.5">
                  <TrendingUp size={17} className="text-cyan-400" />
                  <div>
                    <h3 className="text-base font-bold text-white">Top products by stock</h3>
                    <p className="text-xs text-slate-400">Highest on-hand unit quantities</p>
                  </div>
                </div>
                <Link to="/products" className="text-xs font-semibold text-cyan-400 transition hover:text-cyan-300">
                  All products →
                </Link>
              </div>
              {topProducts.length ? (
                <div className="divide-y divide-white/[0.05] px-6 py-2">
                  {topProducts.map((product) => (
                    <div key={product._id} className="py-3.5">
                      <div className="mb-1.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">{product.name}</p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {product.SKU} · {product.category?.name || 'Uncategorized'}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-sm font-bold text-cyan-300">
                          {product.stock.toLocaleString()} units
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-700"
                          style={{ width: `${Math.max((product.stock / maxTopStock) * 100, 4)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="p-10 text-center text-sm text-slate-500">No products available.</p>
              )}
            </div>

            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-4">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle size={17} className="text-amber-400" />
                  <div>
                    <h3 className="text-base font-bold text-white">Low-stock preview</h3>
                    <p className="text-xs text-slate-400">SKUs at or below minimum threshold</p>
                  </div>
                </div>
                <Link to="/alerts" className="text-xs font-semibold text-cyan-400 transition hover:text-cyan-300">
                  View alerts →
                </Link>
              </div>
              {attentionItems.length ? (
                <div className="divide-y divide-white/[0.05]">
                  {attentionItems.map((product) => (
                    <div
                      key={product._id}
                      className="flex items-center justify-between gap-4 px-6 py-3.5 transition hover:bg-white/[0.03]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">{product.name}</p>
                        <p className="font-mono text-xs text-slate-500">
                          {product.SKU} · Min {product.minStockLevel}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className={product.isOut ? 'badge-red font-mono' : 'badge-amber font-mono'}>
                          {product.stock} left
                        </span>
                        <Link
                          to={`/stock?productId=${product._id}`}
                          className="button-secondary px-2.5 py-1.5 text-xs"
                        >
                          Restock
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-10 text-center">
                  <p className="text-sm font-semibold text-emerald-300">All SKUs healthy</p>
                  <p className="mt-1 text-xs text-slate-500">No products are currently low or out of stock.</p>
                </div>
              )}
            </div>
          </div>

          {/* Analytics Row 3: Stock Movement Flow + Recent Transactions */}
          <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
            <div className="card p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Stock movement flow</h3>
                  <p className="text-xs text-slate-400">Cumulative units moved by type</p>
                </div>
                <Activity size={17} className="text-violet-400" />
              </div>

              {movementData.length ? (
                <div className="space-y-4">
                  {movementData.map((item) => {
                    const isIn = item.type === 'IN';
                    return (
                      <div key={item.type} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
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
                  <h3 className="text-base font-bold text-white">Recent stock transactions</h3>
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
                            className={`shrink-0 rounded-xl border p-2 ${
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
                            <p className="truncate text-xs text-slate-500">{formatDate(transaction.createdAt)}</p>
                          </div>
                        </div>
                        <div className="shrink-0 whitespace-nowrap text-right">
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
