import React, { useState } from 'react';
import { formatCurrency } from '../../utils/formatters';

interface CountryBarDatum {
  label: string;
  subLabel?: string;
  primaryValue: number;
  secondaryValue: number;
}

interface GroupedBarChartProps {
  data: CountryBarDatum[];
  primaryLabel: string;
  secondaryLabel: string;
  height?: number;
}

export const GroupedBarChart: React.FC<GroupedBarChartProps> = ({
  data,
  primaryLabel,
  secondaryLabel,
  height = 250,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-slate-500">
        No chart data available.
      </div>
    );
  }

  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.primaryValue, d.secondaryValue))
  );

  const ticks = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div className="w-full">
      <div className="flex items-center justify-end gap-5 mb-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-xs bg-[#0B1F3A] inline-block" />
          <span>{primaryLabel}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-xs bg-teal-600 inline-block" />
          <span>{secondaryLabel}</span>
        </div>
      </div>

      <div className="relative" style={{ height }}>
        {/* Horizontal Gridlines */}
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-8">
          {ticks.map((t) => (
            <div key={t} className="flex items-center w-full">
              <span className="w-16 pr-2 text-right font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                {formatCurrency(maxVal * t, 'INR', true)}
              </span>
              <div className="flex-1 border-b border-dashed border-slate-200" />
            </div>
          ))}
        </div>

        {/* Bars */}
        <div className="relative z-10 h-full flex items-end pl-16 pb-8 gap-2 sm:gap-4">
          {data.map((d, idx) => {
            const h1 = Math.max(2, (d.primaryValue / maxVal) * 100);
            const h2 = Math.max(2, (d.secondaryValue / maxVal) * 100);
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={d.label}
                className="relative flex-1 h-full flex flex-col justify-end items-center group"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {isHovered && (
                  <div className="absolute -top-2 z-20 -translate-y-full bg-[#0B1F3A] text-white px-3 py-2 rounded shadow-lg text-xs whitespace-nowrap pointer-events-none">
                    <div className="font-semibold mb-1">{d.label}</div>
                    <div className="flex items-center justify-between gap-4 font-mono tabular-nums">
                      <span className="text-slate-300">{primaryLabel}:</span>
                      <span>{formatCurrency(d.primaryValue, 'INR')}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 font-mono tabular-nums">
                      <span className="text-teal-300">{secondaryLabel}:</span>
                      <span>{formatCurrency(d.secondaryValue, 'INR')}</span>
                    </div>
                  </div>
                )}

                <div className="w-full h-full flex items-end justify-center gap-1.5 px-1">
                  <div
                    className="w-4 sm:w-6 bg-[#0B1F3A] group-hover:bg-[#143461] rounded-t-xs transition-opacity"
                    style={{ height: `${h1}%` }}
                  />
                  <div
                    className="w-4 sm:w-6 bg-teal-600 group-hover:bg-teal-500 rounded-t-xs transition-opacity"
                    style={{ height: `${h2}%` }}
                  />
                </div>

                <div className="absolute -bottom-7 text-center w-full">
                  <span className="text-[11px] font-medium text-slate-700 truncate block px-0.5">
                    {d.subLabel ?? d.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface HorizontalStageItem {
  label: string;
  count: number;
  tone?: 'navy' | 'teal' | 'amber' | 'red' | 'emerald' | 'slate';
}

const STAGE_COLOR: Record<NonNullable<HorizontalStageItem['tone']>, string> = {
  navy: 'bg-[#0B1F3A]',
  teal: 'bg-teal-600',
  amber: 'bg-amber-500',
  red: 'bg-red-600',
  emerald: 'bg-emerald-600',
  slate: 'bg-slate-500',
};

export const HorizontalDistributionChart: React.FC<{
  items: HorizontalStageItem[];
}> = ({ items }) => {
  const maxCount = Math.max(1, ...items.map((i) => i.count));

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const widthPct = Math.round((item.count / maxCount) * 100);
        const barClass = STAGE_COLOR[item.tone ?? 'teal'];
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">{item.label}</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {item.count}
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-xs overflow-hidden">
              <div
                className={`h-full ${barClass} rounded-xs transition-all duration-200`}
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
