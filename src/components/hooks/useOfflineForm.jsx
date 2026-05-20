import { useState, useEffect, useCallback } from 'react';
import dbManager from '../utils/indexedDBManager';
import { useSyncQueue } from './useSyncQueue';

/**
 * Hook para gerenciar formulários com suporte offline
 * Salva automaticamente o progresso e sincroniza quando online
 */
export function useOfflineForm(formKey, submitFunction) {
  const [formData, setFormData] = useState({});
  const [isDirty, setIsDirty] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const { enqueue, isOnline } = useSyncQueue();

  const AUTOSAVE_KEY = `autosave_form_${formKey}`;

  // Carregar dados salvos ao montar
  useEffect(() => {
    const loadSavedData = async () => {
      try {
        const cached = await dbManager.getItem(AUTOSAVE_KEY);
        if (cached && cached.data) {
          setFormData(cached.data);
          setLastSaved(cached.timestamp);
        }
      } catch (err) {
        console.error('Erro ao carregar dados salvos:', err);
      }
    };

    loadSavedData();
  }, [AUTOSAVE_KEY]);

  // Auto-save a cada mudança (com debounce)
  useEffect(() => {
    if (!isDirty) return;

    const timer = setTimeout(async () => {
      try {
        await dbManager.setItem(AUTOSAVE_KEY, formData);
        setLastSaved(Date.now());
        setIsDirty(false);
      } catch (err) {
        console.error('Erro ao auto-salvar:', err);
      }
    }, 1000); // 1 segundo de debounce

    return () => clearTimeout(timer);
  }, [formData, isDirty, AUTOSAVE_KEY]);

  // Atualizar dados do formulário
  const updateFormData = useCallback((updates) => {
    setFormData(prev => ({ ...prev, ...updates }));
    setIsDirty(true);
  }, []);

  // Limpar dados salvos
  const clearSavedData = useCallback(async () => {
    try {
      await dbManager.removeItem(AUTOSAVE_KEY);
      setFormData({});
      setIsDirty(false);
      setLastSaved(null);
    } catch (err) {
      console.error('Erro ao limpar dados salvos:', err);
    }
  }, [AUTOSAVE_KEY]);

  // Submeter formulário (com suporte offline)
  const submitForm = useCallback(async (data = formData) => {
    try {
      if (isOnline) {
        // Se online, enviar diretamente
        const result = await submitFunction(data);
        await clearSavedData();
        return result;
      } else {
        // Se offline, adicionar à fila de sincronização
        await enqueue({
          type: 'form_submission',
          formKey,
          data,
          execute: async () => {
            await submitFunction(data);
            await clearSavedData();
          }
        });
        
        await clearSavedData();
        return { success: true, queued: true };
      }
    } catch (err) {
      console.error('Erro ao submeter formulário:', err);
      throw err;
    }
  }, [formData, isOnline, submitFunction, enqueue, clearSavedData, formKey]);

  return {
    formData,
    updateFormData,
    submitForm,
    clearSavedData,
    isDirty,
    lastSaved,
    isOnline
  };
}