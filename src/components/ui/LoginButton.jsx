import React from 'react';
import { LogIn } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { useMediaQuery } from '../hooks/useMediaQuery';

export default function LoginButton() {
  const { isAuthenticated, isLoadingAuth, navigateToLogin } = useAuth();
  const isMobile = useMediaQuery('(max-width: 768px)');

  // Só exibe no desktop (mobile tem navbar) e apenas quando não autenticado
  if (isMobile || isLoadingAuth || isAuthenticated) return null;

  return (
    <button
      onClick={navigateToLogin}
      className="fixed top-4 right-4 z-50 flex items-center gap-2 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-all duration-150 active:scale-95"
      style={{ background: 'hsl(231 48% 34%)', boxShadow: '0 2px 8px rgba(45,58,140,0.35)' }}
    >
      <LogIn className="w-4 h-4" />
      Entrar
    </button>
  );
}