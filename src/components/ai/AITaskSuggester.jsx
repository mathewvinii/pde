import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Brain, 
  Loader2, 
  Plus,
  AlertTriangle,
  Target,
  Clock,
  Shield,
  GraduationCap,
  Building,
  Package
} from 'lucide-react';
import { InvokeLLM } from '@/integrations/Core';
import { useToast } from '@/components/ui/use-toast';
import { Tarefa } from '@/entities/Tarefa';

const PRIORIDADE_COLORS = {
  urgente: 'bg-red-100 text-red-700',
  alta: 'bg-orange-100 text-orange-700',
  media: 'bg-yellow-100 text-yellow-700',
  baixa: 'bg-slate-100 text-slate-600'
};

const TIPO_ICONS = {
  pillar: GraduationCap,
  concorrente: Shield,
  follow_up: Target,
  correcao: AlertTriangle,
  oportunidade: Package
};

export default function AITaskSuggester({ 
  evaluations = [], 
  currentUser = null,
  usuarios = [],
  contratos = [],
  onTaskCreated 
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [creatingIndex, setCreatingIndex] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const { toast } = useToast();

  const analyzePatternsAndSuggest = async () => {
    if (evaluations.length < 5) {
      toast({ title: 'Atenção', description: 'Precisa de pelo menos 5 avaliações para análise.', variant: 'warning' });
      return;
    }

    setIsLoading(true);
    setSuggestions([]);

    try {
      // 1. ANÁLISE DE PILARES FRACOS
      const pillarWeaknesses = {};
      evaluations.forEach(ev => {
        if (ev.criteria_results && Array.isArray(ev.criteria_results)) {
          ev.criteria_results.forEach(cr => {
            if (!cr.is_completed && cr.pillar) {
              if (!pillarWeaknesses[cr.pillar]) {
                pillarWeaknesses[cr.pillar] = { count: 0, clients: new Set(), weight: 0 };
              }
              pillarWeaknesses[cr.pillar].count++;
              pillarWeaknesses[cr.pillar].weight += cr.weight || 0;
              if (ev.clientName) pillarWeaknesses[cr.pillar].clients.add(ev.clientName);
            }
          });
        }
      });

      const topWeakPillars = Object.entries(pillarWeaknesses)
        .map(([pillar, data]) => ({
          pillar,
          failCount: data.count,
          affectedClients: Array.from(data.clients).slice(0, 3),
          totalWeight: data.weight
        }))
        .sort((a, b) => b.failCount - a.failCount)
        .slice(0, 3);

      // 2. ANÁLISE DE CLIENTES PROBLEMÁTICOS
      const clientStats = {};
      evaluations.forEach(ev => {
        const clientKey = ev.clientName || 'Desconhecido';
        if (!clientStats[clientKey]) {
          clientStats[clientKey] = { 
            scores: [], 
            lastEval: ev.evaluationDate,
            salesperson: ev.salespersonName,
            resale: ev.resaleName,
            clientId: ev.clientId,
            weakPillars: {}
          };
        }
        clientStats[clientKey].scores.push(ev.score || 0);
        
        // Mapear pilares fracos por cliente
        if (ev.criteria_results) {
          ev.criteria_results.forEach(cr => {
            if (!cr.is_completed && cr.pillar) {
              clientStats[clientKey].weakPillars[cr.pillar] = 
                (clientStats[clientKey].weakPillars[cr.pillar] || 0) + 1;
            }
          });
        }
      });

      const problematicClients = Object.entries(clientStats)
        .filter(([_, data]) => {
          const avg = data.scores.reduce((a, b) => a + b, 0) / data.scores.length;
          return avg < 70;
        })
        .slice(0, 5)
        .map(([name, data]) => ({
          name,
          avgScore: (data.scores.reduce((a, b) => a + b, 0) / data.scores.length).toFixed(0),
          salesperson: data.salesperson,
          resale: data.resale,
          clientId: data.clientId,
          mainWeakPillar: Object.entries(data.weakPillars).sort((a, b) => b[1] - a[1])[0]?.[0] || null
        }));

      // 3. ANÁLISE DE CONTRATOS CONCORRENTES
      const recentContracts = (contratos || [])
        .filter(c => {
          const contractDate = new Date(c.created_date);
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          return contractDate >= thirtyDaysAgo;
        })
        .slice(0, 5)
        .map(c => ({
          concorrente: c.concorrente_nome || c.concorrenteNome,
          pdv: c.pdv_nome || c.pdvNome,
          pdvId: c.pdv_id || c.pdvId,
          tipo: c.tipo_contrato || c.tipoContrato,
          valor: c.valor_estimado || c.valorEstimado
        }));

      const prompt = `Você é um analista de Trade Marketing. Analise os dados e sugira tarefas proativas:

## 1. PILARES COM FALHAS RECORRENTES (necessidade de treinamento/ação):
${topWeakPillars.length > 0 ? topWeakPillars.map(p => 
  `- Pilar "${p.pillar}": ${p.failCount} falhas, afetando clientes: ${p.affectedClients.join(', ')}`
).join('\n') : 'Nenhum pilar com falhas recorrentes identificado.'}

## 2. CLIENTES COM BAIXO DESEMPENHO:
${problematicClients.map(c => 
  `- ${c.name}: média ${c.avgScore}%, vendedor: ${c.salesperson || 'N/A'}${c.mainWeakPillar ? `, pilar fraco: ${c.mainWeakPillar}` : ''}`
).join('\n')}

## 3. CONTRATOS CONCORRENTES RECENTES (ameaças):
${recentContracts.length > 0 ? recentContracts.map(c => 
  `- ${c.concorrente} fechou contrato "${c.tipo}" em ${c.pdv}${c.valor ? ` (R$${c.valor})` : ''}`
).join('\n') : 'Nenhum contrato concorrente recente identificado.'}

## ESTATÍSTICAS GERAIS:
- Total de avaliações: ${evaluations.length}
- Média geral: ${(evaluations.reduce((s, e) => s + (e.score || 0), 0) / evaluations.length).toFixed(0)}%

Sugira 5-8 tarefas específicas e acionáveis, incluindo:
1. Tarefas de treinamento para pilares fracos recorrentes
2. Tarefas de follow-up para clientes problemáticos
3. Tarefas de reação competitiva para contratos concorrentes
Vincule cada tarefa a um cliente ou produto específico quando possível.`;

      const response = await InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            tarefas: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  titulo: { type: "string" },
                  descricao: { type: "string" },
                  tipo: { type: "string", enum: ["follow_up", "correcao", "oportunidade", "pillar", "concorrente"] },
                  prioridade: { type: "string", enum: ["urgente", "alta", "media", "baixa"] },
                  clienteRelacionado: { type: "string" },
                  pilarRelacionado: { type: "string" },
                  concorrenteRelacionado: { type: "string" },
                  produtoRelacionado: { type: "string" },
                  vendedorSugerido: { type: "string" },
                  prazoSugeridoDias: { type: "number" },
                  acaoRecomendada: { type: "string" }
                }
              }
            },
            analiseGeral: { type: "string" }
          },
          required: ["tarefas"]
        }
      });

      // Enriquecer sugestões com dados reais
      const enrichedSuggestions = (response.tarefas || []).map(tarefa => {
        const matchedClient = problematicClients.find(c => 
          c.name.toLowerCase().includes(tarefa.clienteRelacionado?.toLowerCase() || '') ||
          tarefa.clienteRelacionado?.toLowerCase().includes(c.name.toLowerCase())
        );

        const matchedContract = recentContracts.find(c =>
          c.pdv?.toLowerCase().includes(tarefa.clienteRelacionado?.toLowerCase() || '') ||
          c.concorrente?.toLowerCase().includes(tarefa.concorrenteRelacionado?.toLowerCase() || '')
        );
        
        return {
          ...tarefa,
          clienteId: matchedClient?.clientId || matchedContract?.pdvId,
          clienteNome: matchedClient?.name || matchedContract?.pdv || tarefa.clienteRelacionado,
          revendaNome: matchedClient?.resale,
          salespersonName: matchedClient?.salesperson || tarefa.vendedorSugerido,
          categoria: tarefa.tipo === 'pillar' ? 'Treinamento' : 
                     tarefa.tipo === 'concorrente' ? 'Competitivo' : 'Follow-up'
        };
      });

      setSuggestions(enrichedSuggestions);
      
      if (response.analiseGeral) {
        toast({ title: 'Análise Concluída', description: response.analiseGeral.substring(0, 100) + '...' });
      }
    } catch (err) {
      console.error('Erro ao analisar padrões:', err);
      toast({ title: 'Erro', description: 'Não foi possível gerar sugestões.', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const createTask = async (suggestion, index) => {
    setCreatingIndex(index);
    
    try {
      const prazoDate = new Date();
      prazoDate.setDate(prazoDate.getDate() + (suggestion.prazoSugeridoDias || 7));

      // Construir descrição enriquecida
      let descricaoCompleta = suggestion.descricao;
      if (suggestion.pilarRelacionado) {
        descricaoCompleta += `\n\n📊 Pilar relacionado: ${suggestion.pilarRelacionado}`;
      }
      if (suggestion.concorrenteRelacionado) {
        descricaoCompleta += `\n\n⚔️ Concorrente: ${suggestion.concorrenteRelacionado}`;
      }
      if (suggestion.produtoRelacionado) {
        descricaoCompleta += `\n\n📦 Produto: ${suggestion.produtoRelacionado}`;
      }
      if (suggestion.acaoRecomendada) {
        descricaoCompleta += `\n\n✅ Ação: ${suggestion.acaoRecomendada}`;
      }

      const tarefaData = {
        titulo: suggestion.titulo,
        descricao: descricaoCompleta,
        tipo: ['pillar', 'concorrente'].includes(suggestion.tipo) ? 'follow_up' : (suggestion.tipo || 'follow_up'),
        prioridade: suggestion.prioridade || 'media',
        status: 'pendente',
        dataVencimento: prazoDate.toISOString().split('T')[0],
        responsavelId: currentUser?.id,
        responsavelNome: currentUser?.full_name,
        responsavelEmail: currentUser?.email,
        criadorId: currentUser?.id,
        criadorNome: currentUser?.full_name,
        clienteNome: suggestion.clienteNome || suggestion.clienteRelacionado,
        clienteId: suggestion.clienteId,
        revendaNome: suggestion.revendaNome,
        observacoes: `Tarefa sugerida por IA. Categoria: ${suggestion.categoria || 'Geral'}. ${suggestion.pilarRelacionado ? `Pilar: ${suggestion.pilarRelacionado}.` : ''} ${suggestion.concorrenteRelacionado ? `Concorrente: ${suggestion.concorrenteRelacionado}.` : ''}`
      };

      await Tarefa.create(tarefaData);
      
      toast({ title: 'Tarefa Criada!', description: `"${suggestion.titulo}" foi criada com sucesso.` });
      
      // Remover da lista de sugestões
      setSuggestions(prev => prev.filter((_, i) => i !== index));
      onTaskCreated?.();
    } catch (err) {
      console.error('Erro ao criar tarefa:', err);
      toast({ title: 'Erro', description: 'Não foi possível criar a tarefa.', variant: 'destructive' });
    } finally {
      setCreatingIndex(null);
    }
  };

  // Filtrar sugestões por categoria
  const filteredSuggestions = suggestions.filter(s => {
    if (activeTab === 'all') return true;
    if (activeTab === 'pillar') return s.tipo === 'pillar';
    if (activeTab === 'concorrente') return s.tipo === 'concorrente';
    return s.tipo === 'follow_up' || s.tipo === 'correcao' || s.tipo === 'oportunidade';
  });

  return (
    <Card className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-purple-900 flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-600" />
            Sugestões de Tarefas (IA)
          </CardTitle>
          <Button
            size="sm"
            onClick={analyzePatternsAndSuggest}
            disabled={isLoading}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin mr-1" />
            ) : (
              <Brain className="w-4 h-4 mr-1" />
            )}
            Analisar
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <Loader2 className="w-8 h-8 animate-spin text-purple-500 mx-auto mb-2" />
              <p className="text-sm text-purple-600">Analisando pilares, clientes e concorrentes...</p>
            </div>
          </div>
        ) : suggestions.length > 0 ? (
          <>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-3">
              <TabsList className="grid w-full grid-cols-4 h-8">
                <TabsTrigger value="all" className="text-[10px] px-1">Todas ({suggestions.length})</TabsTrigger>
                <TabsTrigger value="pillar" className="text-[10px] px-1">
                  <GraduationCap className="w-3 h-3 mr-0.5" />
                  Pilar
                </TabsTrigger>
                <TabsTrigger value="concorrente" className="text-[10px] px-1">
                  <Shield className="w-3 h-3 mr-0.5" />
                  Concor.
                </TabsTrigger>
                <TabsTrigger value="followup" className="text-[10px] px-1">
                  <Target className="w-3 h-3 mr-0.5" />
                  Follow
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <ScrollArea className="h-[250px] pr-2">
              <div className="space-y-2">
                {filteredSuggestions.map((suggestion, index) => {
                  const TipoIcon = TIPO_ICONS[suggestion.tipo] || Target;
                  const originalIndex = suggestions.findIndex(s => s === suggestion);
                  
                  return (
                    <div 
                      key={index}
                      className="bg-white border border-purple-100 rounded-lg p-2.5 shadow-sm"
                    >
                      <div className="flex items-start gap-2 mb-1.5">
                        <div className={`p-1 rounded ${
                          suggestion.tipo === 'pillar' ? 'bg-blue-100' :
                          suggestion.tipo === 'concorrente' ? 'bg-red-100' : 'bg-purple-100'
                        }`}>
                          <TipoIcon className={`w-3.5 h-3.5 ${
                            suggestion.tipo === 'pillar' ? 'text-blue-600' :
                            suggestion.tipo === 'concorrente' ? 'text-red-600' : 'text-purple-600'
                          }`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-slate-800 text-xs leading-tight truncate">
                            {suggestion.titulo}
                          </h4>
                          <p className="text-[10px] text-slate-500 line-clamp-1">
                            {suggestion.descricao}
                          </p>
                        </div>
                        <Badge className={`${PRIORIDADE_COLORS[suggestion.prioridade] || PRIORIDADE_COLORS.media} text-[9px] px-1.5`}>
                          {suggestion.prioridade}
                        </Badge>
                      </div>

                      {/* Tags de contexto */}
                      <div className="flex flex-wrap gap-1 mb-2">
                        {suggestion.clienteNome && (
                          <Badge variant="outline" className="text-[9px] px-1 py-0 bg-slate-50">
                            <Building className="w-2.5 h-2.5 mr-0.5" />
                            {suggestion.clienteNome.substring(0, 15)}...
                          </Badge>
                        )}
                        {suggestion.pilarRelacionado && (
                          <Badge variant="outline" className="text-[9px] px-1 py-0 bg-blue-50 text-blue-700 border-blue-200">
                            📊 {suggestion.pilarRelacionado}
                          </Badge>
                        )}
                        {suggestion.concorrenteRelacionado && (
                          <Badge variant="outline" className="text-[9px] px-1 py-0 bg-red-50 text-red-700 border-red-200">
                            ⚔️ {suggestion.concorrenteRelacionado}
                          </Badge>
                        )}
                        {suggestion.produtoRelacionado && (
                          <Badge variant="outline" className="text-[9px] px-1 py-0 bg-green-50 text-green-700 border-green-200">
                            📦 {suggestion.produtoRelacionado}
                          </Badge>
                        )}
                        {suggestion.prazoSugeridoDias && (
                          <Badge variant="outline" className="text-[9px] px-1 py-0">
                            <Clock className="w-2.5 h-2.5 mr-0.5" />
                            {suggestion.prazoSugeridoDias}d
                          </Badge>
                        )}
                      </div>

                      <Button
                        size="sm"
                        onClick={() => createTask(suggestion, originalIndex)}
                        disabled={creatingIndex === originalIndex}
                        className="w-full h-7 bg-purple-100 text-purple-700 hover:bg-purple-200 text-xs"
                      >
                        {creatingIndex === originalIndex ? (
                          <Loader2 className="w-3 h-3 animate-spin mr-1" />
                        ) : (
                          <Plus className="w-3 h-3 mr-1" />
                        )}
                        Criar Tarefa
                      </Button>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </>
        ) : (
          <div className="text-center py-6 text-slate-500">
            <Target className="w-8 h-8 mx-auto mb-2 text-purple-300" />
            <p className="text-xs">Clique em "Analisar" para gerar sugestões</p>
            <p className="text-[10px] text-slate-400 mt-1">
              Análise de pilares fracos, clientes e concorrentes
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}