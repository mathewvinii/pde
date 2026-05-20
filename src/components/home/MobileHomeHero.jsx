import React from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Bell } from 'lucide-react';
import { createPageUrl } from '@/utils';

/* Circular progress ring */
function ScoreRing({ value, size = 52 }) {
  const r = (size / 2) - 5;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(Math.max(Number(value) || 0, 0), 100);
  const dash = (pct / 100) * circ;
  const color = pct >= 75 ? '#10B981' : pct >= 50 ? '#F59E0B' : '#EF4444';

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4" />
        <circle
          cx={size/2} cy={size/2} r={r} fill="none"
          stroke={color} strokeWidth="4"
          strokeDasharray={`${dash} ${circ - dash}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.8s ease' }}
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center text-[11px] font-bold"
        style={{ color: '#ffffff' }}
      >
        {pct}%
      </span>
    </div>
  );
}

export default function MobileHomeHero({ user, score, onLogout }) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const displayName = user?.apelido || user?.full_name?.split(' ')[0] || 'Usuário';

  return (
    <div
      className="px-4 pt-10 pb-5 relative overflow-hidden"
      style={{ background: '#0B1F4D' }}
    >
      {/* Subtle dot grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.04]"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      />

      <div className="relative z-10">
        {/* Top row */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2.5">
            {/* Avatar */}
            <div
              className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center text-sm font-bold text-white"
              style={{ background: '#2563EB', border: '2px solid rgba(255,255,255,0.15)' }}
            >
              {user?.avatarUrl
                ? <img src={user.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
                : <span>{displayName.substring(0, 2).toUpperCase()}</span>
              }
            </div>
            <div>
              <p className="text-[11px] font-medium" style={{ color: 'rgba(255,255,255,0.5)' }}>{greeting},</p>
              <p className="text-[14px] font-bold leading-tight" style={{ color: '#ffffff' }}>{displayName}</p>
              {user?.cargo || user?.tipo_usuario ? (
                <p className="text-[10px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
                  {user.cargo || user.tipo_usuario}
                </p>
              ) : null}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1.5">
            <Link
              to={createPageUrl('ConfiguracoesNotificacoes')}
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
              style={{ background: 'rgba(255,255,255,0.08)' }}
            >
              <Bell className="w-4 h-4" style={{ color: 'rgba(255,255,255,0.7)' }} />
            </Link>
            <button
              onClick={onLogout}
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
              style={{ background: 'rgba(255,255,255,0.08)' }}
            >
              <LogOut className="w-4 h-4" style={{ color: 'rgba(255,255,255,0.7)' }} />
            </button>
          </div>
        </div>

        {/* Score row */}
        {score !== undefined && (
          <div
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <ScoreRing value={score} size={48} />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.45)' }}>
                Score do Mês
              </p>
              <p className="text-[12px] font-medium" style={{ color: 'rgba(255,255,255,0.75)' }}>
                {score >= 75 ? 'Excelente execução' : score >= 50 ? 'Bom progresso' : 'Precisa melhorar'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}