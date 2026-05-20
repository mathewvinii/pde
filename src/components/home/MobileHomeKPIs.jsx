import React from 'react';
import { Loader2 } from 'lucide-react';

const KPI = ({ value, label, color, loading }) => (
  <div className="flex-1 flex flex-col items-center py-3 gap-0.5">
    {loading
      ? <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#D1D5DB' }} />
      : (
        <>
          <span className="font-extrabold text-[1.35rem] leading-none" style={{ color }}>{value}</span>
          <span className="text-[10.5px] font-medium text-center leading-tight" style={{ color: '#6B7280' }}>{label}</span>
        </>
      )
    }
  </div>
);

export default function MobileHomeKPIs({ evaluations, approved, avgScore, channels, loading }) {
  const reprovadas = evaluations.filter(e => e.status === 'Reprovada').length;

  return (
    <div className="px-4 -mt-4 relative z-10">
      <div
        className="bg-white rounded-xl flex divide-x"
        style={{
          border: '1px solid #E5E7EB',
          boxShadow: '0 4px 12px rgba(0,0,0,0.07)',
          divideColor: '#F3F4F6'
        }}
      >
        <KPI loading={loading} value={evaluations.length} label="Total" color="#111827" />
        <KPI loading={loading} value={approved.length} label="Aprovadas" color="#059669" />
        <KPI loading={loading} value={`${avgScore}%`} label="Pontuação" color="#2563EB" />
        <KPI loading={loading} value={channels.length} label="Canais" color="#0369a1" />
      </div>
    </div>
  );
}