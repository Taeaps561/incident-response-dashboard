import { promises as fs } from 'node:fs';
import { NextResponse } from 'next/server';
import { ENTERPRISE_ALERTS, ENTERPRISE_CASES } from '@/data/enterpriseMock';
import { AlertRuleRecord, IncidentsApiResponse, Severity } from '@/types/ir';

function mapWazuhLevelToSeverity(level: number): Severity {
  if (level >= 13) return 'Critical';
  if (level >= 10) return 'High';
  if (level >= 7) return 'Medium';
  return 'Low';
}

function mapSuricataSeverity(sev: number): Severity {
  if (sev === 1) return 'High';
  if (sev === 2) return 'Medium';
  return 'Low';
}

async function fetchWazuhAlerts(url: string, user?: string, pass?: string): Promise<AlertRuleRecord[]> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (user && pass) {
    headers.Authorization = `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`;
  }

  const endpoint = `${url.replace(/\/$/, '')}/wazuh-alerts-*/_search`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      size: 100,
      sort: [{ timestamp: { order: 'desc' } }],
      query: { range: { 'rule.level': { gte: 5 } } },
    }),
    signal: AbortSignal.timeout(3500),
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Wazuh Indexer responded with HTTP ${res.status}`);
  }

  const json = await res.json();
  const hits: Array<{ _source?: Record<string, unknown> }> = json?.hits?.hits ?? [];
  const grouped = new Map<string, AlertRuleRecord>();

  for (const hit of hits) {
    const src = (hit._source ?? {}) as Record<string, any>;
    const ruleId = String(src?.rule?.id ?? '0000');
    const key = `WZ-${ruleId}`;
    const existing = grouped.get(key);

    if (existing) {
      existing.alertCount += 1;
      continue;
    }

    const level = Number(src?.rule?.level ?? 5);
    const severity = mapWazuhLevelToSeverity(level);
    const hostName = String(src?.agent?.name ?? 'unknown-host');
    const hostIp = String(src?.agent?.ip ?? src?.data?.srcip ?? '0.0.0.0');
    const userName = String(src?.data?.dstuser ?? src?.syscheck?.uname_after ?? 'system');

    grouped.set(key, {
      id: `LIVE-${key}`,
      ruleId: key,
      ruleName: String(src?.rule?.description ?? `Wazuh Rule ${ruleId}`),
      sourceEngine: 'Wazuh',
      severity,
      status: 'Open',
      alertCount: 1,
      lastAlertRelative: 'Just now (Live)',
      daysAgo: 0,
      mitreTactic: Array.isArray(src?.rule?.mitre?.tactic) ? src.rule.mitre.tactic.join(', ') : 'Detection',
      mitreTechnique: Array.isArray(src?.rule?.mitre?.id) ? src.rule.mitre.id.join(', ') : 'N/A',
      hostName,
      hostIp,
      hostOs: String(src?.agent?.os?.name ?? 'Linux / Windows Agent'),
      userName,
      riskContribution: Math.min(99, level * 6 + 10),
      description: `Live event ingested from Wazuh Indexer (${key}).`,
      iocs: [hostIp, `agent:${hostName}`, `user:${userName}`],
      rawSample: src,
    });
  }

  return Array.from(grouped.values());
}

async function readSuricataEveFile(evePath: string): Promise<AlertRuleRecord[]> {
  const raw = await fs.readFile(evePath, 'utf8');
  const lines = raw.split(/\r?\n/).filter(Boolean).slice(-300);
  const grouped = new Map<string, AlertRuleRecord>();

  for (const line of lines) {
    try {
      const ev = JSON.parse(line);
      if (ev?.event_type !== 'alert' || !ev?.alert) continue;
      const sid = String(ev.alert.signature_id ?? '0');
      const key = `SID-${sid}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.alertCount += 1;
        continue;
      }

      const severity = mapSuricataSeverity(Number(ev.alert.severity ?? 3));
      grouped.set(key, {
        id: `LIVE-${key}`,
        ruleId: key,
        ruleName: String(ev.alert.signature ?? `Suricata Alert ${sid}`),
        sourceEngine: 'Suricata',
        severity,
        status: 'Open',
        alertCount: 1,
        lastAlertRelative: 'Live EVE Log',
        daysAgo: 0,
        mitreTactic: String(ev.alert.category ?? 'Network Intrusion'),
        mitreTechnique: 'Network IDS Signature',
        hostName: String(ev.host ?? ev.dest_ip ?? 'suricata-sensor-01'),
        hostIp: String(ev.dest_ip ?? '0.0.0.0'),
        hostOs: 'Network Sensor Target',
        userName: 'network-flow',
        riskContribution: severity === 'High' ? 80 : severity === 'Medium' ? 55 : 30,
        description: `Parsed directly from Suricata EVE JSON stream (${evePath}).`,
        iocs: [
          `src:${ev.src_ip ?? 'unknown'}`,
          `dst:${ev.dest_ip ?? 'unknown'}:${ev.dest_port ?? ''}`,
          `proto:${ev.proto ?? 'TCP'}`,
        ],
        rawSample: ev,
      });
    } catch {
      // Skip malformed JSONL lines
    }
  }

  return Array.from(grouped.values());
}

export async function GET() {
  const wazuhUrl = process.env.WAZUH_INDEXER_URL;
  const wazuhUser = process.env.WAZUH_INDEXER_USER;
  const wazuhPass = process.env.WAZUH_INDEXER_PASSWORD;
  const suricataEvePath = process.env.SURICATA_EVE_PATH;

  const liveAlerts: AlertRuleRecord[] = [];
  const notes: string[] = [];

  if (wazuhUrl) {
    try {
      const wz = await fetchWazuhAlerts(wazuhUrl, wazuhUser, wazuhPass);
      liveAlerts.push(...wz);
      notes.push(`Connected to Wazuh Indexer (${wz.length} active rule groups)`);
    } catch (err) {
      notes.push(`Wazuh unreachable (${err instanceof Error ? err.message : 'timeout'}) — fallback active`);
    }
  }

  if (suricataEvePath) {
    try {
      const suri = await readSuricataEveFile(suricataEvePath);
      liveAlerts.push(...suri);
      notes.push(`Loaded Suricata EVE JSON (${suri.length} signature groups)`);
    } catch (err) {
      notes.push(`Suricata EVE path unavailable (${err instanceof Error ? err.message : 'not found'}) — fallback active`);
    }
  }

  const hasLive = liveAlerts.length > 0;
  const response: IncidentsApiResponse = {
    sourceMode: hasLive
      ? wazuhUrl
        ? 'live-wazuh-suricata'
        : 'local-suricata-eve'
      : 'enterprise-simulation',
    connectorDetails: {
      wazuhConfigured: Boolean(wazuhUrl),
      suricataConfigured: Boolean(suricataEvePath),
      message:
        notes.length > 0
          ? notes.join(' • ')
          : 'Simulation Mode (Set WAZUH_INDEXER_URL or SURICATA_EVE_PATH in .env.local for Live Lab feed)',
    },
    updatedAt: new Date().toISOString(),
    alerts: hasLive ? [...liveAlerts, ...ENTERPRISE_ALERTS] : ENTERPRISE_ALERTS,
    cases: ENTERPRISE_CASES,
  };

  return NextResponse.json(response);
}
