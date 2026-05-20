import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
  BarChart3,
  PieChart,
  TrendingUp,
  Table,
  Download,
  Save,
  FolderOpen,
  Plus,
  Trash2,
  Play,
  FileSpreadsheet,
  FileText,
  Filter,
  Layers,
  Settings2,
  Loader2,
  Check,
  X
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { User } from '@/entities/User';
import { motion, AnimatePresence } from 'framer-motion';

// Métricas disponíveis
const AVAILABLE_METRICS = [
  { id: 'count', name: 'Quantidade de Avaliações', type: 'count', icon: BarChart3 },
  { id: 'avg_score', name: 'Pontuação Média', type: 'average', field: 'score', icon: TrendingUp },
  { id: 'max_score', name: 'Pontuação Máxima', type: 'max', field: 'score', icon: TrendingUp },
  { id: 'min_score', name: 'Pontuação Mínima', type: 'min', field: 'score', icon: TrendingUp },
  { id: 'approved_count', name: 'Avaliações Aprovadas', type: 'count_filter', filter: { status: 'Aprovada' }, icon: Check },
  { id: 'pending_count', name: 'Avaliações Pendentes', type: 'count_filter', filter: { status: 'Pendente' }, icon: Loader2 },
  { id: 'reproved_count', name: 'Avaliações Reprovadas', type: 'count_filter', filter: { status: 'Reprovada' }, icon: X },
  { id: 'approval_rate', name: 'Taxa de Aprovação (%)', type: 'percentage', icon: PieChart }
];

// Dimensões disponíveis
const AVAILABLE_DIMENSIONS = [
  { id: 'salespersonName', name: 'Vendedor', icon: '👤' },
  { id: 'resaleName', name: 'Revenda', icon: '🏢' },
  { id: 'state', name: 'Estado', icon: '📍' },
  { id: 'channel', name: 'Canal', icon: '📺' },
  { id: 'evaluatorName', name: 'Avaliador', icon: '✍️' },
  { id: 'clientType', name: 'Categoria do Cliente', icon: '🏷️' },
  { id: 'month', name: 'Mês', icon: '📅' },
  { id: 'week', name: 'Semana', icon: '📆' },
  { id: 'status', name: 'Status', icon: '📊' }
];

// Tipos de visualização
const CHART_TYPES = [
  { id: 'table', name: 'Tabela', icon: Table },
  { id: 'bar', name: 'Gráfico de Barras', icon: BarChart3 },
  { id: 'pie', name: 'Gráfico de Pizza', icon: PieChart },
  { id: 'line', name: 'Gráfico de Linha', icon: TrendingUp }
];

