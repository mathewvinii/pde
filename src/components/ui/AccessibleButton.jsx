import React from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function AccessibleButton({
  ariaLabel,
  ariaDescription,
  ariaPressed,
  ariaDisabled,
  children,
  className,
  ...props
}) {
  return (
    <Button
      aria-label={ariaLabel}
      aria-description={ariaDescription}
      aria-pressed={ariaPressed}
      aria-disabled={ariaDisabled}
      className={cn('focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500', className)}
      {...props}
    >
      {children}
    </Button>
  );
}

export function AccessibleIconButton({
  icon: IconComponent,
  label,
  ...props
}) {
  return (
    <button
      aria-label={label}
      className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors"
      {...props}
    >
      <IconComponent className="w-5 h-5" />
    </button>
  );
}