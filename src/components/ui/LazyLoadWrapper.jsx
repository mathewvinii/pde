import React, { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export function LazyLoadWrapper({ 
  children, 
  fallback = null, 
  height = 'h-20',
  isLoading = false 
}) {
  if (isLoading) {
    return fallback || <Skeleton className={`w-full ${height}`} />;
  }

  return (
    <Suspense fallback={fallback || <Skeleton className={`w-full ${height}`} />}>
      {children}
    </Suspense>
  );
}

export function withLazyLoad(Component, fallback) {
  return function LazyComponent(props) {
    return (
      <Suspense fallback={fallback || <div className="h-20" />}>
        <Component {...props} />
      </Suspense>
    );
  };
}