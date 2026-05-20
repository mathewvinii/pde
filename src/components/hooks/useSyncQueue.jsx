import { useEffect, useRef, useState } from 'react';

export function useSyncQueue() {
  const [queue, setQueue] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const storageKey = 'syncQueue';

  // Carregar fila do localStorage ao iniciar
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        setQueue(JSON.parse(saved));
      } catch (e) {
        console.error('Erro ao carregar fila de sincronização:', e);
      }
    }
  }, []);

  // Persistir fila no localStorage
  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(queue));
  }, [queue]);

  const addToQueue = (item) => {
    const queueItem = {
      id: Date.now(),
      ...item,
      timestamp: new Date().toISOString(),
      retries: 0,
    };
    setQueue(prev => [...prev, queueItem]);
    return queueItem.id;
  };

  const removeFromQueue = (id) => {
    setQueue(prev => prev.filter(item => item.id !== id));
  };

  const updateQueueItem = (id, updates) => {
    setQueue(prev =>
      prev.map(item => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const sync = async (syncFn) => {
    if (queue.length === 0 || isSyncing) return;

    setIsSyncing(true);
    try {
      for (const item of queue) {
        if (item.retries >= 3) {
          console.warn('Item descartado após 3 tentativas:', item);
          removeFromQueue(item.id);
          continue;
        }

        try {
          await syncFn(item);
          removeFromQueue(item.id);
        } catch (error) {
          updateQueueItem(item.id, { retries: item.retries + 1 });
          console.error(`Erro ao sincronizar item ${item.id}:`, error);
        }
      }
    } finally {
      setIsSyncing(false);
    }
  };

  return { queue, isSyncing, addToQueue, removeFromQueue, sync };
}