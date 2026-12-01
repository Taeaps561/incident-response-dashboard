'use client';

import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  Radio,
  RefreshCw,
  Zap,
} from 'lucide-react';
import {
  ENTERPRISE_ALERTS,
  ENTERPRISE_CASES,
  SIMULATED_ATTACK_TEMPLATES,
} from '@/data/enterpriseMock';
import {
  AlertRuleRecord,
  AlertStatus,
  CaseRecord,
  CaseStage,
  EntitySeveritySummary,
  IncidentsApiResponse,
  Severity,
  SourceEngine,
  TimeRangePreset,
} from '@/types/ir';
import { useI18n } from '@/lib/i18n';
import { AlertsSummaryCard } from '@/components/AlertsSummaryCard';
import { CasesSummaryCard } from '@/components/CasesSummaryCard';
import {
  EntitySeverityTableCard,
  OpenAlertsByRuleCard,
  RecentlyCreatedCasesCard,
} from '@/components/OverviewTables';
import { CaseDetailFlyout } from '@/components/CaseDetailFlyout';
import {
  AlertDetailFlyout,
  EntityContextFlyout,
} from '@/components/AlertAndEntityFlyout';
import {
  AlertsTriageView,
  CasesManagementView,
  CreateCaseModal,
} from '@/components/SubViews';

