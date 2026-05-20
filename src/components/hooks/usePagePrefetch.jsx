import { useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';

// Fallback no-op queryClient para uso fora de QueryClientProvider
const noopQueryClient = { setQueryData: () => {} };

// Cache global em memória para dados pré-carregados
const globalCache = new Map();
const pendingRequests = new Map();

/**
 * Hook otimizado para pré-carregar dados das páginas
 * Usa React Query cache + memória para navegação instantânea
 */
export function usePagePrefetch() {
  const prefetchedRef = useRef(new Set());
  let queryClient = noopQueryClient;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    queryClient = useQueryClient();
  } catch (_) {
    // Fora de QueryClientProvider — usa fallback no-op
  }

  // Prefetch com deduplicação de requests
  const prefetchData = useCallback(async (pageKey, fetchFunction, queryKey) => {
    if (prefetchedRef.current.has(pageKey)) return;
    
    // Se já existe request pendente, aguarda
    if (pendingRequests.has(pageKey)) {
      return pendingRequests.get(pageKey);
    }

    // Verifica cache em memória primeiro (mais rápido que localStorage)
    const cached = globalCache.get(pageKey);
    if (cached && Date.now() - cached.timestamp < 3 * 60 * 1000) {
      prefetchedRef.current.add(pageKey);
      return cached.data;
    }

    const request = (async () => {
      try {
        const data = await fetchFunction();
        
        // Salva no cache em memória
        globalCache.set(pageKey, { data, timestamp: Date.now() });
        
        // Também popula o React Query cache se queryKey fornecida
        if (queryKey) {
          queryClient.setQueryData(queryKey, data);
        }

        prefetchedRef.current.add(pageKey);
        return data;
      } catch (err) {
        console.warn(`Prefetch falhou para ${pageKey}:`, err);
        return null;
      } finally {
        pendingRequests.delete(pageKey);
      }
    })();

    pendingRequests.set(pageKey, request);
    return request;
  }, [queryClient]);

  useEffect(() => {
    // Prefetch inicial após 2 segundos usando requestIdleCallback para não bloquear
    const timer = setTimeout(() => {
      const runPrefetch = async () => {
        try {
          const { Revenda, CustomForm, Evaluation } = await import('@/entities/all');
          
          // Prefetch apenas dados críticos
          Promise.allSettled([
            prefetchData('forms', () => CustomForm.filter({ status: 'ativo' }), ['forms']),
            prefetchData('evaluations_recent', () => Evaluation.list('-created_date', 50), ['evaluations'])
          ]);
        } catch (err) {
          // Silencioso
        }
      };

      if ('requestIdleCallback' in window) {
        requestIdleCallback(runPrefetch, { timeout: 3000 });
      } else {
        runPrefetch();
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [prefetchData]);

  // Função para forçar prefetch de uma página específica (hover/focus)
  const prefetchPage = useCallback((pageName) => {
    // Usar requestIdleCallback para não bloquear interações
    const runPrefetch = async () => {
      const { Client, Revenda, CustomForm, Evaluation, User } = await import('@/entities/all');
      
      const prefetchMap = {
        'RotasDiversas': async () => {
          await Promise.allSettled([
            prefetchData('forms', () => CustomForm.filter({ status: 'ativo' }), ['forms']),
            prefetchData('clients_light', async () => {
              const userData = await User.me();
              if (userData.tipo_usuario === 'Administrador') {
                return Client.list('-created_date', 100);
              }
              return [];
            })
          ]);
        },
        'PontosDeVenda': async () => {
          await Promise.allSettled([
            prefetchData('revendas', () => Revenda.filter({ status: 'ativa' }), ['revendas'])
          ]);
        },
        'Dashboard': async () => {
          await prefetchData('evaluations_recent', () => Evaluation.list('-created_date', 30), ['evaluations']);
        },
        'DashboardRotasDiversas': async () => {
          await Promise.allSettled([
            prefetchData('forms', () => CustomForm.filter({ status: 'ativo' }), ['forms']),
            prefetchData('evaluations_custom', () => Evaluation.filter({ evaluationType: 'Custom' }, '-created_date', 50))
          ]);
        }
      };

      if (prefetchMap[pageName]) {
        prefetchMap[pageName]();
      }
    };

    if ('requestIdleCallback' in window) {
      requestIdleCallback(runPrefetch, { timeout: 2000 });
    } else {
      setTimeout(runPrefetch, 100);
    }
  }, [prefetchData]);

  return { prefetchPage, globalCache };
}

// Função utilitária para obter dados do cache global
export function getCachedData(key) {
  const cached = globalCache.get(key);
  if (cached && Date.now() - cached.timestamp < 5 * 60 * 1000) {
    return cached.data;
  }
  return null;
}

// Função para invalidar cache
export function invalidateCache(key) {
  if (key) {
    globalCache.delete(key);
  } else {
    globalCache.clear();
  }
}