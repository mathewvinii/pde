import { useEffect, useState } from 'react';

export function usePendingSync(storageKey = 'pendingSync') {
  const [pendingItems, setPendingItems] = useState([]);
  const [hasPending, setHasPending] = useState(false);

  useEffect(() => {
    // Carregar itens pendentes
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        const items = JSON.parse(saved);
        setPendingItems(items);
        setHasPending(items.length > 0);
      } catch (e) {
        console.error('Erro ao carregar itens pendentes:', e);
      }
    }

    // Monitorar mudanças em outra aba
    const handleStorageChange = (e) => {
      if (e.key === storageKey) {
        try {
          const items = e.newValue ? JSON.parse(e.newValue) : [];
          setPendingItems(items);
          setHasPending(items.length > 0);
        } catch (e) {
          console.error('Erro ao sincronizar itens pendentes:', e);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [storageKey]);

  const addPending = (item) => {
    setPendingItems(prev => {
      const updated = [...prev, { ...item, id: Date.now() }];
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setHasPending(updated.length > 0);
      return updated;
    });
  };

  const clearPending = () => {
    setPendingItems([]);
    localStorage.removeItem(storageKey);
    setHasPending(false);
  };

  return { pendingItems, hasPending, addPending, clearPending };
}