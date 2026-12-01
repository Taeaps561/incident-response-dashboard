'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Info } from 'lucide-react';
import { CaseStage, Severity } from '@/types/ir';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export const SEVERITY_COLORS: Record<Severity, string> = {
  Critical: '#bd271e',
  High: '#d6601e',
  Medium: '#d6bf57',
  Low: '#209280',
};

export function SeverityDotLabel({ severity }: { severity: Severity }) {
  const { dict } = useI18n();
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap text-[#343741]">
      <span
        aria-hidden="true"
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: SEVERITY_COLORS[severity] }}
      />
      <span>{dict.severityShort[severity]}</span>
    </span>
  );
}

export function SeverityDotCount({
  severity,
  count,
}: {
  severity: Severity;
  count: number;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-[#343741]">
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: SEVERITY_COLORS[severity] }}
      />
      <span className={count > 0 ? 'font-medium text-[#1a1c21]' : 'text-[#5a6270]'}>
        {count}
      </span>
    </span>
  );
}

export function CaseStatusPill({ status }: { status: CaseStage }) {
  const { dict } = useI18n();
  const styles: Record<CaseStage, string> = {
    Open: 'bg-[#2b6cb0] text-white',
    'In progress': 'bg-[#b55400] text-white',
    Contained: 'bg-[#136f63] text-white',
    Closed: 'bg-[#d6dce8] text-[#1a1c21]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap',
        styles[status]
      )}
    >
      {dict.caseStageLabels[status]}
    </span>
  );
}

export function EuiButton({
  children,
  onClick,
  variant = 'softPrimary',
  className = '',
  type = 'button',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'softPrimary' | 'solidPrimary' | 'neutral' | 'dangerSoft';
  className?: string;
  type?: 'button' | 'submit';
}) {
  const variants = {
    softPrimary:
      'bg-[#e6f1fa] text-[#005a9c] hover:bg-[#d3e6f7] border border-[#b8d8f3]',
    solidPrimary:
      'bg-[#006bb4] text-white hover:bg-[#00548f] border border-[#006bb4]',
    neutral:
      'bg-white text-[#343741] hover:bg-[#f5f7fa] border border-[#d3dae6]',
    dangerSoft:
      'bg-[#fae8e7] text-[#a61c14] hover:bg-[#f5d4d2] border border-[#ebbab7]',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-7 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150',
        variants[variant],
        className
      )}
    >
      {children}
    </button>
  );
}

interface CollapsibleCardProps {
  title: string;
  updatedLabel: string;
  tooltip?: string;
  actionButton?: React.ReactNode;
  children: React.ReactNode;
}

