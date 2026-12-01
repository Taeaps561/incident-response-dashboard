'use client';

import React, { useState } from 'react';
import { CaseRecord, CaseStage } from '@/types/ir';
import { useI18n } from '@/lib/i18n';
import {
  ChartFloatingTooltip,
  ChartTooltipData,
  CollapsibleCard,
  EuiButton,
} from './EuiPrimitives';

interface CasesSummaryCardProps {
  cases: CaseRecord[];
  updatedLabel: string;
  onViewCases: (stageFilter?: CaseStage | 'ALL') => void;
}

const STAGES: Array<{ stage: CaseStage; barColor: string }> = [
  { stage: 'Open', barColor: '#2b6cb0' },
  { stage: 'In progress', barColor: '#b55400' },
  { stage: 'Contained', barColor: '#136f63' },
  { stage: 'Closed', barColor: '#cdd5e4' },
];

export function CasesSummaryCard({
  cases,
  updatedLabel,
  onViewCases,
}: CasesSummaryCardProps) {
  const { dict } = useI18n();
  const [tooltip, setTooltip] = useState<ChartTooltipData | null>(null);

  const counts: Record<CaseStage, number> = {
    Open: 0,
    'In progress': 0,
    Contained: 0,
    Closed: 0,
  };

  for (const c of cases) {
    counts[c.status] += 1;
  }

  const maxVal = Math.max(3, ...Object.values(counts));
  const ticks = Array.from({ length: maxVal + 1 }, (_, idx) => idx);

  return (
    <CollapsibleCard
      title={dict.casesCardTitle}
      updatedLabel={updatedLabel}
      actionButton={
        <EuiButton onClick={() => onViewCases('ALL')}>{dict.btnViewCases}</EuiButton>
      }
    >
      <ChartFloatingTooltip tooltip={tooltip} />

      <div className="mt-2 px-2 sm:px-5">
        <div className="mb-4 text-center text-xs text-[#343741]">
          <span className="font-mono font-bold tabular-nums text-[#1a1c21]">
            {cases.length}
          </span>{' '}
          {dict.totalCasesSuffix}
        </div>

        <div className="space-y-2.5">
          {STAGES.map(({ stage, barColor }) => {
            const count = counts[stage];
            const widthPct = maxVal > 0 ? (count / maxVal) * 100 : 0;
            const stageCases = cases.filter((c) => c.status === stage);

            return (
              <button
                key={stage}
                type="button"
                onClick={() => onViewCases(stage)}
                aria-label={`${dict.caseStageLabels[stage]}: ${count}`}
                onMouseMove={(e) =>
                  setTooltip({
                    x: e.clientX,
                    y: e.clientY,
                    title: dict.caseStageLabels[stage],
                    subtitle: `${count} ${dict.totalCasesSuffix}`,
                    rows: stageCases.slice(0, 4).map((sc) => ({
                      label: sc.id,
                      value: `Risk ${sc.riskScore}`,
                      color: barColor,
                    })),
                    footerHint: dict.clickToFilterCasesHint,
                  })
                }
                onMouseLeave={() => setTooltip(null)}
                className="group flex min-h-6 w-full cursor-pointer items-center gap-3 rounded-xs text-left"
              >
                <span className="w-24 shrink-0 text-right text-xs text-[#343741] transition-colors duration-150 group-hover:font-medium group-hover:text-[#006bb4]">
                  {dict.caseStageLabels[stage]}
                </span>

                <div className="relative h-5 flex-1 border-l border-[#d3dae6] bg-[#f8f9fc] transition-colors duration-150 group-hover:bg-[#eef4fb]">
                  {count > 0 && (
                    <div
                      className="flex h-full items-center justify-end rounded-r-xs pr-2 font-mono text-[10px] font-semibold tabular-nums transition-[width,opacity] duration-200 group-hover:opacity-90"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: barColor,
                        color: stage === 'Closed' ? '#1a1c21' : '#ffffff',
                      }}
                    >
                      {count}
                    </div>
                  )}
                </div>
              </button>
            );
          })}

          <div aria-hidden="true" className="flex items-center gap-3 pt-1">
            <div className="w-24 shrink-0" />
            <div className="relative flex flex-1 justify-between border-t border-[#e3e8f0] pt-1.5 font-mono text-[10px] tabular-nums text-[#5a6270]">
              {ticks.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </CollapsibleCard>
  );
}
