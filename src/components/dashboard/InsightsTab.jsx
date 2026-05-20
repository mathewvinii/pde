import React, { useState, useEffect, useMemo } from 'react';
import { InsightReport } from '@/entities/InsightReport';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Lightbulb, RefreshCw, TrendingUp, TrendingDown, Eye, LayoutList, Users, ClipboardList } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import ActionPlanModule from './ActionPlanModule';
import ActionPlansOverview from './ActionPlansOverview';
import SubjectEvolutionChart from './SubjectEvolutionChart';

const ANALYSIS_TYPES = { VENDEDOR: 'Vendedor', AVALIADOR: 'Avaliador' };

function InsightSection({ icon, title, content, colorClass }) {
  if (!content) return null;
  return (
    <div>
      <div className={`flex items-center gap-2 font-semibold mb-2 ${colorClass}`}>
        {icon}<span>{title}</span>
      </div>
      <div className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{content}</div>
    </div>
  );
}

function InsightCard({ insight, isLoading }) {
  if (isLoading) {
    return (
      <Card className="min-h-[200px] flex flex-col items-center justify-center text-center p-8">
        <Loader2 className="w-10 h-10 text-violet-500 animate-spin mb-3" />
        <p className="text-slate-600 font-medium">Gerando insights com IA...</p>
        <p className="text-slate-400 text-sm mt-1">Isso pode levar alguns segundos</p>
      </Card>
    );
  }

  if (!insight) {
    return (
      <Card className="min-h-[200px] flex flex-col items-center justify-center text-center p-8 bg-slate-50 border-dashed">
        <Lightbulb className="w-12 h-12 text-slate-300 mb-3" />
        <p className="text-slate-500 font-medium">Nenhum insight gerado</p>
        <p className="text-slate-400 text-sm mt-1">Selecione os filtros e clique em "Gerar Insights"</p>
      </Card>
    );
  }

  const isAvaliador = insight.analysisType === ANALYSIS_TYPES.AVALIADOR;

  return (
    <Card className="shadow-lg border-t-4 border-violet-500">
      <CardHeader className="pb-3">
        {isAvaliador && (
          <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium w-fit mb-1">
            Relatório ONE PAGE — Percepção do Avaliador
          </span>
        )}
        <CardTitle className="text-xl font-bold text-slate-800">
          Relatório de Performance: {insight.analysisSubjectName}
        </CardTitle>
        <CardDescription className="text-sm text-slate-500">
          Análise para o formulário "{insight.formTitle}" referente ao período de {insight.period}.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-2">
        {isAvaliador ? (
          <>
            <div className="p-4 bg-blue-50/70 rounded-lg border border-blue-100">
              <InsightSection icon={<Eye size={18} />} title="Percepção Geral do Avaliador" content={insight.evaluatorPerception} colorClass="text-blue-700" />
            </div>
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <InsightSection icon={<LayoutList size={18} />} title="Resumo por Pilares / Temas do Formulário" content={insight.pillarSummary} colorClass="text-violet-700" />
            </div>
            <div className="p-4 bg-emerald-50/70 rounded-lg border border-emerald-100">
              <InsightSection icon={<Users size={18} />} title="Análise por Vendedor" content={insight.vendorBreakdown} colorClass="text-emerald-700" />
            </div>
            <div className="p-4 bg-indigo-50/70 rounded-lg border border-indigo-100">
              <InsightSection icon={<ClipboardList size={18} />} title="Plano de Ação — Próximas Visitas" content={insight.actionPlan} colorClass="text-indigo-700" />
            </div>
          </>
        ) : (
          <>
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 space-y-4">
              <InsightSection icon={<TrendingUp size={18} />} title="Pontos Fortes e Destaques" content={insight.strengths} colorClass="text-green-600" />
              <InsightSection icon={<TrendingDown size={18} />} title="Pontos a Melhorar" content={insight.weaknesses} colorClass="text-red-600" />
            </div>
            <div className="p-4 bg-yellow-50/70 rounded-lg border border-yellow-100">
              <InsightSection icon={<Lightbulb size={18} />} title="Oportunidades de Melhoria" content={insight.opportunities} colorClass="text-yellow-700" />
            </div>
            <div className="p-4 bg-indigo-50/70 rounded-lg border border-indigo-100">
              <InsightSection icon={<ClipboardList size={18} />} title="Plano de Ação Sugerido" content={insight.actionPlan} colorClass="text-indigo-700" />
            </div>
          </>
        )}
      </CardContent>
      <CardFooter className="bg-slate-50 text-xs text-slate-500 p-3 flex justify-between items-center rounded-b-lg">
        <span>Gerado por: {insight.generatedByUserName}</span>
        <span>Em: {insight.generationDate ? format(parseISO(insight.generationDate), 'dd/MM/yyyy HH:mm', { locale: ptBR }) : '-'}</span>
      </CardFooter>
    </Card>
  );
}