export function CollapsibleCard({
  title,
  updatedLabel,
  tooltip,
  actionButton,
  children,
}: CollapsibleCardProps) {
  const [open, setOpen] = useState(true);
  const [showTip, setShowTip] = useState(false);
  const contentId = useId();
  const tipId = useId();

  return (
    <div className="flex h-full flex-col rounded-lg border border-[#e3e8f0] bg-white">
      <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-2">
        <div>
          <div className="flex items-center gap-1.5">
            <h2 className="text-[15px] leading-snug font-bold text-[#1a1c21]">
              <button
                type="button"
                aria-expanded={open}
                aria-controls={contentId}
                onClick={() => setOpen((prev) => !prev)}
                className="inline-flex min-h-6 cursor-pointer items-center gap-1.5 rounded-xs text-left transition-colors duration-150 hover:text-[#006bb4]"
              >
                {open ? (
                  <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-[#343741]" />
                ) : (
                  <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#343741]" />
                )}
                <span>{title}</span>
              </button>
            </h2>
            {tooltip && (
              <div className="relative inline-flex items-center">
                <button
                  type="button"
                  aria-label={title}
                  aria-describedby={showTip ? tipId : undefined}
                  onMouseEnter={() => setShowTip(true)}
                  onMouseLeave={() => setShowTip(false)}
                  onFocus={() => setShowTip(true)}
                  onBlur={() => setShowTip(false)}
                  className="inline-flex h-6 w-6 cursor-help items-center justify-center rounded text-[#5a6270] hover:bg-[#f1f4f9] hover:text-[#1a1c21]"
                >
                  <Info aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
                {showTip && (
                  <div
                    id={tipId}
                    role="tooltip"
                    className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-64 -translate-x-1/2 rounded-md bg-[#1a1c21] px-2.5 py-2 text-[11px] leading-snug text-white shadow-lg"
                  >
                    {tooltip}
                  </div>
                )}
              </div>
            )}
          </div>
          <p className="mt-1 text-[11px] text-[#5a6270]">{updatedLabel}</p>
        </div>

        {actionButton && <div className="shrink-0">{actionButton}</div>}
      </div>

      {open && (
        <div id={contentId} className="flex flex-1 flex-col justify-between px-5 pt-2 pb-5">
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * Native <dialog> Right-Side Flyout Drawer following Modern Web Guidance:
 * - Uses dialog.showModal() for native top-layer, inert background, Esc close, and focus return.
 * - Supports closedby="any" + pointerdown/pointerup fallback for light-dismiss.
 */
export function NativeFlyoutDialog({
  open,
  titleId,
  maxWidthClass = 'max-w-2xl',
  onClose,
  children,
}: {
  open: boolean;
  titleId: string;
  maxWidthClass?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);

    // Light-dismiss fallback for browsers without native closedBy
    let cleanupFallback: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close();
        }
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className={cn(
        'm-0 ml-auto h-dvh w-full border-l border-[#d3dae6] bg-white p-0 text-[#343741] shadow-2xl open:flex open:flex-col',
        maxWidthClass
      )}
    >
      {children}
    </dialog>
  );
}

/**
 * Native <dialog> Centered Modal following Modern Web Guidance
 */
export function NativeCenterDialog({
  open,
  titleId,
  onClose,
  children,
}: {
  open: boolean;
  titleId: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'closerequest' } as Record<string, string>)}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-lg border border-[#d3dae6] bg-white p-0 text-[#343741] shadow-xl"
    >
      {children}
    </dialog>
  );
}

export interface ChartTooltipData {
  x: number;
  y: number;
  title: string;
  subtitle?: string;
  rows: Array<{ label: string; value: string; color?: string }>;
  footerHint?: string;
}

export function ChartFloatingTooltip({
  tooltip,
}: {
  tooltip: ChartTooltipData | null;
}) {
  if (!tooltip) return null;

  const safeLeft =
    typeof window !== 'undefined'
      ? Math.max(140, Math.min(window.innerWidth - 140, tooltip.x))
      : tooltip.x;
  const safeTop = Math.max(72, tooltip.y - 12);

  return (
    <div
      role="tooltip"
      style={{
        left: `${safeLeft}px`,
        top: `${safeTop}px`,
        transform: 'translate(-50%, -100%)',
      }}
      className="pointer-events-none fixed z-50 w-64 rounded-md border border-[#d3dae6] bg-white p-3 text-xs text-[#343741] shadow-lg"
    >
      <div className="font-bold text-[#1a1c21]">{tooltip.title}</div>
      {tooltip.subtitle && (
        <div className="mt-0.5 text-[11px] text-[#5a6270]">{tooltip.subtitle}</div>
      )}
      {tooltip.rows.length > 0 && (
        <div className="mt-2 space-y-1 border-t border-[#eef1f7] pt-2">
          {tooltip.rows.map((r, i) => (
            <div key={i} className="flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 truncate text-[#343741]">
                {r.color && (
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: r.color }}
                  />
                )}
                <span className="truncate">{r.label}</span>
              </span>
              <span className="shrink-0 font-mono font-semibold tabular-nums text-[#1a1c21]">
                {r.value}
              </span>
            </div>
          ))}
        </div>
      )}
      {tooltip.footerHint && (
        <div className="mt-2 border-t border-[#eef1f7] pt-1.5 text-[10px] font-semibold text-[#005a9c]">
          {tooltip.footerHint}
        </div>
      )}
    </div>
  );
}
