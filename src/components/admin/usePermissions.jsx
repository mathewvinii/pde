import { useState, useEffect, useCallback } from 'react';
import { User } from '@/entities/User';
import { TipoUsuario } from '@/entities/TipoUsuario';

/**
 * Hook para verificar permissões do usuário atual
 */
export function usePermissions() {
  const [user, setUser] = useState(null);
  const [tipoUsuario, setTipoUsuario] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUserAndPermissions = async () => {
      try {
        const userData = await User.me();
        setUser(userData);
        
        if (userData?.tipo_usuario) {
          const tipos = await TipoUsuario.list();
          const tipo = tipos.find(t => t.nome === userData.tipo_usuario);
          setTipoUsuario(tipo);
        }
      } catch (err) {
        console.error('Erro ao carregar permissões:', err);
      } finally {
        setLoading(false);
      }
    };

    loadUserAndPermissions();
  }, []);

  /**
   * Verifica se o usuário tem permissão para uma ação em um módulo
   * @param module - Nome do módulo (ex: 'Formularios', 'Avaliacoes')
   * @param action - Ação a verificar (ex: 'visualizar', 'criar', 'editar', 'excluir')
   * @returns boolean
   */
  const hasPermission = useCallback((module, action = 'visualizar') => {
    if (!user) return false;
    
    // Administradores têm acesso total
    if (user.role === 'admin' || user.tipo_usuario === 'Administrador') {
      return true;
    }

    // Primeiro, verifica permissões específicas do usuário
    if (user.permissoes?.[module]?.[action] !== undefined) {
      return user.permissoes[module][action];
    }

    // Depois, verifica permissões do Tipo de Usuário
    if (tipoUsuario?.permissoes?.[module]?.[action] !== undefined) {
      return tipoUsuario.permissoes[module][action];
    }

    // Páginas essenciais liberadas por padrão
    const essentialPages = ['Dashboard', 'Perfil', 'AlterarSenha'];
    if (essentialPages.includes(module) && action === 'visualizar') {
      return true;
    }

    // Padrão: sem permissão
    return false;
  }, [user, tipoUsuario]);

  /**
   * Verifica se o usuário é administrador
   */
  const isAdmin = useCallback(() => {
    return user?.role === 'admin' || user?.tipo_usuario === 'Administrador';
  }, [user]);

  /**
   * Verifica se o usuário pode ver apenas seus próprios dados
   */
  const isRestrictedToOwnData = useCallback((module) => {
    if (isAdmin()) return false;
    
    // Verificar se tem permissão de ver todos os dados
    const canViewAll = hasPermission(module, 'visualizar_todos');
    return !canViewAll;
  }, [isAdmin, hasPermission]);

  /**
   * Retorna as revendas às quais o usuário tem acesso
   */
  const getAllowedRevendas = useCallback(() => {
    if (isAdmin()) return null; // null = todas
    return user?.revendaIds || [];
  }, [user, isAdmin]);

  /**
   * Verifica se o usuário pode acessar uma revenda específica
   */
  const canAccessRevenda = useCallback((revendaId) => {
    if (isAdmin()) return true;
    const allowedRevendas = getAllowedRevendas();
    if (!allowedRevendas || allowedRevendas.length === 0) return true;
    return allowedRevendas.includes(revendaId);
  }, [isAdmin, getAllowedRevendas]);

  return {
    user,
    tipoUsuario,
    loading,
    hasPermission,
    isAdmin,
    isRestrictedToOwnData,
    getAllowedRevendas,
    canAccessRevenda
  };
}

/**
 * HOC para proteger componentes com permissões
 */
export function withPermission(WrappedComponent, module, action = 'visualizar') {
  return function PermissionWrapper(props) {
    const { hasPermission, loading } = usePermissions();
    
    if (loading) {
      return <div className="flex items-center justify-center p-8">Carregando...</div>;
    }
    
    if (!hasPermission(module, action)) {
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-xl font-semibold text-slate-700 mb-2">Acesso Restrito</h2>
          <p className="text-slate-500">Você não tem permissão para acessar esta área.</p>
        </div>
      );
    }
    
    return <WrappedComponent {...props} />;
  };
}