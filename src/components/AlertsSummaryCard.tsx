'use client';

import React, { useState } from 'react';
import { AlertRuleRecord, AlertStatus, Severity } from '@/types/ir';
import { useI18n } from '@/lib/i18n';
import {
  ChartFloatingTooltip,
  ChartTooltipData,
  CollapsibleCard,
  EuiButton,
  SEVERITY_COLORS,
} from './EuiPrimitives';

interface DonutProps {
  status: AlertStatus;
  displayLabel: string;
  countsBySeverity: Record<Severity, number>;
  onSelectStatus: (status: AlertStatus) => void;
  onHoverTooltip: (data: ChartTooltipData | null) => void;
}

const SEVERITY_ORDER: Severity[] = ['Critical', 'High', 'Medium', 'Low'];

function StatusDonutRing({
  status,
  displayLabel,
  countsBySeverity,
  onSelectStatus,
  onHoverTooltip,
}: DonutProps) {
  const { dict } = useI18n();
  const total = SEVERITY_ORDER.reduce((acc, s) => acc + countsBySeverity[s], 0);
  const size = 114;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const activeSegments = SEVERITY_ORDER.filter((s) => countsBySeverity[s] > 0);
  const gapPx = activeSegments.length > 1 ? 2 : 0;

  let cumulativeFraction = 0;

  const buildTooltip = (x: number, y: number): ChartTooltipData => ({
    x,
    y,
    title: displayLabel,
    subtitle: `${total.toLocaleString()} ${dict.totalAlertsSuffix}`,
    rows: SEVERITY_ORDER.map((sev) => ({
      label: dict.severityShort[sev],
      value: countsBySeverity[sev].toLocaleString(),
      color: SEVERITY_COLORS[sev],
    })),
    footerHint: dict.clickToFilterAlertsHint,
  });

  return (
    <button
      type="button"
      onClick={() => onSelectStatus(status)}
      aria-label={`${displayLabel}: ${total.toLocaleString()}`}
      onMouseMove={(e) => onHoverTooltip(buildTooltip(e.clientX, e.clientY))}
      onMouseLeave={() => onHoverTooltip(null)}
      onFocus={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onHoverTooltip(buildTooltip(r.left + r.width / 2, r.top));
      }}
      onBlur={() => onHoverTooltip(null)}
      className="group relative flex cursor-pointer flex-col items-center justify-center rounded-lg p-1 transition-transform duration-150 hover:scale-[1.03]"
    >
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          aria-hidden="true"
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#eef1f7"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            activeSegments.map((sev) => {
              const fraction = countsBySeverity[sev] / total;
              const rawLength = fraction * circumference;
              const dashLength = Math.max(1, rawLength - gapPx);
              const dashOffset = -cumulativeFraction * circumference;
              cumulativeFraction += fraction;

              return (
                <circle
                  key={sev}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke={SEVERITY_COLORS[sev]}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${dashLength} ${circumference - dashLength}`}
                  strokeDashoffset={dashOffset}
                />
              );
            })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <span className="font-mono text-[15px] leading-tight font-bold tabular-nums text-[#1a1c21] group-hover:text-[#006bb4]">
            {total.toLocaleString()}
          </span>
          <span className="mt-0.5 max-w-[82px] truncate text-[11px] text-[#343741]">
            {displayLabel}
          </span>
        </div>
      </div>
    </button>
  );
}

interface AlertsSummaryCardProps {
  alerts: AlertRuleRecord[];
  updatedLabel: string;
  onViewAlerts: (statusFilter?: AlertStatus | 'ALL', severityFilter?: Severity | 'ALL') => void;
}

export function AlertsSummaryCard({
  alerts,
  updatedLabel,
  onViewAlerts,
}: AlertsSummaryCardProps) {
  const { dict } = useI18n();
  const [tooltip, setTooltip] = useState<ChartTooltipData | null>(null);

  const buildBreakdown = (status: AlertStatus): Record<Severity, number> => {
    const map: Record<Severity, number> = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    for (const item of alerts) {
      if (item.status === status) {
        map[item.severity] += item.alertCount;
      }
    }
    return map;
  };

  const openMap = buildBreakdown('Open');
  const ackMap = buildBreakdown('Acknowledged');
  const closedMap = buildBreakdown('Closed');

  const totalAlerts = alerts.reduce((sum, a) => sum + a.alertCount, 0);

  return (
    <CollapsibleCard
      title={dict.alertsCardTitle}
      updatedLabel={updatedLabel}
      actionButton={
        <EuiButton onClick={() => onViewAlerts('ALL', 'ALL')}>
          {dict.btnViewAlerts}
        </EuiButton>
      }
    >
      <ChartFloatingTooltip tooltip={tooltip} />

      <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <div className="mb-3 text-center text-xs text-[#343741]">
            <span className="font-mono font-bold tabular-nums text-[#1a1c21]">
              {totalAlerts.toLocaleString()}
            </span>{' '}
            {dict.totalAlertsSuffix}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
            <StatusDonutRing
              status="Open"
              displayLabel={dict.alertDonutLabels.Open}
              countsBySeverity={openMap}
              onSelectStatus={(st) => onViewAlerts(st, 'ALL')}
              onHoverTooltip={setTooltip}
            />
            <StatusDonutRing
              status="Acknowledged"
              displayLabel={dict.alertDonutLabels.Acknowledged}
              countsBySeverity={ackMap}
              onSelectStatus={(st) => onViewAlerts(st, 'ALL')}
              onHoverTooltip={setTooltip}
            />
            <StatusDonutRing
              status="Closed"
              displayLabel={dict.alertDonutLabels.Closed}
              countsBySeverity={closedMap}
              onSelectStatus={(st) => onViewAlerts(st, 'ALL')}
              onHoverTooltip={setTooltip}
            />
          </div>
        </div>

        <div className="flex flex-row justify-center gap-4 border-t border-[#eef1f7] pt-3 sm:flex-col sm:gap-1.5 sm:border-t-0 sm:pt-4 sm:pr-2">
          {SEVERITY_ORDER.map((sev) => {
            const sevTotal = alerts
              .filter((a) => a.severity === sev)
              .reduce((s, a) => s + a.alertCount, 0);
            return (
              <button
                key={sev}
                type="button"
                onClick={() => onViewAlerts('ALL', sev)}
                onMouseMove={(e) =>
                  setTooltip({
                    x: e.clientX,
                    y: e.clientY,
                    title: dict.severityLabels[sev],
                    rows: [
                      {
                        label: dict.colAlertCount,
                        value: sevTotal.toLocaleString(),
                        color: SEVERITY_COLORS[sev],
                      },
                    ],
                    footerHint: dict.clickToFilterAlertsHint,
                  })
                }
                onMouseLeave={() => setTooltip(null)}
                className="inline-flex min-h-6 cursor-pointer items-center gap-2 rounded-xs px-1.5 text-[11px] whitespace-nowrap text-[#343741] transition-colors duration-150 hover:bg-[#f1f4f9] hover:text-[#006bb4]"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: SEVERITY_COLORS[sev] }}
                />
                <span>{dict.severityShort[sev]}</span>
              </button>
            );
          })}
        </div>
      </div>
    </CollapsibleCard>
  );
}
