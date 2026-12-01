'use client';

import React, { useId, useMemo, useState } from 'react';
import {
  SortingState,
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  ArrowUpDown,
  CheckCircle2,
  FolderPlus,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  AlertRuleRecord,
  AlertStatus,
  CaseRecord,
  CaseStage,
  Severity,
  SourceEngine,
} from '@/types/ir';
import { useI18n } from '@/lib/i18n';
import {
  CaseStatusPill,
  EuiButton,
  NativeCenterDialog,
  SEVERITY_COLORS,
  SeverityDotLabel,
} from './EuiPrimitives';

const SEVERITY_RANK: Record<Severity, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

const alertTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    basic: sortFn_basic,
    alphanumeric: sortFn_alphanumeric,
  },
});

const columnHelper = createColumnHelper<typeof alertTableFeatures, AlertRuleRecord>();

const ALERT_TREND_SERIES = [
  { bucket: '12:00', Critical: 1, High: 3, Medium: 28, Low: 22 },
  { bucket: '13:00', Critical: 0, High: 2, Medium: 34, Low: 30 },
  { bucket: '14:00', Critical: 5, High: 4, Medium: 41, Low: 35 },
  { bucket: '15:00', Critical: 2, High: 6, Medium: 52, Low: 40 },
  { bucket: '16:00', Critical: 4, High: 3, Medium: 68, Low: 38 },
  { bucket: '17:00', Critical: 12, High: 8, Medium: 67, Low: 32 },
];

