import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';


// Cache em memória para evitar recarregar ao girar tela
const _cache = { evaluations: null, userKey: null };
import {
  CheckSquare, BarChart3, Bot, User as UserIcon,
  Star, TrendingUp, ChevronRight, LogOut, Loader2, Store
} from 'lucide-react';

const PILLAR_COLORS = {
  'PRESENÇA':       { bar: 'bg-blue-500',    text: 'text-blue-600',   border: 'border-blue-100',   bg: 'bg-blue-50',   ring: '#3b82f6' },
  'POSICIONAMENTO': { bar: 'bg-purple-500',  text: 'text-purple-600', border: 'border-purple-100', bg: 'bg-purple-50', ring: '#a855f7' },
  'VISIBILIDADE':   { bar: 'bg-amber-500',   text: 'text-amber-600',  border: 'border-amber-100',  bg: 'bg-amber-50',  ring: '#f59e0b' },
  'PREÇO':          { bar: 'bg-emerald-500', text: 'text-emerald-600',border: 'border-emerald-100',bg: 'bg-emerald-50',ring: '#10b981' },
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function ScoreRing({ value, size = 76, strokeWidth = 7, color = '#f59e0b' }) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(100, Math.max(0, value)) / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth={strokeWidth} />
      <circle
        cx={size/2} cy={size/2} r={r} fill="none"
        stroke="white" strokeWidth={strokeWidth}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.9s ease' }}
      />
    </svg>
  );
}

