import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Revenda } from '@/entities/Revenda';
import { CustomForm } from '@/entities/CustomForm';
import {
    Loader2, Plus, Trash, Save, X, ArrowUp, ArrowDown, AlertCircle,
    FileText, Star, ImageIcon, CalendarDays, ListChecks, Hash, TextCursorInput,
    ChevronDown,
    SlidersHorizontal,
    Settings,
    Link,
    Eye, EyeOff,
    Download,
    LayoutTemplate
} from 'lucide-react';
import { MultiSelect } from "@/components/ui/multi-select";
import { useToast } from "@/components/ui/use-toast";
import { motion, AnimatePresence } from 'framer-motion';
import AIContentAssistant from '../ai/AIContentAssistant';
import DragDropQuestionEditor from './DragDropQuestionEditor';
import FormTemplateManager from './FormTemplateManager';

const QUESTION_TYPES = [
  { value: 'texto_curto', label: 'Texto Curto', icon: <TextCursorInput size={16} className="mr-2 text-slate-500"/> },
  { value: 'texto_longo', label: 'Texto Longo', icon: <FileText size={16} className="mr-2 text-slate-500"/> },
  { value: 'checklist', label: 'Checklist (Múltipla Escolha)', icon: <ListChecks size={16} className="mr-2 text-slate-500"/> },
  { value: 'checklist_pontuacao', label: 'Checklist com Pontuação', icon: <ListChecks size={16} className="mr-2 text-slate-500"/> },
  { value: 'select', label: 'Seleção Única', icon: <ChevronDown size={16} className="mr-2 text-slate-500"/> },
  { value: 'multi_select', label: 'Seleção Múltipla (Dropdown)', icon: <ListChecks size={16} className="mr-2 text-slate-500"/> },
  { value: 'number', label: 'Número', icon: <Hash size={16} className="mr-2 text-slate-500"/> },
  { value: 'date', label: 'Data', icon: <CalendarDays size={16} className="mr-2 text-slate-500"/> },
  { value: 'photo', label: 'Foto (Câmera)', icon: <ImageIcon size={16} className="mr-2 text-slate-500"/> },
  { value: 'rating_stars', label: 'Classificação (Estrelas 1-5)', icon: <Star size={16} className="mr-2 text-slate-500"/> },
  { value: 'rating_scale', label: 'Nota (Escala 0-10)', icon: <SlidersHorizontal size={16} className="mr-2 text-slate-500"/> },
];

const STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO', 'Todos'
];

const generateUniqueId = () => `q_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 9)}`;

const initialFormState = {
  title: '',
  description: '',
  state: '',
  resaleIds: [],
  status: 'ativo',
  questions: []
};

