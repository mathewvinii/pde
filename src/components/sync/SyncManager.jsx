import React, { useEffect, useCallback } from 'react';
import { useNetworkStatus } from '@/components/hooks/useNetworkStatus';
import { useSyncQueue } from '@/components/hooks/useSyncQueue';
import { useNotification } from '@/components/notifications/NotificationCenter';
import { Wifi, WifiOff, Loader } from 'lucide-react';
import { motion } from 'framer-motion';

export function SyncManager({ onSync = null }) {
  const { isOnline, connectionType } = useNetworkStatus();
  const { queue, isSyncing, sync } = useSyncQueue();
  const { addNotification } = useNotification();

  // Tentar sincronizar quando voltar online
  useEffect(() => {
    if (isOnline && queue.length > 0 && !isSyncing) {
      const timer = setTimeout(() => {
        handleSync();
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [isOnline, queue.length, isSyncing]);

  const handleSync = useCallback(async () => {
    if (!onSync) return;

    try {
      await sync(onSync);
      if (queue.length > 0) {
        addNotification(`${queue.length} itens sincronizados com sucesso`, 'success');
      }
    } catch (error) {
      addNotification('Erro ao sincronizar dados', 'error');
      console.error('Sync error:', error);
    }
  }, [queue, sync, onSync, addNotification]);

  return (
    <motion.div
      className="fixed bottom-4 left-4 z-40 flex items-center gap-3 px-4 py-3 rounded-lg bg-slate-900 text-white shadow-lg"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {isOnline ? (
        <>
          <Wifi className="w-4 h-4 text-green-400" />
          <span className="text-sm">{connectionType} • Online</span>
          {queue.length > 0 && (
            <>
              <span className="text-xs bg-yellow-500 px-2 py-1 rounded">
                {queue.length} pendente
              </span>
              {isSyncing ? (
                <Loader className="w-4 h-4 animate-spin" />
              ) : (
                <button
                  onClick={handleSync}
                  className="text-xs px-2 py-1 bg-blue-500 hover:bg-blue-600 rounded transition-colors"
                >
                  Sincronizar
                </button>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <WifiOff className="w-4 h-4 text-red-400" />
          <span className="text-sm">Offline • Dados serão sincronizados</span>
        </>
      )}
    </motion.div>
  );
}