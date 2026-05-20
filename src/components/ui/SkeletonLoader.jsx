import React from 'react';
import { cn } from '@/lib/utils';

export function SkeletonLoader({ className, variant = 'text', count = 1 }) {
  const baseClass = 'bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 animate-pulse rounded';

  const variants = {
    text: 'h-4 w-full',
    title: 'h-6 w-3/4',
    card: 'h-32 w-full rounded-2xl',
    line: 'h-3 w-full',
    button: 'h-9 w-24 rounded-md',
    avatar: 'h-10 w-10 rounded-full',
    input: 'h-9 w-full rounded-md',
  };

  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={cn(baseClass, variants[variant], className)}
        />
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5, columns = 4 }) {
  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex gap-3 p-3 bg-slate-50 rounded-lg">
        {Array.from({ length: columns }).map((_, i) => (
          <SkeletonLoader key={`header-${i}`} variant="title" className="flex-1" />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={`row-${rowIdx}`} className="flex gap-3 p-3 border border-slate-100 rounded-lg">
          {Array.from({ length: columns }).map((_, colIdx) => (
            <SkeletonLoader key={`cell-${rowIdx}-${colIdx}`} variant="text" className="flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3">
      <SkeletonLoader variant="title" />
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonLoader key={i} variant="text" />
      ))}
    </div>
  );
}

export function SkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} lines={2} />
      ))}
    </div>
  );
}