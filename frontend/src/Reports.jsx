import { useEffect, useState } from 'react';
import { Download, FileBarChart, Package, ShoppingCart, TrendingUp } from 'lucide-react';
import api from './api.js';
import { CountUpNumber, EmptyState, PageHeader } from './components/ui.jsx';
import { formatCurrency } from './utils/currency.js';

function downloadCsv(name, rows) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const csv = [
    keys.join(','),
    ...rows.map((row) => keys.map((key) => `"${String(row[key] ?? '').replaceAll('"', '""')}"`).join(','))
  ].join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  link.download = `smartstocksy-${name}.csv`;
  link.click();
}

export default function Reports() {
  const [data, setData] = useState(null);
  const [filters, setFilters] = useState({ from: '', to: '', type: 'all' });
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/reports', { params: filters })
      .then((response) => setData(response.data))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load reports'));
  }, [filters.from, filters.to, filters.type]);

  if (error) {
    return (
      <div className="alert-error">
        <p className="font-semibold">Unable to load reports</p>
        <p className="mt-1 text-xs opacity-90">{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-10 w-56" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card h-28 p-5"><div className="skeleton h-full w-full" /></div>
          ))}
        </div>
        <div className="card h-72 p-5"><div className="skeleton h-full w-full" /></div>
      </div>
    );
  }

  const d = data;
  const maxCatUnits = Math.max(...(d.categoryBreakdown || []).map((c) => c.units), 1);
  const maxMoveUnits = Math.max(...(d.movements || []).map((m) => m.units), 1);

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Business Intelligence"
        title="Reports & exports"
        description="Filter inventory valuation, order totals, and stock movements by period."
        actions={
          <div data-tour="reports-filters" className="flex flex-wrap items-center gap-2.5">
            <input
              className="input mt-0 w-auto"
              type="date"
              aria-label="From date"
              value={filters.from}
              onChange={(e) => setFilters({ ...filters, from: e.target.value })}
            />
            <input
              className="input mt-0 w-auto"
              type="date"
              aria-label="To date"
              value={filters.to}
              onChange={(e) => setFilters({ ...filters, to: e.target.value })}
            />
            <select
              className="input mt-0 w-auto"
              aria-label="Report type"
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            >
              <option value="all">All reports</option>
              <option value="inventory">Inventory</option>
              <option value="sales">Sales</option>
              <option value="purchases">Purchases</option>
              <option value="stock">Stock movement</option>
            </select>
          </div>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card card-hover p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Inventory value</p>
          <p className="mt-2 font-mono text-2xl font-bold text-cyan-300">
            <CountUpNumber value={d.inventory.valuation || 0} currency />
          </p>
        </div>
        <div className="card card-hover p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Sales fulfilled</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-300">
            <CountUpNumber value={d.sales.fulfilledAmount || 0} currency />
          </p>
        </div>
        <div className="card card-hover p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Purchases received</p>
          <p className="mt-2 font-mono text-2xl font-bold text-violet-300">
            <CountUpNumber value={d.purchases.receivedAmount || 0} currency />
          </p>
        </div>
        <div className="card card-hover p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Low / out of stock</p>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-300">
            {d.inventory.lowStock} <span className="text-slate-500">/</span>{' '}
            <span className="text-rose-300">{d.inventory.outOfStock}</span>
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <Package size={17} className="text-violet-400" />
              <h3 className="font-bold text-white">Product inventory</h3>
            </div>
            <button
              type="button"
              className="button-secondary px-3 py-1.5 text-xs"
              onClick={() => downloadCsv('inventory', d.productBreakdown)}
              disabled={!d.productBreakdown.length}
            >
              <Download size={14} /> CSV
            </button>
          </div>
          {d.productBreakdown.length ? (
            <div className="table-wrapper max-h-96" tabIndex={0} role="region" aria-label="Product inventory valuation">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Stock</th>
                    <th>Value</th>
                  </tr>
                </thead>
                <tbody>
                  {d.productBreakdown.map((p) => (
                    <tr key={p._id}>
                      <td className="font-semibold text-white">{p.name}</td>
                      <td className="font-mono text-xs text-slate-400">{p.SKU}</td>
                      <td className="font-mono">{p.stock}</td>
                      <td className="font-mono text-cyan-300">{formatCurrency(p.valuation)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={Package} title="No products" description="Add products to see valuation breakdown." />
          )}
        </div>

        <div className="card p-6">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <TrendingUp size={17} className="text-cyan-400" />
              <h3 className="font-bold text-white">Movement summary</h3>
            </div>
            <button
              type="button"
              className="button-secondary px-3 py-1.5 text-xs"
              onClick={() => downloadCsv('stock-movements', d.movements)}
              disabled={!d.movements.length}
            >
              <Download size={14} /> CSV
            </button>
          </div>

          {d.movements.length ? (
            <div className="space-y-4">
              {d.movements.map((m) => {
                const isIn = m.type === 'IN';
                return (
                  <div key={m.type} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className={isIn ? 'font-bold text-emerald-300' : 'font-bold text-rose-300'}>
                        Stock {m.type}
                      </span>
                      <span className="font-mono text-xs text-slate-300">
                        {m.units} units · {m.transactions} txns
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className={`h-full rounded-full ${isIn ? 'bg-emerald-400' : 'bg-rose-400'}`}
                        style={{ width: `${Math.max((m.units / maxMoveUnits) * 100, 4)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">No stock movement in this period.</p>
          )}

          <div className="mt-6 space-y-2.5 border-t border-white/[0.07] pt-4 text-sm">
            <p className="flex justify-between text-slate-400">
              <span>Sales units fulfilled</span>
              <b className="font-mono text-white">{d.sales.fulfilledUnits}</b>
            </p>
            <p className="flex justify-between text-slate-400">
              <span>Purchase units received</span>
              <b className="font-mono text-white">{d.purchases.receivedUnits}</b>
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <div className="mb-5 flex items-center gap-2.5">
            <FileBarChart size={17} className="text-violet-400" />
            <h3 className="font-bold text-white">Category breakdown</h3>
          </div>
          {d.categoryBreakdown.length ? (
            <div className="space-y-4">
              {d.categoryBreakdown.map((c) => (
                <div key={c.name}>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="font-semibold text-slate-200">{c.name}</span>
                    <span className="font-mono text-slate-400">
                      {c.units} units · {c.products} products
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
                      style={{ width: `${Math.max((c.units / maxCatUnits) * 100, 4)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No category data available.</p>
          )}
        </div>

        <div className="card p-6">
          <div className="mb-5 flex items-center gap-2.5">
            <ShoppingCart size={17} className="text-cyan-400" />
            <h3 className="font-bold text-white">Order totals</h3>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
              <span className="text-slate-400">Sales orders</span>
              <b className="font-mono text-white">{d.sales.orderCount}</b>
            </div>
            <div className="flex justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
              <span className="text-slate-400">Purchase orders</span>
              <b className="font-mono text-white">{d.purchases.orderCount}</b>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              className="button-secondary px-3.5 py-2 text-xs"
              onClick={() => downloadCsv('sales', [d.sales])}
            >
              <Download size={14} /> Sales CSV
            </button>
            <button
              type="button"
              className="button-secondary px-3.5 py-2 text-xs"
              onClick={() => downloadCsv('purchases', [d.purchases])}
            >
              <Download size={14} /> Purchases CSV
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
