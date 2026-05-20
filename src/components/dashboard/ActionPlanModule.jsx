import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { InsightReport } from '@/entities/InsightReport';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Target, Plus, Loader2, TrendingUp, TrendingDown,
  History, Brain, Trash2, MessageSquare, BarChart2, CheckCircle2, Clock, Pencil, AlertTriangle
} from 'lucide-react';
import ActionPlanPDFExport from './ActionPlanPDFExport';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useToast } from '@/components/ui/use-toast';
import { motion, AnimatePresence } from 'framer-motion';

const STATUS_CONFIG = {
  em_andamento: { label: 'Em Andamento', cls: 'bg-blue-100 text-blue-700 border-blue-200' },
  concluido:    { label: 'Concluído',    cls: 'bg-green-100 text-green-700 border-green-200' },
  cancelado:    { label: 'Cancelado',    cls: 'bg-red-100 text-red-700 border-red-200' },
};

const ACAO_STATUS = {
  pendente:     { label: 'Pendente',     cls: 'text-amber-600' },
  em_andamento: { label: 'Em Andamento', cls: 'text-blue-600' },
  concluida:    { label: 'Concluída',    cls: 'text-green-600' },
};

// ─── Sub-component: Create/Edit Form ─────────────────────────────────────────
function PlanForm({ insightReport, currentUser, existingPlan, onSave, onCancel, users }) {
  const [objetivos, setObjetivos] = useState(existingPlan?.objetivos || '');
  const [acoes, setAcoes] = useState(existingPlan?.acoes?.length ? existingPlan.acoes : [{ descricao: '', prazo: '', responsavel: '', status: 'pendente' }]);
  const [planStatus, setPlanStatus] = useState(existingPlan?.status || 'em_andamento');
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();
  const isEditing = !!existingPlan;

  const addAcao = () => setAcoes(p => [...p, { descricao: '', prazo: '', responsavel: '', status: 'pendente' }]);
  const removeAcao = (i) => setAcoes(p => p.filter((_, idx) => idx !== i));
  const updateAcao = (i, field, val) => setAcoes(p => p.map((a, idx) => idx === i ? { ...a, [field]: val } : a));

  const handleSave = async () => {
    if (!objetivos.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        objetivos,
        acoes: acoes.filter(a => a.descricao.trim()),
        status: planStatus,
      };
      let result;
      if (isEditing) {
        await base44.entities.PlanoAcao.update(existingPlan.id, payload);
        result = { ...existingPlan, ...payload };
      } else {
        result = await base44.entities.PlanoAcao.create({
          insightReportId: insightReport.id,
          formId: insightReport.formId,
          formTitle: insightReport.formTitle,
          analysisSubjectName: insightReport.analysisSubjectName,
          analysisType: insightReport.analysisType,
          period: insightReport.period,
          acompanhamentos: [],
          createdByUserId: currentUser.id,
          createdByUserName: currentUser.full_name,
          ...payload,
        });
      }
      onSave(result);
      toast({ title: isEditing ? 'Plano atualizado!' : 'Plano de Ação criado com sucesso!' });
    } catch {
      toast({ title: 'Erro ao salvar plano', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-5 space-y-5">
      {isEditing && (
        <div>
          <Label className="font-semibold text-slate-700">Status do Plano</Label>
          <select
            className="mt-1 w-full border rounded-md px-3 py-2 text-sm bg-white"
            value={planStatus}
            onChange={e => setPlanStatus(e.target.value)}
          >
            {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
      )}

      <div>
        <Label className="font-semibold text-slate-700">Objetivos do Plano</Label>
        <Textarea
          value={objetivos}
          onChange={e => setObjetivos(e.target.value)}
          placeholder="Descreva os objetivos principais deste plano de ação..."
          className="mt-1 min-h-[80px]"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <Label className="font-semibold text-slate-700">Ações</Label>
          <Button size="sm" variant="outline" onClick={addAcao} className="text-xs">
            <Plus className="w-3 h-3 mr-1" /> Adicionar Ação
          </Button>
        </div>
        <div className="space-y-2">
          {acoes.map((acao, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2 rounded-lg border">
              <Input className="col-span-4 text-sm h-8" placeholder="Descrição da ação" value={acao.descricao} onChange={e => updateAcao(idx, 'descricao', e.target.value)} />
              <Input className="col-span-2 text-sm h-8" type="date" value={acao.prazo} onChange={e => updateAcao(idx, 'prazo', e.target.value)} />
              <select
                className="col-span-5 text-sm h-8 border rounded-md px-2 bg-white"
                value={acao.responsavel}
                onChange={e => updateAcao(idx, 'responsavel', e.target.value)}
              >
                <option value="">Responsável...</option>
                {users.map(u => <option key={u.id} value={u.full_name}>{u.full_name} {u.tipo_usuario ? `(${u.tipo_usuario})` : ''}</option>)}
              </select>
              <button onClick={() => removeAcao(idx)} className="col-span-1 flex justify-center text-red-400 hover:text-red-600">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-2 justify-end border-t pt-4">
        <Button variant="outline" onClick={onCancel}>Cancelar</Button>
        <Button onClick={handleSave} disabled={submitting || !objetivos.trim()} className="bg-indigo-600 hover:bg-indigo-700">
          {submitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
          {isEditing ? 'Salvar Alterações' : 'Criar Plano'}
        </Button>
      </div>
    </div>
  );
}

// ─── Sub-component: Plan Tab ──────────────────────────────────────────────────
function PlanTab({ plan, insightReport, previousInsight, isAdmin, onUpdate }) {
  const [generatingCoaching, setGeneratingCoaching] = useState(false);
  const [generatingEvolution, setGeneratingEvolution] = useState(false);
  const { toast } = useToast();

  const handleUpdateAcaoStatus = async (idx, newStatus) => {
    const newAcoes = plan.acoes.map((a, i) => i === idx ? { ...a, status: newStatus } : a);
    const updated = await base44.entities.PlanoAcao.update(plan.id, { acoes: newAcoes });
    onUpdate({ ...plan, acoes: newAcoes });
  };

  const handleGenerateCoaching = async () => {
    setGeneratingCoaching(true);
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Você é um coach de vendas especialista. Com base no relatório de performance de "${insightReport.analysisSubjectName}":
        
Pontos Fortes: ${insightReport.strengths}
Pontos a Melhorar: ${insightReport.weaknesses}
Oportunidades: ${insightReport.opportunities}
Plano de Ação: ${plan.objetivos}

Gere sugestões de coaching práticas, específicas e motivadoras para este ${insightReport.analysisType}. Inclua técnicas de desenvolvimento, dicas comportamentais e habilidades a desenvolver para melhorar nas próximas avaliações.`,
        response_json_schema: {
          type: 'object',
          properties: { coaching: { type: 'string' } },
          required: ['coaching']
        }
      });
      await base44.entities.PlanoAcao.update(plan.id, { coachingSuggestions: response.coaching });
      onUpdate({ ...plan, coachingSuggestions: response.coaching });
      toast({ title: 'Sugestões de coaching geradas!' });
    } catch {
      toast({ title: 'Erro ao gerar coaching', variant: 'destructive' });
    } finally {
      setGeneratingCoaching(false);
    }
  };

  const handleGenerateEvolution = async () => {
    if (!previousInsight) return;
    setGeneratingEvolution(true);
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Compare a performance de "${insightReport.analysisSubjectName}" entre dois períodos:

PERÍODO ANTERIOR (${previousInsight.period}):
- Pontos Fortes: ${previousInsight.strengths}
- Pontos a Melhorar: ${previousInsight.weaknesses}
- Oportunidades: ${previousInsight.opportunities}

PERÍODO ATUAL (${insightReport.period}):
- Pontos Fortes: ${insightReport.strengths}
- Pontos a Melhorar: ${insightReport.weaknesses}
- Oportunidades: ${insightReport.opportunities}

Gere uma análise comparativa mostrando: pontos de evolução positiva, pontos de retração, e recomendações para o próximo período.`,
        response_json_schema: {
          type: 'object',
          properties: {
            evolucoes: { type: 'string' },
            retracoes: { type: 'string' },
            recomendacoes: { type: 'string' }
          },
          required: ['evolucoes', 'retracoes', 'recomendacoes']
        }
      });
      const analysis = JSON.stringify(response);
      await base44.entities.PlanoAcao.update(plan.id, { evolutionAnalysis: analysis });
      onUpdate({ ...plan, evolutionAnalysis: analysis });
      toast({ title: 'Análise de evolução gerada!' });
    } catch {
      toast({ title: 'Erro ao gerar análise', variant: 'destructive' });
    } finally {
      setGeneratingEvolution(false);
    }
  };

  const evolutionData = plan.evolutionAnalysis ? JSON.parse(plan.evolutionAnalysis) : null;
  const totalAcoes = plan.acoes?.length || 0;
  const concluidasAcoes = plan.acoes?.filter(a => a.status === 'concluida').length || 0;

  return (
    <div className="p-5 space-y-5">
      {/* Progresso das ações */}
      {totalAcoes > 0 && (
        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border text-sm">
          <CheckCircle2 className="w-4 h-4 text-green-500" />
          <span className="text-slate-600"><strong className="text-slate-800">{concluidasAcoes}/{totalAcoes}</strong> ações concluídas</span>
          <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
            <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${totalAcoes ? (concluidasAcoes / totalAcoes) * 100 : 0}%` }} />
          </div>
        </div>
      )}

      {/* Objetivos */}
      <div>
        <h4 className="font-semibold text-slate-700 mb-1 text-sm">Objetivos</h4>
        <p className="text-sm text-slate-600 whitespace-pre-wrap bg-slate-50 p-3 rounded-lg border">{plan.objetivos}</p>
      </div>

      {/* Ações */}
      {plan.acoes?.length > 0 && (
        <div>
          <h4 className="font-semibold text-slate-700 mb-2 text-sm">Ações do Plano</h4>
          <div className="space-y-2">
            {plan.acoes.map((acao, idx) => (
              <div key={idx} className="flex items-start gap-3 p-3 bg-white border rounded-lg">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800">{acao.descricao}</p>
                  <div className="flex flex-wrap gap-3 mt-1">
                    {acao.prazo && <span className="text-xs text-slate-400 flex items-center gap-1"><Clock className="w-3 h-3" /> {acao.prazo}</span>}
                    {acao.responsavel && <span className="text-xs text-slate-400">👤 {acao.responsavel}</span>}
                  </div>
                </div>
                {isAdmin ? (
                  <select
                    className={`text-xs font-medium px-2 py-1 rounded border bg-white ${ACAO_STATUS[acao.status]?.cls}`}
                    value={acao.status}
                    onChange={e => handleUpdateAcaoStatus(idx, e.target.value)}
                  >
                    {Object.entries(ACAO_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                ) : (
                  <span className={`text-xs font-medium ${ACAO_STATUS[acao.status]?.cls}`}>{ACAO_STATUS[acao.status]?.label}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Coaching IA */}
      <div className="border rounded-lg overflow-hidden">
        <div className="bg-purple-50 border-b p-3 flex items-center justify-between">
          <span className="font-semibold text-purple-800 flex items-center gap-2 text-sm">
            <Brain className="w-4 h-4" /> Sugestões de Coaching (IA)
          </span>
          {isAdmin && (
            <Button size="sm" variant="outline" onClick={handleGenerateCoaching} disabled={generatingCoaching} className="text-xs border-purple-300 text-purple-700 hover:bg-purple-100 h-7">
              {generatingCoaching ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
              {plan.coachingSuggestions ? 'Regenerar' : 'Gerar'}
            </Button>
          )}
        </div>
        <div className="p-3 max-h-48 overflow-y-auto custom-scrollbar">
          {plan.coachingSuggestions ? (
            <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">{plan.coachingSuggestions}</p>
          ) : (
            <p className="text-sm text-slate-400 text-center py-3 italic">Clique em "Gerar" para obter sugestões de coaching personalizadas.</p>
          )}
        </div>
      </div>

      {/* Evolução vs período anterior */}
      {previousInsight && (
        <div className="border rounded-lg overflow-hidden">
          <div className="bg-emerald-50 border-b p-3 flex items-center justify-between">
            <span className="font-semibold text-emerald-800 flex items-center gap-2 text-sm">
              <BarChart2 className="w-4 h-4" /> Evolução vs {previousInsight.period}
            </span>
            {isAdmin && (
              <Button size="sm" variant="outline" onClick={handleGenerateEvolution} disabled={generatingEvolution} className="text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-100 h-7">
                {generatingEvolution ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
                {evolutionData ? 'Regenerar' : 'Analisar'}
              </Button>
            )}
          </div>
          <div className="p-4 space-y-4">
            {evolutionData ? (
              <>
                <div className="p-3 bg-green-50 rounded-lg border border-green-100">
                  <p className="text-xs font-semibold text-green-700 flex items-center gap-1 mb-1"><TrendingUp className="w-3 h-3" /> Evoluções Positivas</p>
                  <p className="text-sm text-slate-600 whitespace-pre-wrap">{evolutionData.evolucoes}</p>
                </div>
                <div className="p-3 bg-red-50 rounded-lg border border-red-100">
                  <p className="text-xs font-semibold text-red-700 flex items-center gap-1 mb-1"><TrendingDown className="w-3 h-3" /> Pontos de Retração</p>
                  <p className="text-sm text-slate-600 whitespace-pre-wrap">{evolutionData.retracoes}</p>
                </div>
                <div className="p-3 bg-indigo-50 rounded-lg border border-indigo-100">
                  <p className="text-xs font-semibold text-indigo-700 flex items-center gap-1 mb-1"><Target className="w-3 h-3" /> Recomendações</p>
                  <p className="text-sm text-slate-600 whitespace-pre-wrap">{evolutionData.recomendacoes}</p>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-400 text-center py-2 italic">Compare com o período anterior para visualizar a evolução do vendedor.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Sub-component: Follow-up Tab ────────────────────────────────────────────
function AcompanhamentoTab({ plan, currentUser, isAdmin, onUpdate, insightReport, previousInsight }) {
  const [nota, setNota] = useState('');
  const [adding, setAdding] = useState(false);
  const [generating, setGenerating] = useState(false);
  const { toast } = useToast();

  const handleGenerateReport = async () => {
    setGenerating(true);
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Você é um analista de performance de vendas. Gere um relatório de acompanhamento mensal para "${insightReport?.analysisSubjectName}" com base nos dados abaixo:

PERÍODO ATUAL (${insightReport?.period}):
- Pontos Fortes: ${insightReport?.strengths || 'Não informado'}
- Pontos a Melhorar: ${insightReport?.weaknesses || 'Não informado'}
- Oportunidades: ${insightReport?.opportunities || 'Não informado'}

${previousInsight ? `PERÍODO ANTERIOR (${previousInsight.period}):
- Pontos Fortes: ${previousInsight.strengths || 'Não informado'}
- Pontos a Melhorar: ${previousInsight.weaknesses || 'Não informado'}
- Oportunidades: ${previousInsight.opportunities || 'Não informado'}` : 'Sem dados do período anterior disponíveis.'}

Plano de ação em execução: ${plan.objetivos}

Escreva um relatório de acompanhamento conciso que: (1) resume a performance do mês atual, (2) compara com o período anterior destacando melhorias e retrocessos, (3) aponta oportunidades e próximos passos. Use linguagem direta e objetiva.`,
        response_json_schema: {
          type: 'object',
          properties: { relatorio: { type: 'string' } },
          required: ['relatorio']
        }
      });
      setNota(response.relatorio);
      toast({ title: 'Relatório gerado! Revise e registre.' });
    } catch {
      toast({ title: 'Erro ao gerar relatório', variant: 'destructive' });
    } finally {
      setGenerating(false);
    }
  };

  const handleAdd = async () => {
    if (!nota.trim()) return;
    setAdding(true);
    try {
      const novasNotas = [...(plan.acompanhamentos || []), {
        data: new Date().toISOString(),
        nota,
        autorNome: currentUser.full_name,
      }];
      await base44.entities.PlanoAcao.update(plan.id, { acompanhamentos: novasNotas });
      onUpdate({ ...plan, acompanhamentos: novasNotas });
      setNota('');
      toast({ title: 'Acompanhamento registrado!' });
    } catch {
      toast({ title: 'Erro ao registrar', variant: 'destructive' });
    } finally {
      setAdding(false);
    }
  };

  const notas = [...(plan.acompanhamentos || [])].reverse();

  return (
    <div className="p-5 space-y-5">
      <div>
        <div className="flex items-center justify-between mb-1">
          <Label className="font-semibold text-slate-700">Registrar Acompanhamento</Label>
          {insightReport && (
            <Button size="sm" variant="outline" onClick={handleGenerateReport} disabled={generating} className="text-xs border-purple-300 text-purple-700 hover:bg-purple-50 h-7 gap-1">
              {generating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Brain className="w-3 h-3" />}
              Gerar Relatório IA
            </Button>
          )}
        </div>
        <Textarea
          value={nota}
          onChange={e => setNota(e.target.value)}
          placeholder="Descreva o progresso observado, ou clique em 'Gerar Relatório IA' para criar um relatório de performance automático comparando o mês atual com o anterior..."
          className="mt-1 min-h-[120px]"
        />
        <Button size="sm" className="mt-2 bg-indigo-600 hover:bg-indigo-700" onClick={handleAdd} disabled={adding || !nota.trim()}>
          {adding ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Plus className="w-3 h-3 mr-1" />}
          Registrar
        </Button>
      </div>

      <div className="space-y-3">
        {notas.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">Nenhum acompanhamento registrado ainda.</p>
          </div>
        ) : (
          notas.map((n, idx) => (
            <motion.div key={idx} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="bg-white border rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700">👤 {n.autorNome}</span>
                <span className="text-xs text-slate-400">{format(parseISO(n.data), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}</span>
              </div>
              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{n.nota}</p>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

// ─── Sub-component: History Tab ───────────────────────────────────────────────
function HistoricoTab({ allPlanos, currentPlanId }) {
  return (
    <div className="p-5">
      <h4 className="font-semibold text-slate-700 mb-3 text-sm">Histórico de Desenvolvimento</h4>
      <div className="space-y-3">
        {allPlanos.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <History className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">Nenhum histórico encontrado.</p>
          </div>
        ) : (
          allPlanos.map((plan) => {
            const totalAcoes = plan.acoes?.length || 0;
            const concluidasAcoes = plan.acoes?.filter(a => a.status === 'concluida').length || 0;
            const isCurrent = plan.id === currentPlanId;
            return (
              <div key={plan.id} className={`border rounded-lg p-4 transition-all ${isCurrent ? 'border-indigo-300 bg-indigo-50/50 shadow-sm' : 'bg-white'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-slate-800">Período: {plan.period}</span>
                  <div className="flex items-center gap-2">
                    {isCurrent && <Badge className="text-xs bg-indigo-100 text-indigo-700 border border-indigo-200">Atual</Badge>}
                    <Badge className={`text-xs border ${STATUS_CONFIG[plan.status]?.cls}`}>{STATUS_CONFIG[plan.status]?.label}</Badge>
                  </div>
                </div>
                <p className="text-sm text-slate-600 line-clamp-2 mb-2">{plan.objetivos}</p>
                <div className="flex flex-wrap gap-4 text-xs text-slate-400">
                  {totalAcoes > 0 && (
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-green-500" />
                      {concluidasAcoes}/{totalAcoes} ações concluídas
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" />
                    {(plan.acompanhamentos || []).length} acompanhamentos
                  </span>
                  {plan.coachingSuggestions && <span className="flex items-center gap-1"><Brain className="w-3 h-3 text-purple-400" /> Coaching gerado</span>}
                  <span>📅 {format(parseISO(plan.created_date), 'dd/MM/yyyy', { locale: ptBR })}</span>
                </div>
                {/* Barra de progresso de ações */}
                {totalAcoes > 0 && (
                  <div className="mt-2 h-1 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-green-500 rounded-full" style={{ width: `${(concluidasAcoes / totalAcoes) * 100}%` }} />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ActionPlanModule({ insightReport, currentUser, isAdmin }) {
  const [planoAcao, setPlanoAcao] = useState(null);
  const [allPlanos, setAllPlanos] = useState([]);
  const [previousInsight, setPreviousInsight] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [users, setUsers] = useState([]);
  const [activeTab, setActiveTab] = useState('plano');
  const { toast } = useToast();

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await base44.entities.PlanoAcao.delete(planoAcao.id);
      setPlanoAcao(null);
      setShowDeleteConfirm(false);
      setActiveTab('plano');
      toast({ title: 'Plano excluído com sucesso!' });
      loadData();
    } catch {
      toast({ title: 'Erro ao excluir plano', variant: 'destructive' });
    } finally {
      setDeleting(false);
    }
  };

  const loadData = useCallback(async () => {
    if (!insightReport) return;
    setLoading(true);
    try {
      const [planos, allPlanosList, usersData] = await Promise.all([
        base44.entities.PlanoAcao.filter({ insightReportId: insightReport.id }),
        base44.entities.PlanoAcao.filter({
          formId: insightReport.formId,
          analysisSubjectName: insightReport.analysisSubjectName
        }, '-created_date', 30),
        User.list()
      ]);

      setPlanoAcao(planos[0] || null);
      setAllPlanos(allPlanosList);
      setUsers(usersData);

      // Buscar insight do período anterior
      const [y, m] = insightReport.period.split('-').map(Number);
      const prevDate = new Date(y, m - 2, 1);
      const prevPeriod = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
      const prevInsights = await InsightReport.filter({
        formId: insightReport.formId,
        analysisSubjectName: insightReport.analysisSubjectName,
        period: prevPeriod
      });
      setPreviousInsight(prevInsights[0] || null);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [insightReport]);

  useEffect(() => { loadData(); }, [loadData]);

  if (!insightReport) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mt-6"
      >
        <Card className="border-t-4 border-indigo-500 shadow-lg overflow-hidden">
          <CardHeader className="border-b bg-gradient-to-r from-indigo-50 to-purple-50 py-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base md:text-lg flex items-center gap-2 text-indigo-800">
                <Target className="w-5 h-5" />
                Plano de Ação — {insightReport.analysisSubjectName}
              </CardTitle>
              <div className="flex items-center gap-2">
                {planoAcao && (
                  <Badge className={`text-xs border ${STATUS_CONFIG[planoAcao.status]?.cls}`}>
                    {STATUS_CONFIG[planoAcao.status]?.label}
                  </Badge>
                )}
                {planoAcao && !showCreateForm && !showEditForm && !showDeleteConfirm && (
                  <ActionPlanPDFExport plan={planoAcao} insightReport={insightReport} />
                )}
                {isAdmin && planoAcao && !showCreateForm && !showEditForm && !showDeleteConfirm && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => { setShowEditForm(true); setShowCreateForm(false); }} className="h-7 text-xs border-slate-300 gap-1">
                      <Pencil className="w-3 h-3" /> Editar
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setShowDeleteConfirm(true)} className="h-7 text-xs border-red-200 text-red-600 hover:bg-red-50 gap-1">
                      <Trash2 className="w-3 h-3" /> Excluir
                    </Button>
                  </>
                )}
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {insightReport.period} · {insightReport.formTitle}
              {previousInsight && <span className="ml-2 text-emerald-600 font-medium">· Período anterior disponível para comparação</span>}
            </p>
          </CardHeader>

          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
              </div>
            ) : !planoAcao && !showCreateForm ? (
              <div className="p-8 text-center">
                <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Target className="w-6 h-6 text-indigo-400" />
                </div>
                <p className="text-slate-600 font-medium mb-1">Nenhum plano de ação criado</p>
                <p className="text-slate-400 text-sm mb-4">Crie um plano para monitorar o desenvolvimento e acompanhar o progresso do vendedor.</p>
                {isAdmin && (
                  <Button onClick={() => setShowCreateForm(true)} className="bg-indigo-600 hover:bg-indigo-700">
                    <Plus className="w-4 h-4 mr-2" /> Criar Plano de Ação
                  </Button>
                )}
              </div>
            ) : showCreateForm ? (
              <PlanForm
                insightReport={insightReport}
                currentUser={currentUser}
                users={users}
                onSave={(created) => { setPlanoAcao(created); setShowCreateForm(false); loadData(); }}
                onCancel={() => setShowCreateForm(false)}
              />
            ) : showEditForm ? (
              <PlanForm
                insightReport={insightReport}
                currentUser={currentUser}
                existingPlan={planoAcao}
                users={users}
                onSave={(updated) => { setPlanoAcao(updated); setShowEditForm(false); loadData(); }}
                onCancel={() => setShowEditForm(false)}
              />
            ) : showDeleteConfirm ? (
              <div className="p-8 text-center space-y-4">
                <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-6 h-6 text-red-500" />
                </div>
                <p className="font-semibold text-slate-800">Excluir este Plano de Ação?</p>
                <p className="text-sm text-slate-500">Esta ação é irreversível. Todos os dados, acompanhamentos e sugestões de coaching serão perdidos.</p>
                <div className="flex justify-center gap-3">
                  <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>Cancelar</Button>
                  <Button onClick={handleDelete} disabled={deleting} className="bg-red-600 hover:bg-red-700 text-white">
                    {deleting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                    Excluir
                  </Button>
                </div>
              </div>
            ) : (
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="w-full rounded-none border-b bg-white grid grid-cols-3 h-10">
                  <TabsTrigger value="plano" className="data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 rounded-none text-xs md:text-sm">
                    <Target className="w-3.5 h-3.5 mr-1" /> Plano
                  </TabsTrigger>
                  <TabsTrigger value="acompanhamento" className="data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 rounded-none text-xs md:text-sm">
                    <MessageSquare className="w-3.5 h-3.5 mr-1" /> Acompanhamento
                  </TabsTrigger>
                  <TabsTrigger value="historico" className="data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 rounded-none text-xs md:text-sm">
                    <History className="w-3.5 h-3.5 mr-1" /> Histórico
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="plano" className="mt-0">
                  <ScrollArea className="max-h-[600px]">
                    <PlanTab
                      plan={planoAcao}
                      insightReport={insightReport}
                      previousInsight={previousInsight}
                      isAdmin={isAdmin}
                      onUpdate={setPlanoAcao}
                    />
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="acompanhamento" className="mt-0">
                  <ScrollArea className="max-h-[600px]">
                    <AcompanhamentoTab
                      plan={planoAcao}
                      currentUser={currentUser}
                      isAdmin={isAdmin}
                      onUpdate={setPlanoAcao}
                      insightReport={insightReport}
                      previousInsight={previousInsight}
                    />
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="historico" className="mt-0">
                  <ScrollArea className="max-h-[600px]">
                    <HistoricoTab allPlanos={allPlanos} currentPlanId={planoAcao?.id} />
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}