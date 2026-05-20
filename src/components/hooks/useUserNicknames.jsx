import { useEffect, useState } from 'react';
import { User } from '@/entities/User';

/**
 * Hook que busca apelidos de usuários
 * Útil para dados históricos que não têm evaluatorNickname salvo
 * Cria cache para não refazer requisições
 */
export const useUserNicknames = () => {
  const [nicknameMap, setNicknameMap] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadNicknames = async () => {
      try {
        const users = await User.list(undefined, 100);
        const map = {};
        users.forEach(u => {
          // Mapeia por nome completo -> apelido
          if (u.full_name) {
            map[u.full_name] = u.apelido || u.full_name;
          }
          // Mapeia por email -> apelido (todos os formatos possíveis)
          if (u.email) {
            map[u.email] = u.apelido || u.full_name;
          }
          // Mapeia username patterns (gms2882.105, emersongrupoms, etc)
          if (u.email && u.email.includes('@')) {
            const username = u.email.split('@')[0];
            map[username] = u.apelido || u.full_name;
          }
        });
        setNicknameMap(map);
      } catch (error) {
        console.warn('Erro ao carregar apelidos de usuários:', error);
      } finally {
        setLoading(false);
      }
    };

    loadNicknames();
  }, []);

  /**
   * Retorna o apelido ou nome
   * Priority: nickname salvo > nickname da tabela > nome original
   */
  const getDisplayName = (evaluatorName, evaluatorNickname) => {
    // Se já tem nickname salvo, usa
    if (evaluatorNickname) return evaluatorNickname;
    // Se não tem, tenta buscar do mapa
    if (nicknameMap[evaluatorName]) return nicknameMap[evaluatorName];
    // Fallback para nome original
    return evaluatorName;
  };

  return { nicknameMap, loading, getDisplayName };
};