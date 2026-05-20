import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';
import { 
  BarChart3, 
  LineChart as LineChartIcon, 
  PieChart as PieChartIcon,
  AreaChart as AreaChartIcon,
  Plus,
  Save,
  Trash2
} from 'lucide-react';

const CHART_TYPES = [
  { id: 'bar', label: 'Barras', icon: BarChart3 },
  { id: 'line', label: 'Linhas', icon: LineChartIcon },
  { id: 'pie', label: 'Pizza', icon: PieChartIcon },
  { id: 'area', label: 'Área', icon: AreaChartIcon }
];

const COLORS = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#6366f1', '#84cc16'];

export default function CustomChartBuilder({ 
  isOpen, 
  onClose, 
  data = [],
  availableFields = [],
  onSaveChart
}) {
  const [chartConfig, setChartConfig] = useState({
    title: '',
    type: 'bar',
    xAxisField: '',
    yAxisField: '',
    groupByField: '',
    aggregation: 'count'
  });

  const [previewData, setPreviewData] = useState([]);

  // Gerar dados de preview baseado na configuração
  useMemo(() => {
    if (!chartConfig.xAxisField || !data.length) {
      setPreviewData([]);
      return;
    }

    const grouped = {};
    
    data.forEach(item => {
      const xValue = item[chartConfig.xAxisField] || 'Não definido';
      
      if (!grouped[xValue]) {
        grouped[xValue] = { name: xValue, count: 0, sum: 0, values: [] };
      }
      
      grouped[xValue].count += 1;
      
      if (chartConfig.yAxisField && item[chartConfig.yAxisField]) {
        const numValue = parseFloat(item[chartConfig.yAxisField]) || 0;
        grouped[xValue].sum += numValue;
        grouped[xValue].values.push(numValue);
      }
    });

    const result = Object.values(grouped).map(g => ({
      name: g.name,
      value: chartConfig.aggregation === 'count' 
        ? g.count 
        : chartConfig.aggregation === 'sum' 
          ? g.sum 
          : g.values.length > 0 
            ? (g.sum / g.values.length).toFixed(1) 
            : 0
    }));

    // Ordenar e limitar
    result.sort((a, b) => b.value - a.value);
    setPreviewData(result.slice(0, 10));
  }, [data, chartConfig]);

  const renderChart = () => {
    if (previewData.length === 0) {
      return (
        <div className="h-64 flex items-center justify-center text-slate-400">
          Configure os campos para visualizar o gráfico
        </div>
      );
    }

    switch (chartConfig.type) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={previewData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        );
      
      case 'line':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={previewData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Line type="monotone" dataKey="value" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        );
      
      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={previewData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                outerRadius={100}
                dataKey="value"
              >
                {previewData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        );
      
      case 'area':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={previewData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Area type="monotone" dataKey="value" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} />
            </AreaChart>
          </ResponsiveContainer>
        );
      
      default:
        return null;
    }
  };

  const handleSave = () => {
    if (!chartConfig.title || !chartConfig.xAxisField) return;
    onSaveChart?.(chartConfig);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-purple-600" />
            Criar Gráfico Personalizado
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Configurações */}
          <div className="space-y-4">
            <div>
              <Label>Título do Gráfico</Label>
              <Input
                value={chartConfig.title}
                onChange={(e) => setChartConfig(p => ({ ...p, title: e.target.value }))}
                placeholder="Ex: Avaliações por Estado"
              />
            </div>

            <div>
              <Label>Tipo de Gráfico</Label>
              <div className="grid grid-cols-4 gap-2 mt-2">
                {CHART_TYPES.map(type => {
                  const Icon = type.icon;
                  return (
                    <Button
                      key={type.id}
                      variant={chartConfig.type === type.id ? 'default' : 'outline'}
                      className={`flex-col h-16 ${chartConfig.type === type.id ? 'bg-purple-600' : ''}`}
                      onClick={() => setChartConfig(p => ({ ...p, type: type.id }))}
                    >
                      <Icon className="w-5 h-5 mb-1" />
                      <span className="text-xs">{type.label}</span>
                    </Button>
                  );
                })}
              </div>
            </div>

            <div>
              <Label>Eixo X (Agrupar por)</Label>
              <Select 
                value={chartConfig.xAxisField} 
                onValueChange={(v) => setChartConfig(p => ({ ...p, xAxisField: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o campo..." />
                </SelectTrigger>
                <SelectContent>
                  {availableFields.map(field => (
                    <SelectItem key={field.key} value={field.key}>{field.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Campo de Valor (opcional)</Label>
              <Select 
                value={chartConfig.yAxisField} 
                onValueChange={(v) => setChartConfig(p => ({ ...p, yAxisField: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o campo..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>Nenhum (contar registros)</SelectItem>
                  {availableFields.filter(f => f.type === 'number').map(field => (
                    <SelectItem key={field.key} value={field.key}>{field.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Agregação</Label>
              <Select 
                value={chartConfig.aggregation} 
                onValueChange={(v) => setChartConfig(p => ({ ...p, aggregation: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="count">Contagem</SelectItem>
                  <SelectItem value="sum">Soma</SelectItem>
                  <SelectItem value="avg">Média</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Preview */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Preview: {chartConfig.title || 'Novo Gráfico'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {renderChart()}
            </CardContent>
          </Card>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button 
            onClick={handleSave} 
            disabled={!chartConfig.title || !chartConfig.xAxisField}
            className="bg-purple-600 hover:bg-purple-700"
          >
            <Save className="w-4 h-4 mr-2" />
            Salvar Gráfico
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}