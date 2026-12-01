'use client';

import React, { useId, useState } from 'react';
import {
  CheckSquare,
  Clock,
  Copy,
  Check,
  History,
  Send,
  ShieldAlert,
  ShieldCheck,
  Square,
  X,
} from 'lucide-react';
import { CaseRecord, CaseStage } from '@/types/ir';
import { useI18n } from '@/lib/i18n';
import {
  CaseStatusPill,
  EuiButton,
  NativeFlyoutDialog,
  SeverityDotLabel,
} from './EuiPrimitives';

interface CaseDetailFlyoutProps {
  incidentCase: CaseRecord | null;
  onClose: () => void;
  onChangeStage: (caseId: string, nextStage: CaseStage) => void;
  onTogglePlaybookStep: (caseId: string, stepId: string) => void;
  onAddComment: (
    caseId: string,
    noteEn: string,
    noteTh?: string,
    actorType?: 'analyst' | 'soar'
  ) => void;
}

const STAGES: CaseStage[] = ['Open', 'In progress', 'Contained', 'Closed'];

export function CaseDetailFlyout({
  incidentCase,
  onClose,
  onChangeStage,
  onTogglePlaybookStep,
  onAddComment,
}: CaseDetailFlyoutProps) {
  const { dict, pick, locale } = useI18n();
  const [noteInput, setNoteInput] = useState('');
  const [copiedIoc, setCopiedIoc] = useState<string | null>(null);
  const titleId = useId();
  const noteInputId = useId();

  if (!incidentCase) return null;

  const completedSteps = incidentCase.playbook.filter((s) => s.completed).length;
  const totalSteps = incidentCase.playbook.length;
  const progressPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  const handleCopy = (ioc: string) => {
    navigator.clipboard?.writeText(ioc);
    setCopiedIoc(ioc);
    setTimeout(() => setCopiedIoc(null), 1500);
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    const text = noteInput.trim();
    onAddComment(incidentCase.id, text, text, 'analyst');
    setNoteInput('');
  };

  return (
    <NativeFlyoutDialog
      open={Boolean(incidentCase)}
      titleId={titleId}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
    >
      {/* Top Flyout Header */}
      <div className="flex items-start justify-between gap-4 border-b border-[#e3e8f0] bg-[#fbfcfe] px-6 py-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-bold tabular-nums text-[#006bb4]" translate="no">
              {incidentCase.id}
            </span>
            <span aria-hidden="true" className="text-[#98a2b3]">
              •
            </span>
            <span
              className="rounded bg-[#eef2f8] px-2 py-0.5 text-[11px] font-medium text-[#343741]"
              translate="no"
            >
              {incidentCase.sourceEngine}
            </span>
            <span aria-hidden="true" className="text-[#98a2b3]">
              •
            </span>
            <SeverityDotLabel severity={incidentCase.severity} />
            <span aria-hidden="true" className="text-[#98a2b3]">
              •
            </span>
            <span className="font-mono text-[11px] font-semibold tabular-nums text-[#a61c14]">
              Risk {incidentCase.riskScore}/100
            </span>
          </div>
          <h1 id={titleId} className="text-base font-bold text-pretty text-[#1a1c21]">
            {pick(incidentCase.name, incidentCase.nameTh)}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5a6270]">
            <span>
              {dict.assigneeLabel}:{' '}
              <strong className="text-[#343741]">{incidentCase.assignee}</strong>
            </span>
            <span aria-hidden="true">•</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Clock aria-hidden="true" className="h-3 w-3" />
              {incidentCase.status === 'Closed'
                ? dict.slaMet
                : `${dict.slaRemainingPrefix} ${incidentCase.slaLeftMins} ${dict.slaMinsSuffix}`}
            </span>
          </div>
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

      {/* Scrollable Body */}
      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        {/* Lifecycle Stage Controls */}
        <div className="rounded-lg border border-[#e3e8f0] bg-[#f8fafd] p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-xs font-bold text-[#1a1c21]">{dict.lifecycleTitle}</h2>
            <CaseStatusPill status={incidentCase.status} />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {STAGES.map((stage) => {
              const active = incidentCase.status === stage;
              return (
                <button
                  key={stage}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeStage(incidentCase.id, stage)}
                  className={`min-h-11 cursor-pointer rounded-md border px-2.5 py-2 text-left transition-colors duration-150 ${
                    active
                      ? 'border-[#006bb4] bg-[#e6f1fa] text-[#005a9c]'
                      : 'border-[#d3dae6] bg-white text-[#343741] hover:bg-[#f5f7fa]'
                  }`}
                >
                  <div className="text-[11px] font-bold">{dict.caseStageLabels[stage]}</div>
                  <div className="text-[10px] text-[#5a6270]">{dict.stageSteps[stage]}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Executive Summary + MITRE + IOCs */}
        <div className="space-y-3 rounded-lg border border-[#e3e8f0] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-xs font-bold text-[#1a1c21]">
              <ShieldAlert aria-hidden="true" className="h-4 w-4 text-[#d6601e]" />
              <span>{dict.summaryAndIocsTitle}</span>
            </h2>
            <span
              className="rounded bg-[#f1f4f9] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#005a9c]"
              translate="no"
            >
              MITRE: {incidentCase.mitre}
            </span>
          </div>

          <p className="max-w-[72ch] text-xs leading-relaxed text-[#343741]">
            {pick(incidentCase.description, incidentCase.descriptionTh)}
          </p>

          <div className="grid grid-cols-1 gap-2 border-t border-[#eef1f7] pt-3 text-xs sm:grid-cols-2">
            <div>
              <span className="text-[11px] font-semibold text-[#5a6270]">
                {dict.affectedHostsLabel}{' '}
              </span>
              <span className="font-mono text-[#1a1c21]" translate="no">
                {incidentCase.affectedHosts.join(', ')}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-semibold text-[#5a6270]">
                {dict.affectedUsersLabel}{' '}
              </span>
              <span className="font-mono text-[#1a1c21]" translate="no">
                {incidentCase.affectedUsers.join(', ')}
              </span>
            </div>
          </div>

          <div className="pt-1">
            <div className="mb-1.5 text-[11px] font-semibold text-[#5a6270]">
              {dict.extractedIocsLabel}
            </div>
            <div className="flex flex-wrap gap-1.5" translate="no">
              {incidentCase.iocs.map((ioc) => (
                <button
                  key={ioc}
                  type="button"
                  onClick={() => handleCopy(ioc)}
                  className="inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded border border-[#d3dae6] bg-[#f7f8fc] px-2.5 py-1 font-mono text-[11px] text-[#1a1c21] transition-colors duration-150 hover:border-[#006bb4] hover:bg-[#e6f1fa]"
                >
                  <span>{ioc}</span>
                  {copiedIoc === ioc ? (
                    <Check aria-hidden="true" className="h-3 w-3 text-[#136f63]" />
                  ) : (
                    <Copy aria-hidden="true" className="h-3 w-3 text-[#5a6270]" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {incidentCase.status !== 'Contained' && incidentCase.status !== 'Closed' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#ebbab7] bg-[#fdf4f3] px-3 py-2.5">
              <div className="text-[11px] text-[#a61c14]">
                <strong>{dict.soarPromptBold}</strong> {dict.soarPromptText}
              </div>
              <EuiButton
                variant="dangerSoft"
                onClick={() => {
                  const hosts = incidentCase.affectedHosts.join(', ');
                  onAddComment(
                    incidentCase.id,
                    `Executed Wazuh Active Response (firewall-drop + VLAN quarantine) on ${hosts}`,
                    `สั่งรัน Wazuh Active Response (บล็อก Firewall และแยกเครื่องเข้าสู่ VLAN กักกัน) บน ${hosts} สำเร็จ`,
                    'soar'
                  );
                  onChangeStage(incidentCase.id, 'Contained');
                }}
              >
                <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />{' '}
                {dict.btnContainAndBlock}
              </EuiButton>
            </div>
          )}
        </div>

        {/* Interactive Response Playbook */}
        <div className="space-y-3 rounded-lg border border-[#e3e8f0] bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-[#1a1c21]">{dict.playbookTitle}</h2>
            <span className="font-mono text-[11px] font-semibold tabular-nums text-[#136f63]">
              {completedSteps}/{totalSteps} {dict.completedSuffix} ({progressPct}%)
            </span>
          </div>

          <progress
            value={completedSteps}
            max={totalSteps || 1}
            aria-label={dict.playbookTitle}
            className="h-1.5 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-[#1b8577] [&::-webkit-progress-bar]:bg-[#eef1f7] [&::-webkit-progress-value]:bg-[#1b8577]"
          />

          <ol className="space-y-1.5 pt-1">
            {incidentCase.playbook.map((step) => (
              <li key={step.id}>
                <button
                  type="button"
                  aria-pressed={step.completed}
                  onClick={() => onTogglePlaybookStep(incidentCase.id, step.id)}
                  className="flex min-h-8 w-full cursor-pointer items-start gap-2.5 rounded-md p-1.5 text-left text-xs transition-colors duration-150 hover:bg-[#f7f8fc]"
                >
                  {step.completed ? (
                    <CheckSquare
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#1b8577]"
                    />
                  ) : (
                    <Square
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#5a6270]"
                    />
                  )}
                  <span
                    className={
                      step.completed
                        ? 'text-[#5a6270] line-through'
                        : 'font-medium text-[#1a1c21]'
                    }
                  >
                    {pick(step.label, step.labelTh)}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        {/* Case Timeline & Analyst Notes */}
        <div className="space-y-3 rounded-lg border border-[#e3e8f0] bg-white p-4">
          <h2 className="flex items-center gap-2 text-xs font-bold text-[#1a1c21]">
            <History aria-hidden="true" className="h-4 w-4 text-[#006bb4]" />
            <span>{dict.timelineTitle}</span>
          </h2>

          <ol className="space-y-3 border-l-2 border-[#d3dae6] pl-4">
            {incidentCase.timeline.map((item) => (
              <li key={item.id} className="relative text-xs">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white ${
                    item.actorType === 'soar'
                      ? 'bg-[#1b8577]'
                      : item.actorType === 'analyst'
                        ? 'bg-[#006bb4]'
                        : 'bg-[#d6601e]'
                  }`}
                />
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5a6270]">
                  <span className="font-mono font-semibold tabular-nums text-[#1a1c21]">
                    {item.time}
                  </span>
                  <span aria-hidden="true">•</span>
                  <span className="font-mono font-semibold text-[#005a9c]" translate="no">
                    {item.actor}
                  </span>
                  <span className="rounded bg-[#f1f4f9] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#343741]">
                    {locale === 'th'
                      ? item.actorType === 'soar'
                        ? 'SOAR อัตโนมัติ'
                        : item.actorType === 'analyst'
                          ? 'นักวิเคราะห์'
                          : 'ระบบตรวจจับ'
                      : item.actorType}
                  </span>
                </div>
                <p className="mt-0.5 text-[#343741]">
                  {pick(item.action, item.actionTh)}
                </p>
              </li>
            ))}
          </ol>

          <form onSubmit={handleNoteSubmit} className="flex gap-2 pt-2">
            <label htmlFor={noteInputId} className="visually-hidden">
              {dict.timelineTitle}
            </label>
            <input
              id={noteInputId}
              name="analystNote"
              type="text"
              autoComplete="off"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder={dict.notePlaceholder}
              className="h-8 flex-1 rounded-md border border-[#d3dae6] bg-[#fbfcfe] px-3 text-xs text-[#1a1c21] placeholder:text-[#5a6270]"
            />
            <EuiButton type="submit" variant="solidPrimary">
              <Send aria-hidden="true" className="h-3.5 w-3.5" /> {dict.btnLogNote}
            </EuiButton>
          </form>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-[#e3e8f0] bg-[#fbfcfe] px-6 py-3">
        <span className="text-[11px] text-[#5a6270]">
          {dict.correlatedAlertsFooter}{' '}
          <strong className="font-mono tabular-nums text-[#1a1c21]">
            {incidentCase.alertsCount}
          </strong>
        </span>
        <EuiButton variant="neutral" onClick={onClose}>
          {dict.btnClosePanel}
        </EuiButton>
      </div>
    </NativeFlyoutDialog>
  );
}
