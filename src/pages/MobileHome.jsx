import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { TipoUsuario } from '@/entities/TipoUsuario';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import RotasAssessmentSummaryCard from '../components/home/RotasAssessmentSummaryCard';
import AchievementsPanel from '../components/gamification/AchievementsPanel';
import MobileHomeHero from '../components/home/MobileHomeHero';
import MobileHomeKPIs from '../components/home/MobileHomeKPIs';
import MobileHomePillars from '../components/home/MobileHomePillars';
import MobileHomeChannels from '../components/home/MobileHomeChannels';
import MobileHomeActions from '../components/home/MobileHomeActions';
import MobileHomeRecentEvals from '../components/home/MobileHomeRecentEvals';
import { Lightbulb, BarChart2, TrendingUp, ExternalLink } from 'lucide-react';

const _cache = { evaluations: null, userKey: null };

export default function MobileHome({ user, hasPermission, handleLogout }) {
  const userDisplayName = user?.apelido || user?.full_name;
  const [evaluations, setEvaluations] = useState(
    _cache.userKey === userDisplayName && _cache.evaluations ? _cache.evaluations : []
  );
  const [loading, setLoading] = useState(
    !(_cache.userKey === userDisplayName && _cache.evaluations)
  );
  const [appConfig, setAppConfig] = useState(null);

  // Ocultar navbar e agente flutuante apenas nesta tela
  useEffect(() => {
    document.body.dataset.hideNavbar = 'true';
    document.body.dataset.hideFloatingAgent = 'true';
    return () => {
      delete document.body.dataset.hideNavbar;
      delete document.body.dataset.hideFloatingAgent;
    };
  }, []);

  // Carregar config do app para este tipo de usuário
  useEffect(() => {
    const loadConfig = async () => {
      if (!user?.tipo_usuario) return;
      try {
        const tipos = await TipoUsuario.list();
        const tipo = tipos.find(t => t.nome === user.tipo_usuario);
        if (tipo?.mobileAppConfig) {
          setAppConfig(tipo.mobileAppConfig);
        }
      } catch {}
    };
    loadConfig();
  }, [user?.tipo_usuario]);

  // Carregar avaliações de Trade
  useEffect(() => {
    const displayName = user?.apelido || user?.full_name;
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

  const showTradeResults = appConfig?.showTradeResults !== false;
  const showAssessmentResults = appConfig?.showAssessmentResults !== false;
  const showDicas = appConfig?.showDicas !== false;
  const showGamificacao = appConfig?.showGamificacao !== false;

  const approved = evaluations.filter(e => e.status === 'Aprovada');
  const avgScore = approved.length > 0
    ? Math.round(approved.reduce((s, e) => s + (e.score || 0), 0) / approved.length)
    : 0;

  // Pillar data
  const pillarData = {};
  approved.forEach(ev => {
    (ev.criteria_results || []).forEach(cr => {
      if (!cr.pillar) return;
      if (!pillarData[cr.pillar]) pillarData[cr.pillar] = { done: 0, total: 0 };
      pillarData[cr.pillar].total += 1;
      if (cr.is_completed) pillarData[cr.pillar].done += 1;
    });
  });

  // Channel data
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

  return (
    <div className="min-h-screen" style={{ background: '#F5F7FA' }}>
      <MobileHomeHero user={user} score={avgScore} onLogout={handleLogout} />

      {showTradeResults && (
        <MobileHomeKPIs evaluations={evaluations} approved={approved} avgScore={avgScore} channels={channels} loading={loading} />
      )}

      <div className={`px-4 ${showTradeResults ? 'pt-5' : 'pt-4'} pb-10 space-y-5`}>

        {/* Dashboard Trade Execução */}
        {showTradeResults && hasPermission('Dashboard', 'visualizar') && (
          <Link to="/Dashboard" className="block">
            <div
              className="rounded-xl p-4 flex items-center gap-3 active:scale-[0.98] transition-transform"
              style={{ background: '#2563EB', boxShadow: '0 2px 8px rgba(37,99,235,0.25)' }}
            >
              <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(255,255,255,0.15)' }}>
                <BarChart2 className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-white font-bold text-[13px]">Dashboard Execução</h3>
                <p className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.65)' }}>Circuito de Trade Marketing</p>
              </div>
              <ExternalLink className="w-4 h-4 flex-shrink-0" style={{ color: 'rgba(255,255,255,0.5)' }} />
            </div>
          </Link>
        )}

        {/* Dicas de Execução */}
        {showDicas && hasPermission('BoasPraticas', 'visualizar') && (
          <Link to={createPageUrl("BoasPraticas")} className="block">
            <div
              className="bg-white rounded-xl p-4 flex items-center gap-3 transition-all"
              style={{ border: '1px solid #E5E7EB', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}
            >
              <div className="rounded-lg p-2.5 flex-shrink-0" style={{ background: '#EFF6FF' }}>
                <Lightbulb className="w-4.5 h-4.5" style={{ color: '#2563EB', width: '18px', height: '18px' }} />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-[13px]" style={{ color: '#111827' }}>Dicas de Execução</h3>
                <p className="text-[11px] mt-0.5" style={{ color: '#6B7280' }}>Boas práticas para elevar sua pontuação</p>
              </div>
              <div className="w-0.5 h-8 rounded-full" style={{ background: '#2563EB' }} />
            </div>
          </Link>
        )}

        {/* Rotas Assessment */}
        {showAssessmentResults && (
          <RotasAssessmentSummaryCard user={user} hasPermission={hasPermission} />
        )}

        {/* Pilares FDS (Trade) */}
        {showTradeResults && (
          <MobileHomePillars pillarData={pillarData} loading={loading} />
        )}

        {/* Resumo por Canal (Trade) */}
        {showTradeResults && !loading && channels.length > 0 && (
          <MobileHomeChannels channels={channels} />
        )}

        {/* Ações Rápidas */}
        <MobileHomeActions showTradeResults={showTradeResults} homeShortcuts={appConfig?.homeShortcuts} hasPermission={hasPermission} />

        {/* Gamificação */}
        {showGamificacao && user && (
          <AchievementsPanel userId={user.id} userName={user.full_name} />
        )}

        {/* Últimas Avaliações (Trade) */}
        {showTradeResults && !loading && evaluations.length > 0 && (
          <MobileHomeRecentEvals evaluations={evaluations} />
        )}
      </div>
    </div>
  );
}