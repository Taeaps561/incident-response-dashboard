'use client';

import React, { useId } from 'react';
import {
  AlertTriangle,
  Code2,
  FolderPlus,
  Laptop,
  Lock,
  ShieldAlert,
  Unlock,
  User,
  X,
} from 'lucide-react';
import {
  AlertRuleRecord,
  AlertStatus,
  EntitySeveritySummary,
} from '@/types/ir';
import { useI18n } from '@/lib/i18n';
import {
  EuiButton,
  NativeFlyoutDialog,
  SeverityDotCount,
  SeverityDotLabel,
} from './EuiPrimitives';

export function AlertDetailFlyout({
  alert,
  onClose,
  onChangeStatus,
  onPromoteToCase,
}: {
  alert: AlertRuleRecord | null;
  onClose: () => void;
  onChangeStatus: (alertId: string, status: AlertStatus) => void;
  onPromoteToCase: (alert: AlertRuleRecord) => void;
}) {
  const { dict, pick } = useI18n();
  const titleId = useId();
  if (!alert) return null;

  const statuses: AlertStatus[] = ['Open', 'Acknowledged', 'Closed'];

  return (
    <NativeFlyoutDialog
      open={Boolean(alert)}
      titleId={titleId}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#e3e8f0] bg-[#fbfcfe] px-6 py-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-bold tabular-nums text-[#006bb4]" translate="no">
              {alert.ruleId}
            </span>
            <span aria-hidden="true">•</span>
            <span
              className="rounded bg-[#eef2f8] px-2 py-0.5 text-[11px] font-medium text-[#343741]"
              translate="no"
            >
              {alert.sourceEngine}
            </span>
            <span aria-hidden="true">•</span>
            <SeverityDotLabel severity={alert.severity} />
          </div>
          <h1 id={titleId} className="text-base font-bold text-pretty text-[#1a1c21]">
            {pick(alert.ruleName, alert.ruleNameTh)}
          </h1>
          <p className="text-[11px] text-[#5a6270]">
            {dict.lastTriggeredPrefix} {pick(alert.lastAlertRelative, alert.lastAlertRelativeTh)} •{' '}
            <strong className="font-mono tabular-nums text-[#1a1c21]">{alert.alertCount}</strong>{' '}
            {dict.correlatedEventsSuffix}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={dict.btnClosePanel}
          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#d3dae6] text-[#5a6270] transition-colors duration-150 hover:bg-[#f1f4f9] hover:text-[#1a1c21]"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        {/* Triage Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e3e8f0] bg-[#f8fafd] p-4">
          <div>
            <h2 className="mb-1.5 text-[11px] font-bold text-[#1a1c21]">
              {dict.alertTriageStatusTitle}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {statuses.map((st) => {
                const active = alert.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeStatus(alert.id, st)}
                    className={`min-h-7 cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                      active
                        ? 'border-[#006bb4] bg-[#e6f1fa] text-[#005a9c]'
                        : 'border-[#d3dae6] bg-white text-[#343741] hover:bg-[#f5f7fa]'
                    }`}
                  >
                    {dict.alertStatusLabels[st]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <EuiButton variant="solidPrimary" onClick={() => onPromoteToCase(alert)}>
              <FolderPlus aria-hidden="true" className="h-3.5 w-3.5" /> {dict.btnEscalateToCase}
            </EuiButton>
            {alert.linkedCaseId && (
              <span className="text-[10px] text-[#5a6270]">
                {dict.linkedToPrefix}{' '}
                <strong className="font-mono text-[#1a1c21]" translate="no">
                  {alert.linkedCaseId}
                </strong>
              </span>
            )}
          </div>
        </div>

        {/* Detection Context & MITRE */}
        <div className="space-y-3 rounded-lg border border-[#e3e8f0] bg-white p-4">
          <h2 className="flex items-center gap-2 text-xs font-bold text-[#1a1c21]">
            <AlertTriangle aria-hidden="true" className="h-4 w-4 text-[#d6601e]" />
            <span>{dict.detectionContextTitle}</span>
          </h2>
          <p className="max-w-[72ch] text-xs leading-relaxed text-[#343741]">
            {pick(alert.description, alert.descriptionTh)}
          </p>

          <dl className="grid grid-cols-2 gap-3 rounded-md bg-[#f7f8fc] p-3 text-xs">
            <div>
              <dt className="text-[10px] font-semibold uppercase text-[#5a6270]">
                {dict.mitreTacticLabel}
              </dt>
              <dd className="mt-0.5 font-medium text-[#1a1c21]" translate="no">
                {alert.mitreTactic}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase text-[#5a6270]">
                {dict.mitreTechniqueLabel}
              </dt>
              <dd className="mt-0.5 font-mono font-semibold text-[#005a9c]" translate="no">
                {alert.mitreTechnique}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase text-[#5a6270]">
                {dict.targetHostLabel}
              </dt>
              <dd className="mt-0.5 font-mono text-[#1a1c21]" translate="no">
                {alert.hostName} ({alert.hostIp})
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase text-[#5a6270]">
                {dict.accountUserLabel}
              </dt>
              <dd className="mt-0.5 font-mono text-[#1a1c21]" translate="no">
                {alert.userName}
              </dd>
            </div>
          </dl>

          <div>
            <div className="mb-1.5 text-[11px] font-semibold text-[#5a6270]">
              Indicators (IOCs)
            </div>
            <div className="flex flex-wrap gap-1.5" translate="no">
              {alert.iocs.map((ioc) => (
                <span
                  key={ioc}
                  className="rounded border border-[#d3dae6] bg-[#f7f8fc] px-2 py-0.5 font-mono text-[11px] text-[#1a1c21]"
                >
                  {ioc}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Raw Telemetry JSON */}
        <div className="space-y-2.5 rounded-lg border border-[#e3e8f0] bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xs font-bold text-[#1a1c21]">
              <Code2 aria-hidden="true" className="h-4 w-4 text-[#006bb4]" />
              <span>
                {dict.rawEventTitle} ({alert.sourceEngine})
              </span>
            </h2>
            <span className="font-mono text-[10px] text-[#5a6270]">JSON Document</span>
          </div>
          <pre
            translate="no"
            className="max-h-64 overflow-auto rounded-md border border-[#e3e8f0] bg-[#1a1c21] p-3 font-mono text-[11px] leading-relaxed text-[#e6edf3]"
          >
            {JSON.stringify(alert.rawSample, null, 2)}
          </pre>
        </div>
      </div>

      <div className="flex justify-end border-t border-[#e3e8f0] bg-[#fbfcfe] px-6 py-3">
        <EuiButton variant="neutral" onClick={onClose}>
          {dict.btnClosePanel}
        </EuiButton>
      </div>
    </NativeFlyoutDialog>
  );
}

export function EntityContextFlyout({
  entity,
  entityType,
  relatedAlerts,
  onClose,
  onSelectAlert,
  onToggleIsolateEntity,
}: {
  entity: EntitySeveritySummary | null;
  entityType: 'host' | 'user';
  relatedAlerts: AlertRuleRecord[];
  onClose: () => void;
  onSelectAlert: (alert: AlertRuleRecord) => void;
  onToggleIsolateEntity: (name: string) => void;
}) {
  const { dict, pick } = useI18n();
  const titleId = useId();
  if (!entity) return null;

  return (
    <NativeFlyoutDialog
      open={Boolean(entity)}
      titleId={titleId}
      maxWidthClass="max-w-xl"
      onClose={onClose}
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#e3e8f0] bg-[#fbfcfe] px-6 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#005a9c]">
            {entityType === 'host' ? (
              <Laptop aria-hidden="true" className="h-4 w-4" />
            ) : (
              <User aria-hidden="true" className="h-4 w-4" />
            )}
            <span>
              {entityType === 'host' ? dict.hostContextHeader : dict.userContextHeader}
            </span>
          </div>
          <h1 id={titleId} className="font-mono text-lg font-bold text-[#1a1c21]" translate="no">
            {entity.name}
          </h1>
          <p className="text-xs text-[#5a6270]">
            {pick(entity.secondaryInfo, entity.secondaryInfoTh)} •{' '}
            {pick(entity.departmentOrRole, entity.departmentOrRoleTh)}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={dict.btnClosePanel}
          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#d3dae6] text-[#5a6270] transition-colors duration-150 hover:bg-[#f1f4f9] hover:text-[#1a1c21]"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        {/* Accumulated Risk Score Card */}
        <div className="rounded-lg border border-[#e3e8f0] bg-[#f8fafd] p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold text-[#1a1c21]">{dict.uebaScoreTitle}</h2>
              <p className="mt-0.5 text-[11px] text-[#5a6270]">
                {dict.uebaAggregatedPrefix} <span translate="no">{entity.sources.join(' & ')}</span>
              </p>
            </div>
            <div
              className={`rounded-lg px-3 py-1.5 font-mono text-xl font-bold tabular-nums ${
                entity.riskScore >= 85
                  ? 'bg-[#fae8e7] text-[#a61c14]'
                  : entity.riskScore >= 65
                    ? 'bg-[#fcf0e6] text-[#9e4700]'
                    : 'bg-[#e6f1fa] text-[#005a9c]'
              }`}
            >
              {entity.riskScore}/100
            </div>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-2 rounded-md border border-[#e3e8f0] bg-white p-2.5 text-center">
            <div>
              <div className="text-[10px] text-[#5a6270]">{dict.severityShort.Critical}</div>
              <SeverityDotCount severity="Critical" count={entity.critical} />
            </div>
            <div>
              <div className="text-[10px] text-[#5a6270]">{dict.severityShort.High}</div>
              <SeverityDotCount severity="High" count={entity.high} />
            </div>
            <div>
              <div className="text-[10px] text-[#5a6270]">{dict.severityShort.Medium}</div>
              <SeverityDotCount severity="Medium" count={entity.medium} />
            </div>
            <div>
              <div className="text-[10px] text-[#5a6270]">{dict.severityShort.Low}</div>
              <SeverityDotCount severity="Low" count={entity.low} />
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#e3e8f0] pt-3">
            <div className="text-xs">
              {dict.entityStatusLabel}{' '}
              {entity.isolated ? (
                <span className="font-bold text-[#a61c14]">
                  {entityType === 'host'
                    ? dict.statusHostQuarantined
                    : dict.statusUserSuspended}
                </span>
              ) : (
                <span className="font-semibold text-[#136f63]">
                  {dict.statusNormalMonitored}
                </span>
              )}
            </div>
            <EuiButton
              variant={entity.isolated ? 'neutral' : 'dangerSoft'}
              onClick={() => onToggleIsolateEntity(entity.name)}
            >
              {entity.isolated ? (
                <>
                  <Unlock aria-hidden="true" className="h-3.5 w-3.5" /> {dict.btnReleaseContainment}
                </>
              ) : (
                <>
                  <Lock aria-hidden="true" className="h-3.5 w-3.5" />{' '}
                  {entityType === 'host'
                    ? dict.btnIsolateEndpoint
                    : dict.btnSuspendAccount}
                </>
              )}
            </EuiButton>
          </div>
        </div>

        {/* Correlated Detections on this Entity */}
        <div className="space-y-2.5">
          <h2 className="flex items-center gap-2 text-xs font-bold text-[#1a1c21]">
            <ShieldAlert aria-hidden="true" className="h-4 w-4 text-[#006bb4]" />
            <span>
              {dict.correlatedDetectionsTitle} ({relatedAlerts.length} {dict.rulesSuffix})
            </span>
          </h2>

          <ul
            role="list"
            className="divide-y divide-[#eef1f7] rounded-lg border border-[#e3e8f0] bg-white"
          >
            {relatedAlerts.map((alr) => (
              <li
                key={alr.id}
                className="flex items-center justify-between gap-3 p-3 transition-colors duration-150 hover:bg-[#f8fafd]"
              >
                <div className="min-w-0 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectAlert(alr);
                    }}
                    className="min-h-6 cursor-pointer rounded-xs text-left text-xs font-medium text-[#006bb4] hover:underline"
                  >
                    {pick(alr.ruleName, alr.ruleNameTh)}
                  </button>
                  <div className="text-[11px] text-[#5a6270]">
                    <span translate="no">{alr.sourceEngine}</span> •{' '}
                    <span className="font-mono" translate="no">
                      {alr.mitreTechnique}
                    </span>{' '}
                    • <span className="font-mono tabular-nums">{alr.alertCount}</span>{' '}
                    {dict.eventsSuffix}
                  </div>
                </div>
                <SeverityDotLabel severity={alr.severity} />
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex justify-end border-t border-[#e3e8f0] bg-[#fbfcfe] px-6 py-3">
        <EuiButton variant="neutral" onClick={onClose}>
          {dict.btnClosePanel}
        </EuiButton>
      </div>
    </NativeFlyoutDialog>
  );
}