export default function InsightsTab({ evaluations, forms, currentUser, isAdmin, distinctValues }) {
  const [filters, setFilters] = useState({ formId: '', period: '', analysisType: ANALYSIS_TYPES.VENDEDOR, subjectName: '' });
  const [insight, setInsight] = useState(null);
  const [insightExists, setInsightExists] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  // Check for existing insight when filters change
  useEffect(() => {
    if (!filters.formId || !filters.period || !filters.subjectName) {
      setInsight(null);
      setInsightExists(false);
      return;
    }
    const check = async () => {
      setIsChecking(true);
      try {
        const existing = await InsightReport.filter({
          formId: filters.formId,
          period: filters.period,
          analysisSubjectName: filters.subjectName,
          analysisType: filters.analysisType
        });
        if (existing.length > 0) {
          const record = existing[0];
          const isAvaliador = record.analysisType === ANALYSIS_TYPES.AVALIADOR;
          // Check if record has content for its type
          const hasContent = isAvaliador
            ? (record.evaluatorPerception || record.pillarSummary || record.vendorBreakdown)
            : (record.strengths || record.weaknesses || record.opportunities);
          if (hasContent) {
            setInsight(record);
            setInsightExists(true);
          } else {
            // Old/empty record — delete and treat as new
            await InsightReport.delete(record.id);
            setInsight(null);
            setInsightExists(false);
          }
        } else {
          setInsight(null);
          setInsightExists(false);
        }
      } catch {
        setInsight(null);
        setInsightExists(false);
      } finally {
        setIsChecking(false);
      }
    };
    check();
  }, [filters.formId, filters.period, filters.subjectName, filters.analysisType]);

  const buildPromptAndSchema = (analysisType, subjectName, selectedForm, relevantEvals, period) => {
    if (analysisType === ANALYSIS_TYPES.AVALIADOR) {
      const vendorsData = {};
      const questionThemes = {};

      selectedForm?.questions?.forEach(q => {
        questionThemes[q.id] = { text: q.text, responses: {} };
      });

      relevantEvals.forEach(ev => {
        const vendor = ev.salespersonName || ev.clientName || 'Não identificado';
        if (!vendorsData[vendor]) vendorsData[vendor] = { totalScore: 0, count: 0, responses: [] };
        vendorsData[vendor].count += 1;
        vendorsData[vendor].totalScore += (ev.score || 0);
        ev.custom_form_responses?.forEach(resp => {
          if (resp.answer) {
            vendorsData[vendor].responses.push({ question: resp.question_text || resp.questionId, answer: resp.answer });
            if (questionThemes[resp.questionId]) {
              if (!questionThemes[resp.questionId].responses[vendor]) questionThemes[resp.questionId].responses[vendor] = [];
              questionThemes[resp.questionId].responses[vendor].push(resp.answer);
            }
          }
        });
      });

      const formTitle = selectedForm?.title || 'formulário';
      let prompt = `Você é um consultor sênior de trade marketing. Gere um relatório ONE PAGE em português sobre a ROTA do avaliador "${subjectName}" no período de ${period}.\n\nFormulário: "${formTitle}"\nTotal de visitas: ${relevantEvals.length}\n\n`;

      prompt += `**RESPOSTAS POR PERGUNTA DO FORMULÁRIO:**\n`;
      for (const [qId, qData] of Object.entries(questionThemes)) {
        const allAnswers = Object.values(qData.responses).flat();
        if (allAnswers.length > 0) {
          prompt += `- "${qData.text}": ${[...new Set(allAnswers)].slice(0, 10).join(' | ')}\n`;
        }
      }

      prompt += `\n**DADOS POR VENDEDOR:**\n`;
      for (const [vendor, data] of Object.entries(vendorsData)) {
        const avg = data.count > 0 ? (data.totalScore / data.count).toFixed(1) : 'N/A';
        prompt += `\nVendedor: ${vendor} | Visitas: ${data.count} | Pontuação média: ${avg}%\n`;
        data.responses.slice(0, 5).forEach(r => { prompt += `  → ${r.question}: "${r.answer}"\n`; });
      }

      prompt += `\nRetorne um JSON com exatamente estes 4 campos:\n- "evaluatorPerception": resumo narrativo de 2-3 parágrafos sobre o que o avaliador observou na rota\n- "pillarSummary": análise dos pilares/temas do formulário com pontos críticos identificados\n- "vendorBreakdown": análise individual de cada vendedor com pontuação, pontos positivos e melhorias\n- "actionPlan": plano de ação com 3-5 ações concretas para próximas visitas`;

      const schema = {
        type: 'object',
        properties: {
          evaluatorPerception: { type: 'string' },
          pillarSummary: { type: 'string' },
          vendorBreakdown: { type: 'string' },
          actionPlan: { type: 'string' }
        },
        required: ['evaluatorPerception', 'pillarSummary', 'vendorBreakdown', 'actionPlan']
      };
      return { prompt, schema };
    } else {
      // VENDEDOR
      const selectedForm_ = forms.find(f => f.id === filters.formId);
      let prompt = `Analise o desempenho do vendedor "${subjectName}" no formulário "${selectedForm_?.title}" no período de ${period}.\n\nDados:\n`;
      const questionSummary = {};
      selectedForm_?.questions?.forEach(q => { questionSummary[q.id] = { text: q.text, responses: [] }; });
      const scores = [];
      relevantEvals.forEach(ev => {
        if (ev.score) scores.push(ev.score);
        ev.custom_form_responses?.forEach(resp => {
          if (questionSummary[resp.questionId] && resp.answer) questionSummary[resp.questionId].responses.push(resp.answer);
        });
      });
      if (scores.length > 0) prompt += `- Pontuação Média: ${(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)}%\n`;
      for (const qId in questionSummary) {
        if (questionSummary[qId].responses.length > 0) {
          prompt += `- "${questionSummary[qId].text}": ${[...new Set(questionSummary[qId].responses)].join(', ')}\n`;
        }
      }
      prompt += `\nRetorne um JSON com: "strengths" (pontos fortes), "weaknesses" (pontos fracos), "opportunities" (oportunidades de melhoria), "actionPlan" (plano de ação sugerido).`;
      const schema = {
        type: 'object',
        properties: {
          strengths: { type: 'string' },
          weaknesses: { type: 'string' },
          opportunities: { type: 'string' },
          actionPlan: { type: 'string' }
        },
        required: ['strengths', 'weaknesses', 'opportunities', 'actionPlan']
      };
      return { prompt, schema };
    }
  };

  const handleGenerate = async () => {
    if (!isAdmin || !filters.formId || !filters.period || !filters.subjectName) return;
    setIsLoading(true);
    setInsight(null);
    setInsightExists(false);

    const { formId, period, analysisType, subjectName } = filters;
    const selectedForm = forms.find(f => f.id === formId);

    try {
      // Delete all old records for this combination
      const oldRecords = await InsightReport.filter({ formId, period, analysisSubjectName: subjectName, analysisType });
      await Promise.all(oldRecords.map(r => InsightReport.delete(r.id)));

      // Filter evaluations
      const [year, month] = period.split('-').map(Number);
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      const relevantEvals = evaluations.filter(e => {
        const d = new Date(e.evaluationDate);
        const formMatch = e.formId === formId;
        const subjectMatch = analysisType === ANALYSIS_TYPES.VENDEDOR
          ? e.salespersonName === subjectName
          : e.evaluatorName === subjectName;
        return formMatch && d >= startDate && d <= endDate && subjectMatch;
      });

      if (relevantEvals.length === 0) {
        alert('Nenhuma avaliação encontrada para os filtros selecionados.');
        setIsLoading(false);
        return;
      }

      const { prompt, schema } = buildPromptAndSchema(analysisType, subjectName, selectedForm, relevantEvals, period);

      // Call LLM - use default model for reliability
      const aiResult = await base44.integrations.Core.InvokeLLM({ prompt, response_json_schema: schema });
      console.log('[InsightsTab] aiResult raw:', JSON.stringify(aiResult));

      if (!aiResult || typeof aiResult !== 'object') {
        throw new Error('A IA não retornou dados válidos. Tente novamente.');
      }

      // Validate that AI returned actual content
      const isAvaliadorType = analysisType === ANALYSIS_TYPES.AVALIADOR;
      const hasContent = isAvaliadorType
        ? (aiResult.evaluatorPerception || aiResult.pillarSummary || aiResult.vendorBreakdown)
        : (aiResult.strengths || aiResult.weaknesses || aiResult.opportunities);

      if (!hasContent) {
        console.error('[InsightsTab] aiResult has no content:', aiResult);
        throw new Error('A IA retornou um resultado vazio. Verifique se há avaliações com respostas no período selecionado.');
      }

      // Build the full insight object
      const newInsight = {
        formId,
        formTitle: selectedForm?.title || '',
        analysisType,
        analysisSubjectName: subjectName,
        period,
        generationDate: new Date().toISOString(),
        generatedByUserId: currentUser?.id || '',
        generatedByUserName: currentUser?.full_name || '',
        ...aiResult
      };

      // Save to DB
      const saved = await InsightReport.create(newInsight);

      // Display using the local object (has all fields guaranteed)
      setInsight({ ...newInsight, id: saved.id });
      setInsightExists(true);
    } catch (error) {
      console.error('Error generating insight:', error);
      alert('Erro ao gerar insight: ' + (error?.message || 'Tente novamente.'));
    } finally {
      setIsLoading(false);
    }
  };

  // Filter subjects to only those with evaluations for the selected form
  const subjects = useMemo(() => {
    if (!filters.formId) {
      return filters.analysisType === ANALYSIS_TYPES.VENDEDOR
        ? distinctValues.salespersonNames
        : distinctValues.evaluatorNames;
    }
    const nameSet = new Set();
    for (const e of evaluations) {
      if (e.formId !== filters.formId) continue;
      if (filters.analysisType === ANALYSIS_TYPES.VENDEDOR) {
        if (e.salespersonName && e.salespersonName !== 'N/A') nameSet.add(e.salespersonName);
      } else {
        if (e.evaluatorName) nameSet.add(e.evaluatorName);
      }
    }
    return [...nameSet].sort();
  }, [filters.formId, filters.analysisType, evaluations, distinctValues]);

  const canGenerate = !isLoading && !isChecking && filters.formId && filters.period && filters.subjectName;

  return (
    <div className="space-y-6">
      {/* Filters panel */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
        <div className="px-5 pt-5 pb-4 border-b border-slate-50 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-amber-50"><Lightbulb className="w-5 h-5 text-amber-500" /></div>
          <div>
            <p className="text-base font-semibold text-slate-800">Gerador de Insights de Performance</p>
            <p className="text-xs text-slate-400 mt-0.5">Análises inteligentes baseadas em dados reais das avaliações</p>
          </div>
        </div>
        <div className="p-5">
          <div className="bg-slate-50 rounded-xl p-5 border border-slate-100 mb-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
              <div>
                <Label className="text-slate-600 text-xs font-medium mb-1.5 block">Formulário</Label>
                <Select value={filters.formId} onValueChange={(v) => setFilters(p => ({ ...p, formId: v, subjectName: '' }))}>
                  <SelectTrigger className="bg-white border-slate-200"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                  <SelectContent>{forms.map(f => <SelectItem key={f.id} value={f.id}>{f.title}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-slate-600 text-xs font-medium mb-1.5 block">Mês/Ano</Label>
                <Select value={filters.period} onValueChange={(v) => setFilters(p => ({ ...p, period: v }))}>
                  <SelectTrigger className="bg-white border-slate-200"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                  <SelectContent>{distinctValues.availablePeriods.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-slate-600 text-xs font-medium mb-1.5 block">Analisar por</Label>
                <Select value={filters.analysisType} onValueChange={(v) => setFilters(p => ({ ...p, analysisType: v, subjectName: '' }))}>
                  <SelectTrigger className="bg-white border-slate-200"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ANALYSIS_TYPES.VENDEDOR}>Vendedor (performance)</SelectItem>
                    <SelectItem value={ANALYSIS_TYPES.AVALIADOR}>Avaliador (percepção)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-slate-600 text-xs font-medium mb-1.5 block">{filters.analysisType}</Label>
                <Select value={filters.subjectName} onValueChange={(v) => setFilters(p => ({ ...p, subjectName: v }))}>
                  <SelectTrigger className="bg-white border-slate-200"><SelectValue placeholder={`Selecione...`} /></SelectTrigger>
                  <SelectContent>{subjects.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {isAdmin && (
            <div className="flex flex-col items-center gap-3">
              {isChecking ? (
                <div className="flex items-center gap-2 text-slate-400 text-sm">
                  <Loader2 className="w-4 h-4 animate-spin" />Verificando insights existentes...
                </div>
              ) : (
                <>
                  {!insightExists && (
                    <Button onClick={handleGenerate} disabled={!canGenerate}
                      className="bg-violet-600 hover:bg-violet-700 text-white rounded-full px-8">
                      {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      {isLoading ? 'Gerando...' : 'Gerar Insights'}
                    </Button>
                  )}
                  {insightExists && !isLoading && (
                    <>
                      <div className="text-sm font-medium text-slate-500 bg-violet-50 border border-violet-200 px-4 py-2 rounded-full">
                        ✓ Insight já gerado para este período
                      </div>
                      <Button variant="outline" onClick={handleGenerate} disabled={!canGenerate}
                        className="border-violet-300 text-violet-700 hover:bg-violet-50 rounded-full px-6 text-xs">
                        <RefreshCw className="w-3 h-3 mr-1.5" />
                        Gerar Novo Insight (substituir)
                      </Button>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Evolution chart */}
      <SubjectEvolutionChart evaluations={evaluations} insightFilters={filters} />

      {/* Insight card */}
      <InsightCard insight={insight} isLoading={isLoading} />

      {/* Action plan */}
      {insight && !isLoading && (
        <ActionPlanModule insightReport={insight} currentUser={currentUser} isAdmin={isAdmin} />
      )}

      {/* Action plans overview */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <ActionPlansOverview formId={filters.formId || null} />
      </div>
    </div>
  );
}