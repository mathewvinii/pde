import { useEffect, useState, useCallback, useRef } from 'react';

export function useSmartCache(key, fetchFn, options = {}) {
  const { ttl = 5 * 60 * 1000, maxSize = 10 } = options;
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const cacheRef = useRef(new Map());
  const timerRef = useRef(null);

  const getCachedData = useCallback(() => {
    const cached = cacheRef.current.get(key);
    if (cached && Date.now() - cached.timestamp < ttl) {
      return cached.data;
    }
    cacheRef.current.delete(key);
    return null;
  }, [key, ttl]);

  const setCachedData = useCallback((newData) => {
    if (cacheRef.current.size >= maxSize) {
      const firstKey = cacheRef.current.keys().next().value;
      cacheRef.current.delete(firstKey);
    }
    cacheRef.current.set(key, {
      data: newData,
      timestamp: Date.now(),
    });
  }, [key, maxSize]);

  useEffect(() => {
    const cachedData = getCachedData();
    
    if (cachedData) {
      setData(cachedData);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    
    fetchFn()
      .then((result) => {
        setCachedData(result);
        setData(result);
        setError(null);
      })
      .catch((err) => {
        setError(err);
        console.error(`Cache error for ${key}:`, err);
      })
      .finally(() => {
        setIsLoading(false);
      });

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [key, fetchFn, getCachedData, setCachedData]);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    cacheRef.current.delete(key);
    try {
      const result = await fetchFn();
      setCachedData(result);
      setData(result);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [key, fetchFn, setCachedData]);

  return { data, isLoading, error, refetch };
}