const TIME_RANGE_MAX_DAYS: Record<TimeRangePreset, number> = {
  '24h': 1,
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

const STAGE_TO_PHASE: Record<CaseStage, CaseRecord['irPhase']> = {
  Open: 'Alert Triage',
  'In progress': 'Active Investigation',
  Contained: 'Host/Network Contained',
  Closed: 'Post-Incident Review (PIR)',
};

export default function DetectionAndResponseDashboard() {
  const { locale, setLocale, dict, pick, formatUpdatedTime } = useI18n();
  const timeRangeSelectId = useId();

  const [alerts, setAlerts] = useState<AlertRuleRecord[]>(ENTERPRISE_ALERTS);
  const [cases, setCases] = useState<CaseRecord[]>(ENTERPRISE_CASES);
  const [sourceMode, setSourceMode] =
    useState<IncidentsApiResponse['sourceMode']>('enterprise-simulation');
  const [connectorNote, setConnectorNote] = useState<string>(
    'Wazuh SIEM + Suricata IDS Ready (Simulation Fallback Active)'
  );

  const [timeRange, setTimeRange] = useState<TimeRangePreset>('30d');
  const [activeTab, setActiveTab] = useState<'overview' | 'alerts' | 'cases'>('overview');
  const [alertTabInitialFilter, setAlertTabInitialFilter] = useState<AlertStatus | 'ALL'>('ALL');
  const [alertEngineInitialFilter, setAlertEngineInitialFilter] =
    useState<'ALL' | SourceEngine>('ALL');
  const [alertSeverityInitialFilter, setAlertSeverityInitialFilter] =
    useState<Severity | 'ALL'>('ALL');
  const [caseTabInitialFilter, setCaseTabInitialFilter] = useState<CaseStage | 'ALL'>('ALL');
  const [caseSeverityInitialFilter, setCaseSeverityInitialFilter] =
    useState<Severity | 'ALL'>('ALL');
  const [caseSlaInitialFilter, setCaseSlaInitialFilter] =
    useState<'ALL' | 'urgent' | 'ontrack' | 'done'>('ALL');

  const [lastSyncedTime, setLastSyncedTime] = useState<string>('19:30');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [simIndex, setSimIndex] = useState<number>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);
  const [selectedEntity, setSelectedEntity] = useState<{
    name: string;
    type: 'host' | 'user';
  } | null>(null);
  const [isolatedEntities, setIsolatedEntities] = useState<Record<string, boolean>>({
    'windows-fin-wkst-14': true,
  });
  const [createCaseOpen, setCreateCaseOpen] = useState<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const fetchFromBackend = useCallback(
    async (manual = false) => {
      setIsRefreshing(true);
      try {
        const res = await fetch('/api/incidents', { cache: 'no-store' });
        if (res.ok) {
          const data: IncidentsApiResponse = await res.json();
          setSourceMode(data.sourceMode);
          setConnectorNote(data.connectorDetails.message);
          if (!manual) {
            setAlerts(data.alerts);
            setCases(data.cases);
          }
        }
        setLastSyncedTime(new Date().toTimeString().slice(0, 5));
        if (manual) {
          showToast(
            locale === 'th'
              ? 'อัปเดตข้อมูลล่าสุดจาก /api/incidents เรียบร้อยแล้ว'
              : 'Refreshed telemetry from /api/incidents'
          );
        }
      } catch {
        // Fallback smoothly
      } finally {
        setTimeout(() => setIsRefreshing(false), 300);
      }
    },
    [locale, showToast]
  );

  useEffect(() => {
    fetchFromBackend(false);
  }, [fetchFromBackend]);

  const updatedLabel = formatUpdatedTime(lastSyncedTime);
  const maxDays = TIME_RANGE_MAX_DAYS[timeRange];

  const filteredAlerts = useMemo(
    () => alerts.filter((a) => a.daysAgo <= maxDays),
    [alerts, maxDays]
  );

  const filteredCases = useMemo(
    () => cases.filter((c) => c.daysAgo <= maxDays),
    [cases, maxDays]
  );

  const hostSummaries = useMemo<EntitySeveritySummary[]>(() => {
    const map = new Map<string, EntitySeveritySummary>();
    for (const a of filteredAlerts) {
      const cur = map.get(a.hostName) ?? {
        name: a.hostName,
        secondaryInfo: `${a.hostIp} (${a.hostOs})`,
        secondaryInfoTh: `${a.hostIp} (${a.hostOs})`,
        departmentOrRole: 'Monitored Endpoint / Server',
        departmentOrRoleTh: 'เครื่องแม่ข่าย / เครื่องผู้ใช้งานที่เฝ้าระวัง',
        riskScore: 0,
        isolated: Boolean(isolatedEntities[a.hostName]),
        totalAlerts: 0,
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        sources: [],
      };
      cur.totalAlerts += a.alertCount;
      if (a.severity === 'Critical') cur.critical += a.alertCount;
      if (a.severity === 'High') cur.high += a.alertCount;
      if (a.severity === 'Medium') cur.medium += a.alertCount;
      if (a.severity === 'Low') cur.low += a.alertCount;
      cur.riskScore = Math.min(99, Math.max(cur.riskScore, a.riskContribution));
      if (!cur.sources.includes(a.sourceEngine)) {
        cur.sources.push(a.sourceEngine);
      }
      map.set(a.hostName, cur);
    }
    return Array.from(map.values()).sort(
      (x, y) => y.critical - x.critical || y.high - x.high || y.totalAlerts - x.totalAlerts
    );
  }, [filteredAlerts, isolatedEntities]);

  const userSummaries = useMemo<EntitySeveritySummary[]>(() => {
    const map = new Map<string, EntitySeveritySummary>();
    for (const a of filteredAlerts) {
      const isPriv = a.userName === 'root' || a.userName.includes('admin');
      const cur = map.get(a.userName) ?? {
        name: a.userName,
        secondaryInfo: `Primary host: ${a.hostName}`,
        secondaryInfoTh: `เครื่องหลักที่ใช้งาน: ${a.hostName}`,
        departmentOrRole: isPriv ? 'Privileged Identity' : 'Corporate / Service Identity',
        departmentOrRoleTh: isPriv ? 'บัญชีผู้ดูแลระบบสิทธิ์สูง' : 'บัญชีผู้ใช้งานทั่วไป / บริการระบบ',
        riskScore: 0,
        isolated: Boolean(isolatedEntities[a.userName]),
        totalAlerts: 0,
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        sources: [],
      };
      cur.totalAlerts += a.alertCount;
      if (a.severity === 'Critical') cur.critical += a.alertCount;
      if (a.severity === 'High') cur.high += a.alertCount;
      if (a.severity === 'Medium') cur.medium += a.alertCount;
      if (a.severity === 'Low') cur.low += a.alertCount;
      cur.riskScore = Math.min(99, Math.max(cur.riskScore, a.riskContribution));
      if (!cur.sources.includes(a.sourceEngine)) {
        cur.sources.push(a.sourceEngine);
      }
      map.set(a.userName, cur);
    }
    return Array.from(map.values()).sort(
      (x, y) => y.critical - x.critical || y.high - x.high || y.totalAlerts - x.totalAlerts
    );
  }, [filteredAlerts, isolatedEntities]);

  const nowShortTime = () => new Date().toTimeString().slice(0, 5);

  const handleChangeCaseStage = (caseId: string, nextStage: CaseStage) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId || c.status === nextStage) return c;
        return {
          ...c,
          status: nextStage,
          irPhase: STAGE_TO_PHASE[nextStage],
          timeline: [
            ...c.timeline,
            {
              id: `tl-${Date.now()}`,
              time: nowShortTime(),
              actor: 'soc_analyst',
              actorType: 'analyst',
              action: `Transitioned Incident Lifecycle Stage from "${c.status}" to "${nextStage}"`,
              actionTh: `ปรับสถานะการรับมือเหตุการณ์จาก "${dict.caseStageLabels[c.status]}" เป็น "${dict.caseStageLabels[nextStage]}"`,
            },
          ],
        };
      })
    );
    setLastSyncedTime(nowShortTime());
    showToast(
      locale === 'th'
        ? `เปลี่ยนสถานะเคส ${caseId} เป็น "${dict.caseStageLabels[nextStage]}" แล้ว`
        : `Case ${caseId} moved to "${nextStage}"`
    );
  };

  const handleTogglePlaybookStep = (caseId: string, stepId: string) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          playbook: c.playbook.map((s) =>
            s.id === stepId ? { ...s, completed: !s.completed } : s
          ),
        };
      })
    );
  };

  const handleAddCaseComment = (
    caseId: string,
    noteEn: string,
    noteTh?: string,
    actorType: 'analyst' | 'soar' = 'analyst'
  ) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          timeline: [
            ...c.timeline,
            {
              id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              time: nowShortTime(),
              actor: actorType === 'soar' ? 'Wazuh Active Response' : 'soc_analyst',
              actorType,
              action: noteEn,
              actionTh: noteTh || noteEn,
            },
          ],
        };
      })
    );
  };

  const handleChangeAlertStatus = (alertId: string, nextStatus: AlertStatus) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, status: nextStatus } : a))
    );
    setLastSyncedTime(nowShortTime());
    showToast(
      locale === 'th'
        ? `อัปเดตสถานะการแจ้งเตือน ${alertId} เป็น ${dict.alertStatusLabels[nextStatus]}`
        : `Alert ${alertId} status updated to ${nextStatus}`
    );
  };

  const handlePromoteAlertToCase = (alert: AlertRuleRecord) => {
    const newCaseId = `CASE-2026-${405 + cases.length}`;
    const newCase: CaseRecord = {
      id: newCaseId,
      name: alert.ruleName,
      nameTh: alert.ruleNameTh || alert.ruleName,
      description: alert.description,
      descriptionTh: alert.descriptionTh || alert.description,
      sourceEngine: alert.sourceEngine,
      severity: alert.severity,
      status: 'Open',
      irPhase: 'Alert Triage',
      riskScore: alert.riskContribution,
      mitre: `${alert.mitreTechnique} (${alert.mitreTactic})`,
      alertsCount: alert.alertCount,
      createdAt: 'Just now',
      createdAtTh: 'เมื่อสักครู่',
      daysAgo: 0,
      createdBy: 'soc_analyst',
      assignee: 'SOC Tier 2 (Assigned)',
      slaLeftMins: alert.severity === 'Critical' ? 15 : 45,
      affectedHosts: [alert.hostName],
      affectedUsers: [alert.userName],
      iocs: alert.iocs,
      playbook: [
        {
          id: `pb-${Date.now()}-1`,
          label: `Validate raw ${alert.sourceEngine} telemetry on ${alert.hostName}`,
          labelTh: `ตรวจสอบ Log ดิบจาก ${alert.sourceEngine} บนเครื่อง ${alert.hostName}`,
          completed: true,
        },
        {
          id: `pb-${Date.now()}-2`,
          label: `Contain host ${alert.hostName} or block offending IOC if malicious`,
          labelTh: `สั่งกักกันเครื่อง ${alert.hostName} หรือบล็อก IOC ที่ตรวจพบหากยืนยันการโจมตี`,
          completed: false,
        },
        {
          id: `pb-${Date.now()}-3`,
          label: 'Document root cause and conduct Post-Incident Review (PIR)',
          labelTh: 'บันทึกสาเหตุรากเหง้า (Root Cause) และจัดทำรายงานสรุปหลังเกิดเหตุ (PIR)',
          completed: false,
        },
      ],
      timeline: [
        {
          id: `tl-${Date.now()}`,
          time: nowShortTime(),
          actor: 'soc_analyst',
          actorType: 'analyst',
          action: `Escalated detection rule "${alert.ruleName}" (${alert.alertCount} events) to Incident Case ${newCaseId}`,
          actionTh: `ยกระดับกฎตรวจจับ "${alert.ruleNameTh || alert.ruleName}" (${alert.alertCount} เหตุการณ์) ขึ้นเป็นเคส ${newCaseId}`,
        },
      ],
    };

    setCases((prev) => [newCase, ...prev]);
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === alert.id
          ? { ...a, status: 'Acknowledged', linkedCaseId: newCaseId }
          : a
      )
    );
    setSelectedAlertId(null);
    setSelectedCaseId(newCaseId);
    setLastSyncedTime(nowShortTime());
    showToast(
      locale === 'th'
        ? `ยกระดับการแจ้งเตือนขึ้นเป็นเคส ${newCaseId} เรียบร้อยแล้ว`
        : `Escalated alert to ${newCaseId}`
    );
  };

  const handleCreateManualCase = (payload: {
    name: string;
    severity: Severity;
    sourceEngine: SourceEngine;
    host: string;
    user: string;
    mitre: string;
    description: string;
  }) => {
    const newCaseId = `CASE-2026-${405 + cases.length}`;
    const created: CaseRecord = {
      id: newCaseId,
      name: payload.name,
      nameTh: payload.name,
      description: payload.description,
      descriptionTh: payload.description,
      sourceEngine: payload.sourceEngine,
      severity: payload.severity,
      status: 'Open',
      irPhase: 'Alert Triage',
      riskScore: payload.severity === 'Critical' ? 92 : payload.severity === 'High' ? 78 : 55,
      mitre: payload.mitre,
      alertsCount: 1,
      createdAt: 'Just now',
      createdAtTh: 'เมื่อสักครู่',
      daysAgo: 0,
      createdBy: 'soc_analyst',
      assignee: 'SOC Tier 2',
      slaLeftMins: 30,
      affectedHosts: [payload.host],
      affectedUsers: [payload.user],
      iocs: [`host:${payload.host}`, `user:${payload.user}`],
      playbook: [
        {
          id: `m-${Date.now()}-1`,
          label: 'Scope affected endpoints and accounts',
          labelTh: 'ตรวจสอบขอบเขตเครื่องและบัญชีผู้ใช้ที่ได้รับผลกระทบ',
          completed: false,
        },
        {
          id: `m-${Date.now()}-2`,
          label: 'Execute containment and eradicate persistence',
          labelTh: 'ดำเนินการกักกันระบบและกำจัดช่องทางฝังตัวของผู้โจมตี',
          completed: false,
        },
        {
          id: `m-${Date.now()}-3`,
          label: 'Complete Post-Incident Review (PIR)',
          labelTh: 'จัดทำสรุปบทเรียนหลังเกิดเหตุ (PIR)',
          completed: false,
        },
      ],
      timeline: [
        {
          id: `tl-${Date.now()}`,
          time: nowShortTime(),
          actor: 'soc_analyst',
          actorType: 'analyst',
          action: `Manually created case ${newCaseId}`,
          actionTh: `เปิดเคสรับมือเหตุการณ์ ${newCaseId} ด้วยตนเอง`,
        },
      ],
    };
    setCases((prev) => [created, ...prev]);
    setSelectedCaseId(newCaseId);
    setLastSyncedTime(nowShortTime());
    showToast(
      locale === 'th' ? `สร้างเคส ${newCaseId} เรียบร้อยแล้ว` : `Created ${newCaseId}`
    );
  };

  const handleSimulateLiveAttack = () => {
    const tpl = SIMULATED_ATTACK_TEMPLATES[simIndex % SIMULATED_ATTACK_TEMPLATES.length];
    const newAlert: AlertRuleRecord = {
      ...tpl,
      id: `SIM-${Date.now()}`,
      lastAlertRelative: 'Just now',
      lastAlertRelativeTh: 'เมื่อสักครู่ (สด)',
    };
    setAlerts((prev) => [newAlert, ...prev]);
    setSimIndex((i) => i + 1);
    setLastSyncedTime(nowShortTime());
    showToast(
      locale === 'th'
        ? `ตรวจพบเหตุโจมตีจำลองสด: ${pick(tpl.ruleName, tpl.ruleNameTh)}`
        : `Live Telemetry Injected: ${tpl.ruleName}`
    );
  };

  const handleToggleIsolateEntity = (name: string) => {
    setIsolatedEntities((prev) => {
      const next = !prev[name];
      showToast(
        locale === 'th'
          ? next
            ? `สั่งกักกัน "${name}" ผ่าน SOAR เรียบร้อยแล้ว`
            : `ยกเลิกการกักกัน "${name}" แล้ว`
          : next
            ? `SOAR Containment executed on "${name}"`
            : `Released containment on "${name}"`
      );
      return { ...prev, [name]: next };
    });
  };

  const selectedCase = cases.find((c) => c.id === selectedCaseId) ?? null;
  const selectedAlert = alerts.find((a) => a.id === selectedAlertId) ?? null;
  const activeEntitySummary = useMemo(() => {
    if (!selectedEntity) return null;
    return selectedEntity.type === 'host'
      ? hostSummaries.find((h) => h.name === selectedEntity.name) ?? null
      : userSummaries.find((u) => u.name === selectedEntity.name) ?? null;
  }, [selectedEntity, hostSummaries, userSummaries]);

  const activeEntityAlerts = useMemo(() => {
    if (!selectedEntity) return [];
    return filteredAlerts.filter((a) =>
      selectedEntity.type === 'host'
        ? a.hostName === selectedEntity.name
        : a.userName === selectedEntity.name
    );
  }, [selectedEntity, filteredAlerts]);

  return (
    <div className="flex min-h-screen flex-col bg-[#f7f8fc]">
      {/* Centralized Polite Live Region for Status Toasts */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed right-5 bottom-5 z-50"
      >
        {toastMsg && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-md border border-[#006bb4]/30 bg-[#1a1c21] px-4 py-2.5 text-xs font-medium text-white shadow-lg">
            <Radio aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#38bdf8]" />
            <span>{toastMsg}</span>
          </div>
        )}
      </div>

      {/* TIER 1: Semantic <header> Global Top Utility Bar + Skip Link */}
      <header className="sticky top-0 z-30 border-b border-[#1e2d5c] bg-[#0f1b3d] text-white">
        <a
          href="#main-heading"
          className="visually-hidden focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-[#38bdf8] focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-[#0f1b3d]"
        >
          {dict.skipToContent}
        </a>

        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: Cyber Security Suan Dusit University Logo + Title + Tabs */}
          <div className="flex h-full min-w-0 items-center gap-5 overflow-x-auto">
            <div className="flex shrink-0 items-center gap-3 text-[15px] font-bold tracking-tight text-white">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white p-1">
                <img
                  src="./logo.png"
                  alt="Cyber Security Suan Dusit University"
                  width={36}
                  height={45}
                  className="h-full w-auto object-contain"
                />
              </span>
              <span className="hidden sm:inline">{dict.brandOrg}</span>
            </div>

            <span aria-hidden="true" className="hidden h-6 w-px bg-white/20 sm:block" />

            <nav aria-label={dict.breadcrumbSection} className="flex h-full items-center gap-1.5 text-[13px]">
              {(
                [
                  { id: 'overview', label: dict.tabOverview },
                  { id: 'alerts', label: dict.tabAlerts },
                  { id: 'cases', label: dict.tabCases },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      if (tab.id === 'alerts') {
                        setAlertTabInitialFilter('ALL');
                        setAlertEngineInitialFilter('ALL');
                        setAlertSeverityInitialFilter('ALL');
                      }
                      if (tab.id === 'cases') {
                        setCaseTabInitialFilter('ALL');
                        setCaseSeverityInitialFilter('ALL');
                        setCaseSlaInitialFilter('ALL');
                      }
                      setActiveTab(tab.id);
                    }}
                    className={`relative flex h-full cursor-pointer items-center px-3.5 font-medium whitespace-nowrap transition-colors duration-150 ${
                      isActive
                        ? 'font-semibold text-[#38bdf8]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute right-0 bottom-0 left-0 h-[2.5px] bg-[#38bdf8]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Far Top-Right: Engine Status + Simulate Demo + TH/EN Language Switcher */}
          <div className="flex shrink-0 items-center gap-2.5">
            <span
              title={connectorNote}
              className={`hidden h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium md:inline-flex ${
                sourceMode === 'enterprise-simulation'
                  ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                  : 'border-sky-400/35 bg-sky-500/15 text-sky-200'
              }`}
            >
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {sourceMode === 'enterprise-simulation'
                ? dict.connectorReady
                : dict.connectorLive}
            </span>

            <button
              type="button"
              onClick={handleSimulateLiveAttack}
              aria-label={dict.btnSimulateAttack}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-500/15 px-3 text-xs font-medium whitespace-nowrap text-amber-200 transition-colors duration-150 hover:bg-amber-500/25"
            >
              <Zap aria-hidden="true" className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{dict.btnSimulateAttack}</span>
            </button>

            {/* TH / EN Switcher pinned cleanly at far top-right */}
            <div
              role="group"
              aria-label="Language"
              translate="no"
              className="inline-flex h-8 items-center rounded-md border border-white/20 bg-white/10 p-0.5 text-xs"
            >
              <button
                type="button"
                aria-pressed={locale === 'th'}
                onClick={() => setLocale('th')}
                className={`h-full min-w-8 cursor-pointer rounded-xs px-2.5 font-semibold transition-colors duration-150 ${
                  locale === 'th'
                    ? 'bg-white text-[#0f1b3d]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                TH
              </button>
              <button
                type="button"
                aria-pressed={locale === 'en'}
                onClick={() => setLocale('en')}
                className={`h-full min-w-8 cursor-pointer rounded-xs px-2.5 font-semibold transition-colors duration-150 ${
                  locale === 'en'
                    ? 'bg-white text-[#0f1b3d]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* TIER 2: Main Content Landmark */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 space-y-4 px-4 pt-5 pb-10 sm:px-6">
        {/* Clean Page Header matching Elastic Security Reference Screenshot */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
          <h1
            id="main-heading"
            tabIndex={-1}
            className="scroll-mt-16 text-[22px] leading-tight font-bold tracking-tight text-balance text-[#1a1c21]"
          >
            {dict.headerTitle}
          </h1>

          <div className="flex items-center gap-2">
            {/* Elastic-style Date Picker Group */}
            <div className="inline-flex h-8 items-stretch overflow-hidden rounded-md border border-[#d3dae6] bg-white text-xs">
              <label
                htmlFor={timeRangeSelectId}
                className="inline-flex cursor-pointer items-center gap-1 border-r border-[#d3dae6] bg-[#e6f1fa] px-2.5 text-[#005a9c]"
              >
                <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
                <ChevronDown aria-hidden="true" className="h-3 w-3" />
                <span className="visually-hidden">{dict.colTime}</span>
              </label>
              <select
                id={timeRangeSelectId}
                name="timeRange"
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value as TimeRangePreset)}
                className="cursor-pointer bg-white px-3 font-medium text-[#1a1c21]"
              >
                <option value="24h">{dict.timeRanges['24h']}</option>
                <option value="7d">{dict.timeRanges['7d']}</option>
                <option value="30d">{dict.timeRanges['30d']}</option>
                <option value="90d">{dict.timeRanges['90d']}</option>
              </select>
            </div>

            {/* Elastic-style Soft Blue Refresh Button */}
            <button
              type="button"
              onClick={() => fetchFromBackend(true)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[#b8d8f3] bg-[#e6f1fa] px-3.5 text-xs font-medium whitespace-nowrap text-[#005a9c] transition-colors duration-150 hover:bg-[#d3e6f7]"
            >
              <RefreshCw
                aria-hidden="true"
                className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              />
              <span>{dict.btnRefresh}</span>
            </button>
          </div>
        </div>

        {activeTab === 'overview' && (
          <>
            {/* Row 1: Equal-height Alerts & Cases Summary Cards */}
            <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
              <AlertsSummaryCard
                alerts={filteredAlerts}
                updatedLabel={updatedLabel}
                onViewAlerts={(st = 'ALL', sev = 'ALL') => {
                  setAlertTabInitialFilter(st);
                  setAlertEngineInitialFilter('ALL');
                  setAlertSeverityInitialFilter(sev);
                  setActiveTab('alerts');
                }}
              />
              <CasesSummaryCard
                cases={filteredCases}
                updatedLabel={updatedLabel}
                onViewCases={(st = 'ALL') => {
                  setCaseTabInitialFilter(st);
                  setCaseSeverityInitialFilter('ALL');
                  setCaseSlaInitialFilter('ALL');
                  setActiveTab('cases');
                }}
              />
            </div>

            {/* Row 2: Open alerts by rule */}
            <OpenAlertsByRuleCard
              alerts={filteredAlerts}
              updatedLabel={updatedLabel}
              onSelectAlert={(alr) => setSelectedAlertId(alr.id)}
              onViewAllOpenAlerts={() => {
                setAlertTabInitialFilter('Open');
                setAlertEngineInitialFilter('ALL');
                setAlertSeverityInitialFilter('ALL');
                setActiveTab('alerts');
              }}
              onFilterAlertsByEngine={(engine, sev = 'ALL') => {
                setAlertTabInitialFilter('Open');
                setAlertEngineInitialFilter(engine);
                setAlertSeverityInitialFilter(sev);
                setActiveTab('alerts');
              }}
            />

            {/* Row 3: Recently created cases */}
            <RecentlyCreatedCasesCard
              cases={filteredCases}
              updatedLabel={updatedLabel}
              onSelectCase={(c) => setSelectedCaseId(c.id)}
              onViewRecentCases={() => {
                setCaseTabInitialFilter('ALL');
                setCaseSeverityInitialFilter('ALL');
                setCaseSlaInitialFilter('ALL');
                setActiveTab('cases');
              }}
              onFilterCases={({ severity = 'ALL', slaBucket = 'ALL' }) => {
                setCaseTabInitialFilter('ALL');
                setCaseSeverityInitialFilter(severity);
                setCaseSlaInitialFilter(slaBucket);
                setActiveTab('cases');
              }}
              onOpenCreateCase={() => setCreateCaseOpen(true)}
            />

            {/* Row 4: Equal-height Hosts & Users by alert severity */}
            <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
              <EntitySeverityTableCard
                title={dict.hostsBySeverityTitle}
                chartSubtitle={dict.hostsChartSubtitle}
                chartVariant="host"
                entityColumnLabel={dict.colHostName}
                tooltip={dict.hostsTooltip}
                entities={hostSummaries}
                updatedLabel={updatedLabel}
                onSelectEntity={(ent) =>
                  setSelectedEntity({ name: ent.name, type: 'host' })
                }
              />
              <EntitySeverityTableCard
                title={dict.usersBySeverityTitle}
                chartSubtitle={dict.usersChartSubtitle}
                chartVariant="user"
                entityColumnLabel={dict.colUserName}
                tooltip={dict.usersTooltip}
                entities={userSummaries}
                updatedLabel={updatedLabel}
                onSelectEntity={(ent) =>
                  setSelectedEntity({ name: ent.name, type: 'user' })
                }
              />
            </div>
          </>
        )}

        {activeTab === 'alerts' && (
          <AlertsTriageView
            key={`${alertTabInitialFilter}-${alertEngineInitialFilter}-${alertSeverityInitialFilter}`}
            alerts={filteredAlerts}
            initialStatusFilter={alertTabInitialFilter}
            initialEngineFilter={alertEngineInitialFilter}
            initialSeverityFilter={alertSeverityInitialFilter}
            onBackToOverview={() => setActiveTab('overview')}
            onSelectAlert={(alr) => setSelectedAlertId(alr.id)}
            onChangeAlertStatus={handleChangeAlertStatus}
            onPromoteToCase={handlePromoteAlertToCase}
          />
        )}

        {activeTab === 'cases' && (
          <CasesManagementView
            key={`${caseTabInitialFilter}-${caseSeverityInitialFilter}-${caseSlaInitialFilter}`}
            cases={filteredCases}
            initialStageFilter={caseTabInitialFilter}
            initialSeverityFilter={caseSeverityInitialFilter}
            initialSlaBucket={caseSlaInitialFilter}
            onBackToOverview={() => setActiveTab('overview')}
            onSelectCase={(c) => setSelectedCaseId(c.id)}
            onOpenCreateCase={() => setCreateCaseOpen(true)}
          />
        )}
      </main>

      {/* Footer Attribution Bar */}
      <footer className="border-t border-[#1e2d5c] bg-[#0f1b3d] text-slate-300">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-xs sm:px-6">
          <span className="font-mono text-[11px] text-slate-300" translate="no">
            Incident Response Dashboard • Wazuh + Suricata
          </span>
          <div className="flex items-center gap-2.5 font-medium text-white">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-white p-0.5">
              <img
                src="./logo.png"
                alt=""
                width={20}
                height={25}
                className="h-full w-auto object-contain"
              />
            </span>
            <span>{dict.footerCredit}</span>
          </div>
        </div>
      </footer>

      {/* Native <dialog> Slide-over Flyouts & Modal */}
      <CaseDetailFlyout
        incidentCase={selectedCase}
        onClose={() => setSelectedCaseId(null)}
        onChangeStage={handleChangeCaseStage}
        onTogglePlaybookStep={handleTogglePlaybookStep}
        onAddComment={handleAddCaseComment}
      />

      <AlertDetailFlyout
        alert={selectedAlert}
        onClose={() => setSelectedAlertId(null)}
        onChangeStatus={handleChangeAlertStatus}
        onPromoteToCase={handlePromoteAlertToCase}
      />

      <EntityContextFlyout
        entity={activeEntitySummary}
        entityType={selectedEntity?.type ?? 'host'}
        relatedAlerts={activeEntityAlerts}
        onClose={() => setSelectedEntity(null)}
        onSelectAlert={(alr) => setSelectedAlertId(alr.id)}
        onToggleIsolateEntity={handleToggleIsolateEntity}
      />

      <CreateCaseModal
        open={createCaseOpen}
        onClose={() => setCreateCaseOpen(false)}
        onCreate={handleCreateManualCase}
      />
    </div>
  );
}
