import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MousePointerClick,
  Sparkles,
  X
} from 'lucide-react';
import { getFirstName } from '../utils/greeting.js';
import { TOUR_STEPS } from '../utils/tourSteps.js';

function isElementVisible(el) {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

export default function OnboardingTour({ open, onClose, onFinish, user }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ top: 80, left: 24, placement: 'bottom' });
  const tooltipRef = useRef(null);
  const navigatingToRef = useRef(null);

  const current = TOUR_STEPS[step] || TOUR_STEPS[0];
  const isLast = step === TOUR_STEPS.length - 1;
  const progress = ((step + 1) / TOUR_STEPS.length) * 100;
  const firstName = getFirstName(user);

  const measureTarget = useCallback(() => {
    if (!open) return false;
    const primary = document.querySelector(current.target);
    const fallback = document.querySelector(current.fallbackTarget);
    const el = isElementVisible(primary) ? primary : isElementVisible(fallback) ? fallback : null;
    if (!el) {
      setRect(null);
      return false;
    }

    const r = el.getBoundingClientRect();
    const pad = 8;
    setRect({
      top: Math.max(8, r.top - pad),
      left: Math.max(8, r.left - pad),
      width: Math.min(window.innerWidth - 16, r.width + pad * 2),
      height: r.height + pad * 2,
      rawTop: r.top,
      rawBottom: r.bottom,
      rawLeft: r.left,
      rawRight: r.right
    });
    return el;
  }, [open, current.target, current.fallbackTarget]);

  // Reset to step 0 when opened
  useEffect(() => {
    if (open) {
      setStep(0);
      if (location.pathname !== TOUR_STEPS[0].route) {
        navigatingToRef.current = TOUR_STEPS[0].route;
        navigate(TOUR_STEPS[0].route);
      }
    }
  }, [open]);

  // Sync step if user clicks a sidebar link manually during the tour
  useEffect(() => {
    if (!open) return;
    if (navigatingToRef.current === location.pathname) {
      navigatingToRef.current = null;
      return;
    }
    const matchedIndex = TOUR_STEPS.findIndex((item) => item.route === location.pathname);
    if (matchedIndex !== -1 && matchedIndex !== step) {
      setStep(matchedIndex);
    }
  }, [open, location.pathname]);

  // Ensure route matches current step, scroll target into view, and measure
  useEffect(() => {
    if (!open) return;
    if (location.pathname !== current.route) {
      navigatingToRef.current = current.route;
      navigate(current.route);
    }

    let attempts = 0;
    let timer;
    const locateAndScroll = () => {
      const el = measureTarget();
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        setTimeout(measureTarget, 280);
      } else if (attempts < 12) {
        attempts += 1;
        timer = setTimeout(locateAndScroll, 80);
      }
    };

    timer = setTimeout(locateAndScroll, 60);
    return () => clearTimeout(timer);
  }, [open, step, current.route, location.pathname, measureTarget, navigate]);

  // Track scroll, resize, and target element size changes while tour is open
  useEffect(() => {
    if (!open) return;
    const update = () => measureTarget();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);

    let observer;
    const primary = document.querySelector(current.target);
    const fallback = document.querySelector(current.fallbackTarget);
    const el = isElementVisible(primary) ? primary : isElementVisible(fallback) ? fallback : null;
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(update);
      observer.observe(el);
    }

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      observer?.disconnect();
    };
  }, [open, measureTarget, current.target, current.fallbackTarget, step]);

  // Keyboard navigation: Escape to close, ArrowRight/ArrowLeft to step
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight' && step < TOUR_STEPS.length - 1) {
        goToStep(step + 1);
      } else if (e.key === 'ArrowLeft' && step > 0) {
        goToStep(step - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, step]);

  // Compute responsive tooltip position
  useLayoutEffect(() => {
    if (!open) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardEl = tooltipRef.current;
    const cardW = Math.min(380, vw - 24);
    const cardH = cardEl?.offsetHeight || 260;

    if (!rect) {
      setTooltipPos({
        top: Math.max(16, (vh - cardH) / 2),
        left: Math.max(12, (vw - cardW) / 2),
        placement: 'center'
      });
      return;
    }

    const spaceBelow = vh - (rect.top + rect.height);
    const spaceAbove = rect.top;
    let top;
    let placement = 'bottom';

    if (spaceBelow >= cardH + 20) {
      top = rect.top + rect.height + 16;
      placement = 'bottom';
    } else if (spaceAbove >= cardH + 20) {
      top = rect.top - cardH - 16;
      placement = 'top';
    } else {
      top = Math.max(16, vh - cardH - 16);
      placement = 'bottom';
    }

    const preferredLeft = rect.left;
    const left = Math.max(12, Math.min(preferredLeft, vw - cardW - 12));
    setTooltipPos({ top, left, placement });
  }, [open, rect, step]);

  if (!open) return null;

  const goToStep = (nextIndex) => {
    const targetStep = TOUR_STEPS[nextIndex];
    if (!targetStep) return;
    setStep(nextIndex);
    if (location.pathname !== targetStep.route) {
      navigatingToRef.current = targetStep.route;
      navigate(targetStep.route);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-50" role="dialog" aria-modal="false" aria-label="Product walkthrough">
      {/* Fallback full dim when target is not yet measured */}
      {!rect && <div className="fixed inset-0 bg-[#03050b]/75 backdrop-blur-[2px] transition-opacity duration-300" />}

      {/* Spotlight cutout & animated pointer */}
      {rect && (
        <div
          className="pointer-events-none fixed rounded-2xl border-2 border-cyan-400/90 transition-all duration-300 ease-out"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: '0 0 0 9999px rgba(3, 5, 11, 0.78), 0 0 32px rgba(34, 211, 238, 0.45)'
          }}
        >
          {/* Animated cursor/pointer indicator */}
          <div className="absolute -bottom-3 -right-3 flex items-center justify-center">
            <span className="absolute h-8 w-8 animate-ping rounded-full bg-cyan-400/40" />
            <span className="relative flex h-8 w-8 animate-bounce items-center justify-center rounded-full border border-cyan-300/60 bg-gradient-to-br from-violet-600 to-cyan-500 text-white shadow-[0_0_18px_rgba(34,211,238,0.8)]">
              <MousePointerClick size={15} />
            </span>
          </div>
        </div>
      )}

      {/* Floating Tooltip Card */}
      <div
        ref={tooltipRef}
        aria-live="polite"
        className="pointer-events-auto fixed z-[51] w-[calc(100vw-24px)] max-w-[380px] rounded-2xl border border-violet-400/30 bg-[#0b101e]/95 p-5 shadow-[0_24px_70px_-12px_rgba(0,0,0,0.9),0_0_36px_-10px_rgba(124,58,237,0.45)] backdrop-blur-xl transition-all duration-300"
        style={{ top: tooltipPos.top, left: tooltipPos.left }}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-violet-200">
            <Sparkles size={11} className="text-cyan-300" />
            Step {step + 1} of {TOUR_STEPS.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tour"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X size={15} />
          </button>
        </div>

        {/* Progress bar */}
        <div className="mb-4 h-1 overflow-hidden rounded-full bg-white/[0.08]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {step === 0 && firstName && (
          <p className="mb-1 text-xs font-semibold text-cyan-300">Welcome, {firstName}!</p>
        )}
        <h3 className="text-base font-bold text-white">{current.title}</h3>
        <p className="mt-2 text-xs leading-5 text-slate-300">{current.description}</p>
        {current.actionHint && (
          <p className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-[11px] text-cyan-200/90">
            {current.actionHint}
          </p>
        )}

        <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-3.5">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-slate-400 transition hover:text-white"
          >
            Skip
          </button>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => goToStep(step - 1)}
                className="button-secondary px-3 py-1.5 text-xs"
              >
                <ArrowLeft size={13} /> Back
              </button>
            )}
            {isLast ? (
              <button
                type="button"
                onClick={onFinish}
                className="button-primary px-4 py-1.5 text-xs"
              >
                Finish <CheckCircle2 size={13} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goToStep(step + 1)}
                className="button-primary px-4 py-1.5 text-xs"
              >
                Next <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
