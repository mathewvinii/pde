import React from 'react';

/* Enterprise BI pillar palette */
const PILLARS = [
  { key: 'PRESENÇA',       color: '#2563EB', bar: '#3B82F6', bg: '#EFF6FF', border: '#BFDBFE', dot: '#2563EB' },
  { key: 'POSICIONAMENTO', color: '#7C3AED', bar: '#8B5CF6', bg: '#F5F3FF', border: '#DDD6FE', dot: '#7C3AED' },
  { key: 'VISIBILIDADE',   color: '#059669', bar: '#10B981', bg: '#ECFDF5', border: '#A7F3D0', dot: '#059669' },
  { key: 'PREÇO',          color: '#D97706', bar: '#F59E0B', bg: '#FFFBEB', border: '#FDE68A', dot: '#D97706' },
];

const SectionHeader = ({ title }) => (
  <div className="flex items-center gap-2 mb-3">
    <div className="w-0.5 h-4 rounded-full" style={{ background: '#2563EB' }} />
    <h2 className="text-[10.5px] font-bold tracking-widest uppercase" style={{ color: '#6B7280' }}>{title}</h2>
  </div>
);

export default function MobileHomePillars({ pillarData, loading }) {
  return (
    <section>
      <SectionHeader title="Pilares FDS" />
      {loading ? (
        <div className="grid grid-cols-2 gap-2.5">
          {[1,2,3,4].map(i => (
            <div key={i} className="bg-white rounded-xl p-4 h-20 skeleton-enterprise border" style={{ border: '1px solid #E5E7EB' }} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          {PILLARS.map(({ key, color, bar, bg, border, dot }) => {
            const data = pillarData[key];
            const pct = data?.total > 0 ? Math.round((data.done / data.total) * 100) : 0;
            return (
              <div
                key={key}
                className="bg-white rounded-xl p-3"
                style={{ border: `1px solid ${border}`, background: bg, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full" style={{ background: dot }} />
                    <span className="text-[9.5px] font-bold uppercase tracking-wide" style={{ color }}>{key}</span>
                  </div>
                  <span className="text-[15px] font-extrabold" style={{ color: data ? color : '#D1D5DB' }}>
                    {pct}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full mb-1.5" style={{ background: 'rgba(0,0,0,0.06)' }}>
                  <div
                    className="h-1.5 rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, background: bar }}
                  />
                </div>
                {data
                  ? <p className="text-[10px] font-medium" style={{ color: '#6B7280' }}>{data.done}/{data.total} critérios</p>
                  : <p className="text-[10px]" style={{ color: '#D1D5DB' }}>Sem dados ainda</p>
                }
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}