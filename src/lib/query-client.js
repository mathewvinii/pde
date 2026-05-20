import { QueryClient } from '@tanstack/react-query';

export const queryClientInstance = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: 1,
      retryDelay: 1500,
    },
    mutations: {
      retry: 0,
    },
  },
});

export const clearUserCache = () => {
  queryClientInstance.invalidateQueries({ queryKey: ['users'] });
  queryClientInstance.invalidateQueries({ queryKey: ['User'] });
};