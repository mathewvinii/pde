import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Bot, CheckCircle2, XCircle, AlertTriangle, Loader2, ChevronDown, ChevronUp, Sparkles, ShieldCheck, Package, BarChart3, Eye, DollarSign } from 'lucide-react';
import { base44 } from '@/api/base44Client';

const PILLAR_CONFIG = {
  'PRESENÇA':       { icon: Package,   color: 'text-blue-600',   bg: 'bg-blue-50',   border: 'border-blue-200',   key: 'pillarPresenca' },
  'POSICIONAMENTO': { icon: BarChart3,  color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200', key: 'pillarPosicionamento' },
  'VISIBILIDADE':   { icon: Eye,        color: 'text-amber-600',  bg: 'bg-amber-50',  border: 'border-amber-200',  key: 'pillarVisibilidade' },
  'PREÇO':          { icon: DollarSign, color: 'text-green-600',  bg: 'bg-green-50',  border: 'border-green-200',  key: 'pillarPreco' },
};

function PillarSummaryBadge({ pillar, results }) {
  if (!results || results.length === 0) return null;
  const approved = results.filter(r => r.aprovado).length;
  const total = results.length;
  const allOk = approved === total;
  const cfg = PILLAR_CONFIG[pillar?.toUpperCase()] || {};
  const Icon = cfg.icon || ShieldCheck;
  return (
    <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border ${cfg.bg} ${cfg.border}`}>
      <Icon className={`w-3.5 h-3.5 ${cfg.color}`} />
      <span className={`text-xs font-semibold ${cfg.color}`}>{pillar}</span>
      <span className={`text-xs font-bold ml-1 ${allOk ? 'text-green-700' : 'text-red-600'}`}>{approved}/{total}</span>
    </div>
  );
}

export default function AIPhotoAudit({ evaluation, onAuditComplete }) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [auditResults, setAuditResults] = useState(null);
  const [pillarResults, setPillarResults] = useState({});
  const [overallVerdict, setOverallVerdict] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [agentConfig, setAgentConfig] = useState(null);
  const [progress, setProgress] = useState(0);

  const criteriaWithPhotos = (evaluation?.criteria_results || []).filter(c => c.image_url && c.is_completed);
  const criteriaByPillar = criteriaWithPhotos.reduce((acc, c) => {
    const p = c.pillar?.toUpperCase() || 'OUTROS';
    if (!acc[p]) acc[p] = [];
    acc[p].push(c);
    return acc;
  }, {});

  useEffect(() => {
    base44.entities.AgentConfig.list().then(configs => {
      if (configs?.length > 0) setAgentConfig(configs[0]);
    }).catch(() => {});
  }, []);

  const buildAuditPrompt = (criteria, pillar) => {
    const cfg = PILLAR_CONFIG[pillar?.toUpperCase()];
    const pillarKnowledge = cfg && agentConfig ? agentConfig[cfg.key] : '';
    const auditInstructions = agentConfig?.auditInstructions || '';

    // Pegar imagens de referência do pilar
    const refImages = (agentConfig?.auditReferenceImages || []).filter(
      img => img.pillar?.toUpperCase() === pillar?.toUpperCase()
    );
    const positiveRefs = refImages.filter(r => r.isPositiveExample).map(r => r.label).join('; ');
    const negativeRefs = refImages.filter(r => !r.isPositiveExample).map(r => r.label).join('; ');

    return `Você é um auditor especialista em trade marketing — Fotografia de Sucesso (FDS) da Heineken.

**PILAR AVALIADO:** ${pillar}
**CRITÉRIO:** "${criteria.criteria_title}"
${pillarKnowledge ? `\n**REGRAS DO PILAR ${pillar}:**\n${pillarKnowledge}` : ''}
${auditInstructions ? `\n**INSTRUÇÕES DE AUDITORIA:**\n${auditInstructions}` : ''}
${positiveRefs ? `\n**EXEMPLOS CORRETOS (padrão esperado):** ${positiveRefs}` : ''}
${negativeRefs ? `\n**EXEMPLOS INCORRETOS (não conformidade):** ${negativeRefs}` : ''}

Analise a foto e verifique:
1. A imagem é relevante e corresponde ao critério "${criteria.criteria_title}"?
2. A execução está em conformidade com o padrão FDS para o pilar ${pillar}?
3. A foto possui qualidade mínima para auditoria?

Responda APENAS em JSON:
{
  "aprovado": true/false,
  "confianca": "Alta" | "Média" | "Baixa",
  "justificativa": "Máximo 80 palavras, objetivo e técnico"
}`;
  };

  const buildOverallVerdictPrompt = (results, evaluation) => {
    const summary = results.map(r =>
      `- [${r.pillar}] "${r.criteria_title}": ${r.aprovado ? 'APROVADO' : 'REPROVADO'} (${r.confianca}) — ${r.justificativa}`
    ).join('\n');

    const auditInstructions = agentConfig?.auditInstructions || '';
    const knowledgeBase = agentConfig?.knowledgeBase || '';

    return `Você é um gestor de auditoria de trade marketing — Fotografia de Sucesso (FDS) da Heineken.

Analise o resultado da auditoria de fotos desta avaliação e emita um parecer final.

**Cliente:** ${evaluation.clientName}
**Canal:** ${evaluation.channel}
**Score registrado:** ${evaluation.score}%
**Avaliador:** ${evaluation.evaluatorName}

**RESULTADOS POR CRITÉRIO:**
${summary}

${knowledgeBase ? `**BASE DE CONHECIMENTO FDS:**\n${knowledgeBase.substring(0, 1000)}` : ''}
${auditInstructions ? `\n**INSTRUÇÕES DE AUDITORIA:**\n${auditInstructions}` : ''}

Com base nos resultados acima, emita um parecer final:

Responda APENAS em JSON:
{
  "recomendacao": "Aprovar" | "Reprovar" | "Revisar",
  "resumo": "Resumo técnico da auditoria em 60-100 palavras",
  "pontosDeAtencao": ["lista", "de", "pontos", "críticos"],
  "confiancaGeral": "Alta" | "Média" | "Baixa"
}`;
  };

  const runAuditAnalysis = async () => {
    if (criteriaWithPhotos.length === 0) return;
    setIsAnalyzing(true);
    setIsExpanded(true);
    setProgress(0);
    setAuditResults(null);
    setOverallVerdict(null);

    try {
      const total = criteriaWithPhotos.length;
      let done = 0;
      const allResults = [];
      const byPillar = {};

      // Analisar cada critério com foto
      for (const criteria of criteriaWithPhotos) {
        const pillar = criteria.pillar?.toUpperCase() || 'OUTROS';
        const prompt = buildAuditPrompt(criteria, pillar);

        // Incluir imagens de referência do pilar na chamada
        const refImgUrls = (agentConfig?.auditReferenceImages || [])
          .filter(img => img.pillar?.toUpperCase() === pillar && img.url)
          .slice(0, 2) // máximo 2 refs por chamada para não sobrecarregar
          .map(img => img.url);

        const fileUrls = [criteria.image_url, ...refImgUrls].filter(Boolean);

        const result = await base44.integrations.Core.InvokeLLM({
          prompt,
          file_urls: fileUrls,
          response_json_schema: {
            type: 'object',
            properties: {
              aprovado: { type: 'boolean' },
              confianca: { type: 'string' },
              justificativa: { type: 'string' }
            }
          }
        });

        const item = { criteria_id: criteria.criteria_id, criteria_title: criteria.criteria_title, pillar, image_url: criteria.image_url, ...result };
        allResults.push(item);
        if (!byPillar[pillar]) byPillar[pillar] = [];
        byPillar[pillar].push(item);

        done++;
        setProgress(Math.round((done / (total + 1)) * 90));
      }

      setAuditResults(allResults);
      setPillarResults(byPillar);

      // Gerar parecer final
      const verdictResult = await base44.integrations.Core.InvokeLLM({
        prompt: buildOverallVerdictPrompt(allResults, evaluation),
        response_json_schema: {
          type: 'object',
          properties: {
            recomendacao: { type: 'string' },
            resumo: { type: 'string' },
            pontosDeAtencao: { type: 'array', items: { type: 'string' } },
            confiancaGeral: { type: 'string' }
          }
        }
      });
      setOverallVerdict(verdictResult);
      setProgress(100);

      if (onAuditComplete) onAuditComplete({ results: allResults, verdict: verdictResult });
    } catch (error) {
      console.error('Erro na análise IA:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const approvedCount = auditResults?.filter(r => r.aprovado).length ?? 0;
  const totalCount = auditResults?.length ?? 0;

  const verdictColor = {
    'Aprovar': 'bg-green-100 text-green-800 border-green-300',
    'Reprovar': 'bg-red-100 text-red-800 border-red-300',
    'Revisar': 'bg-amber-100 text-amber-800 border-amber-300',
  };
  const verdictIcon = {
    'Aprovar': <CheckCircle2 className="w-4 h-4 text-green-600" />,
    'Reprovar': <XCircle className="w-4 h-4 text-red-600" />,
    'Revisar': <AlertTriangle className="w-4 h-4 text-amber-600" />,
  };

  return (
    <div className="border border-purple-200 rounded-xl bg-gradient-to-br from-purple-50 to-indigo-50 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-purple-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center shadow-sm">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-purple-900">Auditoria por IA</p>
            <p className="text-xs text-purple-500">
              {criteriaWithPhotos.length} foto(s) · {Object.keys(criteriaByPillar).length} pilar(es)
              {agentConfig ? ' · Config. personalizada ativa' : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Sumário por pilar */}
          {auditResults && (
            <div className="hidden md:flex items-center gap-1 flex-wrap">
              {Object.entries(pillarResults).map(([pillar, results]) => (
                <PillarSummaryBadge key={pillar} pillar={pillar} results={results} />
              ))}
            </div>
          )}
          {/* Badge geral */}
          {auditResults && (
            <Badge className={approvedCount === totalCount ? 'bg-green-100 text-green-800 border-green-200' : approvedCount > 0 ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-red-100 text-red-800 border-red-200'}>
              {approvedCount}/{totalCount} ok
            </Badge>
          )}
          {/* Recomendação IA */}
          {overallVerdict?.recomendacao && (
            <Badge className={`border ${verdictColor[overallVerdict.recomendacao] || 'bg-slate-100 text-slate-700'} flex items-center gap-1`}>
              {verdictIcon[overallVerdict.recomendacao]}
              {overallVerdict.recomendacao}
            </Badge>
          )}
          {auditResults && (
            <button onClick={() => setIsExpanded(!isExpanded)} className="text-purple-600 hover:text-purple-800 p-1">
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
          {!auditResults && criteriaWithPhotos.length > 0 && (
            <Button size="sm" onClick={runAuditAnalysis} disabled={isAnalyzing} className="bg-purple-600 hover:bg-purple-700 text-white text-xs gap-1.5">
              {isAnalyzing ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Analisando...</> : <><Sparkles className="w-3.5 h-3.5" /> Analisar com IA</>}
            </Button>
          )}
        </div>
      </div>

      {/* Progress */}
      {isAnalyzing && (
        <div className="px-4 py-3 space-y-2">
          <Progress value={progress} className="h-1.5" />
          <p className="text-xs text-purple-600 text-center animate-pulse">
            Auditando {criteriaWithPhotos.length} foto(s) com base no conhecimento da FDS...
          </p>
        </div>
      )}

      {/* Sem fotos */}
      {criteriaWithPhotos.length === 0 && (
        <div className="px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            Nenhum critério com foto disponível para análise.
          </div>
        </div>
      )}

      {/* Resultados expandidos */}
      {auditResults && isExpanded && (
        <div className="px-4 pb-4 space-y-4 mt-1">

          {/* Parecer Final da IA */}
          {overallVerdict && (
            <div className={`rounded-xl border p-4 ${verdictColor[overallVerdict.recomendacao] || 'bg-slate-50 border-slate-200'}`}>
              <div className="flex items-center gap-2 mb-2">
                {verdictIcon[overallVerdict.recomendacao]}
                <h4 className="text-sm font-bold">Parecer Final da IA — Recomendação: {overallVerdict.recomendacao}</h4>
                <Badge variant="outline" className="ml-auto text-xs border-current">{overallVerdict.confiancaGeral}</Badge>
              </div>
              <p className="text-xs leading-relaxed mb-3">{overallVerdict.resumo}</p>
              {overallVerdict.pontosDeAtencao?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold mb-1">Pontos de Atenção:</p>
                  <ul className="space-y-0.5">
                    {overallVerdict.pontosDeAtencao.map((p, i) => (
                      <li key={i} className="text-xs flex items-start gap-1.5">
                        <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Resultados por Pilar */}
          {Object.entries(pillarResults).map(([pillar, results]) => {
            const cfg = PILLAR_CONFIG[pillar] || {};
            const Icon = cfg.icon || ShieldCheck;
            const pillarApproved = results.filter(r => r.aprovado).length;
            return (
              <div key={pillar}>
                <div className={`flex items-center gap-2 px-3 py-2 rounded-t-xl border-b ${cfg.bg || 'bg-slate-50'} ${cfg.border || 'border-slate-200'} border border-b-0`}>
                  <Icon className={`w-4 h-4 ${cfg.color || 'text-slate-600'}`} />
                  <span className={`text-xs font-bold ${cfg.color || 'text-slate-700'}`}>{pillar}</span>
                  <span className={`text-xs ml-auto font-semibold ${pillarApproved === results.length ? 'text-green-700' : 'text-red-600'}`}>
                    {pillarApproved}/{results.length} conformes
                  </span>
                </div>
                <div className={`space-y-1.5 border ${cfg.border || 'border-slate-200'} rounded-b-xl p-2`}>
                  {results.map((result) => (
                    <Card key={result.criteria_id} className={`border ${result.aprovado ? 'border-green-200' : 'border-red-200'} shadow-none`}>
                      <CardContent className="p-3">
                        <div className="flex items-start gap-3">
                          <img src={result.image_url} alt={result.criteria_title} className="w-14 h-14 object-cover rounded-lg shrink-0 border border-slate-200 cursor-pointer" onClick={() => window.open(result.image_url, '_blank')} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-700 leading-tight">{result.criteria_title}</p>
                              <div className="flex items-center gap-1 shrink-0">
                                {result.aprovado ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-500" />}
                                <Badge variant="outline" className={`text-[10px] ${result.confianca === 'Alta' ? 'text-green-700 border-green-200' : result.confianca === 'Média' ? 'text-amber-700 border-amber-200' : 'text-slate-500 border-slate-200'}`}>
                                  {result.confianca}
                                </Badge>
                              </div>
                            </div>
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">{result.justificativa}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}

          {/* Re-analisar */}
          <Button variant="outline" size="sm" onClick={runAuditAnalysis} disabled={isAnalyzing} className="w-full text-purple-600 border-purple-200 hover:bg-purple-50 text-xs gap-1.5 mt-1">
            <Sparkles className="w-3.5 h-3.5" /> Re-analisar com IA
          </Button>
        </div>
      )}
    </div>
  );
}