function ActionCard({ to, icon: Icon, iconBg, title, subtitle, gradient }) {
  return (
    <Link to={to}>
      <motion.div
        whileTap={{ scale: 0.97 }}
        className={`${gradient ? gradient : 'bg-white border border-slate-100'} rounded-2xl p-4 flex flex-col gap-3 shadow-sm h-full`}
      >
        <div className={`w-10 h-10 ${iconBg} rounded-xl flex items-center justify-center`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className={`font-bold text-sm leading-tight ${gradient ? 'text-white' : 'text-slate-800'}`}>{title}</p>
          <p className={`text-xs mt-0.5 ${gradient ? 'text-white/65' : 'text-slate-400'}`}>{subtitle}</p>
        </div>
      </motion.div>
    </Link>
  );
}

export default function VendedorMobileHome({ user, handleLogout }) {
  const userDisplayName = user?.apelido || user?.full_name;
  const [evaluations, setEvaluations] = useState(
    _cache.userKey === userDisplayName && _cache.evaluations ? _cache.evaluations : []
  );
  const [loading, setLoading] = useState(
    !(_cache.userKey === userDisplayName && _cache.evaluations)
  );

  // Ocultar navbar e agente flutuante nesta tela
  useEffect(() => {
    document.body.dataset.hideNavbar = 'true';
    document.body.dataset.hideFloatingAgent = 'true';
    return () => {
      delete document.body.dataset.hideNavbar;
      delete document.body.dataset.hideFloatingAgent;
    };
  }, []);

  useEffect(() => {
    const displayName = user?.apelido || user?.full_name;
    // Se já temos dados em cache para este usuário, não recarrega
    if (_cache.userKey === displayName && _cache.evaluations) return;

    const load = async () => {
      setLoading(true);
      try {
        const evals = await base44.entities.Evaluation.filter(
          { evaluatorName: displayName, evaluationType: 'Trade' },
          '-evaluationDate',
          300
        );
        const data = evals || [];
        _cache.evaluations = data;
        _cache.userKey = displayName;
        setEvaluations(data);
      } catch {
        setEvaluations([]);
      } finally {
        setLoading(false);
      }
    };
    if (displayName) load();
    else setLoading(false);
  }, [user]);

  const approved = evaluations.filter(e => e.status === 'Aprovada');
  const avgScore = approved.length > 0
    ? Math.round(approved.reduce((s, e) => s + (e.score || 0), 0) / approved.length)
    : 0;

  // Pillar scores (taxa de conclusão de critérios e score médio por pilar)
  const pillarData = {};
  approved.forEach(ev => {
    (ev.criteria_results || []).forEach(cr => {
      if (!cr.pillar) return;
      if (!pillarData[cr.pillar]) pillarData[cr.pillar] = { done: 0, total: 0, totalWeight: 0, doneWeight: 0 };
      pillarData[cr.pillar].total += 1;
      pillarData[cr.pillar].totalWeight += (cr.weight || 1);
      if (cr.is_completed) {
        pillarData[cr.pillar].done += 1;
        pillarData[cr.pillar].doneWeight += (cr.weight || 1);
      }
    });
  });

  // Resumo por canal
  const channelMap = {};
  evaluations.forEach(ev => {
    const ch = ev.channel || 'Sem canal';
    if (!channelMap[ch]) channelMap[ch] = { total: 0, approved: 0, scoreSum: 0, scored: 0 };
    channelMap[ch].total += 1;
    if (ev.status === 'Aprovada') {
      channelMap[ch].approved += 1;
      if (ev.score !== undefined) { channelMap[ch].scoreSum += ev.score; channelMap[ch].scored += 1; }
    }
  });
  const channels = Object.entries(channelMap).sort((a, b) => b[1].total - a[1].total);

  const dayName = format(new Date(), 'EEEE', { locale: ptBR });
  const fullDate = format(new Date(), "dd 'de' MMMM", { locale: ptBR });

  const ALL_PILLARS = ['PRESENÇA', 'POSICIONAMENTO', 'VISIBILIDADE', 'PREÇO'];

  return (
    <div className="bg-slate-100 min-h-screen">

      {/* ── HERO ── */}
      <div className="bg-gradient-to-br from-purple-700 via-purple-600 to-indigo-600 px-4 pt-10 pb-8">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-white/15 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xs">P</span>
            </div>
            <span className="text-white font-bold text-sm tracking-wide">PDE</span>
          </div>
          <button
            onClick={handleLogout}
            className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/20 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* Perfil + Score inline */}
        <div className="flex items-center gap-4">
          {/* Avatar */}
          <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
            {user?.avatarUrl
              ? <img src={user.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              : <span className="text-white font-bold text-xl">
                  {(user?.apelido || user?.full_name || '?').charAt(0).toUpperCase()}
                </span>
            }
          </div>

          {/* Nome */}
          <div className="flex-1 min-w-0">
            <p className="text-white/60 text-xs font-medium">{getGreeting()} 👋</p>
            <h1 className="text-white font-bold text-lg leading-tight truncate">
              {(user?.apelido || user?.full_name) || 'Vendedor'}
            </h1>
            <p className="text-white/50 text-[10px] mt-0.5">
              {dayName.charAt(0).toUpperCase() + dayName.slice(1)}, {fullDate}
            </p>
          </div>

          {/* Score Ring */}
          {!loading && (
            <div className="relative flex-shrink-0">
              <ScoreRing value={avgScore} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-white font-bold text-base leading-none">{avgScore}%</span>
                <span className="text-white/50 text-[9px] mt-0.5">média</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── KPI STRIP (sobreposição ao hero) ── */}
      <div className="px-4 -mt-4">
        <div className="bg-white rounded-2xl shadow-md border border-slate-100 px-2 py-3 flex divide-x divide-slate-100">
          <div className="flex-1 flex flex-col items-center py-1">
            {loading
              ? <Loader2 className="w-4 h-4 animate-spin text-slate-300" />
              : <span className="text-slate-800 font-bold text-xl leading-none">{evaluations.length}</span>
            }
            <span className="text-slate-400 text-[10px] mt-1 text-center">Total</span>
          </div>
          <div className="flex-1 flex flex-col items-center py-1">
            {loading
              ? <Loader2 className="w-4 h-4 animate-spin text-slate-300" />
              : <span className="text-green-600 font-bold text-xl leading-none">{approved.length}</span>
            }
            <span className="text-slate-400 text-[10px] mt-1 text-center">Aprovadas</span>
          </div>
          <div className="flex-1 flex flex-col items-center py-1">
            {loading
              ? <Loader2 className="w-4 h-4 animate-spin text-slate-300" />
              : <span className="text-slate-800 font-bold text-xl leading-none">
                  {avgScore}<span className="text-xs font-medium text-slate-400">%</span>
                </span>
            }
            <span className="text-slate-400 text-[10px] mt-1 text-center">Pontuação</span>
          </div>
          <div className="flex-1 flex flex-col items-center py-1">
            {loading
              ? <Loader2 className="w-4 h-4 animate-spin text-slate-300" />
              : <span className="text-slate-800 font-bold text-xl leading-none">{channels.length}</span>
            }
            <span className="text-slate-400 text-[10px] mt-1 text-center">Canais</span>
          </div>
        </div>
      </div>

      {/* ── CONTENT ── */}
      <div className="px-4 pt-5 pb-10 space-y-6">

        {/* ── Pilares FDS (4 fixos) ── */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-1 h-4 bg-purple-500 rounded-full" />
            <h2 className="text-slate-600 text-[11px] font-bold tracking-widest uppercase">Pilares FDS</h2>
          </div>
          {loading
            ? (
              <div className="grid grid-cols-2 gap-2.5">
                {[1,2,3,4].map(i => (
                  <div key={i} className="bg-white rounded-2xl p-3 h-20 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {ALL_PILLARS.map(pillar => {
                  const data = pillarData[pillar];
                  const pct = data && data.total > 0 ? Math.round((data.done / data.total) * 100) : 0;
                  const c = PILLAR_COLORS[pillar];
                  const hasPillar = !!data;
                  return (
                    <div key={pillar} className={`bg-white border ${c.border} rounded-2xl p-3 shadow-sm`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-[9px] font-bold uppercase tracking-wider ${c.text}`}>{pillar}</span>
                        <span className={`text-sm font-bold ${hasPillar ? c.text : 'text-slate-300'}`}>{pct}%</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 mb-1.5">
                        <div
                          className={`h-1.5 rounded-full ${c.bar} transition-all duration-700`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      {hasPillar
                        ? <p className="text-[9px] text-slate-400">{data.done}/{data.total} critérios</p>
                        : <p className="text-[9px] text-slate-300">Sem dados ainda</p>
                      }
                    </div>
                  );
                })}
              </div>
            )
          }
        </section>

        {/* ── Resumo por Canal ── */}
        {!loading && channels.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-1 h-4 bg-purple-500 rounded-full" />
              <h2 className="text-slate-600 text-[11px] font-bold tracking-widest uppercase">Avaliações por Canal</h2>
            </div>
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              {channels.map(([ch, data], idx) => {
                const avgCh = data.scored > 0 ? Math.round(data.scoreSum / data.scored) : 0;
                const approvalRate = data.total > 0 ? Math.round((data.approved / data.total) * 100) : 0;
                return (
                  <div
                    key={ch}
                    className={`flex items-center gap-3 px-4 py-3 ${idx < channels.length - 1 ? 'border-b border-slate-50' : ''}`}
                  >
                    <div className="w-8 h-8 bg-slate-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Store className="w-4 h-4 text-slate-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-slate-700 font-semibold text-xs truncate">{ch}</p>
                      <p className="text-slate-400 text-[10px]">{data.total} avaliação{data.total !== 1 ? 'ões' : ''} · {approvalRate}% aprovação</p>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <span className="text-slate-700 font-bold text-sm">{avgCh}%</span>
                      <p className="text-slate-400 text-[10px]">média</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ── Ações ── */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-1 h-4 bg-purple-500 rounded-full" />
            <h2 className="text-slate-600 text-[11px] font-bold tracking-widest uppercase">Ações</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <ActionCard
              to={createPageUrl('NovaAvaliacaoTrade')}
              icon={CheckSquare}
              iconBg="bg-white/20"
              title="Nova Avaliação"
              subtitle="Fotografia de sucesso"
              gradient="bg-gradient-to-br from-purple-600 to-indigo-600 shadow-md shadow-purple-200"
            />
            <ActionCard
              to={createPageUrl('Dashboard')}
              icon={TrendingUp}
              iconBg="bg-white/20"
              title="Resultados"
              subtitle="Dashboard Trade"
              gradient="bg-gradient-to-br from-indigo-600 to-purple-700 shadow-md shadow-indigo-200"
            />
            <ActionCard
              to={createPageUrl('AgenteTradeMarketing')}
              icon={Bot}
              iconBg="bg-white/20"
              title="Agente IA"
              subtitle="Trade inteligente"
              gradient="bg-gradient-to-br from-emerald-500 to-teal-500 shadow-md shadow-emerald-100"
            />
            <ActionCard
              to={createPageUrl('Perfil')}
              icon={UserIcon}
              iconBg="bg-white/20"
              title="Meu Perfil"
              subtitle="Configurações"
              gradient="bg-gradient-to-br from-purple-600 to-violet-700 shadow-md shadow-purple-200"
            />
          </div>
        </section>

        {/* ── Últimas avaliações ── */}
        {!loading && evaluations.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-1 h-4 bg-purple-500 rounded-full" />
                <h2 className="text-slate-600 text-[11px] font-bold tracking-widest uppercase">Últimas Avaliações</h2>
            </div>
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              {evaluations.slice(0, 5).map((ev, idx) => {
                const sc = ev.status === 'Aprovada'
                  ? 'bg-green-100 text-green-700'
                  : ev.status === 'Reprovada'
                  ? 'bg-red-100 text-red-600'
                  : 'bg-amber-100 text-amber-700';
                return (
                  <div
                    key={ev.id}
                    className={`flex items-center gap-3 px-4 py-3 ${idx < Math.min(evaluations.length, 5) - 1 ? 'border-b border-slate-50' : ''}`}
                  >
                    <div className="w-8 h-8 bg-slate-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Star className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-slate-700 font-semibold text-xs truncate">{ev.clientName}</p>
                      <p className="text-slate-400 text-[10px]">
                        {ev.evaluationDate ? (() => { const d = new Date(ev.evaluationDate); return isNaN(d.getTime()) ? '—' : format(d, 'dd/MM/yyyy'); })() : '—'}
                        {ev.channel ? ` · ${ev.channel}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {ev.score !== undefined && (
                        <span className="text-slate-600 font-bold text-xs">{Math.round(ev.score)}%</span>
                      )}
                      <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full ${sc}`}>{ev.status}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}