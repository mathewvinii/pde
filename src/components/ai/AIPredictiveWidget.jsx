import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Brain, 
  RefreshCw, 
  Loader2,
  AlertTriangle,
  Target,
  Calendar,
  BarChart3
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { format, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine } from 'recharts';

export default function AIPredictiveWidget({ evaluations = [], title = "Previsão de Tendências" }) {
  const [prediction, setPrediction] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const generatePrediction = async () => {
    if (evaluations.length < 10) {
      setError('Dados insuficientes para gerar previsão (mínimo 10 avaliações)');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Preparar dados históricos por mês
      const monthlyData = {};
      evaluations.forEach(ev => {
        if (ev.evaluationDate) {
          const monthKey = format(new Date(ev.evaluationDate), 'yyyy-MM');
          if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = { count: 0, totalScore: 0, approved: 0 };
          }
          monthlyData[monthKey].count++;
          monthlyData[monthKey].totalScore += (ev.score || 0);
          if (ev.status === 'Aprovada') monthlyData[monthKey].approved++;
        }
      });

      const sortedMonths = Object.keys(monthlyData).sort();
      const historicalSummary = sortedMonths.slice(-6).map(month => ({
        month,
        count: monthlyData[month].count,
        avgScore: monthlyData[month].count > 0 
          ? (monthlyData[month].totalScore / monthlyData[month].count).toFixed(1) 
          : 0,
        approvalRate: monthlyData[month].count > 0 
          ? ((monthlyData[month].approved / monthlyData[month].count) * 100).toFixed(0) 
          : 0
      }));

      const prompt = `Analise os seguintes dados históricos de avaliações de Trade Marketing e faça previsões para os próximos 3 meses:

Dados dos últimos ${historicalSummary.length} meses:
${historicalSummary.map(m => `- ${m.month}: ${m.count} avaliações, média ${m.avgScore}pts, ${m.approvalRate}% aprovação`).join('\n')}

Total de avaliações: ${evaluations.length}
Média geral de pontuação: ${(evaluations.reduce((s, e) => s + (e.score || 0), 0) / evaluations.length).toFixed(1)}

Com base nestes dados, forneça:
1. Previsão de volume de avaliações para os próximos 3 meses
2. Tendência esperada das pontuações (subindo, estável, descendo)
3. Principais riscos ou oportunidades identificados
4. Recomendações de ações proativas`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            volumePrevisao: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  mes: { type: "string" },
                  quantidadeEstimada: { type: "number" },
                  confianca: { type: "string" }
                }
              }
            },
            tendenciaPontuacao: { type: "string", enum: ["subindo", "estavel", "descendo"] },
            scorePrevisto: { type: "number" },
            riscos: { type: "array", items: { type: "string" } },
            oportunidades: { type: "array", items: { type: "string" } },
            recomendacoes: { type: "array", items: { type: "string" } },
            resumoExecutivo: { type: "string" }
          },
          required: ["tendenciaPontuacao", "resumoExecutivo", "recomendacoes"]
        }
      });

      // Preparar dados para o gráfico
      const chartData = [
        ...historicalSummary.map(m => ({
          name: format(new Date(m.month + '-01'), 'MMM/yy', { locale: ptBR }),
          valor: parseInt(m.count),
          tipo: 'histórico'
        })),
        ...(response.volumePrevisao || []).map((p, i) => ({
          name: p.mes,
          valor: p.quantidadeEstimada,
          tipo: 'previsão'
        }))
      ];

      setPrediction({ ...response, chartData, historicalSummary });
    } catch (err) {
      console.error('Erro ao gerar previsão:', err);
      setError('Erro ao gerar previsão. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (evaluations.length >= 10 && !prediction) {
      generatePrediction();
    }
  }, [evaluations]);

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'subindo': return <TrendingUp className="w-5 h-5 text-green-500" />;
      case 'descendo': return <TrendingDown className="w-5 h-5 text-red-500" />;
      default: return <Minus className="w-5 h-5 text-amber-500" />;
    }
  };

  const getTrendColor = (trend) => {
    switch (trend) {
      case 'subindo': return 'bg-green-100 text-green-700';
      case 'descendo': return 'bg-red-100 text-red-700';
      default: return 'bg-amber-100 text-amber-700';
    }
  };

  return (
    <Card className="bg-gradient-to-br from-indigo-50 to-purple-50 border-indigo-200 shadow-lg">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-indigo-900 flex items-center gap-2">
            <Brain className="w-5 h-5 text-indigo-600" />
            {title}
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={generatePrediction}
            disabled={isLoading || evaluations.length < 10}
            className="text-indigo-600 hover:bg-indigo-100"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ) : error ? (
          <div className="text-center py-6 text-slate-500">
            <AlertTriangle className="w-10 h-10 mx-auto mb-2 text-amber-400" />
            <p className="text-sm">{error}</p>
          </div>
        ) : prediction ? (
          <>
            {/* Gráfico de tendência */}
            {prediction.chartData && prediction.chartData.length > 0 && (
              <div className="h-40 bg-white rounded-lg p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={prediction.chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <ReferenceLine 
                      x={prediction.chartData.find(d => d.tipo === 'previsão')?.name} 
                      stroke="#8b5cf6" 
                      strokeDasharray="3 3" 
                      label={{ value: 'Previsão', fill: '#8b5cf6', fontSize: 10 }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="valor" 
                      stroke="#6366f1" 
                      strokeWidth={2}
                      dot={{ fill: '#6366f1', r: 3 }}
                      strokeDasharray={(d) => d?.tipo === 'previsão' ? '5 5' : '0'}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Tendência */}
            <div className="flex items-center gap-3">
              <Badge className={getTrendColor(prediction.tendenciaPontuacao)}>
                {getTrendIcon(prediction.tendenciaPontuacao)}
                <span className="ml-1 capitalize">{prediction.tendenciaPontuacao}</span>
              </Badge>
              {prediction.scorePrevisto && (
                <span className="text-sm text-slate-600">
                  Score previsto: <strong>{prediction.scorePrevisto}%</strong>
                </span>
              )}
            </div>

            {/* Resumo */}
            <p className="text-sm text-slate-700 bg-white/60 p-3 rounded-lg">
              {prediction.resumoExecutivo}
            </p>

            {/* Recomendações */}
            {prediction.recomendacoes && prediction.recomendacoes.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-indigo-700 uppercase tracking-wide flex items-center gap-1">
                  <Target className="w-3 h-3" /> Ações Recomendadas
                </h4>
                <ul className="space-y-1">
                  {prediction.recomendacoes.slice(0, 3).map((rec, i) => (
                    <li key={i} className="text-xs text-slate-600 flex items-start gap-2">
                      <span className="w-4 h-4 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0 text-[10px] font-bold">
                        {i + 1}
                      </span>
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-6 text-slate-500">
            <BarChart3 className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="text-sm">Clique em atualizar para gerar previsões</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}