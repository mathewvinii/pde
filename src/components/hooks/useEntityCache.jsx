import { useState, useEffect, useCallback, useRef } from 'react';
import dbManager from '../utils/indexedDBManager';
import { useNetworkStatus } from './useNetworkStatus';

/**
 * Hook para gerenciar cache de entidades com suporte offline
 * Implementa estratégia "stale-while-revalidate"
 */
export function useEntityCache(entityName, fetchFunction, options = {}) {
  const {
    cacheKey = `entity_${entityName}`,
    maxAge = 5 * 60 * 1000, // 5 minutos padrão
    autoFetch = true,
    staleWhileRevalidate = true
  } = options;

  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isFromCache, setIsFromCache] = useState(false);
  
  const { isOnline } = useNetworkStatus();
  const fetchLockRef = useRef(false);

  // Carregar do cache
  const loadFromCache = useCallback(async () => {
    try {
      const cached = await dbManager.getItem(cacheKey);
      if (cached && cached.data) {
        setData(cached.data);
        setLastUpdated(cached.timestamp);
        setIsFromCache(true);
        return { data: cached.data, timestamp: cached.timestamp };
      }
    } catch (err) {
      console.error(`Erro ao carregar cache de ${entityName}:`, err);
    }
    return null;
  }, [cacheKey, entityName]);

  // Salvar no cache
  const saveToCache = useCallback(async (newData) => {
    try {
      await dbManager.setItem(cacheKey, newData);
      setLastUpdated(Date.now());
    } catch (err) {
      console.error(`Erro ao salvar cache de ${entityName}:`, err);
    }
  }, [cacheKey, entityName]);

  // Buscar dados frescos do servidor
  const fetchFreshData = useCallback(async (showLoading = true) => {
    if (fetchLockRef.current) return null;
    if (!isOnline) {
      console.log(`Offline: usando cache para ${entityName}`);
      return null;
    }

    fetchLockRef.current = true;
    
    if (showLoading) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    
    setError(null);

    try {
      const freshData = await fetchFunction();
      setData(freshData);
      setIsFromCache(false);
      await saveToCache(freshData);
      return freshData;
    } catch (err) {
      console.error(`Erro ao buscar ${entityName}:`, err);
      setError(err);
      return null;
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
      fetchLockRef.current = false;
    }
  }, [entityName, fetchFunction, isOnline, saveToCache]);

  // Estratégia stale-while-revalidate
  const loadData = useCallback(async () => {
    setIsLoading(true);
    
    // Primeiro, tentar carregar do cache
    const cached = await loadFromCache();
    
    if (cached) {
      const isStale = Date.now() - cached.timestamp > maxAge;
      
      if (staleWhileRevalidate && isStale && isOnline) {
        // Mostrar dados do cache mas revalidar em background
        setIsLoading(false);
        fetchFreshData(false); // Não mostrar loading, apenas refresh indicator
      } else if (!isStale) {
        // Cache ainda é válido
        setIsLoading(false);
      } else if (!isOnline) {
        // Offline, usar cache mesmo que stale
        setIsLoading(false);
      } else {
        // Cache muito antigo e online, buscar novo
        await fetchFreshData(true);
      }
    } else if (isOnline) {
      // Sem cache, buscar do servidor
      await fetchFreshData(true);
    } else {
      // Sem cache e offline
      setIsLoading(false);
      setError(new Error('Sem conexão e sem dados em cache'));
    }
  }, [loadFromCache, maxAge, staleWhileRevalidate, isOnline, fetchFreshData]);

  // Carregar dados inicialmente
  useEffect(() => {
    if (autoFetch) {
      loadData();
    }
  }, [autoFetch]); // Removido loadData das deps para evitar loops

  // Revalidar quando voltar online
  useEffect(() => {
    const handleBackOnline = () => {
      if (staleWhileRevalidate) {
        fetchFreshData(false);
      }
    };

    window.addEventListener('app:back-online', handleBackOnline);
    return () => window.removeEventListener('app:back-online', handleBackOnline);
  }, [fetchFreshData, staleWhileRevalidate]);

  // Função para forçar refresh
  const refresh = useCallback(() => {
    return fetchFreshData(true);
  }, [fetchFreshData]);

  // Função para limpar cache
  const clearCache = useCallback(async () => {
    try {
      await dbManager.removeItem(cacheKey);
      setData(null);
      setLastUpdated(null);
    } catch (err) {
      console.error('Erro ao limpar cache:', err);
    }
  }, [cacheKey]);

  return {
    data,
    isLoading,
    isRefreshing,
    error,
    lastUpdated,
    isFromCache,
    isOnline,
    refresh,
    clearCache,
    loadData
  };
}