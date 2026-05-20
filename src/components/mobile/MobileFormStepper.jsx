import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft, ChevronRight, CheckCircle, Store,
  ChevronDown, ChevronUp, Building, Tag, MapPin, User,
  Calendar, Save, Check, Camera, Loader2, AlertCircle,
  Star, FileText
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UploadFile } from '@/integrations/Core';
import { cn } from '@/lib/utils';

// ─── Renderizador de campo de resposta ────────────────────────────────────────
function QuestionInput({ question, response, onResponseChange, onChecklistChange, onConditionalValueChange, onPhotoUpload, processQuestionOptions }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const handlePhoto = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const result = await UploadFile({ file });
      onPhotoUpload(question.id, result.file_url);
    } catch (e) {
      console.error('Erro upload:', e);
    } finally {
      setUploading(false);
    }
  };

  const currentAnswer = response?.answer;
  const processedOptions = processQuestionOptions(question);

  // TEXT / TEXTO_CURTO
  if (question.type === 'text' || question.type === 'texto_curto') {
    return (
      <Input
        value={currentAnswer || ''}
        onChange={e => onResponseChange(question.id, e.target.value)}
        placeholder="Digite sua resposta..."
        className="rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-400"
      />
    );
  }

  // TEXTAREA / TEXTO_LONGO
  if (question.type === 'textarea' || question.type === 'texto_longo') {
    return (
      <Textarea
        value={currentAnswer || ''}
        onChange={e => onResponseChange(question.id, e.target.value)}
        placeholder="Digite sua resposta..."
        rows={3}
        className="rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-400 resize-none"
      />
    );
  }

  // NUMBER
  if (question.type === 'number') {
    return (
      <Input
        type="number"
        value={currentAnswer || ''}
        onChange={e => onResponseChange(question.id, Number(e.target.value))}
        placeholder="0"
        className="rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-400"
      />
    );
  }

  // DATE
  if (question.type === 'date') {
    return (
      <Input
        type="date"
        value={currentAnswer || ''}
        onChange={e => onResponseChange(question.id, e.target.value)}
        className="rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-400"
      />
    );
  }

  // SELECT
  if (question.type === 'select') {
    return (
      <Select value={currentAnswer || ''} onValueChange={val => onResponseChange(question.id, val)}>
        <SelectTrigger className="rounded-xl border-slate-200 bg-slate-50">
          <SelectValue placeholder="Selecione uma opção..." />
        </SelectTrigger>
        <SelectContent>
          {question.options?.map(opt => (
            <SelectItem key={opt} value={opt}>{opt}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  // BOOLEAN
  if (question.type === 'boolean') {
    return (
      <div className="space-y-2">
        {[{ value: true, label: 'Sim' }, { value: false, label: 'Não' }].map(({ value, label }) => (
          <button
            key={label}
            type="button"
            onClick={() => onResponseChange(question.id, value)}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all text-left",
              currentAnswer === value
                ? "border-purple-300 bg-purple-50"
                : "border-slate-100 bg-white hover:border-purple-200"
            )}
          >
            <div className={cn(
              "w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
              currentAnswer === value ? "border-purple-600 bg-purple-600" : "border-slate-300"
            )}>
              {currentAnswer === value && <div className="w-2 h-2 rounded-full bg-white" />}
            </div>
            <span className={cn("text-sm font-medium", currentAnswer === value ? "text-purple-800" : "text-slate-700")}>
              {label}
            </span>
          </button>
        ))}
      </div>
    );
  }

  // CHECKLIST / MULTI_SELECT
  if (question.type === 'checklist' || question.type === 'multi_select') {
    return (
      <div className="space-y-2">
        {question.options?.map((opt) => {
          const selected = Array.isArray(currentAnswer) && currentAnswer.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => {
                const arr = Array.isArray(currentAnswer) ? currentAnswer : [];
                onResponseChange(question.id, selected ? arr.filter(v => v !== opt) : [...arr, opt]);
              }}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all text-left",
                selected ? "border-purple-300 bg-purple-50" : "border-slate-100 bg-white hover:border-purple-200"
              )}
            >
              <div className={cn(
                "w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all",
                selected ? "border-purple-600 bg-purple-600" : "border-slate-300"
              )}>
                {selected && <Check className="w-3 h-3 text-white" />}
              </div>
              <span className={cn("text-sm font-medium", selected ? "text-purple-800" : "text-slate-700")}>{opt}</span>
            </button>
          );
        })}
      </div>
    );
  }

  // CHECKLIST_PONTUACAO
  if (question.type === 'checklist_pontuacao') {
    const selected = Array.isArray(currentAnswer) ? currentAnswer : [];
    const currentScore = processedOptions
      .filter(opt => selected.includes(opt.text))
      .reduce((sum, opt) => sum + (parseFloat(opt.score) || 0), 0);

    return (
      <div className="space-y-2">
        {processedOptions.map((opt, idx) => {
          const isChecked = selected.includes(opt.text);
          return (
            <div key={idx}>
              <button
                type="button"
                onClick={() => onChecklistChange(question.id, opt.text, !isChecked)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all text-left",
                  isChecked ? "border-purple-300 bg-purple-50" : "border-slate-100 bg-white hover:border-purple-200"
                )}
              >
                <div className={cn(
                  "w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all",
                  isChecked ? "border-purple-600 bg-purple-600" : "border-slate-300"
                )}>
                  {isChecked && <Check className="w-3 h-3 text-white" />}
                </div>
                <span className={cn("flex-1 text-sm font-medium", isChecked ? "text-purple-800" : "text-slate-700")}>
                  {opt.text}
                </span>
                <span className={cn(
                  "text-xs font-bold px-2.5 py-1 rounded-full shrink-0 transition-all",
                  isChecked ? "bg-purple-600 text-white" : "bg-slate-100 text-slate-500"
                )}>
                  {opt.score} pts
                </span>
              </button>
              {/* Campo condicional */}
              {isChecked && opt.conditionalField && (
                <div className="ml-10 mt-2 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <p className="text-xs font-medium text-amber-800 mb-2">Info adicional para "{opt.text}":</p>
                  <Textarea
                    placeholder="Forneça mais detalhes..."
                    value={response?.conditionalValues?.[opt.text] || ''}
                    onChange={e => onConditionalValueChange(question.id, opt.text, e.target.value)}
                    rows={2}
                    className="rounded-xl border-amber-300 bg-white text-sm resize-none"
                  />
                </div>
              )}
            </div>
          );
        })}
        {processedOptions.length > 0 && (
          <div className="flex items-center justify-between bg-purple-50 border border-purple-100 rounded-xl px-4 py-2.5 mt-1">
            <span className="text-xs font-medium text-purple-700">Pontuação desta pergunta</span>
            <span className="text-sm font-bold text-purple-700">{currentScore} pts</span>
          </div>
        )}
      </div>
    );
  }

  // RATING_STARS
  if (question.type === 'rating_stars') {
    return (
      <div className="flex items-center gap-2">
        {[1, 2, 3, 4, 5].map(star => (
          <button key={star} type="button" onClick={() => onResponseChange(question.id, star)}>
            <Star className={cn(
              "w-9 h-9 transition-colors",
              star <= (currentAnswer || 0) ? "fill-yellow-400 text-yellow-400" : "text-slate-200 hover:text-yellow-300"
            )} />
          </button>
        ))}
        <span className="ml-1 text-sm text-slate-600">({currentAnswer || 0}/5)</span>
      </div>
    );
  }

  // RATING_SCALE
  if (question.type === 'rating_scale') {
    return (
      <div className="space-y-3">
        <input
          type="range" min="1" max="10"
          value={currentAnswer || 1}
          onChange={e => onResponseChange(question.id, Number(e.target.value))}
          className="w-full accent-purple-600"
        />
        <div className="flex justify-between text-xs text-slate-500">
          <span>1</span>
          <span className="font-semibold text-purple-600 text-base">{currentAnswer || 1}</span>
          <span>10</span>
        </div>
      </div>
    );
  }

  // PHOTO
  if (question.type === 'photo') {
    return (
      <div>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden"
          onChange={e => handlePhoto(e.target.files[0])} />
        {response?.photoUrl ? (
          <div className="flex items-center gap-3">
            <img src={response.photoUrl} alt="foto" className="w-16 h-16 object-cover rounded-xl border-2 border-green-200 cursor-pointer"
              onClick={() => window.open(response.photoUrl, '_blank')} />
            <div>
              <p className="text-xs font-medium text-green-700">Foto anexada</p>
              <button onClick={() => onPhotoUpload(question.id, null)} className="text-xs text-red-400 hover:text-red-600 mt-0.5">Remover</button>
            </div>
          </div>
        ) : (
          <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 text-sm text-slate-600 hover:text-purple-600 bg-slate-50 hover:bg-purple-50 border-2 border-dashed border-slate-300 hover:border-purple-300 transition-all px-4 py-3 rounded-xl w-full justify-center">
            {uploading ? <><Loader2 className="w-4 h-4 animate-spin" /> Enviando...</> : <><Camera className="w-4 h-4" /> Tirar Foto</>}
          </button>
        )}
      </div>
    );
  }

  return null;
}

