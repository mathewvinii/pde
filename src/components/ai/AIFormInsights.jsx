import React, { useState } from 'react';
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
  FileText,
  Clock
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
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
  pattern: { icon: BarChart3, color: 'bg-indigo-500', bgColor: 'bg-indigo-50', textColor: 'text-indigo-700' }
};

export default function AIFormInsights({ 
  evaluations = [],
  forms = [],
  onInsightAction 
}) {
  const [insights, setInsights] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const { toast } = useToast();

  const generateInsights = async () => {
    if (evaluations.length < 5) {
      toast({ title: 'Dados insuficientes', description: 'Precisa de pelo menos 5 avaliações de formulários.', variant: 'warning' });
      return;
    }

    setIsLoading(true);
    setInsights([]);

    try {
      const last30Days = subDays(new Date(), 30);
      const last60Days = subDays(new Date(), 60);

      // Análise por formulário
      const formStats = {};
      evaluations.forEach(e => {
        const formTitle = e.formTitle || 'Sem título';
        if (!formStats[formTitle]) {
          formStats[formTitle] = { 
            scores: [], 
            recent: [], 
            previous: [],
            evaluators: new Set(),
            sellers: new Set(),
            questionPatterns: {}
          };
        }
        formStats[formTitle].scores.push(e.score || 0);
        formStats[formTitle].evaluators.add(e.evaluatorName);
        formStats[formTitle].sellers.add(e.salespersonName);
        
        const evalDate = parseISO(e.evaluationDate);
        if (evalDate >= last30Days) {
          formStats[formTitle].recent.push(e.score || 0);
        } else if (evalDate >= last60Days) {
          formStats[formTitle].previous.push(e.score || 0);
        }

        // Análise de respostas
        if (e.custom_form_responses) {
          e.custom_form_responses.forEach(resp => {
            if (!formStats[formTitle].questionPatterns[resp.questionId]) {
              formStats[formTitle].questionPatterns[resp.questionId] = {
                question: resp.question_text,
                answers: {}
              };
            }
            const answer = resp.answer || 'Sem resposta';
            formStats[formTitle].questionPatterns[resp.questionId].answers[answer] = 
              (formStats[formTitle].questionPatterns[resp.questionId].answers[answer] || 0) + 1;
          });
        }
      });

      // Análise por avaliador
      const evaluatorStats = {};
      evaluations.forEach(e => {
        const evaluator = e.evaluatorName || 'N/A';
        if (!evaluatorStats[evaluator]) {
          evaluatorStats[evaluator] = { 
            count: 0, 
            forms: new Set(),
            scores: [],
            recentCount: 0
          };
        }
        evaluatorStats[evaluator].count++;
        evaluatorStats[evaluator].forms.add(e.formTitle);
        evaluatorStats[evaluator].scores.push(e.score || 0);
        
        if (parseISO(e.evaluationDate) >= last30Days) {
          evaluatorStats[evaluator].recentCount++;
        }
      });

      // Análise por vendedor
      const sellerStats = {};
      evaluations.forEach(e => {
        const seller = e.salespersonName || 'N/A';
        if (seller === 'N/A') return;
        
        if (!sellerStats[seller]) {
          sellerStats[seller] = { 
            count: 0, 
            scores: [],
            recentScores: [],
            previousScores: []
          };
        }
        sellerStats[seller].count++;
        sellerStats[seller].scores.push(e.score || 0);
        
        const evalDate = parseISO(e.evaluationDate);
        if (evalDate >= last30Days) {
          sellerStats[seller].recentScores.push(e.score || 0);
        } else if (evalDate >= last60Days) {
          sellerStats[seller].previousScores.push(e.score || 0);
        }
      });

      // Preparar resumo para IA
      const formSummary = Object.entries(formStats)
        .map(([name, data]) => ({
          name,
          avgScore: data.scores.length > 0 ? (data.scores.reduce((a, b) => a + b, 0) / data.scores.length).toFixed(0) : 0,
          recentAvg: data.recent.length > 0 ? (data.recent.reduce((a, b) => a + b, 0) / data.recent.length).toFixed(0) : 0,
          previousAvg: data.previous.length > 0 ? (data.previous.reduce((a, b) => a + b, 0) / data.previous.length).toFixed(0) : 0,
          evalCount: data.scores.length,
          evaluatorCount: data.evaluators.size,
          topQuestions: Object.entries(data.questionPatterns)
            .slice(0, 3)
            .map(([id, q]) => ({
              question: q.question?.substring(0, 50),
              topAnswer: Object.entries(q.answers).sort((a, b) => b[1] - a[1])[0]
            }))
        }))
        .sort((a, b) => b.evalCount - a.evalCount)
        .slice(0, 8);

      const evaluatorSummary = Object.entries(evaluatorStats)
        .map(([name, data]) => ({
          name,
          count: data.count,
          recentCount: data.recentCount,
          formCount: data.forms.size,
          avgScore: data.scores.length > 0 ? (data.scores.reduce((a, b) => a + b, 0) / data.scores.length).toFixed(0) : 0
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      const sellerSummary = Object.entries(sellerStats)
        .filter(([name]) => name !== 'N/A')
        .map(([name, data]) => ({
          name,
          count: data.count,
          avgScore: data.scores.length > 0 ? (data.scores.reduce((a, b) => a + b, 0) / data.scores.length).toFixed(0) : 0,
          recentAvg: data.recentScores.length > 0 ? (data.recentScores.reduce((a, b) => a + b, 0) / data.recentScores.length).toFixed(0) : 0,
          previousAvg: data.previousScores.length > 0 ? (data.previousScores.reduce((a, b) => a + b, 0) / data.previousScores.length).toFixed(0) : 0
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      const prompt = `Você é um analista de Rotas e Assessment. Analise os dados de formulários customizados e forneça insights proativos:

## DESEMPENHO POR FORMULÁRIO:
${formSummary.map(f => 
  `- "${f.name}": média ${f.avgScore}%, recente: ${f.recentAvg}%, anterior: ${f.previousAvg}% (${f.evalCount} respostas, ${f.evaluatorCount} avaliadores)`
).join('\n')}

## PADRÕES DE RESPOSTAS (amostras):
${formSummary.slice(0, 3).map(f => 
  f.topQuestions.map(q => 
    `- Form "${f.name.substring(0, 20)}...": "${q.question}..." → Resposta mais comum: "${q.topAnswer?.[0]}" (${q.topAnswer?.[1]}x)`
  ).join('\n')
).join('\n')}

## DESEMPENHO POR AVALIADOR:
${evaluatorSummary.map(e => 
  `- ${e.name}: ${e.count} respostas (${e.recentCount} recentes), ${e.formCount} formulários, média ${e.avgScore}%`
).join('\n')}

## DESEMPENHO POR VENDEDOR:
${sellerSummary.map(s => 
  `- ${s.name}: ${s.count} avaliações, média ${s.avgScore}%, recente: ${s.recentAvg}%, anterior: ${s.previousAvg}%`
).join('\n')}

## ESTATÍSTICAS GERAIS:
- Total de respostas: ${evaluations.length}
- Formulários ativos: ${Object.keys(formStats).length}
- Média geral: ${(evaluations.reduce((s, e) => s + (e.score || 0), 0) / evaluations.length).toFixed(0)}%

Gere 5-7 insights proativos incluindo:
1. Tendências de desempenho por formulário ou avaliador
2. Padrões de respostas que indicam problemas recorrentes
3. Áreas de foco para treinamento
4. Oportunidades de melhoria nos processos de assessment
5. Alertas sobre declínios ou inconsistências

Seja específico, cite nomes de formulários, avaliadores e vendedores.`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            insights: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  tipo: { type: "string", enum: ["trend_positive", "trend_negative", "warning", "training", "opportunity", "pattern"] },
                  titulo: { type: "string" },
                  descricao: { type: "string" },
                  impacto: { type: "string", enum: ["alto", "medio", "baixo"] },
                  entidadesRelacionadas: { type: "array", items: { type: "string" } },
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
    if (activeTab === 'patterns') return i.tipo === 'pattern' || i.tipo === 'warning';
    return i.tipo === activeTab;
  });

  const insightCounts = {
    trends: insights.filter(i => i.tipo.includes('trend')).length,
    training: insights.filter(i => i.tipo === 'training').length,
    patterns: insights.filter(i => i.tipo === 'pattern' || i.tipo === 'warning').length
  };

  return (
    <Card className="border-0 shadow-lg overflow-hidden">
      <CardHeader className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white py-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Brain className="w-5 h-5" />
            Insights de Formulários (IA)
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
              <Brain className="w-12 h-12 text-indigo-300" />
              <Sparkles className="w-5 h-5 text-indigo-500 absolute -top-1 -right-1 animate-pulse" />
            </div>
            <p className="text-sm text-indigo-600 mt-3 font-medium">Analisando formulários...</p>
            <p className="text-xs text-slate-500 mt-1">Identificando padrões de respostas</p>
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
                <TabsTrigger value="patterns" className="text-[10px]">
                  <BarChart3 className="w-3 h-3 mr-0.5" />
                  Padrões ({insightCounts.patterns})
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
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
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
            <FileText className="w-12 h-12 mx-auto mb-3 text-indigo-200" />
            <h3 className="font-medium text-slate-700 mb-1">Análise de Formulários</h3>
            <p className="text-xs text-slate-500 mb-4">
              Identifique tendências e padrões nas respostas dos formulários
            </p>
            <Button 
              onClick={generateInsights} 
              className="bg-gradient-to-r from-purple-600 to-indigo-600"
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