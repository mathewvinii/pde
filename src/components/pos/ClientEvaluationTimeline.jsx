import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Evaluation } from '@/entities/Evaluation';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { TrendingUp, TrendingDown, Minus, Activity, Calendar, Award, ChevronDown, ChevronUp } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

const PILLAR_COLORS = {
  'PRESENÇA': '#8b5cf6',
  'POSICIONAMENTO': '#3b82f6',
  'VISIBILIDADE': '#10b981',
  'PREÇO': '#f59e0b',
};

const PILLAR_LABELS = {
  'PRESENÇA': 'Presença',
  'POSICIONAMENTO': 'Posicionamento',
  'VISIBILIDADE': 'Visibilidade',
  'PREÇO': 'Preço',
};

function ScoreBadge({ score }) {
  const color = score >= 80 ? 'bg-green-100 text-green-700 border-green-200'
    : score >= 60 ? 'bg-yellow-100 text-yellow-700 border-yellow-200'
    : 'bg-red-100 text-red-700 border-red-200';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border ${color}`}>
      {score?.toFixed(0) ?? '—'}%
    </span>
  );
}

function TrendIcon({ current, previous }) {
  if (previous == null) return null;
  const diff = current - previous;
  if (diff > 2) return <TrendingUp className="w-4 h-4 text-green-500" />;
  if (diff < -2) return <TrendingDown className="w-4 h-4 text-red-500" />;
  return <Minus className="w-4 h-4 text-slate-400" />;
}

function EvaluationCard({ evaluation, previousEvaluation, index }) {
  const [expanded, setExpanded] = useState(index === 0);

  const pillars = {};
  (evaluation.criteria_results || []).forEach(c => {
    const p = c.pillar;
    if (!pillars[p]) pillars[p] = { total: 0, completed: 0, weight: 0 };
    pillars[p].total++;
    if (c.is_completed) pillars[p].completed++;
    pillars[p].weight += c.weight || 0;
  });

  const prevScore = previousEvaluation?.score;

  return (
    <div className="relative pl-8">
      {/* Timeline line */}
      <div className="absolute left-3 top-0 bottom-0 w-px bg-slate-200" />
      {/* Timeline dot */}
      <div className={`absolute left-1.5 top-4 w-3 h-3 rounded-full border-2 border-white shadow ${
        evaluation.score >= 80 ? 'bg-green-400' : evaluation.score >= 60 ? 'bg-yellow-400' : 'bg-red-400'
      }`} />

      <div className="bg-white border border-slate-100 rounded-xl shadow-sm mb-4 overflow-hidden">
        {/* Header */}
        <button
          onClick={() => setExpanded(e => !e)}
          className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="text-left">
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-sm font-semibold text-slate-700">
                  {format(new Date(evaluation.evaluationDate), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-xs text-slate-500">{evaluation.evaluatorName || 'Avaliador não informado'}</span>
                {evaluation.evaluatorRole && (
                  <span className="text-xs text-slate-400">· {evaluation.evaluatorRole}</span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <TrendIcon current={evaluation.score} previous={prevScore} />
            <ScoreBadge score={evaluation.score} />
            {expanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </div>
        </button>

        {/* Expanded pillar breakdown */}
        {expanded && (
          <div className="px-4 pb-4 border-t border-slate-50">
            {Object.keys(PILLAR_LABELS).filter(p => pillars[p]).map(pillar => {
              const data = pillars[pillar];
              const pct = data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0;
              return (
                <div key={pillar} className="mt-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-slate-600">{PILLAR_LABELS[pillar]}</span>
                    <span className="text-xs font-bold" style={{ color: PILLAR_COLORS[pillar] }}>{pct}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: PILLAR_COLORS[pillar] }}
                    />
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{data.completed}/{data.total} critérios</div>
                </div>
              );
            })}
            {evaluation.observations && (
              <p className="text-xs text-slate-500 italic mt-3 p-2 bg-slate-50 rounded-lg">
                "{evaluation.observations}"
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3 text-xs">
      <p className="font-semibold text-slate-700 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: {p.value?.toFixed(0)}%
        </p>
      ))}
    </div>
  );
};

export default function ClientEvaluationTimeline({ client, isOpen, onClose }) {
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !client?.id) return;
    setLoading(true);
    Evaluation.filter({ clientId: client.id, evaluationType: 'Trade' }, '-evaluationDate', 20)
      .then(data => setEvaluations(data.sort((a, b) => new Date(b.evaluationDate) - new Date(a.evaluationDate))))
      .finally(() => setLoading(false));
  }, [isOpen, client?.id]);

  const chartData = [...evaluations].reverse().map(e => ({
    date: format(new Date(e.evaluationDate), 'MM/yy'),
    Score: e.score ?? 0,
  }));

  const avgScore = evaluations.length
    ? (evaluations.reduce((s, e) => s + (e.score || 0), 0) / evaluations.length).toFixed(0)
    : null;
  const lastScore = evaluations[0]?.score;
  const prevScore = evaluations[1]?.score;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-purple-600" />
            Histórico FDS — {client?.fantasyName}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-1 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : evaluations.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Award className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Nenhuma avaliação FDS encontrada para este PDV.</p>
            </div>
          ) : (
            <>
              {/* KPIs */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-purple-50 rounded-xl p-3 text-center">
                  <div className="text-2xl font-bold text-purple-700">{evaluations.length}</div>
                  <div className="text-xs text-slate-500">Avaliações</div>
                </div>
                <div className="bg-blue-50 rounded-xl p-3 text-center">
                  <div className="text-2xl font-bold text-blue-700">{avgScore}%</div>
                  <div className="text-xs text-slate-500">Média Geral</div>
                </div>
                <div className={`rounded-xl p-3 text-center ${lastScore >= 80 ? 'bg-green-50' : lastScore >= 60 ? 'bg-yellow-50' : 'bg-red-50'}`}>
                  <div className={`text-2xl font-bold ${lastScore >= 80 ? 'text-green-700' : lastScore >= 60 ? 'text-yellow-700' : 'text-red-700'}`}>
                    {lastScore?.toFixed(0)}%
                  </div>
                  <div className="text-xs text-slate-500 flex items-center justify-center gap-1">
                    Último Score
                    <TrendIcon current={lastScore} previous={prevScore} />
                  </div>
                </div>
              </div>

              {/* Chart */}
              {chartData.length > 1 && (
                <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm">
                  <h3 className="text-sm font-semibold text-slate-600 mb-3">Evolução do Score</h3>
                  <ResponsiveContainer width="100%" height={140}>
                    <LineChart data={chartData}>
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} width={30} />
                      <Tooltip content={<CustomTooltip />} />
                      <ReferenceLine y={80} stroke="#10b981" strokeDasharray="4 2" strokeWidth={1} />
                      <ReferenceLine y={60} stroke="#f59e0b" strokeDasharray="4 2" strokeWidth={1} />
                      <Line
                        type="monotone"
                        dataKey="Score"
                        stroke="#8b5cf6"
                        strokeWidth={2.5}
                        dot={{ fill: '#8b5cf6', r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Timeline */}
              <div>
                <h3 className="text-sm font-semibold text-slate-600 mb-3">Linha do Tempo</h3>
                <div className="relative">
                  {evaluations.map((ev, i) => (
                    <EvaluationCard
                      key={ev.id}
                      evaluation={ev}
                      previousEvaluation={evaluations[i + 1]}
                      index={i}
                    />
                  ))}
                  {/* End of timeline */}
                  <div className="pl-8">
                    <div className="absolute left-3 top-0 h-4 w-px bg-slate-200" style={{ top: 'calc(100% - 16px)' }} />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}