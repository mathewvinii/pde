import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Brain, 
  Loader2, 
  TrendingUp, 
  TrendingDown,
  AlertTriangle,
  Target,
  Users,
  MapPin,
  GraduationCap,
  BarChart3,
  Lightbulb,
  RefreshCw,
  ChevronRight,
  Sparkles,
  CheckCircle,
  Clock
} from 'lucide-react';
import { InvokeLLM } from '@/integrations/Core';
import { useToast } from '@/components/ui/use-toast';
import { format, subDays, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';

const INSIGHT_TYPES = {
  trend_positive: { icon: TrendingUp, color: 'bg-green-500', bgColor: 'bg-green-50', textColor: 'text-green-700' },
  trend_negative: { icon: TrendingDown, color: 'bg-red-500', bgColor: 'bg-red-50', textColor: 'text-red-700' },
  warning: { icon: AlertTriangle, color: 'bg-amber-500', bgColor: 'bg-amber-50', textColor: 'text-amber-700' },
  training: { icon: GraduationCap, color: 'bg-blue-500', bgColor: 'bg-blue-50', textColor: 'text-blue-700' },
  opportunity: { icon: Lightbulb, color: 'bg-purple-500', bgColor: 'bg-purple-50', textColor: 'text-purple-700' },
  correlation: { icon: BarChart3, color: 'bg-indigo-500', bgColor: 'bg-indigo-50', textColor: 'text-indigo-700' }
};

export default function AIProactiveInsights({ 
  evaluations = [], 
  tarefas = [],
  onInsightAction 
}) {
  const [insights, setInsights] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const { toast } = useToast();

  const generateInsights = async () => {
    if (evaluations.length < 10) {
      toast({ title: 'Dados insuficientes', description: 'Precisa de pelo menos 10 avaliações.', variant: 'warning' });
      return;
    }

    setIsLoading(true);
    setInsights([]);

    try {
      // Preparar dados para análise
      const last30Days = subDays(new Date(), 30);
      const last60Days = subDays(new Date(), 60);
      
      const recentEvals = evaluations.filter(e => parseISO(e.evaluationDate) >= last30Days);
      const previousEvals = evaluations.filter(e => {
        const date = parseISO(e.evaluationDate);
        return date >= last60Days && date < last30Days;
      });

      // Análise por vendedor
      const sellerStats = {};
      evaluations.forEach(e => {
        const seller = e.salespersonName || 'N/A';
        if (!sellerStats[seller]) {
          sellerStats[seller] = { scores: [], recent: [], previous: [], states: new Set() };
        }
        sellerStats[seller].scores.push(e.score || 0);
        sellerStats[seller].states.add(e.state);
        
        if (parseISO(e.evaluationDate) >= last30Days) {
          sellerStats[seller].recent.push(e.score || 0);
        } else if (parseISO(e.evaluationDate) >= last60Days) {
          sellerStats[seller].previous.push(e.score || 0);
        }
      });

      // Análise por região
      const regionStats = {};
      evaluations.forEach(e => {
        const state = e.state || 'N/A';
        if (!regionStats[state]) {
          regionStats[state] = { scores: [], recent: [], previous: [], sellers: new Set() };
        }
        regionStats[state].scores.push(e.score || 0);
        regionStats[state].sellers.add(e.salespersonName);
        
        if (parseISO(e.evaluationDate) >= last30Days) {
          regionStats[state].recent.push(e.score || 0);
        } else if (parseISO(e.evaluationDate) >= last60Days) {
          regionStats[state].previous.push(e.score || 0);
        }
      });

      // Análise de pilares fracos
      const pillarFailures = {};
      evaluations.forEach(e => {
        if (e.criteria_results) {
          e.criteria_results.forEach(cr => {
            if (!cr.is_completed && cr.pillar) {
              if (!pillarFailures[cr.pillar]) {
                pillarFailures[cr.pillar] = { count: 0, sellers: {}, states: {} };
              }
              pillarFailures[cr.pillar].count++;
              pillarFailures[cr.pillar].sellers[e.salespersonName] = 
                (pillarFailures[cr.pillar].sellers[e.salespersonName] || 0) + 1;
              pillarFailures[cr.pillar].states[e.state] = 
                (pillarFailures[cr.pillar].states[e.state] || 0) + 1;
            }
          });
        }
      });

      // Correlação tarefas x avaliações
      const taskCorrelation = {};
      tarefas.forEach(t => {
        const responsavel = t.responsavelNome || 'N/A';
        if (!taskCorrelation[responsavel]) {
          taskCorrelation[responsavel] = { completed: 0, total: 0 };
        }
        taskCorrelation[responsavel].total++;
        if (t.status === 'concluida') {
          taskCorrelation[responsavel].completed++;
        }
      });

      // Preparar resumo para IA
      const topSellers = Object.entries(sellerStats)
        .map(([name, data]) => ({
          name,
          avgScore: data.scores.reduce((a, b) => a + b, 0) / data.scores.length,
          recentAvg: data.recent.length > 0 ? data.recent.reduce((a, b) => a + b, 0) / data.recent.length : 0,
          previousAvg: data.previous.length > 0 ? data.previous.reduce((a, b) => a + b, 0) / data.previous.length : 0,
          evalCount: data.scores.length,
          states: Array.from(data.states)
        }))
        .filter(s => s.evalCount >= 3)
        .sort((a, b) => b.avgScore - a.avgScore)
        .slice(0, 10);

      const regionSummary = Object.entries(regionStats)
        .map(([state, data]) => ({
          state,
          avgScore: data.scores.reduce((a, b) => a + b, 0) / data.scores.length,
          recentAvg: data.recent.length > 0 ? data.recent.reduce((a, b) => a + b, 0) / data.recent.length : 0,
          previousAvg: data.previous.length > 0 ? data.previous.reduce((a, b) => a + b, 0) / data.previous.length : 0,
          evalCount: data.scores.length,
          sellerCount: data.sellers.size
        }))
        .sort((a, b) => b.evalCount - a.evalCount)
        .slice(0, 8);

      const pillarSummary = Object.entries(pillarFailures)
        .map(([pillar, data]) => ({
          pillar,
          failCount: data.count,
          topSellers: Object.entries(data.sellers).sort((a, b) => b[1] - a[1]).slice(0, 3),
          topStates: Object.entries(data.states).sort((a, b) => b[1] - a[1]).slice(0, 3)
        }))
        .sort((a, b) => b.failCount - a.failCount);

      const taskSummary = Object.entries(taskCorrelation)
        .map(([name, data]) => ({
          name,
          completionRate: data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0,
          total: data.total
        }))
        .filter(t => t.total >= 2)
        .slice(0, 10);

      const prompt = `Você é um analista de Trade Marketing. Analise os dados e forneça insights proativos e acionáveis:

## DESEMPENHO POR VENDEDOR (últimos 60 dias):
${topSellers.map(s => 
  `- ${s.name}: média ${s.avgScore.toFixed(0)}%, recente: ${s.recentAvg.toFixed(0)}%, anterior: ${s.previousAvg.toFixed(0)}% (${s.evalCount} avaliações, estados: ${s.states.join(', ')})`
).join('\n')}

## DESEMPENHO POR REGIÃO:
${regionSummary.map(r => 
  `- ${r.state}: média ${r.avgScore.toFixed(0)}%, recente: ${r.recentAvg.toFixed(0)}%, anterior: ${r.previousAvg.toFixed(0)}% (${r.evalCount} avaliações, ${r.sellerCount} vendedores)`
).join('\n')}

## PILARES COM MAIS FALHAS:
${pillarSummary.map(p => 
  `- ${p.pillar}: ${p.failCount} falhas. Vendedores mais afetados: ${p.topSellers.map(([n, c]) => `${n}(${c})`).join(', ')}. Estados: ${p.topStates.map(([s, c]) => `${s}(${c})`).join(', ')}`
).join('\n')}

## CORRELAÇÃO TAREFAS x VENDEDORES:
${taskSummary.map(t => 
  `- ${t.name}: ${t.completionRate}% de conclusão (${t.total} tarefas)`
).join('\n')}

## ESTATÍSTICAS GERAIS:
- Total de avaliações: ${evaluations.length}
- Avaliações últimos 30 dias: ${recentEvals.length}
- Média geral: ${(evaluations.reduce((s, e) => s + (e.score || 0), 0) / evaluations.length).toFixed(0)}%

Gere 6-8 insights proativos incluindo:
1. Tendências de desempenho (positivas e negativas) por vendedor ou região
2. Áreas de foco para treinamento baseadas em pilares fracos recorrentes
3. Correlações entre conclusão de tarefas e desempenho em avaliações
4. Oportunidades de melhoria específicas
5. Alertas sobre declínios de performance

Seja específico, cite nomes de vendedores, estados e pilares.`;

      const response = await InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            insights: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  tipo: { type: "string", enum: ["trend_positive", "trend_negative", "warning", "training", "opportunity", "correlation"] },
                  titulo: { type: "string" },
                  descricao: { type: "string" },
                  impacto: { type: "string", enum: ["alto", "medio", "baixo"] },
                  entidadesRelacionadas: { 
                    type: "array", 
                    items: { type: "string" },
                    description: "Nomes de vendedores, estados ou pilares mencionados"
                  },
                  acaoSugerida: { type: "string" },
                  metricaChave: { type: "string" }
                }
              }
            },
            resumoExecutivo: { type: "string" }
          },
          required: ["insights"]
        }
      });

      setInsights(response.insights || []);
      setLastUpdate(new Date());
      
      if (response.resumoExecutivo) {
        toast({ title: 'Análise Concluída', description: response.resumoExecutivo.substring(0, 100) + '...' });
      }
    } catch (err) {
      console.error('Erro ao gerar insights:', err);
      toast({ title: 'Erro', description: 'Não foi possível gerar insights.', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredInsights = insights.filter(i => {
    if (activeTab === 'all') return true;
    if (activeTab === 'trends') return i.tipo.includes('trend');
    if (activeTab === 'training') return i.tipo === 'training';
    if (activeTab === 'alerts') return i.tipo === 'warning';
    return i.tipo === activeTab;
  });

  const insightCounts = {
    trends: insights.filter(i => i.tipo.includes('trend')).length,
    training: insights.filter(i => i.tipo === 'training').length,
    alerts: insights.filter(i => i.tipo === 'warning').length
  };

  return (
    <Card className="border-0 shadow-lg overflow-hidden">
      <CardHeader className="text-white py-4" style={{ background: '#0B1F4D' }}>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Brain className="w-5 h-5" />
            Insights Proativos (IA)
          </CardTitle>
          <div className="flex items-center gap-2">
            {lastUpdate && (
              <span className="text-xs text-white/70 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {format(lastUpdate, "HH:mm", { locale: ptBR })}
              </span>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={generateInsights}
              disabled={isLoading}
              className="text-white hover:bg-white/20"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="relative">
              <Brain className="w-12 h-12" style={{ color: '#93C5FD' }} />
              <Sparkles className="w-5 h-5 absolute -top-1 -right-1 animate-pulse" style={{ color: '#2563EB' }} />
            </div>
            <p className="text-sm mt-3 font-medium" style={{ color: '#2563EB' }}>Analisando padrões...</p>
            <p className="text-xs text-slate-500 mt-1">Identificando tendências e correlações</p>
          </div>
        ) : insights.length > 0 ? (
          <>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-3">
              <TabsList className="grid w-full grid-cols-4 h-8">
                <TabsTrigger value="all" className="text-[10px]">
                  Todos ({insights.length})
                </TabsTrigger>
                <TabsTrigger value="trends" className="text-[10px]">
                  <TrendingUp className="w-3 h-3 mr-0.5" />
                  Tendências ({insightCounts.trends})
                </TabsTrigger>
                <TabsTrigger value="training" className="text-[10px]">
                  <GraduationCap className="w-3 h-3 mr-0.5" />
                  Treinamento ({insightCounts.training})
                </TabsTrigger>
                <TabsTrigger value="alerts" className="text-[10px]">
                  <AlertTriangle className="w-3 h-3 mr-0.5" />
                  Alertas ({insightCounts.alerts})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <ScrollArea className="h-[320px]">
              <AnimatePresence>
                <div className="space-y-3">
                  {filteredInsights.map((insight, idx) => {
                    const config = INSIGHT_TYPES[insight.tipo] || INSIGHT_TYPES.opportunity;
                    const Icon = config.icon;
                    
                    return (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0.9 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.1 }}
                        className={`${config.bgColor} rounded-xl p-4 border border-slate-100`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`${config.color} p-2 rounded-lg flex-shrink-0`}>
                            <Icon className="w-4 h-4 text-white" />
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className={`font-semibold text-sm ${config.textColor}`}>
                                {insight.titulo}
                              </h4>
                              <Badge 
                                variant="outline" 
                                className={`text-[9px] px-1.5 ${
                                  insight.impacto === 'alto' ? 'border-red-300 text-red-600' :
                                  insight.impacto === 'medio' ? 'border-amber-300 text-amber-600' :
                                  'border-slate-300 text-slate-600'
                                }`}
                              >
                                {insight.impacto}
                              </Badge>
                            </div>
                            
                            <p className="text-xs text-slate-600 mb-2 leading-relaxed">
                              {insight.descricao}
                            </p>

                            {insight.entidadesRelacionadas?.length > 0 && (
                              <div className="flex flex-wrap gap-1 mb-2">
                                {insight.entidadesRelacionadas.slice(0, 4).map((entity, i) => (
                                  <Badge 
                                    key={i} 
                                    variant="secondary" 
                                    className="text-[9px] px-1.5 bg-white/80"
                                  >
                                    {entity}
                                  </Badge>
                                ))}
                              </div>
                            )}

                            {insight.metricaChave && (
                              <div className="flex items-center gap-1 text-[10px] text-slate-500 mb-2">
                                <BarChart3 className="w-3 h-3" />
                                <span>{insight.metricaChave}</span>
                              </div>
                            )}

                            {insight.acaoSugerida && (
                              <div className="flex items-center gap-2 pt-2 border-t border-slate-200/50">
                                <Target className="w-3 h-3 text-slate-500" />
                                <span className="text-[10px] text-slate-600 flex-1">
                                  {insight.acaoSugerida}
                                </span>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 px-2 text-[10px]"
                                  onClick={() => onInsightAction?.(insight)}
                                >
                                  Agir
                                  <ChevronRight className="w-3 h-3 ml-0.5" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </AnimatePresence>
            </ScrollArea>
          </>
        ) : (
          <div className="text-center py-10">
            <Brain className="w-12 h-12 mx-auto mb-3" style={{ color: '#BFDBFE' }} />
            <h3 className="font-medium text-slate-700 mb-1">Análise Inteligente</h3>
            <p className="text-xs text-slate-500 mb-4">
              Clique para identificar tendências, áreas de treinamento e correlações
            </p>
            <Button 
              onClick={generateInsights} 
              style={{ background: '#2563EB' }} className=""
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Gerar Insights
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}