export default function ReportBuilder({ 
  evaluations = [], 
  distinctValues = {},
  onGenerateReport,
  savedTemplates = [],
  onSaveTemplate,
  onDeleteTemplate,
  onLoadTemplate
}) {
  const [selectedMetrics, setSelectedMetrics] = useState(['count', 'avg_score']);
  const [selectedDimensions, setSelectedDimensions] = useState(['salespersonName']);
  const [chartType, setChartType] = useState('table');
  const [reportName, setReportName] = useState('');
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('metrics');
  
  // Filtros
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    state: '',
    resaleName: '',
    salespersonName: '',
    channel: '',
    status: ''
  });

  const { toast } = useToast();

  const toggleMetric = (metricId) => {
    setSelectedMetrics(prev => 
      prev.includes(metricId) 
        ? prev.filter(m => m !== metricId)
        : [...prev, metricId]
    );
  };

  const toggleDimension = (dimId) => {
    setSelectedDimensions(prev => 
      prev.includes(dimId) 
        ? prev.filter(d => d !== dimId)
        : [...prev, dimId]
    );
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleGenerateReport = () => {
    if (selectedMetrics.length === 0) {
      toast({ title: 'Atenção', description: 'Selecione pelo menos uma métrica.', variant: 'warning' });
      return;
    }
    if (selectedDimensions.length === 0) {
      toast({ title: 'Atenção', description: 'Selecione pelo menos uma dimensão.', variant: 'warning' });
      return;
    }

    const reportConfig = {
      metrics: selectedMetrics.map(id => AVAILABLE_METRICS.find(m => m.id === id)),
      dimensions: selectedDimensions.map(id => AVAILABLE_DIMENSIONS.find(d => d.id === id)),
      chartType,
      filters,
      name: reportName || 'Relatório Personalizado'
    };

    onGenerateReport(reportConfig);
  };

  const handleSaveTemplate = () => {
    if (!reportName.trim()) {
      toast({ title: 'Atenção', description: 'Digite um nome para o template.', variant: 'warning' });
      return;
    }

    const template = {
      id: Date.now().toString(),
      name: reportName,
      metrics: selectedMetrics,
      dimensions: selectedDimensions,
      chartType,
      filters,
      createdAt: new Date().toISOString()
    };

    onSaveTemplate(template);
    setIsSaveDialogOpen(false);
    setReportName('');
    toast({ title: 'Sucesso', description: 'Template salvo com sucesso!' });
  };

  const handleLoadTemplate = (template) => {
    setSelectedMetrics(template.metrics);
    setSelectedDimensions(template.dimensions);
    setChartType(template.chartType);
    setFilters(template.filters || {});
    setReportName(template.name);
    setIsTemplateDialogOpen(false);
    toast({ title: 'Template carregado', description: `"${template.name}" foi carregado.` });
  };

  const clearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      state: '',
      resaleName: '',
      salespersonName: '',
      channel: '',
      status: ''
    });
  };

  const activeFiltersCount = Object.values(filters).filter(v => v).length;

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-t-xl">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="w-5 h-5" />
            Construtor de Relatórios
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setIsTemplateDialogOpen(true)}
              className="text-white hover:bg-white/20"
            >
              <FolderOpen className="w-4 h-4 mr-1" />
              Templates ({savedTemplates.length})
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setIsSaveDialogOpen(true)}
              className="text-white hover:bg-white/20"
            >
              <Save className="w-4 h-4 mr-1" />
              Salvar
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4 mb-4">
            <TabsTrigger value="metrics" className="text-xs">
              <BarChart3 className="w-3 h-3 mr-1" />
              Métricas ({selectedMetrics.length})
            </TabsTrigger>
            <TabsTrigger value="dimensions" className="text-xs">
              <Layers className="w-3 h-3 mr-1" />
              Dimensões ({selectedDimensions.length})
            </TabsTrigger>
            <TabsTrigger value="filters" className="text-xs">
              <Filter className="w-3 h-3 mr-1" />
              Filtros {activeFiltersCount > 0 && `(${activeFiltersCount})`}
            </TabsTrigger>
            <TabsTrigger value="visualization" className="text-xs">
              <PieChart className="w-3 h-3 mr-1" />
              Visualização
            </TabsTrigger>
          </TabsList>

          {/* Métricas */}
          <TabsContent value="metrics">
            <ScrollArea className="h-[200px]">
              <div className="grid grid-cols-2 gap-2">
                {AVAILABLE_METRICS.map(metric => {
                  const Icon = metric.icon;
                  const isSelected = selectedMetrics.includes(metric.id);
                  return (
                    <motion.div
                      key={metric.id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => toggleMetric(metric.id)}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        isSelected 
                          ? 'bg-indigo-50 border-indigo-300 shadow-sm' 
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Checkbox checked={isSelected} />
                        <Icon className={`w-4 h-4 ${isSelected ? 'text-indigo-600' : 'text-slate-500'}`} />
                        <span className={`text-sm ${isSelected ? 'text-indigo-700 font-medium' : 'text-slate-600'}`}>
                          {metric.name}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* Dimensões */}
          <TabsContent value="dimensions">
            <ScrollArea className="h-[200px]">
              <div className="grid grid-cols-2 gap-2">
                {AVAILABLE_DIMENSIONS.map(dim => {
                  const isSelected = selectedDimensions.includes(dim.id);
                  return (
                    <motion.div
                      key={dim.id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => toggleDimension(dim.id)}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        isSelected 
                          ? 'bg-purple-50 border-purple-300 shadow-sm' 
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Checkbox checked={isSelected} />
                        <span className="text-lg">{dim.icon}</span>
                        <span className={`text-sm ${isSelected ? 'text-purple-700 font-medium' : 'text-slate-600'}`}>
                          {dim.name}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* Filtros */}
          <TabsContent value="filters">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-slate-600">Data Início</Label>
                  <Input
                    type="date"
                    value={filters.startDate}
                    onChange={(e) => handleFilterChange('startDate', e.target.value)}
                    className="h-9"
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-600">Data Fim</Label>
                  <Input
                    type="date"
                    value={filters.endDate}
                    onChange={(e) => handleFilterChange('endDate', e.target.value)}
                    className="h-9"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-slate-600">Estado</Label>
                  <Select value={filters.state} onValueChange={(v) => handleFilterChange('state', v)}>
                    <SelectTrigger className="h-9">
                      <SelectValue placeholder="Todos" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>Todos</SelectItem>
                      {distinctValues.states?.map(s => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs text-slate-600">Revenda</Label>
                  <Select value={filters.resaleName} onValueChange={(v) => handleFilterChange('resaleName', v)}>
                    <SelectTrigger className="h-9">
                      <SelectValue placeholder="Todas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>Todas</SelectItem>
                      {distinctValues.resales?.map(r => (
                        <SelectItem key={r} value={r}>{r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-slate-600">Vendedor</Label>
                  <Select value={filters.salespersonName} onValueChange={(v) => handleFilterChange('salespersonName', v)}>
                    <SelectTrigger className="h-9">
                      <SelectValue placeholder="Todos" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>Todos</SelectItem>
                      {distinctValues.evaluatorNames?.map(e => (
                        <SelectItem key={e} value={e}>{e}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs text-slate-600">Status</Label>
                  <Select value={filters.status} onValueChange={(v) => handleFilterChange('status', v)}>
                    <SelectTrigger className="h-9">
                      <SelectValue placeholder="Todos" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>Todos</SelectItem>
                      <SelectItem value="Aprovada">Aprovada</SelectItem>
                      <SelectItem value="Pendente">Pendente</SelectItem>
                      <SelectItem value="Reprovada">Reprovada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {activeFiltersCount > 0 && (
                <Button variant="outline" size="sm" onClick={clearFilters} className="w-full">
                  <X className="w-3 h-3 mr-1" />
                  Limpar Filtros
                </Button>
              )}
            </div>
          </TabsContent>

          {/* Visualização */}
          <TabsContent value="visualization">
            <div className="grid grid-cols-2 gap-3">
              {CHART_TYPES.map(type => {
                const Icon = type.icon;
                const isSelected = chartType === type.id;
                return (
                  <motion.div
                    key={type.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setChartType(type.id)}
                    className={`p-4 rounded-lg border cursor-pointer transition-all text-center ${
                      isSelected 
                        ? 'bg-gradient-to-br from-indigo-50 to-purple-50 border-indigo-300 shadow-sm' 
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <Icon className={`w-8 h-8 mx-auto mb-2 ${isSelected ? 'text-indigo-600' : 'text-slate-500'}`} />
                    <span className={`text-sm ${isSelected ? 'text-indigo-700 font-medium' : 'text-slate-600'}`}>
                      {type.name}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>

        {/* Resumo e Botão de Gerar */}
        <div className="mt-4 pt-4 border-t">
          <div className="flex flex-wrap gap-2 mb-3">
            {selectedMetrics.map(id => {
              const metric = AVAILABLE_METRICS.find(m => m.id === id);
              return (
                <Badge key={id} variant="secondary" className="bg-indigo-100 text-indigo-700">
                  {metric?.name}
                </Badge>
              );
            })}
            {selectedDimensions.map(id => {
              const dim = AVAILABLE_DIMENSIONS.find(d => d.id === id);
              return (
                <Badge key={id} variant="secondary" className="bg-purple-100 text-purple-700">
                  {dim?.icon} {dim?.name}
                </Badge>
              );
            })}
          </div>

          <Button 
            onClick={handleGenerateReport} 
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
          >
            <Play className="w-4 h-4 mr-2" />
            Gerar Relatório
          </Button>
        </div>
      </CardContent>

      {/* Dialog Salvar Template */}
      <Dialog open={isSaveDialogOpen} onOpenChange={setIsSaveDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Save className="w-5 h-5 text-indigo-600" />
              Salvar Template
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome do Template</Label>
              <Input
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
                placeholder="Ex: Relatório Mensal de Vendas"
              />
            </div>
            <div className="text-sm text-slate-500">
              <p>Este template salvará:</p>
              <ul className="list-disc ml-4 mt-1">
                <li>{selectedMetrics.length} métrica(s)</li>
                <li>{selectedDimensions.length} dimensão(ões)</li>
                <li>Tipo: {CHART_TYPES.find(c => c.id === chartType)?.name}</li>
                <li>{activeFiltersCount} filtro(s) ativo(s)</li>
              </ul>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSaveDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSaveTemplate}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Templates Salvos */}
      <Dialog open={isTemplateDialogOpen} onOpenChange={setIsTemplateDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-purple-600" />
              Templates Salvos
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-[300px]">
            {savedTemplates.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <FolderOpen className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                <p>Nenhum template salvo ainda</p>
              </div>
            ) : (
              <div className="space-y-2">
                {savedTemplates.map(template => (
                  <div 
                    key={template.id}
                    className="p-3 border rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-slate-800">{template.name}</h4>
                        <p className="text-xs text-slate-500">
                          {template.metrics.length} métricas • {template.dimensions.length} dimensões
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleLoadTemplate(template)}>
                          Carregar
                        </Button>
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          onClick={() => onDeleteTemplate(template.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </Card>
  );
}