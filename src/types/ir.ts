export type Locale = 'th' | 'en';

export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';

export type AlertStatus = 'Open' | 'Acknowledged' | 'Closed';

export type CaseStage = 'Open' | 'In progress' | 'Contained' | 'Closed';

export type SourceEngine = 'Wazuh' | 'Suricata' | 'Wazuh + Suricata';

export type TimeRangePreset = '24h' | '7d' | '30d' | '90d';

export interface TimelineItem {
  id: string;
  time: string;
  actor: string;
  actorType: 'system' | 'analyst' | 'soar';
  action: string;
  actionTh?: string;
}

export interface PlaybookStep {
  id: string;
  label: string;
  labelTh?: string;
  completed: boolean;
}

export interface AlertRuleRecord {
  id: string;
  ruleId: string;
  ruleName: string;
  ruleNameTh?: string;
  sourceEngine: SourceEngine;
  severity: Severity;
  status: AlertStatus;
  alertCount: number;
  lastAlertRelative: string;
  lastAlertRelativeTh?: string;
  daysAgo: number;
  mitreTactic: string;
  mitreTechnique: string;
  hostName: string;
  hostIp: string;
  hostOs: string;
  userName: string;
  riskContribution: number;
  description: string;
  descriptionTh?: string;
  iocs: string[];
  rawSample: Record<string, unknown>;
  linkedCaseId?: string;
}

export interface CaseRecord {
  id: string;
  name: string;
  nameTh?: string;
  description: string;
  descriptionTh?: string;
  sourceEngine: SourceEngine;
  severity: Severity;
  status: CaseStage;
  irPhase:
    | 'Alert Triage'
    | 'Active Investigation'
    | 'Host/Network Contained'
    | 'Post-Incident Review (PIR)';
  riskScore: number; // 0 - 100
  mitre: string;
  alertsCount: number;
  createdAt: string;
  createdAtTh?: string;
  daysAgo: number;
  createdBy: string;
  assignee: string;
  slaLeftMins: number;
  affectedHosts: string[];
  affectedUsers: string[];
  iocs: string[];
  playbook: PlaybookStep[];
  timeline: TimelineItem[];
}

export interface EntitySeveritySummary {
  name: string;
  secondaryInfo: string;
  secondaryInfoTh?: string;
  departmentOrRole: string;
  departmentOrRoleTh?: string;
  riskScore: number;
  isolated?: boolean;
  totalAlerts: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  sources: SourceEngine[];
}

export interface IncidentsApiResponse {
  sourceMode: 'live-wazuh-suricata' | 'local-suricata-eve' | 'enterprise-simulation';
  connectorDetails: {
    wazuhConfigured: boolean;
    suricataConfigured: boolean;
    message: string;
  };
  updatedAt: string;
  alerts: AlertRuleRecord[];
  cases: CaseRecord[];
}
