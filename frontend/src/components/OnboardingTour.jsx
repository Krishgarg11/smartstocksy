import { useState } from 'react';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Boxes,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileBarChart,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Sparkles,
  Tags,
  UserRound
} from 'lucide-react';
import { Modal } from './ui.jsx';
import { getFirstName } from '../utils/greeting.js';

const TOUR_STEPS = [
  {
    eyebrow: 'Welcome to SmartStocksy',
    title: 'Your intelligent inventory command center',
    description:
      'SmartStocksy brings your catalog, stock movements, supplier replenishment, customer fulfilment, and analytics together in one unified workspace.',
    icon: Sparkles,
    accent: 'from-violet-500/25 to-cyan-500/10 text-cyan-300 border-violet-400/25',
    highlights: [
      { label: 'Overview', detail: 'Track live KPIs, stock health, and recent ledger activity on your Dashboard.' },
      { label: 'Inventory', detail: 'Manage Products, Categories, Stock IN/OUT adjustments, and Low-Stock Alerts.' },
      { label: 'Operations', detail: 'Coordinate Suppliers, Purchase Orders, Customers, and Sales Orders end to end.' }
    ]
  },
  {
    eyebrow: 'Step 1 · Analytics & Exports',
    title: 'Dashboard & Reports',
    description:
      'Monitor inventory health at a glance and export audit-ready spreadsheets whenever your team needs them.',
    icon: LayoutDashboard,
    accent: 'from-indigo-500/25 to-violet-500/10 text-indigo-300 border-indigo-400/25',
    highlights: [
      {
        label: 'Dashboard',
        detail: 'View animated KPIs, Category distribution, Stock Health donut, Top products, and Low-stock previews.',
        icon: LayoutDashboard
      },
      {
        label: 'Reports',
        detail: 'Filter valuation, sales, purchases, and movements by date range and export CSV files with one click.',
        icon: FileBarChart
      },
      {
        label: 'Quick Actions',
        detail: 'Use "Add product", "Update stock", and the top-bar Alert bell to act on inventory changes fast.'
      }
    ]
  },
  {
    eyebrow: 'Step 2 · Catalog & Stock Engine',
    title: 'Products, Categories & Stock Management',
    description:
      'Keep every SKU organized with clear reorder thresholds and an immutable audit trail of every unit moved.',
    icon: Package,
    accent: 'from-cyan-500/25 to-indigo-500/10 text-cyan-300 border-cyan-400/25',
    highlights: [
      {
        label: 'Products',
        detail: 'Create and edit SKUs, purchase/selling prices, minimum stock levels, and filter by stock status.',
        icon: Package
      },
      {
        label: 'Categories',
        detail: 'Group related products together to power category-level analytics and valuation breakdowns.',
        icon: Tags
      },
      {
        label: 'Stock Management',
        detail: 'Switch between Stock IN and Stock OUT to add or deduct units with notes and validation.',
        icon: ArrowDownToLine
      }
    ]
  },
  {
    eyebrow: 'Step 3 · Inbound Supply',
    title: 'Suppliers & Purchase Orders',
    description:
      'Coordinate vendor relationships and receive incoming shipments directly into your live inventory counts.',
    icon: ClipboardList,
    accent: 'from-emerald-500/25 to-cyan-500/10 text-emerald-300 border-emerald-400/25',
    highlights: [
      {
        label: 'Suppliers',
        detail: 'Store vendor contacts, company details, addresses, and procurement notes.',
        icon: Building2
      },
      {
        label: 'Purchase Orders',
        detail: 'Create orders, click "Mark ordered", and use "Receive stock" for partial or full deliveries.',
        icon: ClipboardList
      }
    ]
  },
  {
    eyebrow: 'Step 4 · Outbound Fulfilment',
    title: 'Customers & Sales Orders',
    description:
      'Manage customer accounts and fulfil orders safely with automatic stock checks that prevent overselling.',
    icon: ShoppingCart,
    accent: 'from-amber-500/25 to-violet-500/10 text-amber-300 border-amber-400/25',
    highlights: [
      {
        label: 'Customers',
        detail: 'Maintain your buyer directory with contact details, company info, and delivery addresses.',
        icon: UserRound
      },
      {
        label: 'Sales Orders',
        detail: 'Create orders, click "Confirm", and use "Fulfil stock" to deduct inventory and log transactions.',
        icon: ShoppingCart
      }
    ]
  }
];

export default function OnboardingTour({ open, onClose, onFinish, user }) {
  const [step, setStep] = useState(0);
  const current = TOUR_STEPS[step];
  const Icon = current.icon || Boxes;
  const isLast = step === TOUR_STEPS.length - 1;
  const progress = ((step + 1) / TOUR_STEPS.length) * 100;
  const firstName = getFirstName(user);
  const modalTitle = step === 0 && firstName ? `Welcome to SmartStocksy, ${firstName}!` : current.title;

  const handleSkip = () => {
    setStep(0);
    onClose();
  };

  const handleFinish = () => {
    setStep(0);
    onFinish();
  };

  return (
    <Modal
      open={open}
      onClose={handleSkip}
      subtitle={current.eyebrow}
      title={modalTitle}
      maxWidth="max-w-2xl"
    >
      {/* Step progress bar */}
      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono">
            Step {step + 1} of {TOUR_STEPS.length}
          </span>
          <span className="font-mono text-cyan-300">{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Hero callout */}
      <div className="mb-5 flex items-start gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
        <span className={`shrink-0 rounded-xl border bg-gradient-to-br p-3 ${current.accent}`}>
          <Icon size={22} />
        </span>
        <p className="text-sm leading-6 text-slate-300">{current.description}</p>
      </div>

      {/* Module highlights */}
      <div className="space-y-3">
        {current.highlights.map((item) => {
          const ItemIcon = item.icon || CheckCircle2;
          return (
            <div
              key={item.label}
              className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-[#070b14]/80 px-4 py-3"
            >
              <ItemIcon size={16} className="mt-0.5 shrink-0 text-cyan-400" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">{item.label}</p>
                <p className="mt-0.5 text-xs leading-5 text-slate-400">{item.detail}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Controls */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-5">
        <button
          type="button"
          onClick={handleSkip}
          className="text-xs font-semibold text-slate-400 transition hover:text-white"
        >
          Skip tour
        </button>

        <div className="flex items-center gap-2.5">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="button-secondary px-4 py-2 text-xs"
            >
              <ArrowLeft size={14} /> Back
            </button>
          )}
          {isLast ? (
            <button
              type="button"
              onClick={handleFinish}
              className="button-primary px-5 py-2 text-xs"
            >
              Finish tour <CheckCircle2 size={14} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(TOUR_STEPS.length - 1, s + 1))}
              className="button-primary px-5 py-2 text-xs"
            >
              Next <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
