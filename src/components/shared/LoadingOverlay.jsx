import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingOverlay({ message = 'Carregando...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="relative">
        <div className="w-16 h-16 rounded-full border-4 border-purple-100" />
        <div className="w-16 h-16 rounded-full border-4 border-transparent border-t-purple-600 animate-spin absolute inset-0" />
        <Loader2 className="w-6 h-6 text-purple-600 absolute inset-0 m-auto animate-pulse" />
      </div>
      <p className="text-slate-500 font-medium text-sm">{message}</p>
    </div>
  );
}