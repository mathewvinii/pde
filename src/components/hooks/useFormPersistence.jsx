import { useState, useCallback, useRef } from 'react';

/**
 * Hook personalizado para persistir o estado de um formulário no localStorage.
 * @param {string} key - A chave única para o localStorage.
 * @param {any} initialState - O estado inicial do formulário.
 * @returns {[any, Function, Function]} - Retorna o estado, uma função para atualizá-lo e uma função para limpá-lo.
 */
export const useFormPersistence = (key, initialState) => {
  const initialStateRef = useRef(initialState);

  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...initialStateRef.current, ...parsed };
      }
      return initialStateRef.current;
    } catch (error) {
      console.warn(`Erro ao carregar o estado de "${key}" do localStorage:`, error);
      return initialStateRef.current;
    }
  });

  // Sem 'state' como dependência - usa setState funcional para evitar re-criação a cada mudança de estado
  const setPersistedState = useCallback((value) => {
    setState(prevState => {
      try {
        const valueToStore = value instanceof Function ? value(prevState) : value;
        localStorage.setItem(key, JSON.stringify(valueToStore));
        return valueToStore;
      } catch (error) {
        console.warn(`Erro ao salvar o estado de "${key}" no localStorage:`, error);
        return prevState;
      }
    });
  }, [key]);

  const clearPersistedState = useCallback(() => {
    setState(initialStateRef.current);
    localStorage.removeItem(key);
  }, [key]);

  return [state, setPersistedState, clearPersistedState];
};