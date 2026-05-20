import React from 'react';
import UserNicknameManager from '@/components/usuarios/UserNicknameManager';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function GerenciarApelidos() {
  const navigate = useNavigate();

  return (
    <div className="p-4 md:px-8 md:py-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">Configurar Apelidos</h1>
          <p className="text-sm text-slate-500 mt-1">
            Defina apelidos personalizados para aparecer nos dashboards em produção
          </p>
        </div>
      </div>

      <UserNicknameManager />
    </div>
  );
}