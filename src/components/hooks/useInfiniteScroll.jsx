import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * Hook para infinite scroll com paginação server-side.
 *
 * @param {Function} fetchFn - função async (page, limit) => { items: [], hasMore: bool }
 * @param {number} limit - itens por página
 * @returns { items, loading, hasMore, loadMore, reset }
 */
export function useInfiniteScroll(fetchFn, limit = 50) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const pageRef = useRef(0);
  const fetchFnRef = useRef(fetchFn);

  // Atualizar ref sem re-disparar o effect
  useEffect(() => { fetchFnRef.current = fetchFn; }, [fetchFn]);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const result = await fetchFnRef.current(pageRef.current, limit);
      setItems(prev => pageRef.current === 0 ? result.items : [...prev, ...result.items]);
      setHasMore(result.hasMore);
      pageRef.current += 1;
    } finally {
      setLoading(false);
    }
  }, [loading, hasMore, limit]);

  const reset = useCallback(() => {
    pageRef.current = 0;
    setItems([]);
    setHasMore(true);
  }, []);

  return { items, loading, hasMore, loadMore, reset };
}

/**
 * Hook para observar o elemento sentinela e disparar loadMore
 * quando ele entra no viewport.
 */
export function useScrollSentinel(loadMore, hasMore) {
  const sentinelRef = useRef(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore, hasMore]);

  return sentinelRef;
}