// Componente interno para cada pergunta
const QuestionEditor = ({ question, index, totalQuestions, onQuestionChange, onRemoveQuestion, onMoveQuestion, allQuestions }) => {
  const [showConditionals, setShowConditionals] = useState(false);

  const handleLocalChange = (field, value) => {
    if (field === 'type' && question.type !== value) {
      // If type is changing, reset options to prevent type mismatches
      onQuestionChange(question.id, field, value);
      if (['checklist', 'select', 'multi_select', 'checklist_pontuacao'].includes(value)) {
        // Initializes options with the correct structure or simply resets them
        onQuestionChange(question.id, 'options', []);
      } else {
        onQuestionChange(question.id, 'options', []); // Ensure options are cleared if not needed
      }
    } else {
      onQuestionChange(question.id, field, value);
    }
  };

  const handleConditionalChange = (ruleIndex, field, value) => {
    const updatedRules = [...(question.conditionalRules || [])];
    updatedRules[ruleIndex] = { ...updatedRules[ruleIndex], [field]: value };
    onQuestionChange(question.id, 'conditionalRules', updatedRules);
  };

  const addConditionalRule = () => {
    const newRule = {
      dependsOnQuestionId: '',
      condition: 'equals',
      expectedValue: '',
      action: 'show'
    };
    const updatedRules = [...(question.conditionalRules || []), newRule];
    onQuestionChange(question.id, 'conditionalRules', updatedRules);
  };

  const removeConditionalRule = (ruleIndex) => {
    const updatedRules = (question.conditionalRules || []).filter((_, i) => i !== ruleIndex);
    onQuestionChange(question.id, 'conditionalRules', updatedRules);
  };

  const needsOptions = ['checklist', 'select', 'multi_select', 'checklist_pontuacao'].includes(question.type);

  const handleAddOption = () => {
    if (question.type === 'checklist_pontuacao') {
      const newOptions = [...(question.options || []), {
        text: 'Nova Opção',
        score: 0,
        includeInScore: false, // Por padrão, não inclui na pontuação (pontos normais)
        conditionalField: null // Campo condicional (null = nenhum)
      }];
      onQuestionChange(question.id, 'options', newOptions);
    } else {
      const newOptions = [...(question.options || []), 'Nova Opção'];
      onQuestionChange(question.id, 'options', newOptions);
    }
  };

  const handleOptionChange = (optIndex, field, value) => {
    if (question.type === 'checklist_pontuacao') {
      const newOptions = [...(question.options || [])];
      // Ensure the option object exists and is properly initialized before updating
      if (!newOptions[optIndex]) {
        newOptions[optIndex] = { text: '', score: 0, includeInScore: false, conditionalField: null };
      }
      newOptions[optIndex] = { ...newOptions[optIndex], [field]: value };
      onQuestionChange(question.id, 'options', newOptions);
    } else {
      const newOptions = [...(question.options || [])];
      newOptions[optIndex] = value;
      onQuestionChange(question.id, 'options', newOptions);
    }
  };

  const handleRemoveOption = (optIndex) => {
    const newOptions = (question.options || []).filter((_, i) => i !== optIndex);
    onQuestionChange(question.id, 'options', newOptions);
  };

  // Calcular pontuação máxima da pergunta
  const getMaxScore = () => {
    if (question.type === 'checklist_pontuacao' && question.options) {
      return question.options.reduce((sum, option) => {
        const score = parseFloat(option.score) || 0;
        // Lógica: Se 'includeInScore' for TRUE, os pontos são bônus e NÃO devem ser somados à pontuação máxima.
        // Se 'includeInScore' for FALSE (ou undefined/null), são pontos normais e DEVEM ser somados.
        const isBonusPoint = option.includeInScore === true;
        return isBonusPoint ? sum : sum + score;
      }, 0);
    }
    return 0;
  };

  // Obter perguntas anteriores para dependência
  // Filter questions that are *before* the current question in order
  const availableQuestions = allQuestions.filter(q => q.order < question.order);


  return (
    <motion.div
      layout
      key={question.id}
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ type: "spring", stiffness: 260, damping: 25 }}
      className="p-5 bg-white border border-slate-200 rounded-lg shadow-sm mb-4"
    >
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <Label className="text-base font-semibold text-slate-700">Pergunta {index + 1}</Label>
          {question.type === 'checklist_pontuacao' && (
            <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full font-medium">
              Máx: {getMaxScore()} pts
            </span>
          )}
          {question.conditionalRules && question.conditionalRules.length > 0 && (
            <span className="bg-purple-100 text-purple-700 text-xs px-2 py-1 rounded-full font-medium flex items-center">
              <Link className="w-3 h-3 mr-1" />
              {question.conditionalRules.length} condicionais
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowConditionals(!showConditionals)}
            className="h-8 w-8 text-purple-600 hover:bg-purple-100"
            title="Configurar Condicionais"
          >
            <Settings size={16} />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onMoveQuestion(index, 'up')} disabled={index === 0} className="h-8 w-8 text-slate-500 hover:bg-slate-100"><ArrowUp size={16} /></Button>
          <Button variant="ghost" size="icon" onClick={() => onMoveQuestion(index, 'down')} disabled={index === totalQuestions - 1} className="h-8 w-8 text-slate-500 hover:bg-slate-100"><ArrowDown size={16} /></Button>
          <Button variant="ghost" size="icon" onClick={() => onRemoveQuestion(question.id)} className="h-8 w-8 text-red-500 hover:bg-red-100"><Trash size={16} /></Button>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <Label htmlFor={`q-text-${question.id}`} className="text-sm font-medium text-slate-600">Texto da Pergunta <span className="text-red-500">*</span></Label>
          <Input
            id={`q-text-${question.id}`}
            value={question.text}
            onChange={(e) => handleLocalChange('text', e.target.value)}
            placeholder="Digite o enunciado da pergunta"
            className="mt-1 bg-slate-50 border-slate-300 focus:border-purple-600"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor={`q-type-${question.id}`} className="text-sm font-medium text-slate-600">Tipo <span className="text-red-500">*</span></Label>
            <Select value={question.type} onValueChange={(value) => handleLocalChange('type', value)}>
              <SelectTrigger id={`q-type-${question.id}`} className="mt-1 bg-slate-50 border-slate-300 focus:border-purple-600">
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                {QUESTION_TYPES.map(type => (
                  <SelectItem key={type.value} value={type.value}>
                    <span className="flex items-center">{type.icon} {type.label}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center space-x-2 self-end pb-1 pt-2 sm:pt-0">
            <Checkbox
              id={`q-required-${question.id}`}
              checked={question.required}
              onCheckedChange={(checked) => handleLocalChange('required', !!checked)}
            />
            <Label htmlFor={`q-required-${question.id}`} className="text-sm font-medium text-slate-600 cursor-pointer">Obrigatória</Label>
          </div>
        </div>

        {/* Seção de Condicionais */}
        {showConditionals && (
          <div className="mt-4 p-4 bg-purple-50 border border-purple-200 rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-medium text-purple-700 flex items-center">
                <Link className="w-4 h-4 mr-2" />
                Regras Condicionais
              </Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={addConditionalRule}
                className="text-purple-600 border-purple-300 hover:bg-purple-100"
              >
                <Plus className="w-4 h-4 mr-1" />
                Adicionar Regra
              </Button>
            </div>

            {question.conditionalRules && question.conditionalRules.length > 0 ? (
              <div className="space-y-3">
                {question.conditionalRules.map((rule, ruleIndex) => (
                  <div key={ruleIndex} className="p-3 bg-white border border-purple-200 rounded-md">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <Label className="text-xs text-slate-600">Depende de</Label>
                        <Select
                          value={rule.dependsOnQuestionId}
                          onValueChange={(value) => handleConditionalChange(ruleIndex, 'dependsOnQuestionId', value)}
                        >
                          <SelectTrigger className="text-xs">
                            <SelectValue placeholder="Pergunta" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableQuestions.length === 0 && (
                                <p className="p-2 text-xs text-slate-500">Nenhuma pergunta anterior disponível.</p>
                            )}
                            {availableQuestions.map(q => (
                              <SelectItem key={q.id} value={q.id}>
                                P{q.order + 1}: {q.text.substring(0, 30)}{q.text.length > 30 ? '...' : ''}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label className="text-xs text-slate-600">Condição</Label>
                        <Select
                          value={rule.condition}
                          onValueChange={(value) => handleConditionalChange(ruleIndex, 'condition', value)}
                        >
                          <SelectTrigger className="text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="equals">É igual a</SelectItem>
                            <SelectItem value="not_equals">É diferente de</SelectItem>
                            <SelectItem value="contains">Contém</SelectItem>
                            <SelectItem value="not_empty">Não está vazio</SelectItem>
                            <SelectItem value="empty">Está vazio</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label className="text-xs text-slate-600">Valor</Label>
                        <Input
                          value={rule.expectedValue || ''}
                          onChange={(e) => handleConditionalChange(ruleIndex, 'expectedValue', e.target.value)}
                          placeholder="Valor esperado"
                          className="text-xs"
                          disabled={rule.condition === 'not_empty' || rule.condition === 'empty'}
                        />
                      </div>

                      <div>
                        <Label className="text-xs text-slate-600">Ação</Label>
                        <div className="flex items-center gap-1">
                          <Select
                            value={rule.action}
                            onValueChange={(value) => handleConditionalChange(ruleIndex, 'action', value)}
                          >
                            <SelectTrigger className="text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="show">
                                <span className="flex items-center"><Eye className="w-3 h-3 mr-1" />Mostrar</span>
                              </SelectItem>
                              <SelectItem value="hide">
                                <span className="flex items-center"><EyeOff className="w-3 h-3 mr-1" />Esconder</span>
                              </SelectItem>
                              <SelectItem value="make_required">Tornar obrigatória</SelectItem>
                              <SelectItem value="make_optional">Tornar opcional</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => removeConditionalRule(ruleIndex)}
                            className="h-7 w-7 text-red-500 hover:bg-red-100"
                          >
                            <Trash className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 text-center py-2">
                Nenhuma regra condicional configurada. Esta pergunta sempre será exibida.
              </p>
            )}
          </div>
        )}

        {/* Pré-visualizações dos tipos de pergunta */}
        {question.type === 'texto_longo' && (
            <Textarea placeholder="Pré-visualização: Usuário digitará uma resposta longa aqui..." className="mt-1 bg-slate-100 border-slate-300 h-20 resize-none cursor-not-allowed" disabled />
        )}
        {question.type === 'number' && (
            <Input type="number" placeholder="Pré-visualização: Campo para número" className="mt-1 bg-slate-100 border-slate-300 cursor-not-allowed" disabled />
        )}
        {question.type === 'date' && (
            <Input type="date" className="mt-1 bg-slate-100 border-slate-300 cursor-not-allowed" disabled />
        )}
        {question.type === 'photo' && (
            <div className="mt-1 space-y-3">
              <div className="p-3 bg-slate-100 border border-slate-300 rounded-md text-sm text-slate-500 flex items-center gap-2">
                <ImageIcon size={18}/> Campo para captura de foto.
              </div>
              <div className="p-3 bg-cyan-50 border border-cyan-200 rounded-lg">
                <Label className="text-sm font-medium text-cyan-700 mb-2 block">Origem da Foto</Label>
                <Select
                  value={question.photoSource || 'camera'}
                  onValueChange={(value) => handleLocalChange('photoSource', value)}
                >
                  <SelectTrigger className="bg-white border-cyan-300">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="camera">📷 Somente Câmera</SelectItem>
                    <SelectItem value="gallery">🖼️ Somente Galeria</SelectItem>
                    <SelectItem value="both">📷🖼️ Câmera ou Galeria</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
        )}
        {question.type === 'rating_stars' && (
            <div className="mt-1 p-3 bg-slate-100 border border-slate-300 rounded-md text-sm text-slate-500 flex items-center gap-1">
                {[...Array(5)].map((_, i) => <Star key={i} size={20} className={i < 3 ? "text-yellow-400 fill-yellow-400" : "text-slate-300"} /> )}
                 <span className="ml-2">(Pré-visualização)</span>
            </div>
        )}
        {question.type === 'rating_scale' && (
            <div className="mt-1 p-3 bg-slate-100 border border-slate-300 rounded-md text-sm text-slate-500">
                Pré-visualização: Seleção de nota de 0 a 10.
            </div>
        )}

        {needsOptions && (
          <div className="mt-3 space-y-2 pl-1">
            <Label className="text-sm font-medium text-slate-600 block mb-2">
              Opções para "{QUESTION_TYPES.find(qt => qt.value === question.type)?.label}"
              <span className="text-red-500"> *</span>
            </Label>
            {(question.options || []).map((option, optIndex) => (
              <div key={optIndex} className="border border-slate-200 rounded-lg p-3 bg-slate-50">
                {question.type === 'checklist_pontuacao' ? (
                  <div className="space-y-3">
                    {/* Linha principal com texto e pontuação */}
                    <div className="flex items-center gap-2">
                      <Input
                        value={option.text || ''}
                        onChange={(e) => handleOptionChange(optIndex, 'text', e.target.value)}
                        placeholder={`Opção ${optIndex + 1}`}
                        className="flex-grow bg-white border-slate-300 text-sm"
                      />
                      <Input
                        type="number"
                        value={option.score || 0}
                        onChange={(e) => handleOptionChange(optIndex, 'score', parseFloat(e.target.value) || 0)}
                        placeholder="Pontos"
                        className="w-20 bg-white border-slate-300 text-sm"
                        min="0"
                        step="0.1"
                      />
                      <span className="text-xs text-slate-500 whitespace-nowrap">pts</span>
                      <Button variant="ghost" size="icon" onClick={() => handleRemoveOption(optIndex)} className="h-8 w-8 text-slate-400 hover:text-red-500 hover:bg-red-50">
                        <Trash size={14} />
                      </Button>
                    </div>

                    {/* Controles adicionais para checklist_pontuacao */}
                    <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-200">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id={`include-score-${question.id}-${optIndex}`}
                          checked={option.includeInScore === true} // Explicitly TRUE para pontos bônus
                          onCheckedChange={(checked) => handleOptionChange(optIndex, 'includeInScore', !!checked)}
                        />
                        <Label htmlFor={`include-score-${question.id}-${optIndex}`} className="text-xs text-slate-600 cursor-pointer">
                          Pontos bônus (não conta no máximo)
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Label htmlFor={`conditional-field-${question.id}-${optIndex}`} className="text-xs text-slate-600">
                          Campo adicional:
                        </Label>
                        <Select
                          value={option.conditionalField || 'none'}
                          onValueChange={(value) => handleOptionChange(optIndex, 'conditionalField', value === 'none' ? null : value)}
                        >
                          <SelectTrigger className="w-32 h-7 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Nenhum</SelectItem>
                            <SelectItem value="text">Campo de Texto</SelectItem>
                            <SelectItem value="textarea">Área de Texto</SelectItem>
                            <SelectItem value="number">Número</SelectItem>
                            <SelectItem value="date">Data</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Preview do campo condicional se configurado */}
                    {option.conditionalField && (
                      <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-md">
                        <Label className="text-xs text-blue-700 mb-1 block">
                          Preview: Campo adicional quando "{option.text}" for selecionado
                        </Label>
                        {option.conditionalField === 'text' && (
                          <Input placeholder="Campo de texto adicional..." className="text-xs h-7" disabled />
                        )}
                        {option.conditionalField === 'textarea' && (
                          <Textarea placeholder="Área de texto adicional..." className="text-xs h-16" disabled />
                        )}
                        {option.conditionalField === 'number' && (
                          <Input type="number" placeholder="Número..." className="text-xs h-7" disabled />
                        )}
                        {option.conditionalField === 'date' && (
                          <Input type="date" className="text-xs h-7" disabled />
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Input
                      value={option}
                      onChange={(e) => handleOptionChange(optIndex, null, e.target.value)}
                      placeholder={`Opção ${optIndex + 1}`}
                      className="flex-grow bg-white border-slate-300 text-sm"
                    />
                    <Button variant="ghost" size="icon" onClick={() => handleRemoveOption(optIndex)} className="h-8 w-8 text-slate-400 hover:text-red-500 hover:bg-red-50"><Trash size={14} /></Button>
                  </div>
                )}
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={handleAddOption} className="mt-1 text-xs text-purple-600 border-purple-300 hover:bg-purple-50">
              <Plus size={14} className="mr-1" /> Adicionar Opção
            </Button>
          </div>
        )}
      </div>
    </motion.div>
  );
};


// Função para exportar perguntas para Excel (versão reorganizada em colunas)
const exportFormToExcel = (form) => {
  if (!form || !form.questions || form.questions.length === 0) {
    alert("Nenhuma pergunta encontrada para exportar.");
    return;
  }

  // Helper function to escape CSV values
  const escapeCsv = (value) => {
    if (value === null || value === undefined) return '';
    const strValue = String(value);
    if (strValue.includes(',') || strValue.includes('"') || strValue.includes('\n')) {
      return `"${strValue.replace(/"/g, '""')}"`;
    }
    return strValue;
  };

  // Calcular pontuação máxima total
  const maxScore = form.questions.reduce((total, question) => {
    if (question.type === 'checklist_pontuacao' && question.options) {
      return total + question.options.reduce((sum, option) => {
        let currentOpt = option;
        if (typeof option === 'string') {
          try {
            currentOpt = JSON.parse(option);
          } catch (e) {
            currentOpt = { score: 0, includeInScore: false };
          }
        }
        const score = parseFloat(currentOpt.score) || 0;
        const isBonusPoint = currentOpt.includeInScore === true;
        return isBonusPoint ? sum : sum + score;
      }, 0);
    }
    return total;
  }, 0);

  // Criar conteúdo CSV organizado
  let csvContent = '';

  // === SEÇÃO 1: INFORMAÇÕES DO FORMULÁRIO ===
  csvContent += `=== INFORMAÇÕES DO FORMULÁRIO ===\n`;
  csvContent += `\n`;
  csvContent += `Nome do Formulário:,${escapeCsv(form.title)}\n`;
  csvContent += `Descrição:,${escapeCsv(form.description || 'Não informado')}\n`;
  csvContent += `Estado (UF):,${escapeCsv(form.state || 'Todos os estados')}\n`;
  csvContent += `Status:,${escapeCsv(form.status === 'ativo' ? 'Ativo' : 'Inativo')}\n`;
  csvContent += `Total de Perguntas:,${form.questions?.length || 0}\n`;
  csvContent += `Pontuação Máxima Total:,${maxScore} pontos\n`;
  csvContent += `Última Atualização:,${form.lastUpdate ? new Date(form.lastUpdate).toLocaleString('pt-BR') : 'Não informado'}\n`;
  csvContent += `\n`;
  csvContent += `\n`;

  // === SEÇÃO 2: DETALHAMENTO DAS PERGUNTAS ===
  csvContent += `=== DETALHAMENTO DAS PERGUNTAS ===\n`;
  csvContent += `\n`;

  // Processar cada pergunta individualmente
  form.questions
    .sort((a, b) => a.order - b.order)
    .forEach((question, index) => {
      csvContent += `--- PERGUNTA ${index + 1} ---\n`;
      csvContent += `ID:,${escapeCsv(question.id)}\n`;
      csvContent += `Texto:,${escapeCsv(question.text)}\n`;
      csvContent += `Tipo:,${escapeCsv(QUESTION_TYPES.find(qt => qt.value === question.type)?.label || question.type)}\n`;
      csvContent += `Obrigatória:,${question.required ? 'Sim' : 'Não'}\n`;

      // Processar opções se existirem
      if (['checklist', 'select', 'multi_select'].includes(question.type) && question.options && question.options.length > 0) {
        csvContent += `Opções Disponíveis:\n`;
        question.options.forEach((option, optIndex) => {
          csvContent += ` - Opção ${optIndex + 1}:,${escapeCsv(option)}\n`;
        });
      } else if (question.type === 'checklist_pontuacao' && question.options && question.options.length > 0) {
        let questionMaxScore = 0;
        csvContent += `Opções com Pontuação:\n`;
        
        question.options.forEach((option, optIndex) => {
          let currentOpt = option;
          if (typeof option === 'string') {
            try {
              currentOpt = JSON.parse(option);
            } catch (e) {
              currentOpt = { text: option, score: 0, includeInScore: false, conditionalField: null };
            }
          }

          const score = parseFloat(currentOpt.score) || 0;
          const isBonusPoint = currentOpt.includeInScore === true;
          
          if (!isBonusPoint) {
            questionMaxScore += score;
          }

          csvContent += ` - Opção ${optIndex + 1}:,${escapeCsv(currentOpt.text)}\n`;
          csvContent += `   Pontuação:,${score} pontos${isBonusPoint ? ' (Bônus)' : ''}\n`;
          
          if (currentOpt.conditionalField && currentOpt.conditionalField !== 'none') {
            csvContent += `   Campo Adicional:,${escapeCsv(currentOpt.conditionalField)}\n`;
          }
        });

        csvContent += `Pontuação Máxima desta Pergunta:,${questionMaxScore} pontos\n`;
      }

      // Processar regras condicionais
      if (question.conditionalRules && question.conditionalRules.length > 0) {
        csvContent += `Regras Condicionais:\n`;
        question.conditionalRules.forEach((rule, ruleIndex) => {
          const dependsOnQ = form.questions.find(q => q.id === rule.dependsOnQuestionId);
          
          let conditionLabel = rule.condition;
          switch (rule.condition) {
            case 'equals': conditionLabel = 'é igual a'; break;
            case 'not_equals': conditionLabel = 'é diferente de'; break;
            case 'contains': conditionLabel = 'contém'; break;
            case 'not_empty': conditionLabel = 'não está vazio'; break;
            case 'empty': conditionLabel = 'está vazio'; break;
          }

          let actionLabel = rule.action;
          switch (rule.action) {
            case 'show': actionLabel = 'mostrar esta pergunta'; break;
            case 'hide': actionLabel = 'esconder esta pergunta'; break;
            case 'make_required': actionLabel = 'tornar esta pergunta obrigatória'; break;
            case 'make_optional': actionLabel = 'tornar esta pergunta opcional'; break;
          }

          const dependsOnText = dependsOnQ ? `"${dependsOnQ.text}"` : `ID: ${rule.dependsOnQuestionId}`;
          const expectedValue = ['not_empty', 'empty'].includes(rule.condition) ? '' : rule.expectedValue || '';

          csvContent += ` - Regra ${ruleIndex + 1}:,Se ${dependsOnText} ${conditionLabel} ${expectedValue ? `"${expectedValue}"` : ''} então ${actionLabel}\n`;
        });
      }

      csvContent += `\n`; // Linha em branco entre perguntas
    });

  // === SEÇÃO 3: RESUMO ESTATÍSTICO ===
  csvContent += `=== RESUMO ESTATÍSTICO ===\n`;
  csvContent += `\n`;

  const questionsByType = {};
  let totalRequired = 0;
  let totalWithConditionals = 0;

  form.questions.forEach(q => {
    const typeLabel = QUESTION_TYPES.find(qt => qt.value === q.type)?.label || q.type;
    questionsByType[typeLabel] = (questionsByType[typeLabel] || 0) + 1;
    
    if (q.required) totalRequired++;
    if (q.conditionalRules && q.conditionalRules.length > 0) totalWithConditionals++;
  });

  csvContent += `Distribuição por Tipo de Pergunta:\n`;
  Object.entries(questionsByType).forEach(([type, count]) => {
    csvContent += `${type}:,${count} pergunta${count !== 1 ? 's' : ''}\n`;
  });

  csvContent += `\n`;
  csvContent += `Perguntas Obrigatórias:,${totalRequired} de ${form.questions.length}\n`;
  csvContent += `Perguntas com Regras Condicionais:,${totalWithConditionals} de ${form.questions.length}\n`;

  // Adicionar BOM UTF-8 para corrigir a codificação
  const BOM = '\uFEFF';
  const csvContentWithBOM = BOM + csvContent;

  const blob = new Blob([csvContentWithBOM], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  const fileName = `formulario_${form.title.replace(/[^a-zA-Z0-9_]/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};


export default function FormBuilderModal({ isOpen, onClose, form: existingForm, onSuccess }) {
  const [form, setForm] = useState(initialFormState);
  const [revendasOptions, setRevendasOptions] = useState([]);
  const [loadingRevendas, setLoadingRevendas] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [showTemplateManager, setShowTemplateManager] = useState(false);
  const [useDragDrop, setUseDragDrop] = useState(true); // Novo editor por padrão
  const { toast } = useToast();

  const hasFetchedRevendas = useRef(false);

  // Separar o carregamento das revendas do processamento do formulário existente
  useEffect(() => {
    // Only fetch if modal is open and revendas haven't been fetched yet
    if (isOpen && !hasFetchedRevendas.current) {
      const fetchRevendas = async () => {
        setLoadingRevendas(true);
        try {
          const revendasData = await Revenda.list();
          const options = revendasData.map(r => ({ value: r.id, label: `${r.name} (${r.code || 'N/C'})` }));
          setRevendasOptions(options);
          hasFetchedRevendas.current = true; // Mark as fetched
        } catch (err) {
          console.error("Erro ao carregar revendas:", err);
          toast({ title: "Erro", description: "Não foi possível carregar as revendas.", variant: "destructive" });
        } finally {
          setLoadingRevendas(false);
        }
      };

      fetchRevendas();
    }
    // When modal closes, reset the fetched flag so it re-fetches next time it opens
    if (!isOpen) {
        hasFetchedRevendas.current = false;
    }
  }, [isOpen, toast]);

  // Separar o processamento do formulário existente
  useEffect(() => {
    if (!isOpen) return; // Only run if the modal is open

    // Initialize form only if existingForm is provided AND revendasOptions are loaded
    // or if it's a new form (no existingForm)
    if (existingForm && revendasOptions.length > 0) {
      // Converter resaleIds de strings para objetos para o MultiSelect
      const resaleIdsAsObjects = Array.isArray(existingForm.resaleIds)
        ? existingForm.resaleIds.map(id => {
            const revenda = revendasOptions.find(r => r.value === id);
            return revenda || { value: id, label: `ID: ${id}` };
          })
        : [];

      setForm({
        ...initialFormState,
        ...existingForm,
        resaleIds: resaleIdsAsObjects,
        questions: (existingForm.questions || []).map((q, index) => {
            let deserializedOptions = q.options;
            // Deserialize options for checklist_pontuacao
            if (q.type === 'checklist_pontuacao' && Array.isArray(q.options)) {
                try {
                    // Check if options are already objects or still strings (from older saves)
                    if (q.options.length > 0 && typeof q.options[0] === 'string') {
                        deserializedOptions = q.options.map(opt => {
                            const parsed = JSON.parse(opt); // Parse the string
                            // Ensure new fields exist with defaults for old data
                            return {
                                ...parsed,
                                // Default to false (normal point) if not defined in old data
                                includeInScore: parsed.includeInScore !== undefined ? parsed.includeInScore : false,
                                conditionalField: parsed.conditionalField !== undefined ? parsed.conditionalField : null
                            };
                        });
                    } else {
                        // Already deserialized or fresh data, ensure defaults for new fields
                        deserializedOptions = q.options.map(opt => ({
                            ...opt,
                            // Default to false (normal point) if not defined
                            includeInScore: opt.includeInScore !== undefined ? opt.includeInScore : false,
                            conditionalField: opt.conditionalField !== undefined ? opt.conditionalField : null
                        }));
                    }
                } catch (e) {
                    console.error("Falha ao analisar opções de pontuação:", e);
                    // Fallback to original options if parsing fails
                    deserializedOptions = q.options;
                }
            }
            return {
              ...q,
              id: q.id || generateUniqueId(),
              order: q.order !== undefined ? q.order : index,
              options: deserializedOptions,
              conditionalRules: q.conditionalRules || [] // Ensure conditionalRules array exists
            };
        }).sort((a, b) => a.order - b.order)
      });
    } else if (!existingForm) {
      // If no existingForm, reset to initial state for a new form
      setForm(initialFormState);
    }

    setFormError(null);
  }, [isOpen, existingForm, revendasOptions]);

  const handleHeaderChange = (field, value) => {
    setForm(prevForm => ({ ...prevForm, [field]: value }));
  };

  const handleAddQuestion = useCallback(() => {
    setForm(prevForm => {
      const newQuestion = {
        id: generateUniqueId(),
        text: '',
        type: 'texto_curto',
        options: [],
        required: false,
        order: prevForm.questions.length,
        conditionalRules: [],
        photoSource: 'camera'
      };
      return { ...prevForm, questions: [...prevForm.questions, newQuestion] };
    });
  }, []);

  const handleQuestionChange = useCallback((questionId, field, value) => {
    setForm(prevForm => ({
      ...prevForm,
      questions: prevForm.questions.map(q =>
        q.id === questionId ? { ...q, [field]: value } : q
      )
    }));
  }, []);

  const handleRemoveQuestion = useCallback((questionId) => {
    setForm(prevForm => ({
      ...prevForm,
      questions: prevForm.questions.filter(q => q.id !== questionId)
    }));
  }, []);

  const handleMoveQuestion = useCallback((currentIndex, direction) => {
    setForm(prevForm => {
      const newQuestions = [...prevForm.questions];
      const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
      if (targetIndex < 0 || targetIndex >= newQuestions.length) return prevForm;
      [newQuestions[currentIndex], newQuestions[targetIndex]] = [newQuestions[targetIndex], newQuestions[currentIndex]];
      // Re-assign order based on new positions
      const reorderedQuestions = newQuestions.map((q, idx) => ({ ...q, order: idx }));
      return { ...prevForm, questions: reorderedQuestions };
    });
  }, []);

  // Handler para o novo editor drag-and-drop
  const handleQuestionsChange = useCallback((newQuestions) => {
    setForm(prevForm => ({ ...prevForm, questions: newQuestions }));
  }, []);

  // Handler para aplicar template
  const handleApplyTemplate = useCallback((templateData) => {
    setForm(prevForm => ({
      ...prevForm,
      title: templateData.title || prevForm.title,
      description: templateData.description || prevForm.description,
      questions: templateData.questions || []
    }));
  }, []);

  const validateAndSave = async () => {
    setFormError(null);
    if (!form.title.trim()) { setFormError("O Nome do Formulário é obrigatório."); return; }
    if (!form.state) { setFormError("O Estado (UF) é obrigatório."); return; }

    for (const [idx, q] of form.questions.entries()) {
      if (!q.text.trim()) { setFormError(`O texto da Pergunta ${idx + 1} é obrigatório.`); return; }
      if (!q.type) { setFormError(`O tipo da Pergunta ${idx + 1} é obrigatório.`); return; }

      // Validate options for types that require them
      if (['checklist', 'select', 'multi_select'].includes(q.type) && (!q.options || q.options.length === 0 || q.options.some(opt => typeof opt === 'string' && !opt.trim()))) {
        setFormError(`Todas as opções da Pergunta ${idx + 1} ("${q.text}") devem ser preenchidas.`);
        return;
      }

      if (q.type === 'checklist_pontuacao') {
        if (!q.options || q.options.length === 0) {
          setFormError(`A Pergunta ${idx + 1} ("${q.text}") deve ter pelo menos uma opção.`);
          return;
        }

        for (const [optIdx, option] of q.options.entries()) {
          if (!option.text || !option.text.trim()) {
            setFormError(`A opção ${optIdx + 1} da Pergunta ${idx + 1} ("${q.text}") deve ter um texto.`);
            return;
          }
          if (option.score === undefined || option.score === null || isNaN(option.score)) {
            setFormError(`A opção ${optIdx + 1} da Pergunta ${idx + 1} ("${q.text}") deve ter uma pontuação válida.`);
            return;
          }
        }
      }

      // Validate conditional rules
      if (q.conditionalRules && q.conditionalRules.length > 0) {
        for (const [ruleIdx, rule] of q.conditionalRules.entries()) {
          if (!rule.dependsOnQuestionId) {
            setFormError(`Regra condicional ${ruleIdx + 1} da Pergunta ${idx + 1} ("${q.text}"): A pergunta de dependência é obrigatória.`);
            return;
          }
          // Check if dependsOnQuestionId refers to a valid previous question
          const dependsOnQ = form.questions.find(fq => fq.id === rule.dependsOnQuestionId);
          if (!dependsOnQ || dependsOnQ.order >= q.order) {
            setFormError(`Regra condicional ${ruleIdx + 1} da Pergunta ${idx + 1} ("${q.text}"): A pergunta de dependência deve ser uma pergunta anterior válida.`);
            return;
          }

          if (!rule.condition) {
            setFormError(`Regra condicional ${ruleIdx + 1} da Pergunta ${idx + 1} ("${q.text}"): A condição é obrigatória.`);
            return;
          }
          if (!['not_empty', 'empty'].includes(rule.condition) && (!rule.expectedValue || String(rule.expectedValue).trim() === '')) {
            setFormError(`Regra condicional ${ruleIdx + 1} da Pergunta ${idx + 1} ("${q.text}"): O valor esperado é obrigatório para esta condição.`);
            return;
          }
          if (!rule.action) {
            setFormError(`Regra condicional ${ruleIdx + 1} da Pergunta ${idx + 1} ("${q.text}"): A ação é obrigatória.`);
            return;
          }
        }
      }
    }

    setSaving(true);
    try {
      // Ensure orders are sequential and correct before saving
      const questionsWithOrder = form.questions.map((q, index) => ({ ...q, order: index }));

      // Converter resaleIds de objetos para array de strings (apenas os IDs)
      const resaleIdsAsStrings = Array.isArray(form.resaleIds)
        ? form.resaleIds.map(item => typeof item === 'string' ? item : item.value)
        : [];

      // Serialize options for checklist_pontuacao before sending
      const serializedQuestions = questionsWithOrder.map(q => {
          if (q.type === 'checklist_pontuacao' && Array.isArray(q.options)) {
              // Ensure options are objects before stringifying
              return {
                  ...q,
                  options: q.options.map(opt => typeof opt === 'object' ? JSON.stringify(opt) : opt)
              };
          }
          // Conditional rules are already objects and don't need special serialization
          return q;
      });

      // Calcular pontuação máxima do formulário.
      // Lógica: Opções marcadas como 'includeInScore: true' são bônus e não somam no máximo.
      const maxScore = questionsWithOrder.reduce((total, question) => {
        if (question.type === 'checklist_pontuacao' && question.options) {
          return total + question.options.reduce((sum, option) => {
            // Ensure option is an object (it might be a string from older saves)
            let currentOpt = option;
            if (typeof option === 'string') {
                try {
                    currentOpt = JSON.parse(option);
                } catch (e) {
                    console.error("Failed to parse option string for max score calculation:", e);
                    currentOpt = { score: 0, includeInScore: false }; // Default if parsing fails
                }
            }
            const score = parseFloat(currentOpt.score) || 0;
            const isBonusPoint = currentOpt.includeInScore === true;
            return isBonusPoint ? sum : sum + score;
          }, 0);
        }
        return total;
      }, 0);

      const finalFormData = {
        ...form,
        resaleIds: resaleIdsAsStrings,
        questions: serializedQuestions, // Use serialized questions
        maxScore: maxScore,
        lastUpdate: new Date().toISOString()
      };

      if (finalFormData.id) {
        await CustomForm.update(finalFormData.id, finalFormData);
      } else {
        await CustomForm.create(finalFormData);
      }

      toast({ title: "Sucesso!", description: `Formulário "${finalFormData.title}" salvo.`, variant: "success" });
      onSuccess();
      onClose();
    } catch (err) {
      console.error("Erro ao salvar formulário:", err);
      setFormError(err.message || "Ocorreu um erro desconhecido ao salvar.");
      toast({ title: "Erro ao Salvar", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // Calcular pontuação máxima total do formulário
  const getTotalMaxScore = () => {
    return form.questions.reduce((total, question) => {
      if (question.type === 'checklist_pontuacao' && question.options) {
        return total + question.options.reduce((sum, option) => {
          let currentOpt = option;
          if (typeof option === 'string') {
              try {
                  currentOpt = JSON.parse(option);
              } catch (e) {
                  // Fallback if parsing fails, treat as non-bonus, 0 score
                  console.error("Failed to parse option string for getTotalMaxScore:", e);
                  currentOpt = { score: 0, includeInScore: false };
              }
          }
          const score = parseFloat(currentOpt.score) || 0;
          // Lógica: Opções marcadas como 'includeInScore: true' são bônus e não contam para o máximo.
          const isBonusPoint = currentOpt.includeInScore === true;
          return isBonusPoint ? sum : sum + score;
        }, 0);
      }
      return total;
    }, 0);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent className="sm:max-w-3xl md:max-w-4xl lg:max-w-5xl h-[calc(100vh-4rem)] max-h-[850px] p-0 flex flex-col bg-slate-100 rounded-xl shadow-2xl overflow-hidden">
        <DialogHeader className="p-6 border-b border-slate-300 bg-white flex-shrink-0 sticky top-0 z-20">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl font-bold text-slate-800">
                {existingForm ? 'Editar Formulário' : 'Novo Formulário'}
              </DialogTitle>
              <DialogDescription className="text-slate-600">
                {existingForm ? 'Modifique os detalhes e perguntas do formulário.' : 'Crie um novo formulário personalizado.'}
              </DialogDescription>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Botão de Templates */}
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowTemplateManager(true)}
                className="border-purple-300 text-purple-700 hover:bg-purple-50 shadow-sm hover:shadow flex items-center gap-2"
                disabled={saving}
              >
                <LayoutTemplate className="w-4 h-4" />
                Templates
              </Button>
              
              {/* Botão de Exportação - Aparece apenas na edição */}
              {existingForm && form.questions && form.questions.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => exportFormToExcel(form)}
                  className="border-green-300 text-green-700 hover:bg-green-50 shadow-sm hover:shadow flex items-center gap-2"
                  disabled={saving}
                >
                  <Download className="w-4 h-4" />
                  Exportar
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {formError && (
            <motion.div
              initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
              className="mb-4 bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-md flex items-start gap-2"
              role="alert"
            >
              <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5 text-red-600" />
              <span className="block sm:inline text-sm">{formError}</span>
            </motion.div>
          )}

          {/* Formulário do Cabeçalho */}
          <div className="p-5 bg-white border border-slate-200 rounded-lg shadow-md">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-700">Detalhes do Formulário</h3>
                  <p className="text-sm text-slate-500">Informações básicas sobre este formulário.</p>
                </div>
                {getTotalMaxScore() > 0 && (
                  <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                    <span className="text-green-700 font-semibold text-sm">
                      Pontuação Máxima: {getTotalMaxScore()} pts
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                  <div className="md:col-span-2">
                      <Label htmlFor="form-title" className="text-sm font-medium text-slate-600">Nome do Formulário <span className="text-red-500">*</span></Label>
                      <Input id="form-title" value={form.title} onChange={(e) => handleHeaderChange('title', e.target.value)} placeholder="Ex: Checklist de Verão Heineken" className="mt-1 border-slate-300 focus:border-purple-600"/>
                  </div>
                  <div>
                      <Label htmlFor="form-state" className="text-sm font-medium text-slate-600">Estado (UF) <span className="text-red-500">*</span></Label>
                      <Select value={form.state} onValueChange={(value) => handleHeaderChange('state', value)}>
                          <SelectTrigger id="form-state" className="mt-1 border-slate-300 focus:border-purple-600"><SelectValue placeholder="Selecione UF ou Todos" /></SelectTrigger>
                          <SelectContent>{STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                      </Select>
                  </div>
                  <div>
                      <Label className="text-sm font-medium text-slate-600">Revendas Vinculadas</Label>
                      {loadingRevendas ? <Loader2 className="h-5 w-5 animate-spin text-slate-400 mt-1" /> :
                      <MultiSelect
                          options={revendasOptions}
                          selected={form.resaleIds || []}
                          onChange={(selectedItems) => handleHeaderChange('resaleIds', selectedItems)}
                          placeholder="Todas Revendas (se vazio)"
                          className="mt-1 border-slate-300 focus-within:border-purple-600 [&>button]:min-h-[2.5rem]"
                      />}
                  </div>
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center space-x-2 pt-2 md:pt-5 self-end">
                        <Switch id="form-status" checked={form.status === 'ativo'} onCheckedChange={(checked) => handleHeaderChange('status', checked ? 'ativo' : 'inativo')} />
                        <Label htmlFor="form-status" className="text-sm font-medium text-slate-600 cursor-pointer">Status: {form.status === 'ativo' ? 'Ativo' : 'Inativo'}</Label>
                    </div>
                    <div className="flex items-center space-x-2 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                        <Switch
                          id="form-promoter"
                          checked={!!form.isPromoterActivity}
                          onCheckedChange={(checked) => handleHeaderChange('isPromoterActivity', checked)}
                        />
                        <div>
                          <Label htmlFor="form-promoter" className="text-sm font-medium text-purple-700 cursor-pointer flex items-center gap-1.5">
                            🏪 Atividade do Promotor
                          </Label>
                          <p className="text-xs text-purple-500 mt-0.5">Aparece automaticamente após avaliação de Trade/Execução</p>
                        </div>
                    </div>
                  </div>
                   <div className="md:col-span-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="form-description" className="text-sm font-medium text-slate-600">Descrição (Opcional)</Label>
                        <AIContentAssistant
                          context={form.title}
                          contextType="form"
                          onApplyContent={(content) => handleHeaderChange('description', content)}
                          triggerVariant="icon"
                        />
                      </div>
                      <Textarea id="form-description" value={form.description} onChange={(e) => handleHeaderChange('description', e.target.value)} placeholder="Descreva brevemente o propósito do formulário" className="mt-1 border-slate-300 focus:border-purple-600 h-20 resize-none"/>
                  </div>
              </div>
          </div>

          {/* Seção de Perguntas */}
          <div className="mt-6">
            {/* Usar o novo editor drag-and-drop */}
            <DragDropQuestionEditor
              questions={form.questions}
              onQuestionsChange={handleQuestionsChange}
            />
          </div>
        </div>

        <DialogFooter className="p-6 border-t border-slate-300 bg-white flex-shrink-0 sticky bottom-0 z-20">
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 w-full">
            <DialogClose asChild>
              <Button variant="outline" className="w-full sm:w-auto border-slate-300 text-slate-700 hover:bg-slate-100 shadow-sm hover:shadow">
                Cancelar
              </Button>
            </DialogClose>
            <Button
              onClick={validateAndSave}
              disabled={saving || loadingRevendas}
              className="w-full sm:w-auto bg-purple-600 hover:bg-purple-700 text-white shadow-md hover:shadow-lg transition-colors flex items-center justify-center min-w-[150px]"
            >
              {saving ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
              {existingForm ? 'Salvar Alterações' : 'Criar Formulário'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>

      {/* Template Manager Modal */}
      <FormTemplateManager
        isOpen={showTemplateManager}
        onClose={() => setShowTemplateManager(false)}
        onApplyTemplate={handleApplyTemplate}
        currentForm={form}
      />
    </Dialog>
  );
}