/**
 * Hook centralizado para buscar entidades com React Query.
 * Garante cache compartilhado entre páginas e evita fetches duplicados.
 *
 * Uso:
 *   const { data: clients, isLoading } = useEntityQuery('clients', () =>
 *     Client.filter({ status: 'ativo' }, '-created_date', 500)
 *   );
 *
 * Parâmetros opcionais:
 *   staleTime (ms) — sobrescreve o padrão de 5min
 *   enabled — boolean para controlar se o fetch deve ocorrer
 *   select — função para transformar/filtrar os dados retornados
 */
import { useQuery } from '@tanstack/react-query';

export function useEntityQuery(queryKey, fetchFn, options = {}) {
  const {
    staleTime,
    enabled = true,
    select,
    onSuccess,
    placeholderData,
  } = options;

  return useQuery({
    queryKey: Array.isArray(queryKey) ? queryKey : [queryKey],
    queryFn: fetchFn,
    staleTime,
    enabled,
    select,
    placeholderData,
    meta: { onSuccess },
  });
}

/**
 * Versão para múltiplas entidades em paralelo (substitui Promise.all manual).
 * Retorna isLoading = true enquanto qualquer query ainda carrega.
 */
export function useEntitiesReady(queryResults) {
  const isLoading = queryResults.some(r => r.isLoading);
  const isError = queryResults.some(r => r.isError);
  return { isLoading, isError };
}