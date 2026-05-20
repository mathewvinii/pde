import React, { useState, useCallback } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GripVertical, Trash2, Plus, Copy, Settings, ChevronDown, ChevronUp,
  TextCursorInput, FileText, ListChecks, Hash, CalendarDays, ImageIcon,
  Star, SlidersHorizontal, Eye, EyeOff, Link, AlertCircle
} from 'lucide-react';

const QUESTION_TYPES = [
  { value: 'texto_curto', label: 'Texto Curto', icon: TextCursorInput, color: 'bg-blue-100 text-blue-700' },
  { value: 'texto_longo', label: 'Texto Longo', icon: FileText, color: 'bg-indigo-100 text-indigo-700' },
  { value: 'checklist', label: 'Checklist', icon: ListChecks, color: 'bg-green-100 text-green-700' },
  { value: 'checklist_pontuacao', label: 'Checklist Pontuação', icon: ListChecks, color: 'bg-emerald-100 text-emerald-700' },
  { value: 'select', label: 'Seleção Única', icon: ChevronDown, color: 'bg-purple-100 text-purple-700' },
  { value: 'multi_select', label: 'Seleção Múltipla', icon: ListChecks, color: 'bg-violet-100 text-violet-700' },
  { value: 'number', label: 'Número', icon: Hash, color: 'bg-orange-100 text-orange-700' },
  { value: 'date', label: 'Data', icon: CalendarDays, color: 'bg-pink-100 text-pink-700' },
  { value: 'photo', label: 'Foto', icon: ImageIcon, color: 'bg-cyan-100 text-cyan-700' },
  { value: 'rating_stars', label: 'Estrelas (1-5)', icon: Star, color: 'bg-yellow-100 text-yellow-700' },
  { value: 'rating_scale', label: 'Escala (0-10)', icon: SlidersHorizontal, color: 'bg-amber-100 text-amber-700' },
];

const generateUniqueId = () => `q_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 9)}`;

// Componente de visualização de tipo
const QuestionTypePreview = ({ type }) => {
  const typeInfo = QUESTION_TYPES.find(t => t.value === type);
  if (!typeInfo) return null;
  const Icon = typeInfo.icon;
  
  return (
    <Badge variant="outline" className={`${typeInfo.color} text-xs px-2 py-0.5`}>
      <Icon className="w-3 h-3 mr-1" />
      {typeInfo.label}
    </Badge>
  );
};

