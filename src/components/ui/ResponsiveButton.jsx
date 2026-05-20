import React from 'react';
import { Button } from '@/components/ui/button';
import { useResponsive } from '@/components/hooks/useResponsive';
import { cn } from '@/lib/utils';

export function ResponsiveButton({ 
  children, 
  variant = 'default', 
  size = 'default', 
  className,
  mobileSize,
  ...props 
}) {
  const { isMobile } = useResponsive();
  const finalSize = isMobile && mobileSize ? mobileSize : size;

  return (
    <Button
      variant={variant}
      size={finalSize}
      className={cn(
        isMobile && 'text-xs',
        className
      )}
      {...props}
    >
      {children}
    </Button>
  );
}