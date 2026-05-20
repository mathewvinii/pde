import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Criteria } from '@/entities/Criteria';
import { RadialBarChart, RadialBar, ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { AlertTriangle, CheckCircle, BarChart3, Target, Image, ChevronRight, Bell, X, List } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CriteriosResumoFiltrado from './CriteriosResumoFiltrado';

const PILAR_COLORS_MAP = {
  "PRESENÇA": "#3b82f6",
  "POSICIONAMENTO": "#22c55e",
  "VISIBILIDADE": "#f59e0b",
  "PREÇO": "#ef4444",
};

const PILAR_BG_MAP = {
  "PRESENÇA": "bg-blue-100 text-blue-800",
  "POSICIONAMENTO": "bg-green-100 text-green-800",
  "VISIBILIDADE": "bg-amber-100 text-amber-800",
  "PREÇO": "bg-red-100 text-red-800",
};

const PILARES = ["PRESENÇA", "POSICIONAMENTO", "VISIBILIDADE", "PREÇO"];

function getAlerts(criteriosPorPilar, totalPontos) {
  const alerts = [];

  PILARES.forEach(pilar => {
    const lista = criteriosPorPilar[pilar] || [];
    if (lista.length === 0) {
      alerts.push({
        id: `empty-${pilar}`,
        type: 'warning',
        message: `Pilar "${pilar}" sem critérios cadastrados.`,
        pilar,
      });
    }
    const semPeso = lista.filter(c => !c.weight || c.weight <= 0);
    if (semPeso.length > 0) {
      alerts.push({
        id: `nopeso-${pilar}`,
        type: 'error',
        message: `${semPeso.length} critério(s) em "${pilar}" sem pontuação definida.`,
        pilar,
      });
    }
  });

  if (totalPontos > 100) {
    alerts.push({
      id: 'overpeso',
      type: 'warning',
      message: `Total de pontos (${totalPontos}pt) excede 100 pontos.`,
    });
  }

  if (totalPontos === 0) {
    alerts.push({
      id: 'zeropeso',
      type: 'error',
      message: 'Nenhum critério com pontuação cadastrado neste programa.',
    });
  }

  return alerts;
}

export default function FDSProgramaDashboard({ programa, onEditCriterios }) {
  const [criterios, setCriterios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dismissedAlerts, setDismissedAlerts] = useState([]);
  const [showResumo, setShowResumo] = useState(false);

  const reloadCriterios = () => {
    if (!programa?.id) return;
    Criteria.filter({ fotografiaSucessoId: programa.id }).then(data => setCriterios(data || []));
  };

  useEffect(() => {
    if (!programa?.id) return;
    setLoading(true);
    Criteria.filter({ fotografiaSucessoId: programa.id }).then(data => {
      setCriterios(data || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [programa?.id]);

  const criteriosPorPilar = PILARES.reduce((acc, pilar) => {
    acc[pilar] = criterios.filter(c => c.pillar === pilar).sort((a, b) => (a.order || 0) - (b.order || 0));
    return acc;
  }, {});

  const totalCriterios = criterios.length;
  const totalPontos = criterios.reduce((s, c) => s + (c.weight || 0), 0);
  const comFoto = criterios.filter(c => c.imageRequired).length;

  const pieData = PILARES.map(pilar => ({
    name: pilar,
    value: (criteriosPorPilar[pilar] || []).reduce((s, c) => s + (c.weight || 0), 0),
    count: (criteriosPorPilar[pilar] || []).length,
    color: PILAR_COLORS_MAP[pilar],
  })).filter(d => d.value > 0);

  const alerts = getAlerts(criteriosPorPilar, totalPontos).filter(a => !dismissedAlerts.includes(a.id));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-10 text-slate-400">
        <BarChart3 className="w-5 h-5 mr-2 animate-pulse" /> Carregando resumo...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Alertas */}
      <AnimatePresence>
        {alerts.map(alert => (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: 30 }}
            className={`flex items-start gap-3 px-4 py-3 rounded-lg border text-sm ${
              alert.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-amber-50 border-amber-200 text-amber-700'
            }`}
          >
            <Bell className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span className="flex-1">{alert.message}</span>
            <button onClick={() => setDismissedAlerts(p => [...p, alert.id])} className="opacity-60 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Cards de resumo */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Critérios', value: totalCriterios, icon: Target, color: 'text-purple-600' },
          { label: 'Total de Pontos', value: `${totalPontos}pt`, icon: BarChart3, color: totalPontos > 100 ? 'text-red-500' : 'text-green-600' },
          { label: 'Com Foto Obrig.', value: comFoto, icon: Image, color: 'text-blue-500' },
          { label: 'Pilares c/ crit.', value: `${PILARES.filter(p => (criteriosPorPilar[p]?.length || 0) > 0).length}/4`, icon: CheckCircle, color: 'text-emerald-600' },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="bg-white shadow-sm">
            <CardContent className="p-4 flex flex-col items-center text-center">
              <Icon className={`w-6 h-6 mb-1 ${color}`} />
              <p className="text-2xl font-bold text-slate-800">{value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Gráfico de distribuição */}
      {pieData.length > 0 && (
        <Card className="bg-white shadow-sm">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-semibold text-slate-700">Distribuição de Pontos por Pilar</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={3}>
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, n) => [`${v}pt`, n]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2 w-full">
                {PILARES.map(pilar => {
                  const lista = criteriosPorPilar[pilar] || [];
                  const pts = lista.reduce((s, c) => s + (c.weight || 0), 0);
                  const pct = totalPontos > 0 ? Math.round((pts / totalPontos) * 100) : 0;
                  return (
                    <div key={pilar} className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: PILAR_COLORS_MAP[pilar] }} />
                          <span className="text-slate-600 font-medium">{pilar}</span>
                          <Badge className={`text-[10px] px-1 py-0 ${PILAR_BG_MAP[pilar]}`}>{lista.length}</Badge>
                        </div>
                        <span className="text-slate-500">{pts}pt ({pct}%)</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, background: PILAR_COLORS_MAP[pilar] }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Seção de resumo filtrado */}
      {criterios.length > 0 && (
        <div className="border rounded-lg overflow-hidden">
          <button
            className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 hover:bg-slate-100 transition-colors text-sm font-semibold text-slate-700"
            onClick={() => setShowResumo(v => !v)}
          >
            <span className="flex items-center gap-2">
              <List className="w-4 h-4 text-purple-500" />
              Critérios — Resumo e Auditoria Visual
            </span>
            <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${showResumo ? 'rotate-90' : ''}`} />
          </button>
          {showResumo && (
            <div className="p-4">
              <CriteriosResumoFiltrado criterios={criterios} onReload={reloadCriterios} />
            </div>
          )}
        </div>
      )}

      {/* CTAs */}
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 border-purple-300 text-purple-700 hover:bg-purple-50"
          onClick={onEditCriterios}
        >
          Gerenciar Critérios <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}