import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useResponsive } from '@/components/hooks/useResponsive';
import { cn } from '@/lib/utils';

export function ResponsiveCard({ children, className, padding = true, ...props }) {
  const { isMobile } = useResponsive();

  return (
    <Card
      className={cn(
        padding && (isMobile ? 'p-3' : 'p-4'),
        className
      )}
      {...props}
    >
      {children}
    </Card>
  );
}

export function ResponsiveCardHeader({ children, className, ...props }) {
  const { isMobile } = useResponsive();

  return (
    <CardHeader
      className={cn(
        isMobile && 'pb-2',
        className
      )}
      {...props}
    >
      {children}
    </CardHeader>
  );
}

export function ResponsiveCardTitle({ children, className, ...props }) {
  const { isMobile } = useResponsive();

  return (
    <CardTitle
      className={cn(
        isMobile && 'text-lg',
        className
      )}
      {...props}
    >
      {children}
    </CardTitle>
  );
}