import { useState, useEffect, useCallback, useRef } from 'react';
import dbManager from '../utils/indexedDBManager';

/**
 * Hook de cache robusto usando IndexedDB
 * Suporta grandes volumes de dados e sincronização inteligente
 */
export function useDataCache(cacheKey, fetchFunction, options = {}) {
  const {
    ttl = 10 * 60 * 1000, // 10 minutos por padrão
    staleWhileRevalidate = true,
    onError = null,
    autoRefresh = false,
    refreshInterval = 10 * 60 * 1000
  } = options;

  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isStale, setIsStale] = useState(false);
  const [error, setError] = useState(null);
  const [lastFetch, setLastFetch] = useState(null);
  
  const isMountedRef = useRef(true);
  const refreshTimerRef = useRef(null);

  // Carregar do cache (IndexedDB)
  const loadFromCache = useCallback(async () => {
    try {
      const cached = await dbManager.getItem(cacheKey);
      
      if (cached && cached.data) {
        const age = Date.now() - cached.timestamp;
        
        if (age < ttl) {
          // Cache válido
          if (isMountedRef.current) {
            setData(cached.data);
            setIsStale(false);
            setLastFetch(cached.timestamp);
          }
          return true;
        } else if (staleWhileRevalidate) {
          // Cache expirado mas mostra enquanto atualiza
          if (isMountedRef.current) {
            setData(cached.data);
            setIsStale(true);
            setLastFetch(cached.timestamp);
          }
          return true;
        }
      }
    } catch (err) {
      console.warn('Erro ao ler cache do IndexedDB:', err);
    }
    return false;
  }, [cacheKey, ttl, staleWhileRevalidate]);

  // Salvar no cache (IndexedDB)
  const saveToCache = useCallback(async (data) => {
    try {
      await dbManager.setItem(cacheKey, data);
    } catch (err) {
      console.error('Erro ao salvar no IndexedDB:', err);
      // Se falhar, tentar limpar caches antigos
      try {
        await dbManager.clearOldCaches(60 * 60 * 1000); // Limpar caches de mais de 1 hora
        await dbManager.setItem(cacheKey, data);
      } catch (retryErr) {
        console.error('Erro ao salvar cache mesmo após limpeza:', retryErr);
      }
    }
  }, [cacheKey]);

  // Buscar dados frescos
  const fetchFreshData = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setError(null);
      }
      
      const freshData = await fetchFunction();
      
      if (isMountedRef.current) {
        setData(freshData);
        setIsStale(false);
        setLastFetch(Date.now());
      }
      
      // Salvar no cache em background
      saveToCache(freshData).catch(err => {
        console.warn('Falha ao salvar cache em background:', err);
      });
      
      return freshData;
    } catch (err) {
      console.error('Erro ao buscar dados:', err);
      
      if (isMountedRef.current) {
        setError(err);
      }
      
      if (onError) onError(err);
      
      // Se falhar e não tem cache, propaga o erro
      if (!data && !silent) {
        throw err;
      }
    } finally {
      if (!silent && isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [fetchFunction, saveToCache, data, onError]);

  // Revalidar (forçar atualização)
  const revalidate = useCallback(async () => {
    if (isMountedRef.current) {
      setIsLoading(true);
    }
    return fetchFreshData(false);
  }, [fetchFreshData]);

  // Limpar cache
  const clearCache = useCallback(async () => {
    try {
      await dbManager.removeItem(cacheKey);
      if (isMountedRef.current) {
        setData(null);
        setIsStale(false);
        setLastFetch(null);
      }
    } catch (err) {
      console.error('Erro ao limpar cache:', err);
    }
  }, [cacheKey]);

  // Setup auto-refresh
  useEffect(() => {
    if (autoRefresh && refreshInterval > 0 && data && !isLoading) {
      refreshTimerRef.current = setInterval(() => {
        console.log(`Auto-refresh para ${cacheKey}`);
        fetchFreshData(true); // Silent refresh
      }, refreshInterval);

      return () => {
        if (refreshTimerRef.current) {
          clearInterval(refreshTimerRef.current);
        }
      };
    }
  }, [autoRefresh, refreshInterval, cacheKey, data, isLoading, fetchFreshData]);

  // Efeito principal - carrega dados
  useEffect(() => {
    isMountedRef.current = true;

    const loadData = async () => {
      // 1. Tentar carregar do cache primeiro (não bloqueia UI)
      const hasCache = await loadFromCache();

      if (hasCache && isMountedRef.current) {
        setIsLoading(false);
        // 2. Apenas revalida em background se cache estiver stale
        if (isStale) {
          fetchFreshData(true).catch(() => {});
        }
        return;
      }

      // 3. Sem cache: buscar dados frescos (mostra loading)
      try {
        await fetchFreshData(false);
      } catch (err) {
        if (isMountedRef.current) setIsLoading(false);
      }
    };

    loadData();

    return () => {
      isMountedRef.current = false;
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]); // Só recarrega se a chave mudar

  return {
    data,
    isLoading,
    isStale,
    error,
    lastFetch,
    revalidate,
    clearCache
  };
}