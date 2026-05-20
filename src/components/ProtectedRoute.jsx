import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { AlertTriangle } from 'lucide-react';

export default function ProtectedRoute({ 
  children, 
  requiredRole = null,
  requiredPermission = null,
  fallback = null 
}) {
  const { isAuthenticated, user, isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/" replace />;
  }

  // Verificar role necessário
  if (requiredRole && user.role !== requiredRole && user.tipo_usuario !== requiredRole) {
    return fallback || (
      <div className="flex items-center justify-center h-screen p-4">
        <div className="max-w-md w-full space-y-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 mx-auto">
            <AlertTriangle className="w-6 h-6 text-red-600" />
          </div>
          <h2 className="text-xl font-bold text-center text-slate-800">Acesso Negado</h2>
          <p className="text-center text-slate-600">
            Você não tem permissão para acessar esta página.
          </p>
        </div>
      </div>
    );
  }

  // Verificar permissão específica
  if (requiredPermission && user.permissoes) {
    const [resource, action] = requiredPermission.split(':');
    const hasPermission = user.permissoes[resource]?.[action];
    
    if (!hasPermission) {
      return fallback || (
        <div className="flex items-center justify-center h-screen p-4">
          <div className="max-w-md w-full space-y-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 mx-auto">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <h2 className="text-xl font-bold text-center text-slate-800">Acesso Negado</h2>
            <p className="text-center text-slate-600">
              Você não tem permissão para esta ação.
            </p>
          </div>
        </div>
      );
    }
  }

  return children;
}