import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Brain, 
  Loader2, 
  TrendingUp,
  Target,
  Lightbulb,
  AlertTriangle,
  Shield,
  Megaphone,
  BarChart3,
  RefreshCw
} from 'lucide-react';
import { InvokeLLM } from '@/integrations/Core';
import { useToast } from '@/components/ui/use-toast';

export default function AIMarketIntelligence({ 
  concorrentes = [],
  produtos = [],
  precos = [],
  visibilidade = [],
  contratos = []
}) {
  const [analysis, setAnalysis] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('estrategias');
  const { toast } = useToast();

  const analyzeMarket = async () => {
    setIsLoading(true);

    try {
      // Preparar resumo dos dados
      const concorrentesSummary = concorrentes.slice(0, 10).map(c => ({
        nome: c.nome,
        segmento: c.segmento,
        presenca: c.presenca_regional
      }));

      const precosSummary = precos.slice(0, 20).map(p => ({
        produto: p.produto_nome,
        preco: p.preco,
        concorrente: p.concorrente_nome,
        data: p.data_registro
      }));

      const visibilidadeSummary = visibilidade.slice(0, 10).map(v => ({
        concorrente: v.concorrente_nome,
        tipo: v.tipo_acao,
        local: v.pdv_nome
      }));

      const contratosSummary = contratos.slice(0, 10).map(c => ({
        concorrente: c.concorrente_nome,
        tipo: c.tipo_contrato,
        pdv: c.pdv_nome,
        valor: c.valor_estimado
      }));

      const prompt = `Você é um estrategista de Trade Marketing experiente. Analise os seguintes dados de inteligência de mercado e forneça insights estratégicos:

CONCORRENTES IDENTIFICADOS (${concorrentes.length} total):
${concorrentesSummary.map(c => `- ${c.nome}: ${c.segmento || 'N/A'}, presença: ${c.presenca || 'N/A'}`).join('\n')}

MONITORAMENTO DE PREÇOS (${precos.length} registros):
${precosSummary.map(p => `- ${p.produto}: R$${p.preco} (${p.concorrente})`).join('\n')}

AÇÕES DE VISIBILIDADE CONCORRENTES (${visibilidade.length} registros):
${visibilidadeSummary.map(v => `- ${v.concorrente}: ${v.tipo} em ${v.local}`).join('\n')}

CONTRATOS CONCORRENTES (${contratos.length} registros):
${contratosSummary.map(c => `- ${c.concorrente}: ${c.tipo} em ${c.pdv}, valor ~R$${c.valor || 'N/A'}`).join('\n')}

Com base nestes dados, forneça:
1. Análise de tendências de mercado
2. Ameaças competitivas prioritárias
3. Oportunidades identificadas
4. Estratégias de marketing recomendadas
5. Ações táticas para os próximos 30 dias`;

      const response = await InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            tendencias: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  titulo: { type: "string" },
                  descricao: { type: "string" },
                  impacto: { type: "string", enum: ["alto", "medio", "baixo"] }
                }
              }
            },
            ameacas: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  concorrente: { type: "string" },
                  tipo: { type: "string" },
                  nivel: { type: "string", enum: ["critico", "alto", "medio", "baixo"] },
                  acaoRecomendada: { type: "string" }
                }
              }
            },
            oportunidades: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  titulo: { type: "string" },
                  descricao: { type: "string" },
                  potencial: { type: "string", enum: ["alto", "medio", "baixo"] }
                }
              }
            },
            estrategias: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  titulo: { type: "string" },
                  descricao: { type: "string" },
                  prazo: { type: "string" },
                  recursos: { type: "string" }
                }
              }
            },
            acoesTaticas: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  acao: { type: "string" },
                  prioridade: { type: "number" },
                  prazo: { type: "string" }
                }
              }
            },
            resumoExecutivo: { type: "string" }
          },
          required: ["resumoExecutivo", "estrategias"]
        }
      });

      setAnalysis(response);
      toast({ title: 'Análise Concluída', description: 'Insights de mercado gerados com sucesso.' });
    } catch (err) {
      console.error('Erro na análise:', err);
      toast({ title: 'Erro', description: 'Não foi possível gerar análise.', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const getImpactColor = (impact) => {
    switch (impact) {
      case 'alto': case 'critico': return 'bg-red-100 text-red-700';
      case 'medio': return 'bg-amber-100 text-amber-700';
      default: return 'bg-green-100 text-green-700';
    }
  };

  return (
    <Card className="bg-gradient-to-br from-slate-50 to-blue-50 border-slate-200">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Brain className="w-6 h-6 text-blue-600" />
            Assistente de Inteligência de Mercado
          </CardTitle>
          <Button
            onClick={analyzeMarket}
            disabled={isLoading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Analisar Mercado
          </Button>
        </div>
        <p className="text-sm text-slate-600">
          Análise preditiva baseada em {concorrentes.length} concorrentes, {precos.length} registros de preço e {contratos.length} contratos
        </p>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Loader2 className="w-12 h-12 animate-spin text-blue-500 mx-auto mb-3" />
              <p className="text-slate-600">Analisando dados de mercado...</p>
              <p className="text-xs text-slate-400 mt-1">Isso pode levar alguns segundos</p>
            </div>
          </div>
        ) : analysis ? (
          <div className="space-y-4">
            {/* Resumo Executivo */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                <Lightbulb className="w-4 h-4" />
                Resumo Executivo
              </h4>
              <p className="text-sm text-blue-800">{analysis.resumoExecutivo}</p>
            </div>

            {/* Tabs com diferentes análises */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-4 bg-slate-100">
                <TabsTrigger value="estrategias" className="text-xs">
                  <Megaphone className="w-3 h-3 mr-1" /> Estratégias
                </TabsTrigger>
                <TabsTrigger value="ameacas" className="text-xs">
                  <Shield className="w-3 h-3 mr-1" /> Ameaças
                </TabsTrigger>
                <TabsTrigger value="oportunidades" className="text-xs">
                  <Target className="w-3 h-3 mr-1" /> Oportunidades
                </TabsTrigger>
                <TabsTrigger value="tendencias" className="text-xs">
                  <TrendingUp className="w-3 h-3 mr-1" /> Tendências
                </TabsTrigger>
              </TabsList>

              <ScrollArea className="h-[300px] mt-4">
                <TabsContent value="estrategias" className="m-0">
                  <div className="space-y-3">
                    {analysis.estrategias?.map((est, i) => (
                      <div key={i} className="bg-white border rounded-lg p-3">
                        <h5 className="font-medium text-slate-800">{est.titulo}</h5>
                        <p className="text-sm text-slate-600 mt-1">{est.descricao}</p>
                        <div className="flex gap-2 mt-2">
                          {est.prazo && <Badge variant="outline" className="text-xs">{est.prazo}</Badge>}
                          {est.recursos && <Badge variant="outline" className="text-xs">{est.recursos}</Badge>}
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="ameacas" className="m-0">
                  <div className="space-y-3">
                    {analysis.ameacas?.map((ameaca, i) => (
                      <div key={i} className="bg-white border border-red-100 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-1">
                          <h5 className="font-medium text-slate-800">{ameaca.concorrente}</h5>
                          <Badge className={getImpactColor(ameaca.nivel)}>{ameaca.nivel}</Badge>
                        </div>
                        <p className="text-sm text-slate-600">{ameaca.tipo}</p>
                        {ameaca.acaoRecomendada && (
                          <p className="text-xs text-blue-600 mt-2 bg-blue-50 p-2 rounded">
                            💡 {ameaca.acaoRecomendada}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="oportunidades" className="m-0">
                  <div className="space-y-3">
                    {analysis.oportunidades?.map((op, i) => (
                      <div key={i} className="bg-white border border-green-100 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-1">
                          <h5 className="font-medium text-slate-800">{op.titulo}</h5>
                          <Badge className={getImpactColor(op.potencial === 'alto' ? 'baixo' : op.potencial)}>
                            {op.potencial}
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-600">{op.descricao}</p>
                      </div>
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="tendencias" className="m-0">
                  <div className="space-y-3">
                    {analysis.tendencias?.map((tend, i) => (
                      <div key={i} className="bg-white border rounded-lg p-3">
                        <div className="flex items-center justify-between mb-1">
                          <h5 className="font-medium text-slate-800 flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-blue-500" />
                            {tend.titulo}
                          </h5>
                          <Badge className={getImpactColor(tend.impacto)}>{tend.impacto}</Badge>
                        </div>
                        <p className="text-sm text-slate-600">{tend.descricao}</p>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              </ScrollArea>
            </Tabs>

            {/* Ações Táticas */}
            {analysis.acoesTaticas && analysis.acoesTaticas.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <h4 className="font-semibold text-amber-900 mb-3 flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Ações Táticas Prioritárias (próximos 30 dias)
                </h4>
                <ol className="space-y-2">
                  {analysis.acoesTaticas.slice(0, 5).map((acao, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <span className="w-5 h-5 rounded-full bg-amber-200 text-amber-800 flex items-center justify-center flex-shrink-0 text-xs font-bold">
                        {i + 1}
                      </span>
                      <span className="text-amber-800">{acao.acao}</span>
                      {acao.prazo && <Badge variant="outline" className="text-xs ml-auto">{acao.prazo}</Badge>}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-12 text-slate-500">
            <BarChart3 className="w-16 h-16 mx-auto mb-3 text-slate-300" />
            <p>Clique em "Analisar Mercado" para gerar insights estratégicos</p>
            <p className="text-xs text-slate-400 mt-1">
              A IA analisará todos os dados de concorrentes, preços e contratos
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}