export function AlertsTriageView({
  alerts,
  initialStatusFilter,
  initialEngineFilter = 'ALL',
  initialSeverityFilter = 'ALL',
  onBackToOverview,
  onSelectAlert,
  onChangeAlertStatus,
  onPromoteToCase,
}: {
  alerts: AlertRuleRecord[];
  initialStatusFilter: AlertStatus | 'ALL';
  initialEngineFilter?: 'ALL' | SourceEngine;
  initialSeverityFilter?: Severity | 'ALL';
  onBackToOverview: () => void;
  onSelectAlert: (alert: AlertRuleRecord) => void;
  onChangeAlertStatus: (alertId: string, status: AlertStatus) => void;
  onPromoteToCase: (alert: AlertRuleRecord) => void;
}) {
  const { dict, pick } = useI18n();
  const searchId = useId();
  const captionId = useId();

  const [statusFilter, setStatusFilter] = useState<AlertStatus | 'ALL'>(initialStatusFilter);
  const [severityFilter, setSeverityFilter] = useState<Severity | 'ALL'>(initialSeverityFilter);
  const [engineFilter, setEngineFilter] = useState<'ALL' | SourceEngine>(initialEngineFilter);
  const [query, setQuery] = useState('');
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'severity', desc: true },
  ]);

  const filtered = useMemo(
    () =>
      alerts.filter((a) => {
        if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
        if (severityFilter !== 'ALL' && a.severity !== severityFilter) return false;
        if (engineFilter !== 'ALL' && a.sourceEngine !== engineFilter) return false;
        if (query.trim()) {
          const q = query.toLowerCase();
          return (
            a.ruleName.toLowerCase().includes(q) ||
            (a.ruleNameTh && a.ruleNameTh.toLowerCase().includes(q)) ||
            a.hostName.toLowerCase().includes(q) ||
            a.userName.toLowerCase().includes(q) ||
            a.mitreTechnique.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [alerts, statusFilter, severityFilter, engineFilter, query]
  );

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor('ruleName', {
          header: dict.colRuleName,
          cell: ({ row }) => {
            const alr = row.original;
            return (
              <div className="max-w-xs min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectAlert(alr)}
                  className="min-h-6 cursor-pointer rounded-xs text-left font-medium text-[#006bb4] hover:underline"
                >
                  {pick(alr.ruleName, alr.ruleNameTh)}
                </button>
                <div
                  className="mt-0.5 font-mono text-[10px] tabular-nums text-[#5a6270]"
                  translate="no"
                >
                  {alr.ruleId} • {alr.mitreTechnique}
                </div>
              </div>
            );
          },
        }),
        columnHelper.accessor('hostName', {
          header: `${dict.colHostName} / ${dict.colUserName}`,
          cell: ({ row }) => {
            const alr = row.original;
            return (
              <div
                className="font-mono text-[11px] tabular-nums text-[#343741]"
                translate="no"
              >
                <div>{alr.hostName}</div>
                <div className="text-[#5a6270]">user: {alr.userName}</div>
              </div>
            );
          },
        }),
        columnHelper.accessor('sourceEngine', {
          header: dict.colEngineMitre,
          cell: ({ row }) => (
            <span
              className="rounded bg-[#f1f4f9] px-2 py-0.5 text-[11px] font-medium text-[#343741]"
              translate="no"
            >
              {row.original.sourceEngine}
            </span>
          ),
        }),
        columnHelper.accessor('alertCount', {
          sortFn: 'basic',
          header: ({ column }) => (
            <button
              type="button"
              {...({ 'aria-description': 'Sortable' } as Record<string, string>)}
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              className="inline-flex min-h-6 cursor-pointer items-center gap-1 rounded-xs transition-colors duration-150 hover:text-[#006bb4]"
            >
              <span>{dict.colAlertCount}</span>
              <ArrowUpDown aria-hidden="true" className="h-3 w-3" />
            </button>
          ),
          cell: ({ row }) => (
            <span className="font-mono font-semibold tabular-nums text-[#006bb4]">
              {row.original.alertCount}
            </span>
          ),
        }),
        columnHelper.accessor((row) => SEVERITY_RANK[row.severity], {
          id: 'severity',
          sortFn: 'basic',
          header: ({ column }) => (
            <button
              type="button"
              {...({ 'aria-description': 'Sortable' } as Record<string, string>)}
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              className="inline-flex min-h-6 cursor-pointer items-center gap-1 rounded-xs transition-colors duration-150 hover:text-[#006bb4]"
            >
              <span>{dict.colSeverity}</span>
              <ArrowUpDown aria-hidden="true" className="h-3 w-3" />
            </button>
          ),
          cell: ({ row }) => <SeverityDotLabel severity={row.original.severity} />,
        }),
        columnHelper.accessor('status', {
          header: dict.colStatus,
          cell: ({ row }) => {
            const st = row.original.status;
            return (
              <span
                className={`rounded px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                  st === 'Open'
                    ? 'bg-[#e6f1fa] text-[#005a9c]'
                    : st === 'Acknowledged'
                      ? 'bg-[#fcf0e6] text-[#9e4700]'
                      : 'bg-[#eef1f7] text-[#5a6270]'
                }`}
              >
                {dict.alertStatusLabels[st]}
              </span>
            );
          },
        }),
        columnHelper.display({
          id: 'actions',
          header: () => <div className="text-right">{dict.colActions}</div>,
          cell: ({ row }) => {
            const alr = row.original;
            return (
              <div className="flex justify-end gap-1.5">
                {alr.status === 'Open' && (
                  <EuiButton
                    variant="neutral"
                    onClick={() => onChangeAlertStatus(alr.id, 'Acknowledged')}
                  >
                    <CheckCircle2 aria-hidden="true" className="h-3 w-3" /> {dict.btnAckShort}
                  </EuiButton>
                )}
                <EuiButton onClick={() => onPromoteToCase(alr)}>
                  <FolderPlus aria-hidden="true" className="h-3 w-3" /> {dict.btnCaseShort}
                </EuiButton>
              </div>
            );
          },
        }),
      ]),
    [dict, pick, onSelectAlert, onChangeAlertStatus, onPromoteToCase]
  );

  const table = useTable({
    features: alertTableFeatures,
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e3e8f0] bg-white p-4">
        <div className="flex items-center gap-3">
          <EuiButton variant="neutral" onClick={onBackToOverview}>
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" /> {dict.btnBackOverview}
          </EuiButton>
          <div>
            <h2 className="text-sm font-bold text-[#1a1c21]">{dict.alertsQueueTitle}</h2>
            <p className="text-[11px] text-[#5a6270]">{dict.alertsQueueSubtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <label htmlFor={searchId} className="visually-hidden">
              {dict.searchPlaceholder}
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#5a6270]"
            />
            <input
              id={searchId}
              name="alertQuery"
              type="search"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.searchPlaceholder}
              className="h-8 rounded-md border border-[#d3dae6] bg-[#fbfcfe] pr-3 pl-8 text-xs text-[#1a1c21] placeholder:text-[#5a6270]"
            />
          </div>

          <select
            aria-label={dict.fieldSource}
            value={engineFilter}
            onChange={(e) => setEngineFilter(e.target.value as 'ALL' | SourceEngine)}
            className="h-8 rounded-md border border-[#d3dae6] bg-white px-2.5 text-xs text-[#343741]"
          >
            <option value="ALL">{dict.allEngines}</option>
            <option value="Wazuh">Wazuh</option>
            <option value="Suricata">Suricata</option>
            <option value="Wazuh + Suricata">Wazuh + Suricata</option>
          </select>

          <select
            aria-label={dict.fieldSeverity}
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as Severity | 'ALL')}
            className="h-8 rounded-md border border-[#d3dae6] bg-white px-2.5 text-xs text-[#343741]"
          >
            <option value="ALL">{dict.allSeverities}</option>
            <option value="Critical">{dict.severityLabels.Critical}</option>
            <option value="High">{dict.severityLabels.High}</option>
            <option value="Medium">{dict.severityLabels.Medium}</option>
            <option value="Low">{dict.severityLabels.Low}</option>
          </select>
        </div>
      </div>

      {/* Recharts Time-Series Alert Volume Histogram */}
      <figure className="rounded-lg border border-[#e3e8f0] bg-white px-5 py-4">
        <figcaption className="mb-2 flex items-center justify-between">
          <span className="text-xs font-bold text-[#1a1c21]">{dict.histogramTitle}</span>
          <span className="font-mono text-[11px] tabular-nums text-[#5a6270]">
            {dict.histogramMeta}
          </span>
        </figcaption>
        <div className="h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={ALERT_TREND_SERIES}
              margin={{ top: 4, right: 8, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef1f7" />
              <XAxis
                dataKey="bucket"
                tickLine={false}
                axisLine={{ stroke: '#d3dae6' }}
                tick={{ fontSize: 11, fill: '#5a6270' }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#5a6270' }}
              />
              <Tooltip
                contentStyle={{
                  fontSize: '11px',
                  borderRadius: '6px',
                  border: '1px solid #d3dae6',
                }}
              />
              <Bar isAnimationActive={false} dataKey="Low" name={dict.severityShort.Low} stackId="a" fill={SEVERITY_COLORS.Low} barSize={28} />
              <Bar isAnimationActive={false} dataKey="Medium" name={dict.severityShort.Medium} stackId="a" fill={SEVERITY_COLORS.Medium} />
              <Bar isAnimationActive={false} dataKey="High" name={dict.severityShort.High} stackId="a" fill={SEVERITY_COLORS.High} />
              <Bar isAnimationActive={false} dataKey="Critical" name={dict.severityShort.Critical} stackId="a" fill={SEVERITY_COLORS.Critical} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </figure>

      {/* TanStack Table v9 Triage Queue */}
      <div className="rounded-lg border border-[#e3e8f0] bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          {(['ALL', 'Open', 'Acknowledged', 'Closed'] as const).map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(st)}
                className={`min-h-7 cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-[#006bb4] text-white'
                    : 'bg-[#f1f4f9] text-[#343741] hover:bg-[#e3e8f0]'
                }`}
              >
                {st === 'ALL' ? dict.filterAllAlerts : dict.alertStatusLabels[st]}
              </button>
            );
          })}
        </div>

        <div
          role="region"
          aria-labelledby={captionId}
          tabIndex={0}
          className="overflow-x-auto rounded-xs"
        >
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <caption id={captionId} className="visually-hidden">
              {dict.alertsQueueTitle}
            </caption>
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr
                  key={hg.id}
                  className="border-b border-[#d3dae6] text-[11px] font-bold text-[#1a1c21]"
                >
                  {hg.headers.map((header) => {
                    const sortedDir = header.column.getIsSorted();
                    return (
                      <th
                        key={header.id}
                        scope="col"
                        aria-sort={
                          sortedDir === 'asc'
                            ? 'ascending'
                            : sortedDir === 'desc'
                              ? 'descending'
                              : undefined
                        }
                        className="py-2.5 pr-3 last:pr-0"
                      >
                        {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-[#eef1f7]">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-[#5a6270]">
                    {dict.emptyOpenAlerts}
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors duration-150 hover:bg-[#f8fafd]"
                  >
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id} className="py-2.5 pr-3 last:pr-0">
                        <table.FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function CasesManagementView({
  cases,
  initialStageFilter,
  initialSeverityFilter = 'ALL',
  initialSlaBucket = 'ALL',
  onBackToOverview,
  onSelectCase,
  onOpenCreateCase,
}: {
  cases: CaseRecord[];
  initialStageFilter: CaseStage | 'ALL';
  initialSeverityFilter?: Severity | 'ALL';
  initialSlaBucket?: 'ALL' | 'urgent' | 'ontrack' | 'done';
  onBackToOverview: () => void;
  onSelectCase: (c: CaseRecord) => void;
  onOpenCreateCase: () => void;
}) {
  const { dict, pick } = useI18n();
  const captionId = useId();
  const [stageFilter, setStageFilter] = useState<CaseStage | 'ALL'>(initialStageFilter);
  const [severityFilter, setSeverityFilter] = useState<Severity | 'ALL'>(initialSeverityFilter);
  const [slaBucket, setSlaBucket] = useState<'ALL' | 'urgent' | 'ontrack' | 'done'>(
    initialSlaBucket
  );

  const visible = cases.filter((c) => {
    if (stageFilter !== 'ALL' && c.status !== stageFilter) return false;
    if (severityFilter !== 'ALL' && c.severity !== severityFilter) return false;
    if (slaBucket === 'done' && c.status !== 'Closed') return false;
    if (slaBucket === 'urgent' && (c.status === 'Closed' || c.slaLeftMins >= 30)) return false;
    if (slaBucket === 'ontrack' && (c.status === 'Closed' || c.slaLeftMins < 30)) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e3e8f0] bg-white p-4">
        <div className="flex items-center gap-3">
          <EuiButton variant="neutral" onClick={onBackToOverview}>
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" /> {dict.btnBackOverview}
          </EuiButton>
          <div>
            <h2 className="text-sm font-bold text-[#1a1c21]">{dict.casesQueueTitle}</h2>
            <p className="text-[11px] text-[#5a6270]">{dict.casesQueueSubtitle}</p>
          </div>
        </div>

        <EuiButton variant="solidPrimary" onClick={onOpenCreateCase}>
          <Plus aria-hidden="true" className="h-3.5 w-3.5" /> {dict.btnCreateCase}
        </EuiButton>
      </div>

      <div className="rounded-lg border border-[#e3e8f0] bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'Open', 'In progress', 'Contained', 'Closed'] as const).map((st) => {
              const active = stageFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setStageFilter(st);
                    setSlaBucket('ALL');
                  }}
                  className={`min-h-7 cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-[#006bb4] text-white'
                      : 'bg-[#f1f4f9] text-[#343741] hover:bg-[#e3e8f0]'
                  }`}
                >
                  {st === 'ALL' ? dict.filterAllCases : dict.caseStageLabels[st]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={dict.fieldSeverity}
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as Severity | 'ALL')}
              className="h-8 rounded-md border border-[#d3dae6] bg-white px-2.5 text-xs text-[#343741]"
            >
              <option value="ALL">{dict.allSeverities}</option>
              <option value="Critical">{dict.severityLabels.Critical}</option>
              <option value="High">{dict.severityLabels.High}</option>
              <option value="Medium">{dict.severityLabels.Medium}</option>
              <option value="Low">{dict.severityLabels.Low}</option>
            </select>
          </div>
        </div>

        <div
          role="region"
          aria-labelledby={captionId}
          tabIndex={0}
          className="overflow-x-auto rounded-xs"
        >
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <caption id={captionId} className="visually-hidden">
              {dict.casesQueueTitle}
            </caption>
            <thead>
              <tr className="border-b border-[#d3dae6] text-[11px] font-bold text-[#1a1c21]">
                <th scope="col" className="py-2.5 pr-4">
                  {dict.colCaseIdAndName}
                </th>
                <th scope="col" className="py-2.5 pr-4">
                  {dict.colSeverity}
                </th>
                <th scope="col" className="py-2.5 pr-4">
                  {dict.colRisk}
                </th>
                <th scope="col" className="py-2.5 pr-4">
                  {dict.colAssignee}
                </th>
                <th scope="col" className="py-2.5 pr-4">
                  {dict.colSla}
                </th>
                <th scope="col" className="py-2.5">
                  {dict.colStatus}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef1f7]">
              {visible.map((c) => (
                <tr key={c.id} className="transition-colors duration-150 hover:bg-[#f8fafd]">
                  <td className="max-w-md min-w-0 py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => onSelectCase(c)}
                      className="min-h-6 cursor-pointer rounded-xs text-left font-medium text-[#006bb4] hover:underline"
                    >
                      {pick(c.name, c.nameTh)}
                    </button>
                    <div
                      className="mt-0.5 font-mono text-[11px] tabular-nums text-[#5a6270]"
                      translate="no"
                    >
                      {c.id} • {c.mitre} • {c.alertsCount} alerts
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <SeverityDotLabel severity={c.severity} />
                  </td>
                  <td className="py-3 pr-4 font-mono font-bold tabular-nums text-[#a61c14]">
                    {c.riskScore}
                  </td>
                  <td className="py-3 pr-4 text-[#343741]">{c.assignee}</td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-[#343741]">
                    {c.status === 'Closed'
                      ? dict.slaCompleted
                      : `${c.slaLeftMins} ${dict.slaMinsSuffix}`}
                  </td>
                  <td className="py-3">
                    <CaseStatusPill status={c.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function CreateCaseModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    severity: Severity;
    sourceEngine: SourceEngine;
    host: string;
    user: string;
    mitre: string;
    description: string;
  }) => void;
}) {
  const { dict } = useI18n();
  const titleId = useId();
  const baseId = useId();

  const [name, setName] = useState('');
  const [severity, setSeverity] = useState<Severity>('High');
  const [sourceEngine, setSourceEngine] = useState<SourceEngine>('Wazuh + Suricata');
  const [host, setHost] = useState('prod-web-gw-01');
  const [user, setUser] = useState('deploy_admin');
  const [mitre, setMitre] = useState('T1059 - Command and Scripting Interpreter');
  const [description, setDescription] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreate({
      name: name.trim(),
      severity,
      sourceEngine,
      host: host.trim() || 'unknown-host',
      user: user.trim() || 'system',
      mitre: mitre.trim() || 'T1059',
      description:
        description.trim() ||
        'เคสที่สร้างโดยนักวิเคราะห์ SOC เพื่อดำเนินการตรวจสอบเชิงลึกและกักกันผลกระทบ',
    });
    setName('');
    setDescription('');
    onClose();
  };

  return (
    <NativeCenterDialog open={open} titleId={titleId} onClose={onClose}>
      <div className="flex items-center justify-between border-b border-[#e3e8f0] px-5 py-3.5">
        <h1 id={titleId} className="text-sm font-bold text-[#1a1c21]">
          {dict.modalCreateTitle}
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label={dict.btnCancel}
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-[#5a6270] transition-colors duration-150 hover:bg-[#f1f4f9] hover:text-[#1a1c21]"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5 p-5 text-xs">
        <div>
          <label htmlFor={`${baseId}-title`} className="mb-1 block font-semibold text-[#1a1c21]">
            {dict.fieldCaseTitle}
          </label>
          <input
            id={`${baseId}-title`}
            name="caseTitle"
            required
            autoFocus
            autoComplete="off"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={dict.fieldCaseTitlePlaceholder}
            className="w-full rounded-md border border-[#d3dae6] px-3 py-2 text-[#1a1c21] placeholder:text-[#5a6270]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor={`${baseId}-severity`}
              className="mb-1 block font-semibold text-[#1a1c21]"
            >
              {dict.fieldSeverity}
            </label>
            <select
              id={`${baseId}-severity`}
              name="severity"
              value={severity}
              onChange={(e) => setSeverity(e.target.value as Severity)}
              className="w-full rounded-md border border-[#d3dae6] bg-white px-2.5 py-2 text-[#1a1c21]"
            >
              <option value="Critical">{dict.severityLabels.Critical}</option>
              <option value="High">{dict.severityLabels.High}</option>
              <option value="Medium">{dict.severityLabels.Medium}</option>
              <option value="Low">{dict.severityLabels.Low}</option>
            </select>
          </div>
          <div>
            <label
              htmlFor={`${baseId}-source`}
              className="mb-1 block font-semibold text-[#1a1c21]"
            >
              {dict.fieldSource}
            </label>
            <select
              id={`${baseId}-source`}
              name="sourceEngine"
              value={sourceEngine}
              onChange={(e) => setSourceEngine(e.target.value as SourceEngine)}
              className="w-full rounded-md border border-[#d3dae6] bg-white px-2.5 py-2 text-[#1a1c21]"
            >
              <option value="Wazuh + Suricata">Wazuh + Suricata</option>
              <option value="Wazuh">Wazuh</option>
              <option value="Suricata">Suricata</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${baseId}-host`} className="mb-1 block font-semibold text-[#1a1c21]">
              {dict.fieldPrimaryHost}
            </label>
            <input
              id={`${baseId}-host`}
              name="primaryHost"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={host}
              onChange={(e) => setHost(e.target.value)}
              className="w-full rounded-md border border-[#d3dae6] px-3 py-1.5 font-mono text-[#1a1c21]"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-user`} className="mb-1 block font-semibold text-[#1a1c21]">
              {dict.fieldPrimaryUser}
            </label>
            <input
              id={`${baseId}-user`}
              name="primaryUser"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={user}
              onChange={(e) => setUser(e.target.value)}
              className="w-full rounded-md border border-[#d3dae6] px-3 py-1.5 font-mono text-[#1a1c21]"
            />
          </div>
        </div>

        <div>
          <label htmlFor={`${baseId}-mitre`} className="mb-1 block font-semibold text-[#1a1c21]">
            {dict.fieldMitre}
          </label>
          <input
            id={`${baseId}-mitre`}
            name="mitre"
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={mitre}
            onChange={(e) => setMitre(e.target.value)}
            className="w-full rounded-md border border-[#d3dae6] px-3 py-1.5 font-mono text-[#1a1c21]"
          />
        </div>

        <div>
          <label
            htmlFor={`${baseId}-summary`}
            className="mb-1 block font-semibold text-[#1a1c21]"
          >
            {dict.fieldSummary}
          </label>
          <textarea
            id={`${baseId}-summary`}
            name="summary"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={dict.fieldSummaryPlaceholder}
            className="w-full rounded-md border border-[#d3dae6] px-3 py-2 text-[#1a1c21] placeholder:text-[#5a6270]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <EuiButton variant="neutral" onClick={onClose}>
            {dict.btnCancel}
          </EuiButton>
          <EuiButton type="submit" variant="solidPrimary">
            {dict.btnSubmitCase}
          </EuiButton>
        </div>
      </form>
    </NativeCenterDialog>
  );
}