// Componente individual de pergunta arrastável
const DraggableQuestion = ({ 
  question, 
  index, 
  onUpdate, 
  onRemove, 
  onDuplicate,
  allQuestions 
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showConditionals, setShowConditionals] = useState(false);
  
  const needsOptions = ['checklist', 'select', 'multi_select', 'checklist_pontuacao'].includes(question.type);
  const availableQuestions = allQuestions.filter(q => q.order < question.order);

  const handleChange = (field, value) => {
    onUpdate(question.id, field, value);
  };

  const handleAddOption = () => {
    if (question.type === 'checklist_pontuacao') {
      const newOptions = [...(question.options || []), {
        text: 'Nova Opção',
        score: 0,
        includeInScore: false,
        conditionalField: null
      }];
      handleChange('options', newOptions);
    } else {
      const newOptions = [...(question.options || []), 'Nova Opção'];
      handleChange('options', newOptions);
    }
  };

  const handleOptionChange = (optIndex, field, value) => {
    const newOptions = [...(question.options || [])];
    if (question.type === 'checklist_pontuacao') {
      newOptions[optIndex] = { ...newOptions[optIndex], [field]: value };
    } else {
      newOptions[optIndex] = value;
    }
    handleChange('options', newOptions);
  };

  const handleRemoveOption = (optIndex) => {
    const newOptions = question.options.filter((_, i) => i !== optIndex);
    handleChange('options', newOptions);
  };

  const handleAddConditionalRule = () => {
    const newRule = {
      dependsOnQuestionId: '',
      condition: 'equals',
      expectedValue: '',
      action: 'show'
    };
    const updatedRules = [...(question.conditionalRules || []), newRule];
    handleChange('conditionalRules', updatedRules);
  };

  const handleConditionalChange = (ruleIndex, field, value) => {
    const updatedRules = [...(question.conditionalRules || [])];
    updatedRules[ruleIndex] = { ...updatedRules[ruleIndex], [field]: value };
    handleChange('conditionalRules', updatedRules);
  };

  const handleRemoveConditionalRule = (ruleIndex) => {
    const updatedRules = (question.conditionalRules || []).filter((_, i) => i !== ruleIndex);
    handleChange('conditionalRules', updatedRules);
  };

  const getMaxScore = () => {
    if (question.type === 'checklist_pontuacao' && question.options) {
      return question.options.reduce((sum, opt) => {
        const score = parseFloat(opt.score) || 0;
        return opt.includeInScore ? sum : sum + score;
      }, 0);
    }
    return 0;
  };

  return (
    <Draggable draggableId={question.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`mb-3 transition-shadow ${snapshot.isDragging ? 'shadow-xl' : ''}`}
        >
          <Card className={`border-2 ${snapshot.isDragging ? 'border-purple-400 bg-purple-50' : 'border-slate-200 bg-white'} rounded-xl overflow-hidden`}>
            {/* Header da pergunta - sempre visível */}
            <div className="flex items-center gap-2 p-3 bg-slate-50 border-b">
              <div {...provided.dragHandleProps} className="cursor-grab active:cursor-grabbing p-1 hover:bg-slate-200 rounded">
                <GripVertical className="w-5 h-5 text-slate-400" />
              </div>
              
              <div className="flex-1 flex items-center gap-2 min-w-0">
                <span className="text-sm font-semibold text-slate-600 whitespace-nowrap">
                  {index + 1}.
                </span>
                <span className="text-sm text-slate-700 truncate flex-1">
                  {question.text || 'Pergunta sem título'}
                </span>
                <QuestionTypePreview type={question.type} />
                {question.required && (
                  <Badge variant="outline" className="bg-red-50 text-red-600 border-red-200 text-xs">
                    Obrigatória
                  </Badge>
                )}
                {question.conditionalRules?.length > 0 && (
                  <Badge variant="outline" className="bg-purple-50 text-purple-600 border-purple-200 text-xs">
                    <Link className="w-3 h-3 mr-1" />
                    {question.conditionalRules.length}
                  </Badge>
                )}
                {question.type === 'checklist_pontuacao' && (
                  <Badge variant="outline" className="bg-green-50 text-green-600 border-green-200 text-xs">
                    {getMaxScore()} pts
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowConditionals(!showConditionals)}
                  className="h-8 w-8 text-purple-600 hover:bg-purple-100"
                  title="Regras Condicionais"
                >
                  <Settings className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDuplicate(question)}
                  className="h-8 w-8 text-slate-500 hover:bg-slate-100"
                  title="Duplicar"
                >
                  <Copy className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemove(question.id)}
                  className="h-8 w-8 text-red-500 hover:bg-red-100"
                  title="Remover"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="h-8 w-8 text-slate-500 hover:bg-slate-100"
                >
                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            {/* Conteúdo expandido */}
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <CardContent className="p-4 space-y-4">
                    {/* Texto e Tipo */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <Label className="text-sm font-medium text-slate-600">Texto da Pergunta</Label>
                        <Input
                          value={question.text}
                          onChange={(e) => handleChange('text', e.target.value)}
                          placeholder="Digite o enunciado da pergunta"
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-slate-600">Tipo</Label>
                        <Select value={question.type} onValueChange={(v) => handleChange('type', v)}>
                          <SelectTrigger className="mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {QUESTION_TYPES.map(type => {
                              const Icon = type.icon;
                              return (
                                <SelectItem key={type.value} value={type.value}>
                                  <span className="flex items-center">
                                    <Icon className="w-4 h-4 mr-2 text-slate-500" />
                                    {type.label}
                                  </span>
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Obrigatória */}
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id={`required-${question.id}`}
                        checked={question.required}
                        onCheckedChange={(checked) => handleChange('required', !!checked)}
                      />
                      <Label htmlFor={`required-${question.id}`} className="text-sm cursor-pointer">
                        Pergunta obrigatória
                      </Label>
                    </div>

                    {/* Origem da foto */}
                    {question.type === 'photo' && (
                      <div className="p-3 bg-cyan-50 border border-cyan-200 rounded-lg">
                        <Label className="text-sm font-medium text-cyan-700 mb-2 block">Origem da Foto</Label>
                        <Select
                          value={question.photoSource || 'camera'}
                          onValueChange={(v) => handleChange('photoSource', v)}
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
                    )}

                    {/* Opções para tipos que precisam */}
                    {needsOptions && (
                      <div className="space-y-3 p-3 bg-slate-50 rounded-lg border">
                        <Label className="text-sm font-medium text-slate-600">Opções</Label>
                        {(question.options || []).map((option, optIndex) => (
                          <div key={optIndex} className="flex items-start gap-2">
                            {question.type === 'checklist_pontuacao' ? (
                              <div className="flex-1 space-y-2 p-2 bg-white rounded border">
                                <div className="flex items-center gap-2">
                                  <Input
                                    value={option.text || ''}
                                    onChange={(e) => handleOptionChange(optIndex, 'text', e.target.value)}
                                    placeholder={`Opção ${optIndex + 1}`}
                                    className="flex-1"
                                  />
                                  <Input
                                    type="number"
                                    value={option.score || 0}
                                    onChange={(e) => handleOptionChange(optIndex, 'score', parseFloat(e.target.value) || 0)}
                                    className="w-20"
                                    min="0"
                                  />
                                  <span className="text-xs text-slate-500">pts</span>
                                  <Button variant="ghost" size="icon" onClick={() => handleRemoveOption(optIndex)} className="h-8 w-8 text-red-500 hover:bg-red-100">
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                                <div className="flex items-center gap-4 text-xs">
                                  <div className="flex items-center space-x-2">
                                    <Checkbox
                                      id={`bonus-${question.id}-${optIndex}`}
                                      checked={option.includeInScore === true}
                                      onCheckedChange={(checked) => handleOptionChange(optIndex, 'includeInScore', !!checked)}
                                    />
                                    <Label htmlFor={`bonus-${question.id}-${optIndex}`} className="text-xs cursor-pointer">
                                      Pontos bônus
                                    </Label>
                                  </div>
                                  <Select
                                    value={option.conditionalField || 'none'}
                                    onValueChange={(v) => handleOptionChange(optIndex, 'conditionalField', v === 'none' ? null : v)}
                                  >
                                    <SelectTrigger className="h-7 text-xs w-36">
                                      <SelectValue placeholder="Campo adicional" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="none">Sem campo</SelectItem>
                                      <SelectItem value="text">Texto</SelectItem>
                                      <SelectItem value="textarea">Área de texto</SelectItem>
                                      <SelectItem value="number">Número</SelectItem>
                                      <SelectItem value="date">Data</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            ) : (
                              <>
                                <Input
                                  value={option}
                                  onChange={(e) => handleOptionChange(optIndex, null, e.target.value)}
                                  placeholder={`Opção ${optIndex + 1}`}
                                  className="flex-1"
                                />
                                <Button variant="ghost" size="icon" onClick={() => handleRemoveOption(optIndex)} className="h-8 w-8 text-red-500 hover:bg-red-100">
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        ))}
                        <Button variant="outline" size="sm" onClick={handleAddOption} className="text-purple-600">
                          <Plus className="w-4 h-4 mr-1" /> Adicionar Opção
                        </Button>
                      </div>
                    )}

                    {/* Regras Condicionais */}
                    {showConditionals && (
                      <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg space-y-3">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-medium text-purple-700 flex items-center">
                            <Link className="w-4 h-4 mr-2" />
                            Regras Condicionais
                          </Label>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={handleAddConditionalRule}
                            className="text-purple-600 border-purple-300"
                          >
                            <Plus className="w-4 h-4 mr-1" /> Adicionar Regra
                          </Button>
                        </div>

                        {availableQuestions.length === 0 && (
                          <p className="text-xs text-purple-600 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            Adicione perguntas anteriores para criar dependências.
                          </p>
                        )}

                        {(question.conditionalRules || []).map((rule, ruleIndex) => (
                          <div key={ruleIndex} className="p-3 bg-white border rounded-lg">
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                              <Select
                                value={rule.dependsOnQuestionId}
                                onValueChange={(v) => handleConditionalChange(ruleIndex, 'dependsOnQuestionId', v)}
                              >
                                <SelectTrigger className="text-xs">
                                  <SelectValue placeholder="Pergunta" />
                                </SelectTrigger>
                                <SelectContent>
                                  {availableQuestions.map(q => (
                                    <SelectItem key={q.id} value={q.id}>
                                      P{q.order + 1}: {q.text?.substring(0, 25)}...
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>

                              <Select
                                value={rule.condition}
                                onValueChange={(v) => handleConditionalChange(ruleIndex, 'condition', v)}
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

                              <Input
                                value={rule.expectedValue || ''}
                                onChange={(e) => handleConditionalChange(ruleIndex, 'expectedValue', e.target.value)}
                                placeholder="Valor"
                                className="text-xs"
                                disabled={['not_empty', 'empty'].includes(rule.condition)}
                              />

                              <div className="flex items-center gap-1">
                                <Select
                                  value={rule.action}
                                  onValueChange={(v) => handleConditionalChange(ruleIndex, 'action', v)}
                                >
                                  <SelectTrigger className="text-xs">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="show"><span className="flex items-center"><Eye className="w-3 h-3 mr-1" />Mostrar</span></SelectItem>
                                    <SelectItem value="hide"><span className="flex items-center"><EyeOff className="w-3 h-3 mr-1" />Esconder</span></SelectItem>
                                    <SelectItem value="make_required">Tornar obrigatória</SelectItem>
                                    <SelectItem value="make_optional">Tornar opcional</SelectItem>
                                  </SelectContent>
                                </Select>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => handleRemoveConditionalRule(ruleIndex)}
                                  className="h-8 w-8 text-red-500"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}

                        {(!question.conditionalRules || question.conditionalRules.length === 0) && (
                          <p className="text-xs text-slate-500 text-center py-2">
                            Nenhuma regra configurada. Esta pergunta será sempre exibida.
                          </p>
                        )}
                      </div>
                    )}
                  </CardContent>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>
        </div>
      )}
    </Draggable>
  );
};

// Componente principal
export default function DragDropQuestionEditor({ questions, onQuestionsChange }) {
  const handleDragEnd = (result) => {
    if (!result.destination) return;
    
    const items = Array.from(questions);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    
    // Recalcular ordem
    const reorderedQuestions = items.map((q, idx) => ({ ...q, order: idx }));
    onQuestionsChange(reorderedQuestions);
  };

  const handleUpdateQuestion = useCallback((questionId, field, value) => {
    const updatedQuestions = questions.map(q =>
      q.id === questionId ? { ...q, [field]: value } : q
    );
    onQuestionsChange(updatedQuestions);
  }, [questions, onQuestionsChange]);

  const handleRemoveQuestion = useCallback((questionId) => {
    const updatedQuestions = questions
      .filter(q => q.id !== questionId)
      .map((q, idx) => ({ ...q, order: idx }));
    onQuestionsChange(updatedQuestions);
  }, [questions, onQuestionsChange]);

  const handleDuplicateQuestion = useCallback((question) => {
    const newQuestion = {
      ...question,
      id: generateUniqueId(),
      text: `${question.text} (cópia)`,
      order: questions.length,
      options: question.type === 'checklist_pontuacao' 
        ? (question.options || []).map(opt => ({ ...opt }))
        : [...(question.options || [])],
      conditionalRules: [] // Não copiar regras condicionais
    };
    onQuestionsChange([...questions, newQuestion]);
  }, [questions, onQuestionsChange]);

  const handleAddQuestion = () => {
    const newQuestion = {
      id: generateUniqueId(),
      text: '',
      type: 'texto_curto',
      options: [],
      required: false,
      order: questions.length,
      conditionalRules: [],
      photoSource: 'camera'
    };
    onQuestionsChange([...questions, newQuestion]);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-700">Perguntas</h3>
          <p className="text-sm text-slate-500">Arraste para reordenar</p>
        </div>
        <Button onClick={handleAddQuestion} className="bg-purple-600 hover:bg-purple-700">
          <Plus className="w-4 h-4 mr-2" /> Nova Pergunta
        </Button>
      </div>

      {questions.length === 0 ? (
        <div className="text-center py-12 bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl">
          <FileText className="mx-auto h-12 w-12 text-slate-300 mb-3" />
          <p className="text-slate-500">Nenhuma pergunta adicionada.</p>
          <Button onClick={handleAddQuestion} variant="link" className="text-purple-600 mt-2">
            Clique para adicionar a primeira pergunta
          </Button>
        </div>
      ) : (
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="questions">
            {(provided) => (
              <div {...provided.droppableProps} ref={provided.innerRef}>
                {questions.map((question, index) => (
                  <DraggableQuestion
                    key={question.id}
                    question={question}
                    index={index}
                    onUpdate={handleUpdateQuestion}
                    onRemove={handleRemoveQuestion}
                    onDuplicate={handleDuplicateQuestion}
                    allQuestions={questions}
                  />
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      )}
    </div>
  );
}