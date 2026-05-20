import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Loader2, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Lista otimizada para mobile com lazy loading e virtualização simples
 */
export default function MobileOptimizedList({
  items = [],
  renderItem,
  keyExtractor,
  initialBatchSize = 10,
  batchSize = 10,
  emptyComponent,
  loadingComponent,
  headerComponent,
  className = '',
  itemHeight = 'auto', // Para virtualização, se definido
  onEndReached,
  endReachedThreshold = 0.8
}) {
  const [displayCount, setDisplayCount] = useState(initialBatchSize);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const containerRef = useRef(null);
  const observerRef = useRef(null);
  const loadMoreRef = useRef(null);

  // Items visíveis
  const visibleItems = useMemo(() => {
    return items.slice(0, displayCount);
  }, [items, displayCount]);

  const hasMore = displayCount < items.length;

  // Carregar mais itens
  const loadMore = useCallback(() => {
    if (isLoadingMore || !hasMore) return;
    
    setIsLoadingMore(true);
    
    // Simular delay mínimo para UX suave
    requestAnimationFrame(() => {
      setDisplayCount(prev => Math.min(prev + batchSize, items.length));
      setIsLoadingMore(false);
    });
  }, [isLoadingMore, hasMore, batchSize, items.length]);

  // Intersection Observer para lazy loading
  useEffect(() => {
    if (!loadMoreRef.current) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore) {
          loadMore();
        }
      },
      { threshold: 0.1, rootMargin: '100px' }
    );

    observerRef.current.observe(loadMoreRef.current);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [hasMore, loadMore]);

  // Reset quando items mudam
  useEffect(() => {
    setDisplayCount(initialBatchSize);
  }, [items.length, initialBatchSize]);

  // Scroll handler para onEndReached
  useEffect(() => {
    if (!onEndReached || !containerRef.current) return;

    const handleScroll = () => {
      const container = containerRef.current;
      if (!container) return;

      const scrollPercentage = 
        (container.scrollTop + container.clientHeight) / container.scrollHeight;
      
      if (scrollPercentage >= endReachedThreshold) {
        onEndReached();
      }
    };

    const container = containerRef.current;
    container.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      container.removeEventListener('scroll', handleScroll);
    };
  }, [onEndReached, endReachedThreshold]);

  if (items.length === 0) {
    return emptyComponent || (
      <div className="text-center py-8 text-slate-500">
        Nenhum item encontrado
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className={`overflow-auto ${className}`}
    >
      {headerComponent}
      
      <div className="space-y-2">
        {visibleItems.map((item, index) => (
          <div 
            key={keyExtractor ? keyExtractor(item, index) : index}
            style={itemHeight !== 'auto' ? { height: itemHeight } : undefined}
          >
            {renderItem(item, index)}
          </div>
        ))}
      </div>

      {/* Trigger para carregar mais */}
      <div ref={loadMoreRef} className="py-4">
        {hasMore && (
          <div className="text-center">
            {isLoadingMore ? (
              <div className="flex items-center justify-center gap-2 text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">Carregando...</span>
              </div>
            ) : (
              <Button
                variant="ghost"
                onClick={loadMore}
                className="text-purple-600 hover:text-purple-700"
              >
                <ChevronDown className="w-4 h-4 mr-1" />
                Carregar mais ({items.length - displayCount} restantes)
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Contador */}
      {items.length > initialBatchSize && (
        <div className="text-center text-xs text-slate-400 pb-2">
          Mostrando {visibleItems.length} de {items.length}
        </div>
      )}
    </div>
  );
}