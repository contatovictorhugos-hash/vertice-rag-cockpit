import React from 'react';
import type { ValuationBadgeTone } from '../engine/finance.ts';

interface StatusBadgeProps {
  label: string;
  tone: ValuationBadgeTone;
}

const TONE_MAP: Record<ValuationBadgeTone, string> = {
  emerald: 'bg-[#E3EFEA] text-[#0E5A42] border-[#C5DDD3]',
  amber: 'bg-[#FAF0E2] text-[#9A5812] border-[#EAD2AF]',
  crimson: 'bg-[#F9E8E8] text-[#A82E2E] border-[#EBCACA]',
  neutral: 'bg-[#EDF1EE] text-[#52665E] border-[#D8E0DC]',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ label, tone }) => (
  <span
    className={`inline-flex items-center whitespace-nowrap rounded-sm border px-2 py-0.5 text-[11px] font-medium ${TONE_MAP[tone]}`}
  >
    {label}
  </span>
);
