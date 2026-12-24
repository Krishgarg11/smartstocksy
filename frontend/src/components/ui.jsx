import { Component, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, RefreshCw, X } from 'lucide-react';
import { formatCurrency } from '../utils/currency.js';

export function useCountUp(target, duration = 700) {
  const numeric = Number(target) || 0;
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(numeric * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [numeric, duration]);

  return value;
}

export function CountUpNumber({ value, decimals = 0, prefix = '', suffix = '', currency = false }) {
  const animated = useCountUp(value);
  if (currency) {
    return <>{formatCurrency(animated)}</>;
  }
  const formatted = decimals > 0
    ? animated.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : Math.round(animated).toLocaleString('en-IN');
  return <>{prefix}{formatted}{suffix}</>;
}

export function Modal({ open, onClose, title, subtitle, maxWidth = 'max-w-2xl', children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={ref}
      closedby="any"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onPointerDown={(e) => {
        const rect = ref.current?.getBoundingClientRect();
        if (!rect) return;
        const outside = e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
        if (outside) onClose();
      }}
      className={`saas-dialog ${maxWidth}`}
      aria-labelledby="modal-title"
    >
      <div className="mb-6 flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          {subtitle && <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-400">{subtitle}</p>}
          <h2 id="modal-title" className="mt-0.5 text-xl font-bold tracking-tight text-white">{title}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && (
          <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-400">
            {eyebrow}
          </p>
        )}
        <h2 className="text-3xl font-bold tracking-tight text-white">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 rounded-2xl border border-violet-400/20 bg-violet-500/10 p-3.5 text-violet-300 shadow-[0_0_24px_-6px_rgba(124,58,237,0.4)]">
          <Icon size={24} />
        </div>
      )}
      <h3 className="text-base font-semibold text-white">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-slate-400">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#05070e] p-6 text-slate-100">
          <div className="card max-w-md border-rose-500/30 p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-500/15 text-rose-300">
              <AlertTriangle size={22} />
            </div>
            <h1 className="text-xl font-bold text-white">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-400">
              An unexpected interface error occurred. Reload the page to restore your workspace.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="button-primary mt-6"
            >
              <RefreshCw size={15} /> Reload workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function TableSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-3 p-6" aria-busy="true" aria-label="Loading table data">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton h-12 w-full" />
      ))}
    </div>
  );
}

export function Pagination({ page = 1, pages = 1, total = 0, label = 'items', onPageChange }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] px-4 py-3 text-xs text-slate-400">
      <span className="font-mono">
        {total.toLocaleString()} {label}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="icon-button border border-white/10 bg-white/[0.03] disabled:opacity-35"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={15} />
        </button>
        <span className="px-2 font-mono text-slate-300">
          {page} / {pages || 1}
        </span>
        <button
          type="button"
          className="icon-button border border-white/10 bg-white/[0.03] disabled:opacity-35"
          disabled={page >= (pages || 1)}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
