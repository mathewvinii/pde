import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Save, FileText, Download, Upload, Trash2, Copy, Star, 
  Clock, CheckCircle, Layers, Search, Plus, LayoutTemplate
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

// Templates padrão do sistema
const DEFAULT_TEMPLATES = [
  {
    id: 'template_check_pdv',
    name: 'Checklist de PDV',
    description: 'Template básico para verificação de pontos de venda',
    category: 'trade',
    isSystem: true,
    questions: [
      { id: 'q1', text: 'O material de merchandising está visível?', type: 'select', options: ['Sim', 'Não', 'Parcialmente'], required: true },
      { id: 'q2', text: 'Os produtos estão bem posicionados?', type: 'checklist_pontuacao', options: [
        { text: 'Gôndola principal', score: 10, includeInScore: false },
        { text: 'Ponto extra', score: 5, includeInScore: false },
        { text: 'Checkout', score: 5, includeInScore: false }
      ], required: true },
      { id: 'q3', text: 'Há ruptura de produtos?', type: 'select', options: ['Sim', 'Não'], required: true },
      { id: 'q4', text: 'Foto da gôndola', type: 'photo', required: true },
      { id: 'q5', text: 'Observações gerais', type: 'texto_longo', required: false }
    ]
  },
  {
    id: 'template_satisfaction',
    name: 'Pesquisa de Satisfação',
    description: 'Template para coletar feedback de clientes',
    category: 'feedback',
    isSystem: true,
    questions: [
      { id: 'q1', text: 'Como você avalia nosso atendimento?', type: 'rating_stars', required: true },
      { id: 'q2', text: 'Qual a probabilidade de nos recomendar? (0-10)', type: 'rating_scale', required: true },
      { id: 'q3', text: 'O que mais gostou?', type: 'checklist', options: ['Atendimento', 'Preço', 'Qualidade', 'Variedade', 'Localização'], required: false },
      { id: 'q4', text: 'Sugestões de melhoria', type: 'texto_longo', required: false }
    ]
  },
  {
    id: 'template_audit',
    name: 'Auditoria de Loja',
    description: 'Template completo para auditoria de pontos de venda',
    category: 'audit',
    isSystem: true,
    questions: [
      { id: 'q1', text: 'Data da visita', type: 'date', required: true },
      { id: 'q2', text: 'Nome do responsável da loja', type: 'texto_curto', required: true },
      { id: 'q3', text: 'Avaliação da fachada', type: 'checklist_pontuacao', options: [
        { text: 'Fachada limpa', score: 5, includeInScore: false },
        { text: 'Comunicação visual atualizada', score: 10, includeInScore: false },
        { text: 'Iluminação funcionando', score: 5, includeInScore: false }
      ], required: true },
      { id: 'q4', text: 'Avaliação interna', type: 'checklist_pontuacao', options: [
        { text: 'Loja organizada', score: 10, includeInScore: false },
        { text: 'Precificação correta', score: 15, includeInScore: false },
        { text: 'Estoque adequado', score: 10, includeInScore: false },
        { text: 'Equipe uniformizada', score: 5, includeInScore: false }
      ], required: true },
      { id: 'q5', text: 'Foto da fachada', type: 'photo', required: true },
      { id: 'q6', text: 'Foto do interior', type: 'photo', required: true },
      { id: 'q7', text: 'Pontos de atenção identificados', type: 'texto_longo', required: false }
    ]
  },
  {
    id: 'template_promoter',
    name: 'Checklist do Promotor',
    description: 'Verificações diárias para promotores de vendas',
    category: 'promoter',
    isSystem: true,
    questions: [
      { id: 'q1', text: 'Horário de chegada', type: 'texto_curto', required: true },
      { id: 'q2', text: 'Atividades realizadas', type: 'checklist', options: [
        'Reposição de produtos',
        'Organização de gôndola',
        'Instalação de material POP',
        'Negociação de ponto extra',
        'Treinamento de equipe'
      ], required: true },
      { id: 'q3', text: 'Quantidade de SKUs repostos', type: 'number', required: true },
      { id: 'q4', text: 'Registre ação da concorrência', type: 'texto_longo', required: false },
      { id: 'q5', text: 'Foto do trabalho realizado', type: 'photo', required: true }
    ]
  }
];

const CATEGORIES = [
  { value: 'all', label: 'Todos' },
  { value: 'trade', label: 'Trade Marketing' },
  { value: 'feedback', label: 'Feedback' },
  { value: 'audit', label: 'Auditoria' },
  { value: 'promoter', label: 'Promotor' },
  { value: 'custom', label: 'Personalizados' }
];

