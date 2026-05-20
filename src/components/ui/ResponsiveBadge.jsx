import React from 'react';
import { Badge } from '@/components/ui/badge';
import { useResponsive } from '@/components/hooks/useResponsive';
import { cn } from '@/lib/utils';

export function ResponsiveBadge({ children, variant = 'default', className, ...props }) {
  const { isMobile } = useResponsive();

  return (
    <Badge
      variant={variant}
      className={cn(
        isMobile && 'text-xs px-2 py-0.5',
        className
      )}
      {...props}
    >
      {children}
    </Badge>
  );
}