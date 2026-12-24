import { Link, Navigate } from 'react-router-dom';
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  BarChart3,
  BellRing,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Layers,
  LineChart,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Zap
} from 'lucide-react';

const features = [
  {
    title: 'Unified Product Catalog',
    description: 'Organize SKUs, pricing, suppliers, and reorder thresholds inside a high-speed searchable workspace.',
    icon: PackageCheck,
    accent: 'from-violet-500/20 to-indigo-500/5 text-violet-300 border-violet-400/20'
  },
  {
    title: 'Proactive Stock Alerts',
    description: 'Detect low-stock and out-of-stock SKUs before fulfilment stalls, with one-click replenishment links.',
    icon: BellRing,
    accent: 'from-amber-500/20 to-orange-500/5 text-amber-300 border-amber-400/20'
  },
  {
    title: 'Purchase Order Receiving',
    description: 'Track supplier orders from draft to partial or full receipt with automatic stock-in ledger entries.',
    icon: ClipboardList,
    accent: 'from-cyan-500/20 to-sky-500/5 text-cyan-300 border-cyan-400/20'
  },
  {
    title: 'Sales Order Fulfilment',
    description: 'Confirm customer orders and deduct inventory atomically without overselling or manual spreadsheets.',
    icon: Boxes,
    accent: 'from-emerald-500/20 to-teal-500/5 text-emerald-300 border-emerald-400/20'
  },
  {
    title: 'Live Command Analytics',
    description: 'Monitor category distribution, stock health ratios, and movement velocity in real time.',
    icon: BarChart3,
    accent: 'from-fuchsia-500/20 to-violet-500/5 text-fuchsia-300 border-fuchsia-400/20'
  },
  {
    title: 'Audit-Ready CSV Exports',
    description: 'Filter operational reports by date range and export inventory, movement, sales, and purchase data.',
    icon: LineChart,
    accent: 'from-indigo-500/20 to-cyan-500/5 text-indigo-300 border-indigo-400/20'
  }
];

const steps = [
  {
    step: '01',
    title: 'Structure your catalog',
    description: 'Add categories, suppliers, customers, and SKUs with purchase prices, selling prices, and minimum stock levels.'
  },
  {
    step: '02',
    title: 'Capture every movement',
    description: 'Record Stock IN and Stock OUT adjustments or receive purchase orders and fulfil sales orders with full audit history.'
  },
  {
    step: '03',
    title: 'Act on live intelligence',
    description: 'Spot low-stock alerts immediately, analyze category valuation, and export decision-ready CSV reports.'
  }
];

const previewBars = [34, 52, 46, 68, 58, 82, 74, 92, 79, 88, 66, 96];

