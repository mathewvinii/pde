import React, { useState, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export function OptimizedImage({ src, alt, className = '', onLoad, priority = false }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (priority && src) {
      const img = new Image();
      img.src = src;
      img.onload = () => setIsLoaded(true);
      img.onerror = () => setError(true);
    }
  }, [src, priority]);

  const handleLoad = () => {
    setIsLoaded(true);
    onLoad?.();
  };

  if (error) {
    return (
      <div className={`bg-slate-200 flex items-center justify-center ${className}`}>
        <span className="text-xs text-slate-500">Imagem indisponível</span>
      </div>
    );
  }

  return (
    <>
      {!isLoaded && <Skeleton className={`absolute inset-0 ${className}`} />}
      <img
        src={src}
        alt={alt}
        className={`${className} ${isLoaded ? 'opacity-100' : 'opacity-0'} transition-opacity duration-300`}
        onLoad={handleLoad}
        onError={() => setError(true)}
        loading={priority ? 'eager' : 'lazy'}
      />
    </>
  );
}