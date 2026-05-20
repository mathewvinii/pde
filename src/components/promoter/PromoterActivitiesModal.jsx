import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CustomForm } from '@/entities/CustomForm';
import { Evaluation } from '@/entities/Evaluation';
import { UploadFile } from '@/integrations/Core';
import { useNetworkStatus } from '@/components/hooks/useNetworkStatus';
import { useToast } from '@/components/ui/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ClipboardList, CheckCircle2, ChevronRight, ChevronLeft,
  Loader2, Send, X, FileText, AlertCircle, Camera, Check
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import offlineCacheManager from '@/components/utils/offlineCacheManager';

// Componente de resposta a uma pergunta
function QuestionField({ question, response, onChange }) {
  const fileRef = React.useRef(null);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const handlePhoto = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const result = await UploadFile({ file });
      onChange('photoUrl', result.file_url);
    } catch {
      toast({ title: 'Erro no upload', variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-start gap-2">
        <p className="text-sm font-medium text-slate-800 leading-snug flex-1">{question.text}</p>
        {question.required && <span className="text-red-500 text-xs shrink-0 mt-0.5">*</span>}
      </div>

      {(question.type === 'texto_curto' || question.type === 'text') && (
        <Input
          value={response?.answer || ''}
          onChange={e => onChange('answer', e.target.value)}
          placeholder="Sua resposta..."
          className="rounded-xl border-slate-200 bg-slate-50 focus:bg-white text-sm"
        />
      )}

      {(question.type === 'texto_longo' || question.type === 'textarea') && (
        <Textarea
          value={response?.answer || ''}
          onChange={e => onChange('answer', e.target.value)}
          placeholder="Sua resposta..."
          rows={3}
          className="rounded-xl border-slate-200 bg-slate-50 focus:bg-white text-sm resize-none"
        />
      )}

      {question.type === 'number' && (
        <Input
          type="number"
          value={response?.answer || ''}
          onChange={e => onChange('answer', e.target.value)}
          className="rounded-xl border-slate-200 bg-slate-50 text-sm"
        />
      )}

      {question.type === 'date' && (
        <Input
          type="date"
          value={response?.answer || ''}
          onChange={e => onChange('answer', e.target.value)}
          className="rounded-xl border-slate-200 bg-slate-50 text-sm"
        />
      )}

      {question.type === 'select' && (
        <Select value={response?.answer || ''} onValueChange={val => onChange('answer', val)}>
          <SelectTrigger className="rounded-xl border-slate-200 bg-slate-50 text-sm">
            <SelectValue placeholder="Selecione..." />
          </SelectTrigger>
          <SelectContent>
            {(question.options || []).map((opt, i) => (
              <SelectItem key={i} value={opt}>{opt}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {question.type === 'checklist' && (
        <div className="space-y-2">
          {(question.options || []).map((opt, i) => {
            const selected = response?.answer ? JSON.parse(response.answer) : [];
            const isChecked = selected.includes(opt);
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  const next = isChecked ? selected.filter(t => t !== opt) : [...selected, opt];
                  onChange('answer', JSON.stringify(next));
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border-2 text-left transition-all text-sm",
                  isChecked ? "border-purple-300 bg-purple-50" : "border-slate-100 bg-white hover:border-purple-200"
                )}
              >
                <div className={cn(
                  "w-4 h-4 rounded border-2 flex items-center justify-center shrink-0",
                  isChecked ? "border-purple-600 bg-purple-600" : "border-slate-300"
                )}>
                  {isChecked && <Check className="w-2.5 h-2.5 text-white" />}
                </div>
                <span className={isChecked ? "text-purple-800 font-medium" : "text-slate-700"}>{opt}</span>
              </button>
            );
          })}
        </div>
      )}

      {question.type === 'photo' && (
        <div>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden"
            onChange={e => handlePhoto(e.target.files[0])} />
          {response?.photoUrl ? (
            <div className="flex items-center gap-3">
              <img src={response.photoUrl} alt="Foto" className="w-14 h-14 object-cover rounded-xl border-2 border-green-200" />
              <button onClick={() => onChange('photoUrl', null)} className="text-xs text-red-400 hover:text-red-600">Remover</button>
            </div>
          ) : (
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-2 text-xs text-slate-500 hover:text-purple-600 px-3 py-2 rounded-xl border border-dashed border-slate-300 hover:border-purple-300 transition-all"
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
              {uploading ? 'Enviando...' : 'Tirar foto'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Card de uma atividade/formulário
function ActivityCard({ form, index, isActive, isDone, onClick }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 p-4 rounded-2xl border-2 transition-all text-left",
        isDone
          ? "border-green-200 bg-green-50"
          : isActive
            ? "border-purple-300 bg-purple-50"
            : "border-slate-100 bg-white hover:border-purple-200"
      )}
    >
      <div className={cn(
        "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-sm font-bold",
        isDone ? "bg-green-100 text-green-600" : isActive ? "bg-purple-100 text-purple-600" : "bg-slate-100 text-slate-500"
      )}>
        {isDone ? <CheckCircle2 className="w-4 h-4" /> : index + 1}
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm font-semibold truncate", isDone ? "text-green-800" : "text-slate-800")}>
          {form.title}
        </p>
        <p className="text-xs text-slate-500">{form.questions?.length || 0} perguntas</p>
      </div>
      {isDone ? (
        <Badge className="bg-green-100 text-green-700 text-xs shrink-0">Concluída</Badge>
      ) : (
        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
      )}
    </button>
  );
}

export default function PromoterActivitiesModal({ isOpen, onClose, client, currentUser, agendaId, evaluationId, onAllDone }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeIdx, setActiveIdx] = useState(null); // null = lista, number = formulário ativo
  const [responses, setResponses] = useState({}); // { [formId]: { [questionId]: { answer, photoUrl } } }
  const [doneForms, setDoneForms] = useState(new Set());
  const [saving, setSaving] = useState(false);
  const { isOnline } = useNetworkStatus();
  const { toast } = useToast();

  useEffect(() => {
    if (!isOpen || !client) return;
    const load = async () => {
      setLoading(true);
      try {
        const allForms = await CustomForm.filter({ status: 'ativo', isPromoterActivity: true });
        // Filtrar por estado e revenda compatíveis com o cliente
        const filtered = allForms.filter(form => {
          const stateOk = !form.state || form.state === 'Todos' || form.state === client.state;
          const revendaOk = !form.resaleIds || form.resaleIds.length === 0 || form.resaleIds.includes(client.revendaId);
          return stateOk && revendaOk;
        });
        setActivities(filtered);
        // Inicializar respostas
        const init = {};
        filtered.forEach(f => {
          init[f.id] = {};
          (f.questions || []).forEach(q => {
            init[f.id][q.id] = { answer: '', photoUrl: null, conditionalResponses: [] };
          });
        });
        setResponses(init);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isOpen, client]);

  const handleResponseChange = (formId, questionId, field, value) => {
    setResponses(prev => ({
      ...prev,
      [formId]: {
        ...prev[formId],
        [questionId]: { ...prev[formId]?.[questionId], [field]: value }
      }
    }));
  };

  const handleSubmitActivity = async (form) => {
    const formResponses = responses[form.id] || {};
    // Validar obrigatórias
    const missing = (form.questions || []).filter(q => {
      if (!q.required) return false;
      const a = formResponses[q.id]?.answer;
      return !a || (typeof a === 'string' && !a.trim());
    });
    if (missing.length > 0) {
      toast({ title: 'Campo obrigatório', description: `"${missing[0].text}" é obrigatório.`, variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      const responsesArray = (form.questions || []).map(q => ({
        questionId: q.id,
        question_text: q.text,
        answer: formResponses[q.id]?.answer || '',
        photoUrl: formResponses[q.id]?.photoUrl || null,
        conditionalResponses: formResponses[q.id]?.conditionalResponses || []
      }));

      const evaluation = {
        evaluationType: 'Custom',
        formId: form.id,
        formTitle: form.title,
        clientId: client.id,
        clientName: client.fantasyName,
        clientLatitude: client.latitude,
        clientLongitude: client.longitude,
        state: client.state,
        channel: client.channel,
        resaleName: client.resaleName,
        clientType: client.prioritizationMatrix,
        evaluatorName: currentUser?.full_name,
        evaluatorNickname: currentUser?.apelido,
        evaluatorRole: currentUser?.cargo || currentUser?.tipo_usuario,
        evaluationDate: new Date().toISOString().split('T')[0],
        status: 'Enviada',
        score: 0,
        custom_form_responses: responsesArray,
        observations: `Atividade do Promotor — Agenda: ${agendaId || ''}`
      };

      if (isOnline) {
        await Evaluation.create(evaluation);
      } else {
        await offlineCacheManager.savePendingEvaluation(evaluation);
      }

      setDoneForms(prev => new Set([...prev, form.id]));
      setActiveIdx(null);
      toast({ title: 'Atividade concluída!', variant: 'success' });
    } catch (err) {
      toast({ title: 'Erro ao salvar', description: err.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const allDone = activities.length > 0 && doneForms.size >= activities.length;

  const activeForm = activeIdx !== null ? activities[activeIdx] : null;

  const progressPct = activities.length > 0 ? Math.round((doneForms.size / activities.length) * 100) : 0;

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="max-w-lg w-full h-[calc(100vh-2rem)] max-h-[700px] flex flex-col p-0 rounded-3xl overflow-hidden">
        {/* Header */}
        <DialogHeader className="px-5 pt-5 pb-3 border-b border-slate-100 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {activeIdx !== null && (
                <button onClick={() => setActiveIdx(null)} className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center hover:bg-slate-200 transition-colors">
                  <ChevronLeft className="w-4 h-4 text-slate-600" />
                </button>
              )}
              <div>
                <DialogTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-purple-600" />
                  {activeIdx !== null ? activeForm?.title : 'Atividades do Promotor'}
                </DialogTitle>
                <p className="text-xs text-slate-500 mt-0.5">{client?.fantasyName}</p>
              </div>
            </div>
            {activeIdx === null && (
              <button onClick={onClose} className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center hover:bg-slate-200 transition-colors">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            )}
          </div>

          {activeIdx === null && activities.length > 0 && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>{doneForms.size} de {activities.length} concluídas</span>
                <span>{progressPct}%</span>
              </div>
              <Progress value={progressPct} className="h-1.5 bg-slate-100 [&>*]:bg-purple-600" />
            </div>
          )}
        </DialogHeader>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-12 h-12 text-slate-200 mx-auto mb-3" />
              <p className="text-slate-500 text-sm font-medium">Nenhuma atividade pendente</p>
              <p className="text-slate-400 text-xs mt-1">Não há formulários de atividade do promotor ativos para esta revenda/estado.</p>
            </div>
          ) : activeIdx === null ? (
            // Lista de atividades
            <div className="space-y-3">
              {allDone && (
                <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-2xl px-4 py-3 mb-4">
                  <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                  <p className="text-xs text-green-700 font-semibold">Todas as atividades concluídas! Visita finalizada.</p>
                </div>
              )}
              {activities.map((form, i) => (
                <ActivityCard
                  key={form.id}
                  form={form}
                  index={i}
                  isActive={false}
                  isDone={doneForms.has(form.id)}
                  onClick={() => !doneForms.has(form.id) && setActiveIdx(i)}
                />
              ))}
            </div>
          ) : (
            // Formulário ativo
            <AnimatePresence mode="wait">
              <motion.div
                key={activeForm.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                {(activeForm.questions || []).map((q, qi) => (
                  <div key={q.id} className={cn(
                    "bg-white rounded-2xl border-2 p-4",
                    responses[activeForm.id]?.[q.id]?.answer ? "border-green-100" : "border-slate-100"
                  )}>
                    <QuestionField
                      question={q}
                      response={responses[activeForm.id]?.[q.id]}
                      onChange={(field, value) => handleResponseChange(activeForm.id, q.id, field, value)}
                    />
                  </div>
                ))}
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        {/* Footer */}
        {activeIdx !== null && (
          <div className="px-5 py-4 border-t border-slate-100 flex-shrink-0">
            <Button
              onClick={() => handleSubmitActivity(activeForm)}
              disabled={saving}
              className="w-full h-12 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-semibold"
            >
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
              {saving ? 'Salvando...' : 'Concluir Atividade'}
            </Button>
          </div>
        )}

        {activeIdx === null && allDone && (
          <div className="px-5 py-4 border-t border-slate-100 flex-shrink-0">
            <Button
              onClick={() => { onAllDone && onAllDone(); onClose(); }}
              className="w-full h-12 rounded-2xl bg-green-600 hover:bg-green-700 text-white font-semibold"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" /> Finalizar Visita
            </Button>
          </div>
        )}

        {activeIdx === null && !allDone && activities.length > 0 && (
          <div className="px-5 py-4 border-t border-slate-100 flex-shrink-0">
            <Button
              onClick={onClose}
              variant="outline"
              className="w-full h-10 rounded-2xl text-slate-600 text-sm"
            >
              Fazer depois
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}