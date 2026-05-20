import React from 'react';
import { Store } from 'lucide-react';

export default function MobileHomeChannels({ channels }) {
  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <div className="w-0.5 h-4 rounded-full" style={{ background: '#2563EB' }} />
        <h2 className="text-[10.5px] font-bold tracking-widest uppercase" style={{ color: '#6B7280' }}>Por Canal</h2>
      </div>
      <div
        className="bg-white rounded-xl overflow-hidden divide-y"
        style={{ border: '1px solid #E5E7EB', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', divideColor: '#F3F4F6' }}
      >
        {channels.slice(0, 5).map(([ch, data]) => {
          const avgCh = data.scored > 0 ? Math.round(data.scoreSum / data.scored) : 0;
          const approvalRate = data.total > 0 ? Math.round((data.approved / data.total) * 100) : 0;
          const scoreColor = avgCh >= 70 ? '#059669' : avgCh >= 40 ? '#D97706' : '#DC2626';
          return (
            <div key={ch} className="flex items-center gap-3 px-4 py-3">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: '#EFF6FF' }}
              >
                <Store className="w-4 h-4" style={{ color: '#2563EB' }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[12px] truncate" style={{ color: '#111827' }}>{ch}</p>
                <p className="text-[10px] mt-0.5" style={{ color: '#9CA3AF' }}>
                  {data.total} aval. · {approvalRate}% aprovação
                </p>
              </div>
              <div className="flex-shrink-0 text-right">
                <span className="font-extrabold text-[14px]" style={{ color: scoreColor }}>{avgCh}%</span>
                <p className="text-[10px]" style={{ color: '#9CA3AF' }}>média</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}