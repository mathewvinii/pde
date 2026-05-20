import React, { useMemo, useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, Minus, BarChart2 } from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, Area, AreaChart, Legend
} from 'recharts';
import { format, parseISO, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-4 py-3 text-sm">
      <p className="font-semibold text-slate-700 mb-1">{label}</p>
      <p className="text-indigo-600 font-bold">{payload[0]?.value?.toFixed(1)}% média</p>
      <p className="text-slate-400 text-xs">{payload[0]?.payload?.count} avaliação(ões)</p>
      {payload[0]?.payload?.hasActionPlan && (
        <p className="text-purple-600 text-xs mt-1">🎯 Plano de Ação ativo</p>
      )}
    </div>
  );
};

export default function SubjectEvolutionChart({ evaluations, insightFilters }) {
  const { formId, analysisType, subjectName } = insightFilters;
  const [allPlanos, setAllPlanos] = useState([]);

  useEffect(() => {
    if (!formId || !subjectName) { setAllPlanos([]); return; }
    base44.entities.PlanoAcao.filter({ formId, analysisSubjectName: subjectName }, '-created_date', 50)
      .then(setAllPlanos)
      .catch(() => setAllPlanos([]));
  }, [formId, subjectName]);

  const chartData = useMemo(() => {
    if (!formId || !subjectName) return [];

    const filtered = evaluations.filter(e => {
      if (e.formId !== formId) return false;
      if (analysisType === 'Vendedor') return e.salespersonName === subjectName;
      return e.evaluatorName === subjectName;
    });

    const byMonth = {};
    filtered.forEach(e => {
      if (!e.evaluationDate || !isValid(parseISO(e.evaluationDate))) return;
      const key = format(parseISO(e.evaluationDate), 'yyyy-MM');
      if (!byMonth[key]) byMonth[key] = { total: 0, count: 0 };
      byMonth[key].total += (e.score || 0);
      byMonth[key].count += 1;
    });

    // Planos ativos por período
    const activePlanPeriods = new Set((allPlanos || []).map(p => p.period));

    return Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, stats]) => ({
        month: format(parseISO(`${month}-01`), 'MMM/yy', { locale: ptBR }),
        monthKey: month,
        avg: stats.count > 0 ? stats.total / stats.count : 0,
        count: stats.count,
        hasActionPlan: activePlanPeriods.has(month),
      }));
  }, [evaluations, formId, analysisType, subjectName, allPlanos]);

  const trend = useMemo(() => {
    if (chartData.length < 2) return null;
    const first = chartData[0].avg;
    const last = chartData[chartData.length - 1].avg;
    const diff = last - first;
    return { diff: diff.toFixed(1), up: diff > 0, neutral: Math.abs(diff) < 0.5 };
  }, [chartData]);

  const avgOverall = useMemo(() => {
    if (!chartData.length) return 0;
    return (chartData.reduce((s, d) => s + d.avg, 0) / chartData.length).toFixed(1);
  }, [chartData]);

  if (!subjectName || !formId) {
    return (
      <Card className="bg-white shadow-sm border">
        <CardContent className="flex items-center justify-center py-12 text-slate-400">
          <div className="text-center">
            <BarChart2 className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Selecione um formulário e avaliador para ver a evolução.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (chartData.length === 0) {
    return (
      <Card className="bg-white shadow-sm border">
        <CardContent className="flex items-center justify-center py-12 text-slate-400">
          <p className="text-sm">Nenhuma avaliação encontrada para este avaliador neste formulário.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white shadow-sm border">
      <CardHeader className="border-b pb-4">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <CardTitle className="text-base md:text-lg text-slate-800 flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-indigo-500" />
              Evolução da Performance — {subjectName}
            </CardTitle>
            <p className="text-xs text-slate-400 mt-1">Pontuação média por mês · {chartData.length} período(s)</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-center">
              <p className="text-xs text-slate-400">Média geral</p>
              <p className="text-lg font-bold text-indigo-600">{avgOverall}%</p>
            </div>
            {trend && (
              <div className="text-center">
                <p className="text-xs text-slate-400">Tendência</p>
                <div className="flex items-center gap-1 justify-center">
                  {trend.neutral ? (
                    <Badge className="bg-slate-100 text-slate-600 border-slate-200 text-xs gap-1">
                      <Minus className="w-3 h-3" /> Estável
                    </Badge>
                  ) : trend.up ? (
                    <Badge className="bg-green-100 text-green-700 border-green-200 text-xs gap-1">
                      <TrendingUp className="w-3 h-3" /> +{trend.diff}%
                    </Badge>
                  ) : (
                    <Badge className="bg-red-100 text-red-700 border-red-200 text-xs gap-1">
                      <TrendingDown className="w-3 h-3" /> {trend.diff}%
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 md:p-6">
        <div className="h-64 md:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="gradientAvg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={v => `${v}%`} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={Number(avgOverall)} stroke="#a5b4fc" strokeDasharray="4 4" label={{ value: `Média ${avgOverall}%`, fill: '#6366f1', fontSize: 11, position: 'insideTopRight' }} />
              <Area
                type="monotone"
                dataKey="avg"
                stroke="#6366f1"
                strokeWidth={2.5}
                fill="url(#gradientAvg)"
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  return (
                    <circle
                      key={payload.monthKey}
                      cx={cx} cy={cy} r={payload.hasActionPlan ? 6 : 4}
                      fill={payload.hasActionPlan ? '#7c3aed' : '#6366f1'}
                      stroke="white"
                      strokeWidth={2}
                    />
                  );
                }}
                activeDot={{ r: 7, fill: '#4f46e5', stroke: 'white', strokeWidth: 2 }}
                name="Pontuação Média"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        {(allPlanos?.length > 0) && (
          <div className="flex items-center gap-4 mt-3 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-purple-600 border-2 border-white shadow-sm inline-block" />
              Mês com Plano de Ação ativo
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-indigo-500 border-2 border-white shadow-sm inline-block" />
              Sem Plano de Ação
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}