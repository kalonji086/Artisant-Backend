import type { ReactNode } from 'react';

export type StatTone = 'brand' | 'green' | 'amber' | 'violet' | 'rose' | 'cyan';

const TONES: Record<StatTone, { box: string; icon: string; edge: string }> = {
  brand: { box: 'bg-brand-light', icon: 'text-brand', edge: 'border-l-brand' },
  green: { box: 'bg-emerald-50', icon: 'text-emerald-600', edge: 'border-l-emerald-500' },
  amber: { box: 'bg-amber-50', icon: 'text-amber-600', edge: 'border-l-amber-500' },
  violet: { box: 'bg-violet-50', icon: 'text-violet-600', edge: 'border-l-violet-500' },
  rose: { box: 'bg-rose-50', icon: 'text-rose-600', edge: 'border-l-rose-500' },
  cyan: { box: 'bg-cyan-50', icon: 'text-cyan-600', edge: 'border-l-cyan-500' },
};

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: ReactNode;
  tone?: StatTone;
}

export default function StatCard({ label, value, hint, icon, tone = 'brand' }: StatCardProps) {
  const palette = TONES[tone];
  return (
    <div className={`group relative overflow-hidden rounded-2xl border border-gray-100 border-l-4 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg ${palette.edge}`}>
      <span className={`pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-40 transition-transform duration-300 group-hover:scale-125 ${palette.box}`} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-ink">{value}</p>
          {hint ? <p className="mt-1.5 text-xs leading-5 text-muted">{hint}</p> : null}
        </div>
        <span className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 ring-black/5 ${palette.box} ${palette.icon}`}>
          {icon}
        </span>
      </div>
    </div>
  );
}
