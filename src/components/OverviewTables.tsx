'use client';

import React, { useId, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  AlertRuleRecord,
  CaseRecord,
  EntitySeveritySummary,
  Severity,
  SourceEngine,
} from '@/types/ir';
import { useI18n } from '@/lib/i18n';
import {
  CaseStatusPill,
  ChartFloatingTooltip,
  ChartTooltipData,
  CollapsibleCard,
  EuiButton,
  SEVERITY_COLORS,
  SeverityDotCount,
  SeverityDotLabel,
} from './EuiPrimitives';

const SEVERITY_ORDER: Severity[] = ['Critical', 'High', 'Medium', 'Low'];
const ENGINE_ORDER: SourceEngine[] = ['Wazuh', 'Suricata', 'Wazuh + Suricata'];

export function OpenAlertsByRuleCard({
  alerts,
  updatedLabel,
  onSelectAlert,
  onViewAllOpenAlerts,
  onFilterAlertsByEngine,
}: {
  alerts: AlertRuleRecord[];
  updatedLabel: string;
  onSelectAlert: (alert: AlertRuleRecord) => void;
  onViewAllOpenAlerts: () => void;
  onFilterAlertsByEngine: (engine: SourceEngine, severity?: Severity | 'ALL') => void;
}) {
  const { dict, pick, locale } = useI18n();
  const captionId = useId();
  const [tooltip, setTooltip] = useState<ChartTooltipData | null>(null);

  const allOpenAlerts = useMemo(
    () =>
      alerts
        .filter((a) => a.status === 'Open')
        .sort((a, b) => {
          const rank = { Critical: 4, High: 3, Medium: 2, Low: 1 };
          return rank[b.severity] - rank[a.severity] || b.alertCount - a.alertCount;
        }),
    [alerts]
  );

  const openAlerts = allOpenAlerts.slice(0, 5);

  const sourceSummary = useMemo(() => {
    const totalOpen = Math.max(
      1,
      allOpenAlerts.reduce((sum, r) => sum + r.alertCount, 0)
    );

    return ENGINE_ORDER.map((engine) => {
      const matching = allOpenAlerts.filter((r) => r.sourceEngine === engine);
      const counts: Record<Severity, number> = {
        Critical: 0,
        High: 0,
        Medium: 0,
        Low: 0,
      };
      for (const r of matching) {
        counts[r.severity] += r.alertCount;
      }
      const total =
        counts.Critical + counts.High + counts.Medium + counts.Low;
      const pct = Math.round((total / totalOpen) * 100);
      return { engine, matching, counts, total, pct };
    });
  }, [allOpenAlerts]);

  const maxEngineTotal = Math.max(1, ...sourceSummary.map((s) => s.total));

  const handleEngineDrilldown = (
    matchingRules: AlertRuleRecord[],
    engine: SourceEngine,
    severity: Severity | 'ALL' = 'ALL'
  ) => {
    const subset =
      severity === 'ALL'
        ? matchingRules
        : matchingRules.filter((r) => r.severity === severity);
    if (subset.length === 1) {
      onSelectAlert(subset[0]);
    } else {
      onFilterAlertsByEngine(engine, severity);
    }
  };

  return (
    <CollapsibleCard title={dict.openAlertsByRuleTitle} updatedLabel={updatedLabel}>
      <ChartFloatingTooltip tooltip={tooltip} />

      {allOpenAlerts.length > 0 && (
        <figure className="mt-1 mb-4 border-b border-[#eef1f7] pb-4">
          <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5a6270]">
            <span>{dict.openAlertsChartSubtitle}</span>
            <div className="flex flex-wrap items-center gap-3">
              {SEVERITY_ORDER.map((sev) => (
                <span key={sev} className="inline-flex items-center gap-1.5 text-[#343741]">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: SEVERITY_COLORS[sev] }}
                  />
                  <span>{dict.severityShort[sev]}</span>
                </span>
              ))}
            </div>
          </figcaption>

          <div className="space-y-2.5">
            {sourceSummary.map((row) => (
              <div
                key={row.engine}
                className="group flex items-center gap-3 rounded-xs py-0.5 text-xs transition-colors duration-150 hover:bg-[#f8fafd]"
              >
                <button
                  type="button"
                  translate="no"
                  onClick={() => handleEngineDrilldown(row.matching, row.engine, 'ALL')}
                  onMouseMove={(e) =>
                    setTooltip({
                      x: e.clientX,
                      y: e.clientY,
                      title: row.engine,
                      subtitle: `${row.total.toLocaleString()} (${row.pct}%) • ${row.matching.length} ${dict.rulesSuffix}`,
                      rows: SEVERITY_ORDER.filter((s) => row.counts[s] > 0).map((s) => ({
                        label: dict.severityShort[s],
                        value: row.counts[s].toLocaleString(),
                        color: SEVERITY_COLORS[s],
                      })),
                      footerHint:
                        row.matching.length === 1
                          ? dict.clickToInspectHint
                          : dict.clickToFilterAlertsHint,
                    })
                  }
                  onMouseLeave={() => setTooltip(null)}
                  className="w-32 shrink-0 cursor-pointer text-left font-medium text-[#1a1c21] group-hover:text-[#006bb4] hover:underline"
                >
                  {row.engine}
                </button>

                <div className="flex h-5 flex-1 overflow-hidden rounded-xs bg-[#f1f4f9]">
                  {SEVERITY_ORDER.map((sev) => {
                    const c = row.counts[sev];
                    if (c <= 0) return null;
                    const widthPct = (c / maxEngineTotal) * 100;
                    const sevRules = row.matching.filter((r) => r.severity === sev);

                    return (
                      <button
                        key={sev}
                        type="button"
                        aria-label={`${row.engine} ${dict.severityShort[sev]}: ${c}`}
                        onClick={() => handleEngineDrilldown(row.matching, row.engine, sev)}
                        onMouseMove={(e) =>
                          setTooltip({
                            x: e.clientX,
                            y: e.clientY,
                            title: `${row.engine} — ${dict.severityShort[sev]}`,
                            subtitle: `${c.toLocaleString()} ${dict.eventsSuffix} (${sevRules.length} ${dict.rulesSuffix})`,
                            rows: sevRules.slice(0, 3).map((sr) => ({
                              label: pick(sr.ruleName, sr.ruleNameTh),
                              value: sr.alertCount.toLocaleString(),
                              color: SEVERITY_COLORS[sev],
                            })),
                            footerHint:
                              sevRules.length === 1
                                ? dict.clickToInspectHint
                                : dict.clickToFilterAlertsHint,
                          })
                        }
                        onMouseLeave={() => setTooltip(null)}
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: SEVERITY_COLORS[sev],
                        }}
                        className="h-full cursor-pointer transition-opacity duration-150 hover:opacity-85"
                      />
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => handleEngineDrilldown(row.matching, row.engine, 'ALL')}
                  className="w-24 shrink-0 cursor-pointer text-right font-mono text-[11px] font-semibold tabular-nums text-[#006bb4] hover:underline"
                >
                  {row.total.toLocaleString()}{' '}
                  <span className="font-normal text-[#5a6270]">({row.pct}%)</span>
                </button>
              </div>
            ))}
          </div>
          <span className="visually-hidden">
            {locale === 'th' ? 'กราฟแสดงสัดส่วนตามแหล่งตรวจจับ' : 'Alerts by source chart'}
          </span>
        </figure>
      )}

      <div
        role="region"
        aria-labelledby={captionId}
        tabIndex={0}
        className="overflow-x-auto rounded-xs"
      >
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <caption id={captionId} className="visually-hidden">
            {dict.openAlertsByRuleTitle}
          </caption>
          <thead>
            <tr className="border-b border-[#d3dae6] text-[11px] font-bold text-[#1a1c21]">
              <th scope="col" className="py-2.5 pr-4">
                {dict.colRuleName}
              </th>
              <th scope="col" className="py-2.5 pr-4">
                {dict.colEngineMitre}
              </th>
              <th scope="col" className="py-2.5 pr-4">
                {dict.colLastAlert}
              </th>
              <th scope="col" className="py-2.5 pr-4">
                {dict.colAlertCount}
              </th>
              <th scope="col" className="py-2.5">
                {dict.colSeverity}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef1f7]">
            {openAlerts.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 text-center text-xs text-[#5a6270]">
                  {dict.emptyOpenAlerts}
                </td>
              </tr>
            ) : (
              openAlerts.map((rule) => (
                <tr key={rule.id} className="transition-colors duration-150 hover:bg-[#f8fafd]">
                  <td className="max-w-sm min-w-0 py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => onSelectAlert(rule)}
                      className="min-h-6 cursor-pointer rounded-xs text-left font-medium text-[#006bb4] hover:underline"
                    >
                      {pick(rule.ruleName, rule.ruleNameTh)}
                    </button>
                  </td>
                  <td className="py-3 pr-4" translate="no">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-[#f1f4f9] px-1.5 py-0.5 text-[10px] font-medium text-[#343741]">
                        {rule.sourceEngine}
                      </span>
                      <span className="font-mono text-[10px] tabular-nums text-[#5a6270]">
                        {rule.mitreTechnique}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap text-[#343741]">
                    {pick(rule.lastAlertRelative, rule.lastAlertRelativeTh)}
                  </td>
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => onSelectAlert(rule)}
                      aria-label={`${pick(rule.ruleName, rule.ruleNameTh)}: ${rule.alertCount}`}
                      className="min-h-6 min-w-6 cursor-pointer rounded-xs font-mono font-medium tabular-nums text-[#006bb4] hover:underline"
                    >
                      {rule.alertCount}
                    </button>
                  </td>
                  <td className="py-3">
                    <SeverityDotLabel severity={rule.severity} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4">
        <EuiButton onClick={onViewAllOpenAlerts}>{dict.btnViewAllOpenAlerts}</EuiButton>
      </div>
    </CollapsibleCard>
  );
}

export function RecentlyCreatedCasesCard({
  cases,
  updatedLabel,
  onSelectCase,
  onViewRecentCases,
  onFilterCases,
  onOpenCreateCase,
}: {
  cases: CaseRecord[];
  updatedLabel: string;
  onSelectCase: (c: CaseRecord) => void;
  onViewRecentCases: () => void;
  onFilterCases: (opts: { severity?: Severity | 'ALL'; slaBucket?: 'urgent' | 'ontrack' | 'done' | 'ALL' }) => void;
  onOpenCreateCase: () => void;
}) {
  const { dict, pick, locale } = useI18n();
  const captionId = useId();
  const [tooltip, setTooltip] = useState<ChartTooltipData | null>(null);
  const recent = useMemo(() => cases.slice(0, 5), [cases]);

  const severityCounts = useMemo(() => {
    const counts: Record<Severity, number> = {
      Critical: 0,
      High: 0,
      Medium: 0,
      Low: 0,
    };
    for (const c of cases) {
      counts[c.severity] += 1;
    }
    return counts;
  }, [cases]);

  const slaBuckets = useMemo(() => {
    const urgentList: CaseRecord[] = [];
    const onTrackList: CaseRecord[] = [];
    const doneList: CaseRecord[] = [];

    for (const c of cases) {
      if (c.status === 'Closed') {
        doneList.push(c);
      } else if (c.slaLeftMins < 30) {
        urgentList.push(c);
      } else {
        onTrackList.push(c);
      }
    }
    return [
      { id: 'urgent' as const, label: dict.slaUrgentLabel, list: urgentList, count: urgentList.length, color: '#bd271e' },
      { id: 'ontrack' as const, label: dict.slaOnTrackLabel, list: onTrackList, count: onTrackList.length, color: '#2b6cb0' },
      { id: 'done' as const, label: dict.slaDoneLabel, list: doneList, count: doneList.length, color: '#1b8577' },
    ];
  }, [cases, dict]);

  const totalCases = cases.length;
  const donutSize = 104;
  const strokeWidth = 10;
  const radius = (donutSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const activeSevs = SEVERITY_ORDER.filter((s) => severityCounts[s] > 0);
  const gapPx = activeSevs.length > 1 ? 2 : 0;
  let cumulativeFraction = 0;
  const maxSlaVal = Math.max(1, ...slaBuckets.map((b) => b.count));

  const handleCaseGroupClick = (
    list: CaseRecord[],
    filterOpts: { severity?: Severity; slaBucket?: 'urgent' | 'ontrack' | 'done' }
  ) => {
    if (list.length === 1) {
      onSelectCase(list[0]);
    } else if (list.length > 1) {
      onFilterCases(filterOpts);
    }
  };

  return (
    <CollapsibleCard title={dict.recentCasesTitle} updatedLabel={updatedLabel}>
      <ChartFloatingTooltip tooltip={tooltip} />

      {totalCases > 0 && (
        <figure className="mt-1 mb-4 grid grid-cols-1 gap-6 border-b border-[#eef1f7] pb-4 md:grid-cols-2">
          {/* Left Half: Interactive Severity Donut Ring + Clickable Legend */}
          <div>
            <figcaption className="mb-3 text-[11px] font-medium text-[#5a6270]">
              {dict.recentCasesChartSubtitle}
            </figcaption>
            <div className="flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={onViewRecentCases}
                onMouseMove={(e) =>
                  setTooltip({
                    x: e.clientX,
                    y: e.clientY,
                    title: dict.recentCasesChartSubtitle,
                    subtitle: `${totalCases} ${dict.totalCasesSuffix}`,
                    rows: SEVERITY_ORDER.map((s) => ({
                      label: dict.severityShort[s],
                      value: `${severityCounts[s]}`,
                      color: SEVERITY_COLORS[s],
                    })),
                    footerHint: dict.clickToFilterCasesHint,
                  })
                }
                onMouseLeave={() => setTooltip(null)}
                className="group relative flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform duration-150 hover:scale-[1.03]"
                style={{ width: donutSize, height: donutSize }}
              >
                <svg
                  aria-hidden="true"
                  width={donutSize}
                  height={donutSize}
                  viewBox={`0 0 ${donutSize} ${donutSize}`}
                  className="-rotate-90"
                >
                  <circle
                    cx={donutSize / 2}
                    cy={donutSize / 2}
                    r={radius}
                    fill="transparent"
                    stroke="#eef1f7"
                    strokeWidth={strokeWidth}
                  />
                  {activeSevs.map((sev) => {
                    const fraction = severityCounts[sev] / totalCases;
                    const rawLen = fraction * circumference;
                    const dashLen = Math.max(1, rawLen - gapPx);
                    const dashOffset = -cumulativeFraction * circumference;
                    cumulativeFraction += fraction;
                    return (
                      <circle
                        key={sev}
                        cx={donutSize / 2}
                        cy={donutSize / 2}
                        r={radius}
                        fill="transparent"
                        stroke={SEVERITY_COLORS[sev]}
                        strokeWidth={strokeWidth}
                        strokeDasharray={`${dashLen} ${circumference - dashLen}`}
                        strokeDashoffset={dashOffset}
                      />
                    );
                  })}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-base leading-tight font-bold tabular-nums text-[#1a1c21] group-hover:text-[#006bb4]">
                    {totalCases}
                  </span>
                  <span className="text-[10px] text-[#5a6270]">
                    {locale === 'th' ? 'เคสทั้งหมด' : 'total'}
                  </span>
                </div>
              </button>

              <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                {SEVERITY_ORDER.map((sev) => {
                  const matchingCases = cases.filter((c) => c.severity === sev);
                  const c = matchingCases.length;
                  const pct = Math.round((c / totalCases) * 100);
                  return (
                    <button
                      key={sev}
                      type="button"
                      disabled={c === 0}
                      onClick={() => handleCaseGroupClick(matchingCases, { severity: sev })}
                      onMouseMove={(e) =>
                        setTooltip({
                          x: e.clientX,
                          y: e.clientY,
                          title: `${dict.severityLabels[sev]} (${c})`,
                          rows: matchingCases.map((mc) => ({
                            label: `${mc.id}: ${pick(mc.name, mc.nameTh)}`,
                            value: `Risk ${mc.riskScore}`,
                            color: SEVERITY_COLORS[sev],
                          })),
                          footerHint:
                            c === 1
                              ? dict.clickToInspectHint
                              : c > 1
                                ? dict.clickToFilterCasesHint
                                : undefined,
                        })
                      }
                      onMouseLeave={() => setTooltip(null)}
                      className={`flex min-h-7 items-center justify-between border-b border-[#f1f4f9] px-1 pb-1 text-left transition-colors duration-150 ${
                        c > 0
                          ? 'cursor-pointer hover:bg-[#f8fafd] hover:text-[#006bb4]'
                          : 'cursor-default opacity-60'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 text-[#343741]">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: SEVERITY_COLORS[sev] }}
                        />
                        <span>{dict.severityShort[sev]}</span>
                      </span>
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-[#1a1c21]">
                        {c}{' '}
                        <span className="font-normal text-[#5a6270]">({pct}%)</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Half: Interactive SLA Response Window Bars */}
          <div className="md:border-l md:border-[#eef1f7] md:pl-6">
            <div className="mb-3 text-[11px] font-medium text-[#5a6270]">
              {dict.casesSlaChartSubtitle}
            </div>
            <div className="space-y-2.5 pt-1">
              {slaBuckets.map((bucket) => {
                const widthPct = (bucket.count / maxSlaVal) * 100;
                return (
                  <button
                    key={bucket.id}
                    type="button"
                    disabled={bucket.count === 0}
                    onClick={() =>
                      handleCaseGroupClick(bucket.list, { slaBucket: bucket.id })
                    }
                    onMouseMove={(e) =>
                      setTooltip({
                        x: e.clientX,
                        y: e.clientY,
                        title: `${bucket.label} (${bucket.count})`,
                        rows: bucket.list.map((bc) => ({
                          label: bc.id,
                          value:
                            bc.status === 'Closed'
                              ? dict.slaCompleted
                              : `${bc.slaLeftMins} ${dict.slaMinsSuffix}`,
                          color: bucket.color,
                        })),
                        footerHint:
                          bucket.count === 1
                            ? dict.clickToInspectHint
                            : bucket.count > 1
                              ? dict.clickToFilterCasesHint
                              : undefined,
                      })
                    }
                    onMouseLeave={() => setTooltip(null)}
                    className={`group flex min-h-6 w-full items-center gap-3 rounded-xs text-left text-xs transition-colors duration-150 ${
                      bucket.count > 0 ? 'cursor-pointer hover:bg-[#f8fafd]' : 'opacity-60'
                    }`}
                  >
                    <span className="w-36 shrink-0 text-[#343741] group-hover:text-[#006bb4] group-hover:underline">
                      {bucket.label}
                    </span>
                    <div className="flex h-4 flex-1 overflow-hidden rounded-xs bg-[#f1f4f9]">
                      {bucket.count > 0 && (
                        <div
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: bucket.color,
                          }}
                          className="h-full rounded-r-xs transition-opacity duration-150 group-hover:opacity-85"
                        />
                      )}
                    </div>
                    <span className="w-12 shrink-0 text-right font-mono text-xs font-semibold tabular-nums text-[#006bb4]">
                      {bucket.count}{' '}
                      <span className="text-[10px] font-normal text-[#5a6270]">
                        {locale === 'th' ? 'เคส' : ''}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </figure>
      )}

      <div
        role="region"
        aria-labelledby={captionId}
        tabIndex={0}
        className="overflow-x-auto rounded-xs"
      >
        <table className="w-full min-w-[680px] border-collapse text-left text-xs">
          <caption id={captionId} className="visually-hidden">
            {dict.recentCasesTitle}
          </caption>
          <thead>
            <tr className="border-b border-[#d3dae6] text-[11px] font-bold text-[#1a1c21]">
              <th scope="col" className="py-2.5 pr-4">
                {dict.colCaseName}
              </th>
              <th scope="col" className="py-2.5 pr-4">
                {dict.colAlerts}
              </th>
              <th scope="col" className="py-2.5 pr-4">
                {dict.colRisk}
              </th>
              <th scope="col" className="py-2.5 pr-4">
                {dict.colTime}
              </th>
              <th scope="col" className="py-2.5 pr-4">
                {dict.colCreatedBy}
              </th>
              <th scope="col" className="py-2.5">
                {dict.colStatus}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef1f7]">
            {recent.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-6 text-center text-xs text-[#5a6270]">
                  {dict.emptyCases}
                </td>
              </tr>
            ) : (
              recent.map((c) => (
                <tr key={c.id} className="transition-colors duration-150 hover:bg-[#f8fafd]">
                  <td className="max-w-md min-w-0 py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => onSelectCase(c)}
                      className="min-h-6 cursor-pointer rounded-xs text-left font-medium text-[#006bb4] hover:underline"
                    >
                      {pick(c.name, c.nameTh)}
                    </button>
                    <div className="mt-0.5 text-[10px] text-[#5a6270]">
                      <span className="font-mono" translate="no">
                        {c.id}
                      </span>{' '}
                      • <span translate="no">{c.sourceEngine}</span> •{' '}
                      {dict.irPhaseLabels[c.irPhase]}
                    </div>
                  </td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-[#343741]">
                    {c.alertsCount}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-flex rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                        c.riskScore >= 85
                          ? 'bg-[#fae8e7] text-[#a61c14]'
                          : c.riskScore >= 70
                            ? 'bg-[#fcf0e6] text-[#9e4700]'
                            : 'bg-[#f1f4f9] text-[#343741]'
                      }`}
                    >
                      {c.riskScore}
                    </span>
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap text-[#343741]">
                    {pick(c.createdAt, c.createdAtTh)}
                  </td>
                  <td className="py-3 pr-4 font-mono text-[11px] text-[#343741]" translate="no">
                    {c.createdBy}
                  </td>
                  <td className="py-3">
                    <CaseStatusPill status={c.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <EuiButton onClick={onViewRecentCases}>{dict.btnViewRecentCases}</EuiButton>
        <EuiButton variant="neutral" onClick={onOpenCreateCase}>
          <Plus aria-hidden="true" className="h-3.5 w-3.5" /> {dict.btnCreateCase}
        </EuiButton>
      </div>
    </CollapsibleCard>
  );
}

export function EntitySeverityTableCard({
  title,
  chartSubtitle,
  entityColumnLabel,
  tooltip: cardInfoTooltip,
  entities,
  updatedLabel,
  onSelectEntity,
}: {
  title: string;
  chartSubtitle: string;
  chartVariant?: 'host' | 'user';
  entityColumnLabel: string;
  tooltip: string;
  entities: EntitySeveritySummary[];
  updatedLabel: string;
  onSelectEntity: (entity: EntitySeveritySummary) => void;
}) {
  const { dict, pick } = useI18n();
  const captionId = useId();
  const [hoverTip, setHoverTip] = useState<ChartTooltipData | null>(null);

  const priorityEntities = useMemo(
    () =>
      entities
        .map((e) => ({
          ...e,
          urgentCount: e.critical + e.high,
        }))
        .filter((e) => e.urgentCount > 0)
        .sort((a, b) => b.urgentCount - a.urgentCount || b.critical - a.critical)
        .slice(0, 4),
    [entities]
  );

  const maxUrgent = Math.max(1, ...priorityEntities.map((e) => e.urgentCount));

  return (
    <CollapsibleCard title={title} updatedLabel={updatedLabel} tooltip={cardInfoTooltip}>
      <ChartFloatingTooltip tooltip={hoverTip} />

      {priorityEntities.length > 0 && (
        <figure className="mt-1 mb-4 border-b border-[#eef1f7] pb-4">
          <figcaption className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5a6270]">
            <span>{chartSubtitle}</span>
            <div className="flex items-center gap-3 text-[#343741]">
              <span className="inline-flex items-center gap-1">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: SEVERITY_COLORS.Critical }}
                />
                <span>{dict.severityShort.Critical}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: SEVERITY_COLORS.High }}
                />
                <span>{dict.severityShort.High}</span>
              </span>
            </div>
          </figcaption>

          <div className="space-y-2">
            {priorityEntities.map((ent) => {
              const critPct = (ent.critical / maxUrgent) * 100;
              const highPct = (ent.high / maxUrgent) * 100;

              return (
                <button
                  key={ent.name}
                  type="button"
                  onClick={() => onSelectEntity(ent)}
                  onMouseMove={(e) =>
                    setHoverTip({
                      x: e.clientX,
                      y: e.clientY,
                      title: ent.name,
                      subtitle: `${pick(ent.secondaryInfo, ent.secondaryInfoTh)} • Risk ${ent.riskScore}/100`,
                      rows: [
                        {
                          label: dict.severityShort.Critical,
                          value: `${ent.critical}`,
                          color: SEVERITY_COLORS.Critical,
                        },
                        {
                          label: dict.severityShort.High,
                          value: `${ent.high}`,
                          color: SEVERITY_COLORS.High,
                        },
                        {
                          label: dict.severityShort.Medium,
                          value: `${ent.medium}`,
                          color: SEVERITY_COLORS.Medium,
                        },
                        {
                          label: dict.severityShort.Low,
                          value: `${ent.low}`,
                          color: SEVERITY_COLORS.Low,
                        },
                      ],
                      footerHint: dict.clickToInspectHint,
                    })
                  }
                  onMouseLeave={() => setHoverTip(null)}
                  className="group flex min-h-6 w-full cursor-pointer items-center gap-3 rounded-xs py-0.5 text-left transition-colors duration-150 hover:bg-[#f8fafd]"
                >
                  <span
                    translate="no"
                    className="w-36 shrink-0 truncate font-mono text-[11px] font-medium text-[#1a1c21] group-hover:text-[#006bb4] group-hover:underline"
                  >
                    {ent.name}
                  </span>

                  <div className="flex h-4 flex-1 overflow-hidden rounded-xs bg-[#f1f4f9]">
                    {ent.critical > 0 && (
                      <div
                        style={{
                          width: `${critPct}%`,
                          backgroundColor: SEVERITY_COLORS.Critical,
                        }}
                        className="h-full transition-opacity duration-150 group-hover:opacity-85"
                      />
                    )}
                    {ent.high > 0 && (
                      <div
                        style={{
                          width: `${highPct}%`,
                          backgroundColor: SEVERITY_COLORS.High,
                        }}
                        className="h-full transition-opacity duration-150 group-hover:opacity-85"
                      />
                    )}
                  </div>

                  <span className="w-8 shrink-0 text-right font-mono text-xs font-semibold tabular-nums text-[#006bb4] group-hover:underline">
                    {ent.urgentCount}
                  </span>
                </button>
              );
            })}
          </div>
        </figure>
      )}

      <div
        role="region"
        aria-labelledby={captionId}
        tabIndex={0}
        className="overflow-x-auto rounded-xs"
      >
        <table className="w-full min-w-[460px] border-collapse text-left text-xs">
          <caption id={captionId} className="visually-hidden">
            {title}
          </caption>
          <thead>
            <tr className="border-b border-[#d3dae6] text-[11px] font-bold text-[#1a1c21]">
              <th scope="col" className="py-2 pr-3">
                {entityColumnLabel}
              </th>
              <th scope="col" className="py-2 pr-3">
                {dict.colAlerts}
              </th>
              <th scope="col" className="py-2 pr-3">
                {dict.severityShort.Critical}
              </th>
              <th scope="col" className="py-2 pr-3">
                {dict.severityShort.High}
              </th>
              <th scope="col" className="py-2 pr-3">
                {dict.severityShort.Medium}
              </th>
              <th scope="col" className="py-2">
                {dict.severityShort.Low}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef1f7]">
            {entities.map((ent) => (
              <tr key={ent.name} className="transition-colors duration-150 hover:bg-[#f8fafd]">
                <td className="max-w-[160px] min-w-0 py-2.5 pr-3">
                  <button
                    type="button"
                    onClick={() => onSelectEntity(ent)}
                    className="flex min-h-6 cursor-pointer items-center gap-1.5 truncate rounded-xs text-left font-mono font-medium text-[#006bb4] hover:underline"
                  >
                    <span className="truncate" translate="no">
                      {ent.name}
                    </span>
                    {ent.isolated && (
                      <span className="rounded bg-[#fae8e7] px-1 py-0.5 font-sans text-[9px] font-bold text-[#a61c14]">
                        {dict.badgeIsolated}
                      </span>
                    )}
                  </button>
                </td>
                <td className="py-2.5 pr-3">
                  <button
                    type="button"
                    onClick={() => onSelectEntity(ent)}
                    aria-label={`${ent.name}: ${ent.totalAlerts}`}
                    className="min-h-6 min-w-6 cursor-pointer rounded-xs font-mono font-medium tabular-nums text-[#006bb4] hover:underline"
                  >
                    {ent.totalAlerts}
                  </button>
                </td>
                <td className="py-2.5 pr-3">
                  <SeverityDotCount severity="Critical" count={ent.critical} />
                </td>
                <td className="py-2.5 pr-3">
                  <SeverityDotCount severity="High" count={ent.high} />
                </td>
                <td className="py-2.5 pr-3">
                  <SeverityDotCount severity="Medium" count={ent.medium} />
                </td>
                <td className="py-2.5">
                  <SeverityDotCount severity="Low" count={ent.low} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CollapsibleCard>
  );
}
