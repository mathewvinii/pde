import React from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown } from 'lucide-react';

/**
 * KpiCard — Enterprise BI Premium
 * variant: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'purple' | 'ai'
 */

const VARIANTS = {
  primary: {
    bg:       'bg-white border-[#E5E7EB]',
    iconBg:   '#2563EB',
    iconText: 'text-white',
    value:    'text-[#111827]',
    label:    'text-[#6B7280]',
    sub:      'text-[#6B7280]',
    trend_up: 'bg-emerald-50 text-emerald-700',
    trend_dn: 'bg-red-50 text-red-600',
    accent:   '#2563EB',
  },
  success: {
    bg:       'bg-[#f0fdf4] border-[#d1fae5]',
    iconBg:   '#059669',
    iconText: 'text-white',
    value:    'text-[#065f46]',
    label:    'text-[#6B7280]',
    sub:      'text-emerald-600',
    trend_up: 'bg-emerald-50 text-emerald-700',
    trend_dn: 'bg-red-50 text-red-600',
    accent:   '#059669',
  },
  warning: {
    bg:       'bg-[#fffbeb] border-[#fde68a]',
    iconBg:   '#d97706',
    iconText: 'text-white',
    value:    'text-[#92400e]',
    label:    'text-[#6B7280]',
    sub:      'text-amber-600',
    trend_up: 'bg-emerald-50 text-emerald-700',
    trend_dn: 'bg-red-50 text-red-600',
    accent:   '#d97706',
  },
  danger: {
    bg:       'bg-[#fff1f2] border-[#fecdd3]',
    iconBg:   '#dc2626',
    iconText: 'text-white',
    value:    'text-[#991b1b]',
    label:    'text-[#6B7280]',
    sub:      'text-red-600',
    trend_up: 'bg-emerald-50 text-emerald-700',
    trend_dn: 'bg-red-50 text-red-600',
    accent:   '#dc2626',
  },
  info: {
    bg:       'bg-[#eff6ff] border-[#bfdbfe]',
    iconBg:   '#2563EB',
    iconText: 'text-white',
    value:    'text-[#1e40af]',
    label:    'text-[#6B7280]',
    sub:      'text-blue-500',
    trend_up: 'bg-emerald-50 text-emerald-700',
    trend_dn: 'bg-red-50 text-red-600',
    accent:   '#2563EB',
  },
  neutral: {
    bg:       'bg-white border-[#E5E7EB]',
    iconBg:   '#F3F4F6',
    iconText: 'text-[#374151]',
    value:    'text-[#111827]',
    label:    'text-[#6B7280]',
    sub:      'text-[#9CA3AF]',
    trend_up: 'bg-emerald-50 text-emerald-700',
    trend_dn: 'bg-red-50 text-red-600',
    accent:   '#6B7280',
  },
  ai: {
    bg:       'bg-[#f5f3ff] border-[#ddd6fe]',
    iconBg:   '#8B5CF6',
    iconText: 'text-white',
    value:    'text-[#4c1d95]',
    label:    'text-[#6B7280]',
    sub:      'text-violet-500',
    trend_up: 'bg-emerald-50 text-emerald-700',
    trend_dn: 'bg-red-50 text-red-600',
    accent:   '#8B5CF6',
  },
  // Alias legado
  purple: {
    bg:       'bg-white border-[#E5E7EB]',
    iconBg:   '#2563EB',
    iconText: 'text-white',
    value:    'text-[#111827]',
    label:    'text-[#6B7280]',
    sub:      'text-[#9CA3AF]',
    trend_up: 'bg-emerald-50 text-emerald-700',
    trend_dn: 'bg-red-50 text-red-600',
    accent:   '#2563EB',
  },
};

export default function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  variant = 'neutral',
  trend,
  className,
}) {
  const v = VARIANTS[variant] || VARIANTS.neutral;

  return (
    <div
      className={cn('rounded-xl border p-4 flex items-start gap-3 hover-card-enterprise', v.bg, className)}
      style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.03)' }}
    >
      {Icon && (
        <div
          className="rounded-lg p-2 flex-shrink-0"
          style={{ background: v.iconBg }}
        >
          <Icon className={cn('w-4 h-4', v.iconText)} strokeWidth={2} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className={cn('text-[10.5px] font-semibold uppercase tracking-wider leading-tight mb-1 truncate', v.label)}>
          {label}
        </p>
        <p className={cn('text-[1.625rem] font-bold leading-none tracking-tight', v.value)}>
          {value ?? '—'}
        </p>
        {(sub || trend) && (
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {sub && <p className={cn('text-[11px]', v.sub)}>{sub}</p>}
            {trend && (
              <span className={cn(
                'inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-md',
                trend.up ? v.trend_up : v.trend_dn
              )}>
                {trend.up
                  ? <TrendingUp className="w-2.5 h-2.5" />
                  : <TrendingDown className="w-2.5 h-2.5" />
                }
                {trend.value}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}