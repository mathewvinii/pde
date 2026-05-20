import React from 'react';
import { format } from 'date-fns';
import { CheckCircle, XCircle, Clock, Store } from 'lucide-react';

const STATUS_MAP = {
  Aprovada:  { bg: '#d1fae5', text: '#065f46', iconColor: '#059669', icon: CheckCircle },
  Reprovada: { bg: '#fee2e2', text: '#991b1b', iconColor: '#dc2626', icon: XCircle },
  Pendente:  { bg: '#fef3c7', text: '#92400e', iconColor: '#d97706', icon: Clock },
  Enviada:   { bg: '#dbeafe', text: '#1e40af', iconColor: '#2563EB', icon: Clock },
};

export default function MobileHomeRecentEvals({ evaluations }) {
  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <div className="w-0.5 h-4 rounded-full" style={{ background: '#2563EB' }} />
        <h2 className="text-[10.5px] font-bold tracking-widest uppercase" style={{ color: '#6B7280' }}>
          Últimas Avaliações
        </h2>
      </div>
      <div
        className="bg-white rounded-xl overflow-hidden divide-y"
        style={{ border: '1px solid #E5E7EB', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', divideColor: '#F3F4F6' }}
      >
        {evaluations.slice(0, 5).map((ev) => {
          const s = STATUS_MAP[ev.status] || STATUS_MAP.Pendente;
          const StatusIcon = s.icon;
          const dateStr = ev.evaluationDate
            ? (() => { const d = new Date(ev.evaluationDate); return isNaN(d.getTime()) ? '—' : format(d, 'dd/MM/yy'); })()
            : '—';
          return (
            <div key={ev.id} className="flex items-center gap-3 px-4 py-3">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: '#EFF6FF' }}
              >
                <Store className="w-4 h-4" style={{ color: '#2563EB' }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[12px] truncate" style={{ color: '#111827' }}>{ev.clientName}</p>
                <p className="text-[10px] mt-0.5" style={{ color: '#9CA3AF' }}>
                  {dateStr}{ev.channel ? ` · ${ev.channel}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {ev.score !== undefined && (
                  <span className="font-bold text-[13px]" style={{ color: '#111827' }}>{Math.round(ev.score)}%</span>
                )}
                <div
                  className="flex items-center gap-1 px-2 py-0.5 rounded-full"
                  style={{ background: s.bg }}
                >
                  <StatusIcon className="w-3 h-3" style={{ color: s.iconColor }} />
                  <span className="text-[10px] font-semibold" style={{ color: s.text }}>{ev.status}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}