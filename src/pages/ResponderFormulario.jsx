import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CustomForm } from '@/entities/CustomForm';
import { Evaluation } from '@/entities/Evaluation';
import { Client } from '@/entities/Client';
import { User } from '@/entities/User';
import { UploadFile } from '@/integrations/Core';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/use-toast";
import { Progress } from "@/components/ui/progress";
import { 
  ArrowLeft, Send, Save, MapPin, AlertCircle, CheckCircle2, 
  Loader2, Store, WifiOff, CloudOff, Camera, FileText, 
  Hash, Check, X 
} from 'lucide-react';
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { motion, AnimatePresence } from 'framer-motion';
import { useFormPersistence } from '../components/hooks/useFormPersistence';
import { useNetworkStatus } from '../components/hooks/useNetworkStatus';
import offlineCacheManager from '../components/utils/offlineCacheManager';
import { cn } from "@/lib/utils";

// ─── Componente de pergunta individual ────────────────────────────────────────
function QuestionCard({ question, index, response, onChange, onBlur, fieldError, fieldValid, showValidation, uploadingPhoto, onPhotoUpload }) {
  const fileRef = React.useRef(null);
  const isAnswered = fieldValid;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
      className={cn(
        "bg-white rounded-2xl border-2 p-4 transition-all",
        showValidation && fieldError
          ? "border-red-200"
          : isAnswered
            ? "border-green-200 shadow-sm"
            : "border-slate-100"
      )}
    >
      {/* Header da pergunta */}
      <div className="flex items-start gap-3 mb-4">
        <div className={cn(
          "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-sm font-bold transition-colors",
          showValidation && fieldError
            ? "bg-red-100 text-red-600"
            : isAnswered
              ? "bg-green-100 text-green-600"
              : "bg-purple-100 text-purple-600"
        )}>
          {isAnswered ? <Check className="w-4 h-4" /> : index + 1}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-800 leading-snug">
            {question.text}
          </p>
          {question.required && (
            <span className="inline-flex items-center gap-1 text-xs text-red-500 mt-1">
              <AlertCircle className="w-3 h-3" /> Obrigatório
            </span>
          )}
        </div>
      </div>

      {/* Campo de resposta */}
      <div className="ml-12 space-y-3">

        {/* TEXT */}
        {question.type === 'text' && (
          <Input
            value={response?.answer || ''}
            onChange={e => onChange('answer', e.target.value)}
            onBlur={onBlur}
            placeholder="Digite sua resposta..."
            className={cn(
              "rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-400",
              showValidation && fieldError && "border-red-300 bg-red-50"
            )}
          />
        )}

        {/* TEXTAREA */}
        {question.type === 'textarea' && (
          <Textarea
            value={response?.answer || ''}
            onChange={e => onChange('answer', e.target.value)}
            onBlur={onBlur}
            placeholder="Digite sua resposta..."
            rows={3}
            className={cn(
              "rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-400 resize-none",
              showValidation && fieldError && "border-red-300 bg-red-50"
            )}
          />
        )}

        {/* NUMBER */}
        {question.type === 'number' && (
          <Input
            type="number"
            value={response?.answer || ''}
            onChange={e => onChange('answer', e.target.value)}
            onBlur={onBlur}
            placeholder="0"
            className={cn(
              "rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-400",
              showValidation && fieldError && "border-red-300 bg-red-50"
            )}
          />
        )}

        {/* DATE */}
        {question.type === 'date' && (
          <Input
            type="date"
            value={response?.answer || ''}
            onChange={e => onChange('answer', e.target.value)}
            onBlur={onBlur}
            className={cn(
              "rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-400",
              showValidation && fieldError && "border-red-300 bg-red-50"
            )}
          />
        )}

        {/* SELECT */}
        {question.type === 'select' && (
          <Select
            value={response?.answer || ''}
            onValueChange={val => { onChange('answer', val); onBlur(); }}
          >
            <SelectTrigger className={cn(
              "rounded-xl border-slate-200 bg-slate-50",
              showValidation && fieldError && "border-red-300 bg-red-50"
            )}>
              <SelectValue placeholder="Selecione uma opção..." />
            </SelectTrigger>
            <SelectContent>
              {question.options.map((opt, idx) => (
                <SelectItem key={idx} value={opt}>{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* CHECKLIST_PONTUACAO */}
        {question.type === 'checklist_pontuacao' && (
          <div className="space-y-2">
            {question.options.map((optStr, idx) => {
              try {
                const opt = JSON.parse(optStr);
                const selectedOptions = response?.answer ? JSON.parse(response.answer) : [];
                const isChecked = selectedOptions.includes(opt.text);

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const next = isChecked
                        ? selectedOptions.filter(t => t !== opt.text)
                        : [...selectedOptions, opt.text];
                      onChange('answer', JSON.stringify(next));
                      onBlur();
                    }}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all text-left",
                      isChecked
                        ? "border-purple-300 bg-purple-50"
                        : "border-slate-100 bg-white hover:border-purple-200"
                    )}
                  >
                    <div className={cn(
                      "w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all",
                      isChecked
                        ? "border-purple-600 bg-purple-600"
                        : "border-slate-300"
                    )}>
                      {isChecked && <Check className="w-3 h-3 text-white" />}
                    </div>
                    <span className={cn(
                      "flex-1 text-sm font-medium",
                      isChecked ? "text-purple-800" : "text-slate-700"
                    )}>
                      {opt.text}
                    </span>
                    {opt.includeInScore && (
                      <span className={cn(
                        "text-xs font-bold px-2.5 py-1 rounded-full",
                        isChecked
                          ? "bg-purple-600 text-white"
                          : "bg-slate-100 text-slate-500"
                      )}>
                        {opt.score} pts
                      </span>
                    )}
                  </button>
                );
              } catch (e) { return null; }
            })}
          </div>
        )}

        {/* CHECKLIST simples */}
        {question.type === 'checklist' && (
          <div className="space-y-2">
            {question.options.map((opt, idx) => {
              const selectedOptions = response?.answer ? JSON.parse(response.answer) : [];
              const isChecked = selectedOptions.includes(opt);

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const next = isChecked
                      ? selectedOptions.filter(t => t !== opt)
                      : [...selectedOptions, opt];
                    onChange('answer', JSON.stringify(next));
                    onBlur();
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all text-left",
                    isChecked
                      ? "border-purple-300 bg-purple-50"
                      : "border-slate-100 bg-white hover:border-purple-200"
                  )}
                >
                  <div className={cn(
                    "w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all",
                    isChecked ? "border-purple-600 bg-purple-600" : "border-slate-300"
                  )}>
                    {isChecked && <Check className="w-3 h-3 text-white" />}
                  </div>
                  <span className={cn(
                    "text-sm font-medium",
                    isChecked ? "text-purple-800" : "text-slate-700"
                  )}>
                    {opt}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Foto opcional */}
        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={e => onPhotoUpload(question.id, e.target.files[0])}
          />
          {response?.photoUrl ? (
            <div className="flex items-center gap-3">
              <img
                src={response.photoUrl}
                alt="Foto"
                className="w-14 h-14 object-cover rounded-xl border-2 border-green-200 cursor-pointer"
                onClick={() => window.open(response.photoUrl, '_blank')}
              />
              <div className="flex-1">
                <p className="text-xs font-medium text-green-700">Foto anexada</p>
                <button
                  onClick={() => onChange('photoUrl', null)}
                  className="text-xs text-red-400 hover:text-red-600 mt-0.5"
                >
                  Remover
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={uploadingPhoto}
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-2 text-xs text-slate-500 hover:text-purple-600 hover:bg-purple-50 px-3 py-2 rounded-xl border border-dashed border-slate-300 hover:border-purple-300 transition-all"
            >
              {uploadingPhoto ? (
                <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Enviando foto...</>
              ) : (
                <><Camera className="w-3.5 h-3.5" /> Adicionar foto (opcional)</>
              )}
            </button>
          )}
        </div>

        {/* Erro de validação */}
        {showValidation && fieldError && (
          <p className="flex items-center gap-1 text-red-500 text-xs">
            <AlertCircle className="w-3 h-3" /> {fieldError}
          </p>
        )}
      </div>
    </motion.div>
  );
}

// ─── Página principal ──────────────────────────────────────────────────────────
export default function ResponderFormulario() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isOnline, isOffline } = useNetworkStatus();

  const formId = searchParams.get('formId');
  const clientId = searchParams.get('clientId');

  const [form, setForm] = useState(null);
  const [client, setClient] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState({});
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [touchedFields, setTouchedFields] = useState({});
  const [showDraftSaved, setShowDraftSaved] = useState(false);

  const [formData, setFormData, clearFormData] = useFormPersistence(
    `form_progress_${formId}_${clientId}`,
    { responses: {}, gpsValidated: false }
  );

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        const [formRes, clientData, userData] = await Promise.all([
          CustomForm.get(formId),
          Client.get(clientId),
          User.me()
        ]);
        setForm(formRes);
        setClient(clientData);
        setCurrentUser(userData);

        if (!formData.responses || Object.keys(formData.responses).length === 0) {
          const initialResponses = {};
          formRes.questions.forEach(q => {
            initialResponses[q.id] = { answer: '', photoUrl: null, conditionalResponses: [] };
          });
          setFormData(prev => ({ ...prev, responses: initialResponses }));
        }
      } catch (err) {
        toast({ title: "Erro ao carregar formulário", description: err.message, variant: "destructive" });
      } finally {
        setIsLoading(false);
      }
    };
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formId, clientId]);

  const markFieldAsTouched = (questionId) => setTouchedFields(prev => ({ ...prev, [questionId]: true }));

  const getFieldError = (questionId) => {
    const question = form?.questions.find(q => q.id === questionId);
    if (!question?.required) return null;
    const answer = formData.responses[questionId]?.answer;
    if (!answer || (typeof answer === 'string' && !answer.trim()) || (Array.isArray(answer) && !answer.length))
      return 'Este campo é obrigatório';
    return null;
  };

  const isFieldValid = (questionId) => {
    const question = form?.questions.find(q => q.id === questionId);
    if (!question?.required) return true;
    const answer = formData.responses[questionId]?.answer;
    return !!(answer && (typeof answer === 'string' ? answer.trim() : true) && (Array.isArray(answer) ? answer.length > 0 : true));
  };

  const handleResponseChange = (questionId, field, value) => {
    setFormData(prev => ({
      ...prev,
      responses: { ...prev.responses, [questionId]: { ...prev.responses[questionId], [field]: value } }
    }));
    setShowDraftSaved(true);
    setTimeout(() => setShowDraftSaved(false), 2000);
  };

  const handlePhotoUpload = async (questionId, file) => {
    if (!file) return;
    setUploadingPhotos(prev => ({ ...prev, [questionId]: true }));
    try {
      const result = await UploadFile({ file });
      handleResponseChange(questionId, 'photoUrl', result.file_url);
    } catch {
      toast({ title: "Erro no upload", variant: "destructive" });
    } finally {
      setUploadingPhotos(prev => ({ ...prev, [questionId]: false }));
    }
  };

  const calculateScore = () => {
    let totalScore = 0;
    form.questions.forEach(question => {
      const response = formData.responses[question.id];
      if (question.type === 'checklist_pontuacao' && response?.answer) {
        try {
          const selected = JSON.parse(response.answer);
          question.options.forEach(optStr => {
            const opt = JSON.parse(optStr);
            if (selected.includes(opt.text) && opt.includeInScore) totalScore += parseFloat(opt.score) || 0;
          });
        } catch (e) {}
      }
    });
    return totalScore;
  };

  const validateForm = () => {
    const errors = [];
    form.questions.forEach(q => {
      if (q.required) {
        const answer = formData.responses[q.id]?.answer;
        if (!answer || (typeof answer === 'string' && !answer.trim()) || (Array.isArray(answer) && !answer.length))
          errors.push(`"${q.text}" é obrigatório`);
      }
    });
    if (client?.latitude && client?.longitude && !formData.gpsValidated)
      errors.push("É necessário validar o GPS antes de enviar");
    return errors;
  };

  const handleSubmit = async () => {
    // Marcar todos campos obrigatórios como tocados
    const allRequired = {};
    form.questions.forEach(q => { if (q.required) allRequired[q.id] = true; });
    setTouchedFields(allRequired);

    const errors = validateForm();
    if (errors.length > 0) {
      toast({ title: "Formulário incompleto", description: errors[0], variant: "destructive" });
      return;
    }

    setIsSaving(true);
    try {
      const responsesArray = form.questions.map(q => ({
        questionId: q.id,
        question_text: q.text,
        answer: formData.responses[q.id]?.answer || '',
        photoUrl: formData.responses[q.id]?.photoUrl || null,
        conditionalResponses: formData.responses[q.id]?.conditionalResponses || []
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
        salespersonName: client.salespersonName,
        evaluatorName: currentUser.full_name,
        evaluatorRole: currentUser.cargo || currentUser.tipo_usuario,
        evaluationDate: new Date().toISOString(),
        status: 'Enviada',
        score: calculateScore(),
        custom_form_responses: responsesArray,
        observations: ''
      };

      if (isOnline) {
        await Evaluation.create(evaluation);
        setSubmissionResult({ type: 'online' });
      } else {
        await offlineCacheManager.savePendingEvaluation(evaluation);
        setSubmissionResult({ type: 'offline' });
      }

      clearFormData();
      setShowSuccessModal(true);
    } catch (err) {
      toast({ title: "Erro ao enviar", description: err.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const progressPercentage = useMemo(() => {
    if (!form || !formData.responses) return 0;
    const answered = form.questions.filter(q => {
      const a = formData.responses[q.id]?.answer;
      return a && (typeof a === 'string' ? a.trim() : Array.isArray(a) ? a.length > 0 : true);
    }).length;
    return Math.round((answered / (form.questions.length || 1)) * 100);
  }, [form, formData.responses]);

  const requiredFieldsStatus = useMemo(() => {
    if (!form || !formData.responses) return { filled: 0, total: 0 };
    const required = form.questions.filter(q => q.required);
    return { filled: required.filter(q => isFieldValid(q.id)).length, total: required.length };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, formData.responses]);

  const canSubmit = useMemo(() => {
    if (!form) return false;
    const allFilled = form.questions.filter(q => q.required).every(q => isFieldValid(q.id));
    const gpsOk = !(client?.latitude && client?.longitude) || formData.gpsValidated;
    return allFilled && gpsOk;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, formData, client]);

  // ── Loading ────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="p-4 space-y-3">
        <Skeleton className="h-10 w-32 rounded-xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-16 rounded-2xl" />
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)}
      </div>
    );
  }

  if (!form || !client) {
    return (
      <div className="p-4">
        <Alert variant="destructive" className="rounded-2xl">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Formulário ou cliente não encontrado</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen pb-40">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center hover:bg-slate-200 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-800 truncate">{form.title}</p>
            <p className="text-xs text-slate-500 truncate">{client.fantasyName}</p>
          </div>
          {/* Progresso compacto */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-bold text-purple-600">{progressPercentage}%</span>
            <AnimatePresence>
              {showDraftSaved && (
                <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                  <Save className="w-3.5 h-3.5 text-green-500" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <Progress value={progressPercentage} className="h-1 mt-2 bg-purple-100 [&>*]:bg-purple-600" />
      </div>

      <div className="p-4 space-y-3">

        {/* Card do cliente */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-purple-500 to-indigo-500" />
          <div className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center shrink-0">
              <Store className="w-5 h-5 text-purple-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-800 truncate">{client.fantasyName}</p>
              <p className="text-xs text-slate-500">{client.city} · {client.state} · {client.channel}</p>
            </div>
            {requiredFieldsStatus.total > 0 && (
              <div className={cn(
                "text-xs font-semibold px-2.5 py-1 rounded-full",
                requiredFieldsStatus.filled === requiredFieldsStatus.total
                  ? "bg-green-100 text-green-700"
                  : "bg-amber-100 text-amber-700"
              )}>
                {requiredFieldsStatus.filled}/{requiredFieldsStatus.total}
              </div>
            )}
          </div>
        </div>

        {/* Indicador offline */}
        {isOffline && (
          <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3">
            <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
            <p className="text-xs text-amber-700">Você está offline. O formulário será salvo e sincronizado depois.</p>
          </div>
        )}

        {/* Perguntas */}
        <div className="space-y-3">
          {form.questions.map((question, index) => {
            const fieldError = touchedFields[question.id] ? getFieldError(question.id) : null;
            const fieldValid = isFieldValid(question.id);
            const showValidation = !!touchedFields[question.id] && question.required;

            return (
              <QuestionCard
                key={question.id}
                question={question}
                index={index}
                response={formData.responses[question.id]}
                onChange={(field, value) => handleResponseChange(question.id, field, value)}
                onBlur={() => markFieldAsTouched(question.id)}
                fieldError={fieldError}
                fieldValid={fieldValid}
                showValidation={showValidation}
                uploadingPhoto={uploadingPhotos[question.id]}
                onPhotoUpload={handlePhotoUpload}
              />
            );
          })}
        </div>
      </div>

      {/* Botão de envio sticky */}
      <div className="fixed bottom-[60px] left-0 right-0 z-30 bg-white border-t border-slate-100 px-4 py-3 shadow-lg">
        {!canSubmit && requiredFieldsStatus.total > 0 && (
          <p className="text-xs text-amber-600 text-center mb-2 flex items-center justify-center gap-1">
            <AlertCircle className="w-3 h-3" />
            Preencha todos os campos obrigatórios ({requiredFieldsStatus.filled}/{requiredFieldsStatus.total})
          </p>
        )}
        <Button
          onClick={handleSubmit}
          disabled={isSaving || !canSubmit}
          className={cn(
            "w-full h-12 rounded-2xl font-semibold text-sm",
            canSubmit
              ? "bg-purple-600 hover:bg-purple-700 text-white"
              : "bg-slate-200 text-slate-400"
          )}
        >
          {isSaving ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{isOffline ? 'Salvando...' : 'Enviando...'}</>
          ) : (
            <>{isOffline ? <CloudOff className="w-4 h-4 mr-2" /> : <Send className="w-4 h-4 mr-2" />}
            {isOffline ? 'Salvar para Enviar Depois' : 'Enviar Formulário'}</>
          )}
        </Button>
      </div>

      {/* Modal de Sucesso */}
      <Dialog open={showSuccessModal} onOpenChange={() => { setShowSuccessModal(false); navigate(-1); }}>
        <DialogContent className="sm:max-w-sm rounded-3xl">
          <DialogHeader className="text-center items-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className={cn(
                "w-20 h-20 rounded-full flex items-center justify-center mb-2",
                submissionResult?.type === 'online' ? "bg-green-100" : "bg-amber-100"
              )}
            >
              {submissionResult?.type === 'online'
                ? <CheckCircle2 className="w-10 h-10 text-green-600" />
                : <CloudOff className="w-10 h-10 text-amber-600" />}
            </motion.div>
            <DialogTitle className="text-lg font-bold">
              {submissionResult?.type === 'online' ? 'Formulário Enviado!' : 'Formulário Salvo!'}
            </DialogTitle>
            <DialogDescription className="text-center text-sm">
              {submissionResult?.type === 'online'
                ? 'Avaliação registrada com sucesso.'
                : 'Salvo localmente. Será enviado quando a conexão for restabelecida.'}
            </DialogDescription>
          </DialogHeader>
          <Button
            onClick={() => { setShowSuccessModal(false); navigate(-1); }}
            className="w-full h-12 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-semibold mt-2"
          >
            Continuar
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}