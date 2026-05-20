import React from 'react';
import { FileText, MapPin, Clock, Play } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const FormCard = ({ form, onAnswer }) => {
  const handleRespond = () => {
    if (onAnswer) onAnswer(form);
  };

  const questionCount = form.questions?.length || 0;

  return (
    <div
      className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer overflow-hidden group"
      onClick={handleRespond}
    >
      {/* Topo colorido enterprise */}
      <div className="h-1" style={{ background: '#2563EB' }} />

      <div className="p-4">
        {/* Ícone + título + badge */}
        <div className="flex items-start gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors" style={{ background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
            <FileText className="w-5 h-5" style={{ color: '#2563EB' }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-slate-800 font-bold text-sm leading-snug flex-1 truncate">
                {form.title}
              </h3>
              <span className={`flex-shrink-0 text-[9px] font-bold px-2 py-0.5 rounded-full ${
                form.status === 'ativo'
                  ? 'bg-green-50 text-green-600 border border-green-200'
                  : 'bg-slate-100 text-slate-400 border border-slate-200'
              }`}>
                {form.status === 'ativo' ? '● Ativo' : '○ Inativo'}
              </span>
            </div>
            {form.description && (
              <p className="text-slate-400 text-xs mt-0.5 line-clamp-1">{form.description}</p>
            )}
          </div>
        </div>

        {/* Métricas */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="w-3 h-3" style={{ color: '#60A5FA' }} />
            <span>{form.state || 'Todos os estados'}</span>
          </div>
          <div className="w-px h-3 bg-slate-200" />
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <FileText className="w-3 h-3" style={{ color: '#60A5FA' }} />
            <span>{questionCount} pergunta{questionCount !== 1 ? 's' : ''}</span>
          </div>
          {form.lastUpdate && (
            <>
              <div className="w-px h-3 bg-slate-200" />
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Clock className="w-3 h-3" />
                <span>{format(parseISO(form.lastUpdate), 'dd/MM/yy', { locale: ptBR })}</span>
              </div>
            </>
          )}
        </div>

        {/* Botão */}
        <button
          onClick={(e) => { e.stopPropagation(); handleRespond(); }}
          disabled={form.status !== 'ativo'}
          className="w-full flex items-center justify-center gap-2 active:scale-95 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-xs font-semibold py-2.5 rounded-xl transition-all"
          style={form.status === 'ativo' ? { background: '#2563EB' } : {}}
        >
          <Play className="w-3.5 h-3.5" />
          Responder Formulário
        </button>
      </div>
    </div>
  );
};

export default FormCard;