export default function FormTemplateManager({ isOpen, onClose, onApplyTemplate, currentForm }) {
  const [templates, setTemplates] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateDescription, setNewTemplateDescription] = useState('');
  const [newTemplateCategory, setNewTemplateCategory] = useState('custom');

  useEffect(() => {
    // Carregar templates do localStorage + templates padrão
    const savedTemplates = JSON.parse(localStorage.getItem('form_templates') || '[]');
    setTemplates([...DEFAULT_TEMPLATES, ...savedTemplates]);
  }, [isOpen]);

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || template.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleApplyTemplate = (template) => {
    // Gerar novos IDs para as perguntas
    const questionsWithNewIds = template.questions.map((q, idx) => ({
      ...q,
      id: `q_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 9)}`,
      order: idx,
      conditionalRules: q.conditionalRules || [],
      options: q.type === 'checklist_pontuacao' 
        ? (q.options || []).map(opt => ({ ...opt }))
        : [...(q.options || [])]
    }));

    onApplyTemplate({
      title: template.name,
      description: template.description,
      questions: questionsWithNewIds
    });
    
    toast.success(`Template "${template.name}" aplicado!`);
    onClose();
  };

  const handleSaveAsTemplate = () => {
    if (!newTemplateName.trim()) {
      toast.error('Digite um nome para o template');
      return;
    }

    if (!currentForm?.questions || currentForm.questions.length === 0) {
      toast.error('O formulário precisa ter pelo menos uma pergunta');
      return;
    }

    const newTemplate = {
      id: `template_custom_${Date.now()}`,
      name: newTemplateName.trim(),
      description: newTemplateDescription.trim(),
      category: newTemplateCategory,
      isSystem: false,
      questions: currentForm.questions.map(q => ({
        ...q,
        conditionalRules: [] // Não salvar regras condicionais no template
      })),
      createdAt: new Date().toISOString()
    };

    const savedTemplates = JSON.parse(localStorage.getItem('form_templates') || '[]');
    savedTemplates.push(newTemplate);
    localStorage.setItem('form_templates', JSON.stringify(savedTemplates));

    setTemplates([...DEFAULT_TEMPLATES, ...savedTemplates]);
    setShowSaveDialog(false);
    setNewTemplateName('');
    setNewTemplateDescription('');
    
    toast.success(`Template "${newTemplate.name}" salvo com sucesso!`);
  };

  const handleDeleteTemplate = (templateId) => {
    const savedTemplates = JSON.parse(localStorage.getItem('form_templates') || '[]');
    const updatedTemplates = savedTemplates.filter(t => t.id !== templateId);
    localStorage.setItem('form_templates', JSON.stringify(updatedTemplates));
    setTemplates([...DEFAULT_TEMPLATES, ...updatedTemplates]);
    toast.success('Template removido');
  };

  const getCategoryBadge = (category) => {
    const colors = {
      trade: 'bg-blue-100 text-blue-700',
      feedback: 'bg-green-100 text-green-700',
      audit: 'bg-orange-100 text-orange-700',
      promoter: 'bg-purple-100 text-purple-700',
      custom: 'bg-slate-100 text-slate-700'
    };
    return colors[category] || colors.custom;
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LayoutTemplate className="w-5 h-5 text-purple-600" />
              Biblioteca de Templates
            </DialogTitle>
            <DialogDescription>
              Escolha um template para iniciar ou salve seu formulário atual como template
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-hidden flex flex-col">
            {/* Filtros */}
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Buscar templates..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="w-full sm:w-auto">
                <TabsList className="grid grid-cols-3 sm:flex">
                  {CATEGORIES.slice(0, 4).map(cat => (
                    <TabsTrigger key={cat.value} value={cat.value} className="text-xs">
                      {cat.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>

            {/* Lista de Templates */}
            <ScrollArea className="flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pr-4">
                <AnimatePresence>
                  {filteredTemplates.map((template) => (
                    <motion.div
                      key={template.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      <Card className="hover:shadow-md transition-shadow cursor-pointer group">
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <CardTitle className="text-base flex items-center gap-2">
                                {template.isSystem && <Star className="w-4 h-4 text-amber-500 fill-amber-500" />}
                                {template.name}
                              </CardTitle>
                              <CardDescription className="text-xs mt-1 line-clamp-2">
                                {template.description}
                              </CardDescription>
                            </div>
                            {!template.isSystem && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteTemplate(template.id);
                                }}
                                className="h-8 w-8 opacity-0 group-hover:opacity-100 text-red-500 hover:bg-red-100"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className={getCategoryBadge(template.category)}>
                                {CATEGORIES.find(c => c.value === template.category)?.label || 'Personalizado'}
                              </Badge>
                              <span className="text-xs text-slate-500 flex items-center gap-1">
                                <Layers className="w-3 h-3" />
                                {template.questions?.length || 0} perguntas
                              </span>
                            </div>
                            <Button
                              size="sm"
                              onClick={() => handleApplyTemplate(template)}
                              className="bg-purple-600 hover:bg-purple-700"
                            >
                              <Download className="w-3 h-3 mr-1" />
                              Usar
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {filteredTemplates.length === 0 && (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500">Nenhum template encontrado</p>
                </div>
              )}
            </ScrollArea>
          </div>

          <DialogFooter className="flex-shrink-0 border-t pt-4">
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            {currentForm?.questions?.length > 0 && (
              <Button onClick={() => setShowSaveDialog(true)} className="bg-green-600 hover:bg-green-700">
                <Save className="w-4 h-4 mr-2" />
                Salvar como Template
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog para salvar novo template */}
      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Salvar como Template</DialogTitle>
            <DialogDescription>
              Salve o formulário atual para reutilizá-lo posteriormente
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label>Nome do Template *</Label>
              <Input
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
                placeholder="Ex: Checklist de Verão 2024"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Descrição</Label>
              <Textarea
                value={newTemplateDescription}
                onChange={(e) => setNewTemplateDescription(e.target.value)}
                placeholder="Descreva brevemente o propósito deste template"
                className="mt-1"
                rows={3}
              />
            </div>
            <div>
              <Label>Categoria</Label>
              <select
                value={newTemplateCategory}
                onChange={(e) => setNewTemplateCategory(e.target.value)}
                className="mt-1 w-full px-3 py-2 border rounded-md"
              >
                {CATEGORIES.filter(c => c.value !== 'all').map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSaveDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveAsTemplate} className="bg-green-600 hover:bg-green-700">
              <Save className="w-4 h-4 mr-2" />
              Salvar Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}