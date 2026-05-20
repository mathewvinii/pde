import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Componente de fallback para lazy-loaded pages
 * Mostra loading spinner elegante enquanto carrega
 */
export default function LazyPageLoader() {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white shadow-lg">
          <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Carregando página...</h2>
          <p className="text-sm text-slate-500 mt-1">Por favor, aguarde</p>
        </div>
      </div>
    </div>
  );
}