export default function Landing() {
  if (localStorage.getItem('smartstocksy_token')) return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#05070e] text-slate-100">
      {/* Ambient grid & glow */}
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_75%_60%_at_50%_0%,#000_65%,transparent_100%)]" />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#05070e]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link to="/" className="flex items-center gap-3 text-lg font-bold tracking-tight text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 text-white shadow-[0_0_24px_-4px_rgba(124,58,237,0.7)]">
              <Boxes size={19} />
            </span>
            <span>SmartStocksy</span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-400 md:flex">
            <a href="#features" className="transition hover:text-white">Features</a>
            <a href="#workflow" className="transition hover:text-white">How it works</a>
            <a href="#metrics" className="transition hover:text-white">Capabilities</a>
            <Link to="/login" className="transition hover:text-white">Sign in</Link>
            <Link to="/register" className="button-primary px-4 py-2 text-xs">
              Get started <ArrowRight size={14} />
            </Link>
          </nav>

          <div className="flex items-center gap-2 md:hidden">
            <Link to="/login" className="button-secondary px-3 py-2 text-xs">Sign in</Link>
            <Link to="/register" className="button-primary px-3 py-2 text-xs">Start</Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="relative mx-auto grid max-w-7xl gap-14 px-5 pb-24 pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-8 lg:pb-28 lg:pt-20">
          <div className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-violet-600/20 blur-[110px]" />
          <div className="pointer-events-none absolute right-0 top-20 h-72 w-72 rounded-full bg-cyan-500/15 blur-[110px]" />

          <div className="relative animate-fade-up">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-3.5 py-1.5 text-xs font-semibold text-violet-200 shadow-[0_0_24px_-6px_rgba(124,58,237,0.5)]">
              <Sparkles size={13} className="text-cyan-300" />
              Next-gen Inventory Command Center
            </div>

            <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-6xl">
              Precision control over{' '}
              <span className="bg-gradient-to-r from-violet-300 via-indigo-200 to-cyan-300 bg-clip-text text-transparent">
                every SKU &amp; order.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
              SmartStocksy unifies inventory tracking, stock movements, supplier purchase orders, customer sales fulfilment, and real-time analytics in one dark-first SaaS workspace.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Link to="/register" className="button-primary px-6 py-3">
                Launch workspace <ArrowRight size={16} />
              </Link>
              <a href="#features" className="button-secondary px-6 py-3">
                Explore platform
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-6 border-t border-white/[0.07] pt-6 text-xs font-medium text-slate-400">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-cyan-400" /> Atomic stock ledger
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-violet-400" /> Real-time low-stock alerts
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-400" /> Instant CSV reporting
              </span>
            </div>
          </div>

          {/* Animated Command Center Preview */}
          <div className="relative animate-float-slow">
            <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-violet-600/25 via-indigo-500/10 to-cyan-500/20 blur-2xl" />
            <div className="card relative overflow-hidden p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between border-b border-white/[0.07] pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-400">
                    Workspace preview
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-white">Operations Telemetry</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  Live sync
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  ['Active SKUs', '248', 'text-violet-300'],
                  ['Units On Hand', '12.4k', 'text-cyan-300'],
                  ['Alert Queue', '06', 'text-amber-300']
                ].map(([label, value, color]) => (
                  <div key={label} className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                    <p className="text-[11px] text-slate-400">{label}</p>
                    <p className={`mt-1.5 font-mono text-xl font-bold ${color}`}>{value}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-white/[0.07] bg-[#070b15]/80 p-4">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-semibold text-slate-200">
                    <Activity size={14} className="text-violet-400" /> Stock velocity
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">12-period trend</span>
                </div>
                <div className="flex h-28 items-end gap-2">
                  {previewBars.map((height, index) => (
                    <div
                      key={index}
                      className="flex-1 rounded-t-md bg-gradient-to-t from-violet-600/80 via-indigo-500/80 to-cyan-400/90 transition-all duration-300 hover:brightness-125"
                      style={{ height: `${height}%` }}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-emerald-400/15 bg-emerald-500/[0.06] px-3.5 py-2.5">
                  <span className="flex items-center gap-2 text-emerald-200">
                    <ArrowDownToLine size={14} /> Stock IN
                  </span>
                  <span className="font-mono font-bold text-emerald-300">+1,420</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-rose-400/15 bg-rose-500/[0.06] px-3.5 py-2.5">
                  <span className="flex items-center gap-2 text-rose-200">
                    <ArrowUpFromLine size={14} /> Stock OUT
                  </span>
                  <span className="font-mono font-bold text-rose-300">-890</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-t border-white/[0.06] py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">Platform modules</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Built for operational speed and zero guesswork.
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-400">
                Every workflow—from receiving supplier shipments to fulfilling customer orders—updates your stock ledger and analytics automatically.
              </p>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ title, description, icon: Icon, accent }) => (
                <div key={title} className="card card-hover group p-6">
                  <div className={`mb-5 inline-flex rounded-xl border bg-gradient-to-br p-3 transition duration-200 group-hover:scale-105 ${accent}`}>
                    <Icon size={21} />
                  </div>
                  <h3 className="text-lg font-bold text-white">{title}</h3>
                  <p className="mt-2.5 text-sm leading-6 text-slate-400">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="workflow" className="border-t border-white/[0.06] bg-[#070a14]/70 py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="mb-14 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-400">How it works</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Three steps from spreadsheets to command center.
              </h2>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {steps.map((item) => (
                <div key={item.step} className="card p-6">
                  <span className="inline-flex rounded-lg border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-1 font-mono text-xs font-bold text-cyan-300">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-white">{item.title}</h3>
                  <p className="mt-2.5 text-sm leading-6 text-slate-400">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Capabilities / Metrics */}
        <section id="metrics" className="border-t border-white/[0.06] py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 lg:grid-cols-2 lg:items-center lg:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">Architecture</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                One source of truth across procurement, stock, and sales.
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-400">
                Eliminate fragmented tools. SmartStocksy enforces user-isolated data ownership, transaction-safe stock updates, and instant visibility into every movement.
              </p>
              <div className="mt-8 space-y-3.5">
                {[
                  ['Protected JWT workspace with strict per-user data isolation', ShieldCheck],
                  ['Real-time stock validation preventing negative inventory', Zap],
                  ['Connected purchase orders, sales orders, and audit history', Layers]
                ].map(([label, Icon]) => (
                  <div key={label} className="flex items-center gap-3 text-sm font-medium text-slate-200">
                    <span className="rounded-lg border border-violet-400/20 bg-violet-500/10 p-1.5 text-violet-300">
                      <Icon size={16} />
                    </span>
                    {label}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="card p-6">
                <p className="font-mono text-3xl font-extrabold text-white">10+</p>
                <p className="mt-2 text-sm text-slate-400">Integrated operational modules</p>
              </div>
              <div className="card border-violet-400/20 bg-gradient-to-br from-violet-600/20 to-indigo-900/20 p-6">
                <p className="font-mono text-3xl font-extrabold text-violet-200">100%</p>
                <p className="mt-2 text-sm text-violet-200/80">Traceable stock ledger</p>
              </div>
              <div className="card col-span-2 p-6">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-400">Built for growing teams</p>
                <p className="mt-2 text-2xl font-bold text-white">Track. Replenish. Fulfil. Export.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="px-5 pb-24">
          <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-violet-400/25 bg-gradient-to-br from-violet-600/25 via-[#0f162b] to-cyan-600/20 p-10 text-center shadow-[0_24px_80px_-20px_rgba(124,58,237,0.45)] backdrop-blur-xl sm:p-14">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to upgrade your inventory operations?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
              Create your workspace in seconds and take full control of products, orders, and stock telemetry.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/register" className="button-primary px-6 py-3">
                Create free workspace <ArrowRight size={16} />
              </Link>
              <Link to="/login" className="button-secondary px-6 py-3">
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06] bg-[#04060c] px-5 py-8 text-sm text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 sm:flex-row sm:items-center lg:px-8">
          <div className="flex items-center gap-2.5 font-semibold text-white">
            <span className="rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 p-1.5 text-white">
              <Boxes size={15} />
            </span>
            SmartStocksy
          </div>
          <p className="text-xs text-slate-500">Intelligent inventory management for modern teams.</p>
          <div className="flex gap-6 text-xs font-medium">
            <Link to="/login" className="transition hover:text-white">Sign in</Link>
            <Link to="/register" className="transition hover:text-white">Get started</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
