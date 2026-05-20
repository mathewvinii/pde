import React, { useState, useEffect, useCallback } from 'react';
import offlineCacheManager from '../utils/offlineCacheManager';
import { useNetworkStatus } from './useNetworkStatus';

/**
 * Hook simplificado para usar dados com cache offline
 * @param {string} entityType - Tipo da entidade (CLIENTS, REVENDAS, USERS, etc.)
 * @param {Function} fetchFunction - Função para buscar dados do servidor
 * @param {Object} options - Opções adicionais
 */
export function useCachedData(entityType, fetchFunction, options = {}) {
  const { autoFetch = true, deps = [] } = options;
  
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [isFromCache, setIsFromCache] = useState(false);
  
  const { isOnline } = useNetworkStatus();

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Primeiro, tentar carregar do cache
      const cached = await offlineCacheManager.getCachedEntity(entityType);
      
      if (cached && cached.data) {
        setData(cached.data);
        setIsFromCache(true);
        setIsLoading(false);

        // Se cache está expirado e estamos online, atualizar em background
        if (cached.isExpired && isOnline) {
          setIsRefreshing(true);
          try {
            const freshData = await fetchFunction();
            setData(freshData);
            setIsFromCache(false);
            await offlineCacheManager.cacheEntity(entityType, freshData);
          } catch (err) {
            console.warn(`Erro ao atualizar ${entityType} em background:`, err);
          } finally {
            setIsRefreshing(false);
          }
        }
      } else if (isOnline) {
        // Sem cache e online: buscar do servidor
        const freshData = await fetchFunction();
        setData(freshData);
        setIsFromCache(false);
        await offlineCacheManager.cacheEntity(entityType, freshData);
        setIsLoading(false);
      } else {
        // Sem cache e offline: erro
        setError(new Error('Sem conexão e sem dados em cache'));
        setIsLoading(false);
      }
    } catch (err) {
      console.error(`Erro ao carregar ${entityType}:`, err);
      setError(err);
      setIsLoading(false);
    }
  }, [entityType, fetchFunction, isOnline]);

  // Forçar refresh dos dados
  const refresh = useCallback(async () => {
    if (!isOnline) {
      return { success: false, error: 'Sem conexão' };
    }

    setIsRefreshing(true);
    try {
      const freshData = await fetchFunction();
      setData(freshData);
      setIsFromCache(false);
      await offlineCacheManager.cacheEntity(entityType, freshData);
      return { success: true };
    } catch (err) {
      console.error(`Erro ao atualizar ${entityType}:`, err);
      return { success: false, error: err.message };
    } finally {
      setIsRefreshing(false);
    }
  }, [entityType, fetchFunction, isOnline]);

  // Carregar dados inicialmente
  useEffect(() => {
    if (autoFetch) {
      loadData();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFetch, ...deps]);

  // Recarregar quando voltar online
  useEffect(() => {
    const handleBackOnline = () => {
      if (isFromCache) {
        refresh();
      }
    };

    window.addEventListener('app:back-online', handleBackOnline);
    return () => window.removeEventListener('app:back-online', handleBackOnline);
  }, [isFromCache, refresh]);

  return {
    data,
    isLoading,
    isRefreshing,
    error,
    isFromCache,
    isOnline,
    refresh,
    loadData
  };
}