// ─── Componente principal ──────────────────────────────────────────────────────
export default function MobileFormStepper({
  questions,
  responses,
  onResponseChange,
  onChecklistChange,
  onConditionalValueChange,
  onPhotoUpload,
  processQuestionOptions,
  isFormValid,
  isSubmitting,
  onSubmit,
  onBack,
  clientName,
  formTitle,
  clientData,
}) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [showClientInfo, setShowClientInfo] = useState(false);

  const visibleQuestions = questions; // Conditional filtering can be added if needed
  const total = visibleQuestions.length;
  const current = visibleQuestions[currentIdx];
  const progress = total > 0 ? ((currentIdx + 1) / total) * 100 : 0;

  const isLastStep = currentIdx === total - 1;
  const goNext = () => { if (currentIdx < total - 1) setCurrentIdx(i => i + 1); };
  const goPrev = () => { if (currentIdx > 0) setCurrentIdx(i => i - 1); };

  const isCurrentAnswered = () => {
    if (!current) return true;
    const resp = responses[current.id];
    const answer = resp?.answer;
    if (!current.required) return true;
    if (Array.isArray(answer)) return answer.length > 0;
    return answer !== undefined && answer !== null && answer !== '';
  };

  const answeredCount = visibleQuestions.filter(q => {
    const a = responses[q.id]?.answer;
    return a !== undefined && a !== null && a !== '' && (!Array.isArray(a) || a.length > 0);
  }).length;

  if (!current) return null;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Header fixo */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-100 shadow-sm px-4 py-3">
        <div className="flex items-center justify-between mb-2">
          <button
            onClick={onBack}
            className="flex items-center gap-1 text-purple-600 font-semibold text-sm"
          >
            <ChevronLeft className="w-5 h-5" /> Voltar
          </button>
          <span className="text-sm font-medium text-slate-500">
            {currentIdx + 1} de {total}
          </span>
        </div>

        <Progress value={progress} className="h-1.5 mb-2 bg-purple-100 [&>*]:bg-purple-600" />

        <p className="text-xs text-slate-500 truncate">{formTitle} • {clientName}</p>

        {/* Info do PDV colapsável */}
        <button
          onClick={() => setShowClientInfo(v => !v)}
          className="w-full mt-2.5 flex items-center justify-between px-3 py-2 bg-purple-50 border border-purple-100 rounded-xl text-purple-700 text-xs font-medium"
        >
          <div className="flex items-center gap-2">
            <Store className="w-3.5 h-3.5" />
            <span>Informações do PDV</span>
          </div>
          {showClientInfo ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        <AnimatePresence>
          {showClientInfo && clientData && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-2 p-3 bg-purple-50 border border-purple-100 rounded-xl grid grid-cols-2 gap-2 text-xs">
                {[
                  { icon: Building, label: 'Razão Social', value: clientData.companyName },
                  { icon: Store, label: 'Fantasia', value: clientData.fantasyName },
                  { icon: Tag, label: 'Canal', value: clientData.channel },
                  { icon: MapPin, label: 'Cidade', value: clientData.city ? `${clientData.city} - ${clientData.state}` : null },
                  { icon: User, label: 'Vendedor', value: clientData.salespersonName },
                  { icon: Calendar, label: 'Frequência', value: clientData.frequenciaVisita },
                ].map(({ icon: Icon, label, value }) => value ? (
                  <div key={label} className="flex items-start gap-1.5">
                    <Icon className="w-3 h-3 text-purple-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-slate-500">{label}</p>
                      <p className="text-slate-800 font-medium">{value}</p>
                    </div>
                  </div>
                ) : null)}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Dots de navegação */}
      <div className="flex justify-center gap-1.5 py-3 px-4 overflow-x-auto">
        {visibleQuestions.map((q, idx) => {
          const answered = (() => {
            const a = responses[q.id]?.answer;
            return a !== undefined && a !== null && a !== '' && (!Array.isArray(a) || a.length > 0);
          })();
          const active = idx === currentIdx;
          return (
            <button
              key={q.id}
              onClick={() => setCurrentIdx(idx)}
              className={cn(
                "h-2.5 rounded-full transition-all",
                active ? "w-7 bg-purple-600" : answered ? "w-5 bg-green-400" : "w-5 bg-slate-200"
              )}
            />
          );
        })}
      </div>

      {/* Pergunta atual */}
      <div className="flex-1 px-4 pb-40">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIdx}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.18 }}
          >
            <div className={cn(
              "bg-white rounded-2xl border-2 p-4 transition-all",
              isCurrentAnswered() && responses[current.id]?.answer !== undefined
                ? "border-green-200 shadow-sm"
                : "border-slate-100"
            )}>
              {/* Header da pergunta */}
              <div className="flex items-start gap-3 mb-4">
                <div className={cn(
                  "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-sm font-bold",
                  isCurrentAnswered() && responses[current.id]?.answer !== undefined
                    ? "bg-green-100 text-green-600"
                    : "bg-purple-100 text-purple-600"
                )}>
                  {isCurrentAnswered() && responses[current.id]?.answer !== undefined
                    ? <Check className="w-4 h-4" />
                    : currentIdx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 leading-snug">
                    {current.text}
                  </p>
                  {current.required && (
                    <span className="inline-flex items-center gap-1 text-xs text-red-500 mt-1">
                      <AlertCircle className="w-3 h-3" /> Obrigatório
                    </span>
                  )}
                </div>
              </div>

              {/* Input de resposta */}
              <div className="ml-12">
                <QuestionInput
                  question={current}
                  response={responses[current.id]}
                  onResponseChange={onResponseChange}
                  onChecklistChange={onChecklistChange}
                  onConditionalValueChange={onConditionalValueChange}
                  onPhotoUpload={onPhotoUpload}
                  processQuestionOptions={processQuestionOptions}
                />
              </div>
            </div>

            {/* Contador de progresso */}
            <div className="flex items-center justify-between mt-3 px-1">
              <div className="flex items-center gap-1.5 text-xs text-green-600">
                <Save className="w-3 h-3" />
                <span>{answeredCount}/{total} respondidas</span>
              </div>
              {current.type === 'checklist_pontuacao' && (
                <div className="text-xs text-purple-600 font-semibold">
                  Pontuação total: {questions
                    .filter(q => q.type === 'checklist_pontuacao')
                    .reduce((total, q) => {
                      const opts = processQuestionOptions(q);
                      const selected = Array.isArray(responses[q.id]?.answer) ? responses[q.id].answer : [];
                      return total + opts.filter(o => selected.includes(o.text)).reduce((s, o) => s + (parseFloat(o.score) || 0), 0);
                    }, 0)} pts
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer: Anterior / Próximo / Finalizar */}
      <div className="fixed bottom-[60px] left-0 right-0 z-30 bg-white border-t border-slate-100 shadow-lg px-4 py-3">
        <div className="flex items-center gap-3">
          {/* Botão Anterior */}
          <button
            onClick={goPrev}
            disabled={currentIdx === 0}
            className={cn(
              "flex-1 h-12 rounded-2xl border-2 flex items-center justify-center gap-2 text-sm font-semibold transition-all",
              currentIdx === 0
                ? "border-slate-100 text-slate-300 bg-slate-50 cursor-not-allowed"
                : "border-slate-200 text-slate-600 bg-white hover:bg-slate-50"
            )}
          >
            <ChevronLeft className="w-4 h-4" /> Anterior
          </button>

          {/* Botão Próximo / Finalizar */}
          {isLastStep ? (
            <button
              onClick={onSubmit}
              disabled={isSubmitting || !isFormValid}
              className={cn(
                "flex-1 h-12 rounded-2xl flex items-center justify-center gap-2 text-sm font-semibold text-white transition-all",
                isFormValid && !isSubmitting
                  ? "bg-green-600 hover:bg-green-700 shadow-md"
                  : "bg-slate-200 text-slate-400 cursor-not-allowed"
              )}
            >
              {isSubmitting
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Enviando...</>
                : <><CheckCircle className="w-4 h-4" /> Finalizar</>}
            </button>
          ) : (
            <button
              onClick={goNext}
              className="flex-1 h-12 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center gap-2 text-sm font-semibold shadow-md transition-all"
            >
              Próximo <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Aviso campos obrigatórios */}
        {!isFormValid && isLastStep && (
          <p className="text-xs text-amber-600 text-center mt-2 flex items-center justify-center gap-1">
            <AlertCircle className="w-3 h-3" />
            Preencha todos os campos obrigatórios para finalizar
          </p>
        )}
      </div>
    </div>
  );
}