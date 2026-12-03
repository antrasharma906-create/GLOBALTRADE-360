import React from 'react';

type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_CLASSES: Record<StatusTone, string> = {
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-red-50 text-red-800 border-red-200',
  info: 'bg-teal-50 text-teal-800 border-teal-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function inferStatusTone(status: string): StatusTone {
  const s = status.toLowerCase();
  if (
    s.includes('deliver') ||
    s.includes('verif') ||
    s.includes('paid') ||
    s.includes('settled') ||
    s.includes('cleared') ||
    s === 'low'
  ) {
    return 'success';
  }
  if (
    s.includes('transit') ||
    s.includes('dispatch') ||
    s.includes('shipped') ||
    s.includes('submit') ||
    s.includes('confirm') ||
    s.includes('ready')
  ) {
    return 'info';
  }
  if (
    s.includes('missing') ||
    s.includes('unpaid') ||
    s.includes('cancel') ||
    s.includes('delay') ||
    s.includes('> 7d') ||
    s === 'high'
  ) {
    return 'danger';
  }
  if (
    s.includes('at risk') ||
    s.includes('pending') ||
    s.includes('process') ||
    s.includes('customs') ||
    s.includes('partial') ||
    s.includes('production') ||
    s.includes('port') ||
    s === 'medium' ||
    s === 'ordered'
  ) {
    return 'warning';
  }
  return 'neutral';
}

interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ label, tone }) => {
  const resolved = tone ?? inferStatusTone(label);
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium border rounded whitespace-nowrap shrink-0 ${TONE_CLASSES[resolved]}`}
    >
      {label}
    </span>
  );
};
