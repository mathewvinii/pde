import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { User as UserEntity } from '@/entities/User';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Target, CheckCircle2, Clock, Brain, TrendingUp, TrendingDown,
  ChevronDown, ChevronUp, MessageSquare, History, Loader2, User, BarChart2,
  Pencil, Plus, Trash2
} from 'lucide-react';
import ActionPlanPDFExport from '@/components/dashboard/ActionPlanPDFExport';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/components/ui/use-toast';

const STATUS_CONFIG = {
  em_andamento: { label: 'Em Andamento', cls: 'bg-blue-100 text-blue-700 border-blue-200' },
  concluido:    { label: 'Concluído',    cls: 'bg-green-100 text-green-700 border-green-200' },
  cancelado:    { label: 'Cancelado',    cls: 'bg-red-100 text-red-700 border-red-200' },
};

const ACAO_STATUS = {
  pendente:     { label: 'Pendente',     cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  em_andamento: { label: 'Em Andamento', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  concluida:    { label: 'Concluída',    cls: 'bg-green-50 text-green-700 border-green-200' },
};

// ─── Plan Detail Expanded View ────────────────────────────────────────────────
function PlanDetailExpanded({ plan }) {
  const totalAcoes = plan.acoes?.length || 0;
  const concluidasAcoes = plan.acoes?.filter(a => a.status === 'concluida').length || 0;
  const evolutionData = plan.evolutionAnalysis ? (() => { try { return JSON.parse(plan.evolutionAnalysis); } catch { return null; } })() : null;
  const notas = [...(plan.acompanhamentos || [])].reverse().slice(0, 3);

  return (
    <div className="border-t bg-slate-50/60 p-4 space-y-4">
      {/* Progresso */}
      {totalAcoes > 0 && (
        <div className="flex items-center gap-3 text-sm">
          <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
          <span className="text-slate-600"><strong>{concluidasAcoes}/{totalAcoes}</strong> ações concluídas</span>
          <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
            <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${totalAcoes ? (concluidasAcoes / totalAcoes) * 100 : 0}%` }} />
          </div>
          <span className="text-xs text-slate-400 font-medium">{totalAcoes ? Math.round((concluidasAcoes / totalAcoes) * 100) : 0}%</span>
        </div>
      )}

      {/* Objetivos */}
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Objetivos</p>
        <p className="text-sm text-slate-700 bg-white border rounded-lg p-3 leading-relaxed line-clamp-4">{plan.objetivos}</p>
      </div>

      {/* Ações */}
      {plan.acoes?.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Ações do Plano</p>
          <div className="space-y-1.5">
            {plan.acoes.map((acao, idx) => (
              <div key={idx} className="flex items-center gap-2 bg-white border rounded-lg px-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-800 font-medium truncate">{acao.descricao}</p>
                  <div className="flex items-center gap-3 mt-0.5">
                    {acao.prazo && <span className="text-xs text-slate-400 flex items-center gap-1"><Clock className="w-3 h-3" />{acao.prazo}</span>}
                    {acao.responsavel && <span className="text-xs text-slate-400 flex items-center gap-1"><User className="w-3 h-3" />{acao.responsavel}</span>}
                  </div>
                </div>
                <Badge className={`text-xs border shrink-0 ${ACAO_STATUS[acao.status]?.cls}`}>{ACAO_STATUS[acao.status]?.label}</Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Evolução vs anterior */}
      {evolutionData && (
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1"><BarChart2 className="w-3.5 h-3.5" /> Análise de Evolução (IA)</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="bg-green-50 border border-green-100 rounded-lg p-3">
              <p className="text-xs font-semibold text-green-700 flex items-center gap-1 mb-1"><TrendingUp className="w-3 h-3" /> Evoluções</p>
              <p className="text-xs text-slate-600 line-clamp-3">{evolutionData.evolucoes}</p>
            </div>
            <div className="bg-red-50 border border-red-100 rounded-lg p-3">
              <p className="text-xs font-semibold text-red-700 flex items-center gap-1 mb-1"><TrendingDown className="w-3 h-3" /> Retrações</p>
              <p className="text-xs text-slate-600 line-clamp-3">{evolutionData.retracoes}</p>
            </div>
            <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-3">
              <p className="text-xs font-semibold text-indigo-700 flex items-center gap-1 mb-1"><Target className="w-3 h-3" /> Recomendações</p>
              <p className="text-xs text-slate-600 line-clamp-3">{evolutionData.recomendacoes}</p>
            </div>
          </div>
        </div>
      )}

      {/* Coaching */}
      {plan.coachingSuggestions && (
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 flex items-center gap-1"><Brain className="w-3.5 h-3.5 text-purple-500" /> Coaching (IA)</p>
          <p className="text-xs text-slate-600 bg-purple-50 border border-purple-100 rounded-lg p-3 max-h-32 overflow-y-auto custom-scrollbar leading-relaxed whitespace-pre-wrap">{plan.coachingSuggestions}</p>
        </div>
      )}

      {/* Acompanhamentos */}
      {notas.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> Últimos Acompanhamentos</p>
          <div className="space-y-1.5">
            {notas.map((n, idx) => (
              <div key={idx} className="bg-white border rounded-lg px-3 py-2">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-xs font-medium text-slate-700">{n.autorNome}</span>
                  <span className="text-xs text-slate-400">{format(parseISO(n.data), 'dd/MM/yyyy', { locale: ptBR })}</span>
                </div>
                <p className="text-xs text-slate-600 line-clamp-2">{n.nota}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Plan Action Modal ────────────────────────────────────────────────────────
function PlanActionModal({ plan, open, onClose, onUpdate, evaluatorName, formId, formTitle, analysisType }) {
  const [mode, setMode] = useState('menu'); // 'menu' | 'edit' | 'new'
  const [objetivos, setObjetivos] = useState(plan?.objetivos || '');
  const [acoes, setAcoes] = useState(plan?.acoes?.length ? plan.acoes : [{ descricao: '', prazo: '', responsavel: '', status: 'pendente' }]);
  const [planStatus, setPlanStatus] = useState(plan?.status || 'em_andamento');
  const [users, setUsers] = useState([]);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      UserEntity.list().then(setUsers).catch(() => {});
      setMode('menu');
      setObjetivos(plan?.objetivos || '');
      setAcoes(plan?.acoes?.length ? plan.acoes : [{ descricao: '', prazo: '', responsavel: '', status: 'pendente' }]);
      setPlanStatus(plan?.status || 'em_andamento');
    }
  }, [open, plan]);

  const addAcao = () => setAcoes(p => [...p, { descricao: '', prazo: '', responsavel: '', status: 'pendente' }]);
  const removeAcao = (i) => setAcoes(p => p.filter((_, idx) => idx !== i));
  const updateAcao = (i, field, val) => setAcoes(p => p.map((a, idx) => idx === i ? { ...a, [field]: val } : a));

  const handleSaveEdit = async () => {
    setSaving(true);
    try {
      const payload = { objetivos, acoes: acoes.filter(a => a.descricao.trim()), status: planStatus };
      await base44.entities.PlanoAcao.update(plan.id, payload);
      onUpdate({ ...plan, ...payload });
      toast({ title: 'Plano atualizado!' });
      onClose();
    } catch {
      toast({ title: 'Erro ao atualizar', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNew = async () => {
    if (!objetivos.trim()) return;
    setSaving(true);
    try {
      const now = new Date();
      const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      await base44.entities.PlanoAcao.create({
        insightReportId: plan?.insightReportId || '',
        formId: formId || plan?.formId || '',
        formTitle: formTitle || plan?.formTitle || '',
        analysisSubjectName: evaluatorName,
        analysisType: analysisType || plan?.analysisType || 'Vendedor',
        period,
        objetivos,
        acoes: acoes.filter(a => a.descricao.trim()),
        status: planStatus,
        acompanhamentos: [],
        createdByUserId: '',
        createdByUserName: '',
      });
      toast({ title: 'Novo plano criado!' });
      onUpdate(null); // trigger reload
      onClose();
    } catch {
      toast({ title: 'Erro ao criar plano', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusOnly = async (newStatus) => {
    setSaving(true);
    try {
      await base44.entities.PlanoAcao.update(plan.id, { status: newStatus });
      onUpdate({ ...plan, status: newStatus });
      toast({ title: 'Status atualizado!' });
      onClose();
    } catch {
      toast({ title: 'Erro ao atualizar status', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const STATUS_CONFIG_LOCAL = {
    em_andamento: { label: 'Em Andamento', cls: 'bg-blue-100 text-blue-700 border-blue-200' },
    concluido:    { label: 'Concluído',    cls: 'bg-green-100 text-green-700 border-green-200' },
    cancelado:    { label: 'Cancelado',    cls: 'bg-red-100 text-red-700 border-red-200' },
  };

  const AcaoForm = ({ acoes, setAcoes, users, addAcao, removeAcao, updateAcao }) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-semibold text-slate-700">Ações</Label>
        <Button size="sm" variant="outline" onClick={addAcao} className="text-xs h-7"><Plus className="w-3 h-3 mr-1" /> Ação</Button>
      </div>
      {acoes.map((acao, idx) => (
        <div key={idx} className="grid grid-cols-12 gap-1.5 items-center bg-slate-50 p-2 rounded border">
          <Input className="col-span-5 text-xs h-7" placeholder="Descrição" value={acao.descricao} onChange={e => updateAcao(idx, 'descricao', e.target.value)} />
          <Input className="col-span-3 text-xs h-7" type="date" value={acao.prazo} onChange={e => updateAcao(idx, 'prazo', e.target.value)} />
          <select className="col-span-3 text-xs h-7 border rounded px-1 bg-white" value={acao.responsavel} onChange={e => updateAcao(idx, 'responsavel', e.target.value)}>
            <option value="">Responsável</option>
            {users.map(u => <option key={u.id} value={u.full_name}>{u.full_name}</option>)}
          </select>
          <button onClick={() => removeAcao(idx)} className="col-span-1 flex justify-center text-red-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      ))}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-indigo-800">
            <Target className="w-5 h-5" />
            {mode === 'menu' ? `Plano — ${evaluatorName}` : mode === 'edit' ? 'Atualizar Plano' : 'Novo Plano'}
          </DialogTitle>
        </DialogHeader>

        {mode === 'menu' && (
          <div className="space-y-3 pt-2">
            <p className="text-sm text-slate-500">Período: <strong>{plan?.period}</strong> · <Badge className={`text-xs border ${STATUS_CONFIG_LOCAL[plan?.status]?.cls}`}>{STATUS_CONFIG_LOCAL[plan?.status]?.label}</Badge></p>
            
            <div className="grid gap-2">
              <Button variant="outline" className="justify-start gap-2 h-11" onClick={() => setMode('edit')}>
                <Pencil className="w-4 h-4 text-indigo-600" /> Atualizar plano e ações
              </Button>

              <div>
                <p className="text-xs text-slate-500 mb-1.5 font-medium">Mudar status para:</p>
                <div className="flex gap-2 flex-wrap">
                  {Object.entries(STATUS_CONFIG_LOCAL).filter(([k]) => k !== plan?.status).map(([k, v]) => (
                    <Button key={k} size="sm" variant="outline" disabled={saving} onClick={() => handleStatusOnly(k)} className={`text-xs border ${v.cls}`}>
                      {saving ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
                      {v.label}
                    </Button>
                  ))}
                </div>
              </div>

              <Button variant="outline" className="justify-start gap-2 h-11 border-emerald-200 text-emerald-700 hover:bg-emerald-50" onClick={() => { setObjetivos(''); setAcoes([{ descricao: '', prazo: '', responsavel: '', status: 'pendente' }]); setPlanStatus('em_andamento'); setMode('new'); }}>
                <Plus className="w-4 h-4" /> Adicionar novo plano
              </Button>
            </div>
          </div>
        )}

        {(mode === 'edit' || mode === 'new') && (
          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-sm font-semibold text-slate-700">Status</Label>
              <select className="mt-1 w-full border rounded-md px-3 py-2 text-sm bg-white" value={planStatus} onChange={e => setPlanStatus(e.target.value)}>
                {Object.entries(STATUS_CONFIG_LOCAL).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-sm font-semibold text-slate-700">Objetivos</Label>
              <Textarea value={objetivos} onChange={e => setObjetivos(e.target.value)} className="mt-1 min-h-[80px] text-sm" placeholder="Objetivos do plano..." />
            </div>
            <AcaoForm acoes={acoes} setAcoes={setAcoes} users={users} addAcao={addAcao} removeAcao={removeAcao} updateAcao={updateAcao} />
            <div className="flex gap-2 justify-end border-t pt-3">
              <Button variant="outline" size="sm" onClick={() => setMode('menu')}>Voltar</Button>
              <Button size="sm" disabled={saving || !objetivos.trim()} onClick={mode === 'edit' ? handleSaveEdit : handleSaveNew} className="bg-indigo-600 hover:bg-indigo-700">
                {saving && <Loader2 className="w-3 h-3 animate-spin mr-1" />}
                {mode === 'edit' ? 'Salvar' : 'Criar Plano'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Evaluator Card ───────────────────────────────────────────────────────────
function EvaluatorCard({ evaluatorName, plans, onPlanUpdated }) {
  const [expanded, setExpanded] = useState(false);
  const [expandedPlanId, setExpandedPlanId] = useState(null);
  const [modalPlan, setModalPlan] = useState(null);

  const latestPlan = plans[0];
  const totalAcoes = plans.reduce((sum, p) => sum + (p.acoes?.length || 0), 0);
  const concluidasAcoes = plans.reduce((sum, p) => sum + (p.acoes?.filter(a => a.status === 'concluida').length || 0), 0);
  const hasEvolution = plans.some(p => p.evolutionAnalysis);
  const hasCoaching = plans.some(p => p.coachingSuggestions);

  const getEvolutionIndicator = (plan) => {
    if (!plan.evolutionAnalysis) return null;
    try {
      const data = JSON.parse(plan.evolutionAnalysis);
      // Simples heurística: se há retracoes com mais conteúdo que evolucoes → retração, senão → evolução
      const evoLen = (data.evolucoes || '').length;
      const retLen = (data.retracoes || '').length;
      return evoLen >= retLen ? 'up' : 'down';
    } catch { return null; }
  };

  const latestEvolution = latestPlan ? getEvolutionIndicator(latestPlan) : null;

  return (
    <>
    <Card className="border shadow-sm overflow-hidden hover:shadow-md transition-shadow">
      {/* Header — clicável */}
      <button
        className="w-full text-left"
        onClick={() => setExpanded(v => !v)}
      >
        <div className="p-4 flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
            <User className="w-5 h-5 text-indigo-600" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="font-semibold text-slate-800 truncate">{evaluatorName}</p>
              <div className="flex items-center gap-1.5 shrink-0">
                {latestEvolution === 'up' && <TrendingUp className="w-4 h-4 text-green-500" />}
                {latestEvolution === 'down' && <TrendingDown className="w-4 h-4 text-red-500" />}
                {latestPlan && (
                  <Badge className={`text-xs border ${STATUS_CONFIG[latestPlan.status]?.cls}`}>
                    {STATUS_CONFIG[latestPlan.status]?.label}
                  </Badge>
                )}
              </div>
            </div>

            {/* Resumo */}
            {latestPlan && (
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{latestPlan.objetivos}</p>
            )}

            {/* Métricas rápidas */}
            <div className="flex flex-wrap items-center gap-3 mt-2">
              <span className="flex items-center gap-1 text-xs text-slate-400">
                <History className="w-3 h-3" /> {plans.length} plano{plans.length !== 1 ? 's' : ''}
              </span>
              {totalAcoes > 0 && (
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <CheckCircle2 className="w-3 h-3 text-green-400" /> {concluidasAcoes}/{totalAcoes} ações
                </span>
              )}
              {hasEvolution && <span className="text-xs text-emerald-600 flex items-center gap-1"><BarChart2 className="w-3 h-3" /> Evolução</span>}
              {hasCoaching && <span className="text-xs text-purple-600 flex items-center gap-1"><Brain className="w-3 h-3" /> Coaching</span>}
            </div>

            {/* Mini barra de progresso */}
            {totalAcoes > 0 && (
              <div className="mt-2 h-1 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-green-500 rounded-full" style={{ width: `${Math.round((concluidasAcoes / totalAcoes) * 100)}%` }} />
              </div>
            )}
          </div>
          <div className="shrink-0 text-slate-400 mt-1">
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>
      </button>

      {/* Expanded: lista de planos */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="border-t divide-y">
              {plans.map(plan => (
                <div key={plan.id}>
                  {/* Plan row */}
                  <div className="flex items-center gap-1 px-4 py-3 hover:bg-slate-50 transition-colors">
                  <button
                    className="flex-1 text-left flex items-center justify-between gap-2"
                    onClick={() => setExpandedPlanId(v => v === plan.id ? null : plan.id)}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="text-left min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-slate-700">Período: {plan.period}</span>
                          <Badge className={`text-xs border ${STATUS_CONFIG[plan.status]?.cls}`}>{STATUS_CONFIG[plan.status]?.label}</Badge>
                          {getEvolutionIndicator(plan) === 'up' && <TrendingUp className="w-3.5 h-3.5 text-green-500" />}
                          {getEvolutionIndicator(plan) === 'down' && <TrendingDown className="w-3.5 h-3.5 text-red-500" />}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{plan.objetivos}</p>
                      </div>
                    </div>
                    {expandedPlanId === plan.id ? <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <ActionPlanPDFExport
                      plan={plan}
                      insightReport={{
                        analysisSubjectName: plan.analysisSubjectName,
                        formTitle: plan.formTitle,
                        period: plan.period,
                        analysisType: plan.analysisType,
                      }}
                    />
                    <button
                      onClick={() => setModalPlan(plan)}
                      className="p-1.5 rounded hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 transition-colors"
                      title="Gerenciar plano"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  </div>

                  {/* Plan detail */}
                  <AnimatePresence>
                    {expandedPlanId === plan.id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <PlanDetailExpanded plan={plan} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
      {modalPlan && (
        <PlanActionModal
          plan={modalPlan}
          open={!!modalPlan}
          onClose={() => setModalPlan(null)}
          evaluatorName={evaluatorName}
          onUpdate={() => {
            setModalPlan(null);
            if (onPlanUpdated) onPlanUpdated();
          }}
        />
      )}
    </>
  );
}

// ─── Main Overview Component ──────────────────────────────────────────────────
export default function ActionPlansOverview({ formId }) {
  const [planos, setPlanos] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const filter = formId ? { formId } : {};
      const data = await base44.entities.PlanoAcao.filter(filter, '-created_date', 100);
      setPlanos(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [formId]);

  // Agrupar por avaliador
  const grouped = planos.reduce((acc, plan) => {
    const key = plan.analysisSubjectName || 'Desconhecido';
    if (!acc[key]) acc[key] = [];
    acc[key].push(plan);
    return acc;
  }, {});

  const evaluators = Object.entries(grouped).sort((a, b) => a[0].localeCompare(b[0]));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-10">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-500 mr-2" />
        <span className="text-sm text-slate-500">Carregando planos de ação...</span>
      </div>
    );
  }

  if (evaluators.length === 0) {
    return (
      <div className="text-center py-10 text-slate-400">
        <Target className="w-10 h-10 mx-auto mb-2 opacity-30" />
        <p className="text-sm">Nenhum plano de ação encontrado{formId ? ' para este formulário' : ''}.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-indigo-600" />
          <h3 className="font-semibold text-slate-800">Planos de Ação por Avaliador</h3>
        </div>
        <Badge className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs">
          {evaluators.length} avaliador{evaluators.length !== 1 ? 'es' : ''}
        </Badge>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {evaluators.map(([name, plans]) => (
          <EvaluatorCard key={name} evaluatorName={name} plans={plans} onPlanUpdated={load} />
        ))}
      </div>
    </div>
  );
}