import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Table,
  BarChart3,
  PieChart as PieIcon,
  TrendingUp,
  RefreshCw
} from 'lucide-react';
import { format, parseISO, getMonth, getWeek, getYear } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const COLORS = ['#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6'];

export default function ReportViewer({ 
  reportConfig, 
  evaluations = [],
  onExportCSV,
  onExportPDF,
  onRefresh
}) {
  // Processar dados do relatório
  const reportData = useMemo(() => {
    if (!reportConfig || !evaluations.length) return [];

    let filteredData = [...evaluations];

    // Aplicar filtros
    const { filters } = reportConfig;
    if (filters) {
      if (filters.startDate) {
        filteredData = filteredData.filter(e => e.evaluationDate >= filters.startDate);
      }
      if (filters.endDate) {
        filteredData = filteredData.filter(e => e.evaluationDate <= filters.endDate);
      }
      if (filters.state) {
        filteredData = filteredData.filter(e => e.state === filters.state);
      }
      if (filters.resaleName) {
        filteredData = filteredData.filter(e => e.resaleName === filters.resaleName);
      }
      if (filters.salespersonName) {
        filteredData = filteredData.filter(e => e.salespersonName === filters.salespersonName);
      }
      if (filters.channel) {
        filteredData = filteredData.filter(e => e.channel === filters.channel);
      }
      if (filters.status) {
        filteredData = filteredData.filter(e => e.status === filters.status);
      }
    }

    // Agrupar por dimensões
    const groupedData = {};
    filteredData.forEach(eval_ => {
      // Criar chave de agrupamento
      const keyParts = reportConfig.dimensions.map(dim => {
        if (dim.id === 'month') {
          const date = parseISO(eval_.evaluationDate);
          return format(date, 'MMM/yyyy', { locale: ptBR });
        }
        if (dim.id === 'week') {
          const date = parseISO(eval_.evaluationDate);
          return `Sem ${getWeek(date)}/${getYear(date)}`;
        }
        return eval_[dim.id] || 'N/A';
      });
      const key = keyParts.join(' | ');

      if (!groupedData[key]) {
        groupedData[key] = {
          _key: key,
          _items: [],
          ...reportConfig.dimensions.reduce((acc, dim, idx) => {
            acc[dim.id] = keyParts[idx];
            return acc;
          }, {})
        };
      }
      groupedData[key]._items.push(eval_);
    });

    // Calcular métricas para cada grupo
    const result = Object.values(groupedData).map(group => {
      const items = group._items;
      const approvedItems = items.filter(i => i.status === 'Aprovada');
      
      const metrics = {};
      reportConfig.metrics.forEach(metric => {
        switch (metric.type) {
          case 'count':
            metrics[metric.id] = items.length;
            break;
          case 'average':
            const scores = items.map(i => i[metric.field] || 0);
            metrics[metric.id] = scores.length > 0 
              ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) 
              : 0;
            break;
          case 'max':
            metrics[metric.id] = Math.max(...items.map(i => i[metric.field] || 0));
            break;
          case 'min':
            metrics[metric.id] = Math.min(...items.map(i => i[metric.field] || 0));
            break;
          case 'count_filter':
            metrics[metric.id] = items.filter(i => {
              return Object.entries(metric.filter).every(([k, v]) => i[k] === v);
            }).length;
            break;
          case 'percentage':
            metrics[metric.id] = items.length > 0 
              ? Math.round((approvedItems.length / items.length) * 100) 
              : 0;
            break;
        }
      });

      return {
        name: group._key,
        ...group,
        ...metrics
      };
    });

    // Ordenar por primeira métrica (decrescente)
    const firstMetricId = reportConfig.metrics[0]?.id;
    if (firstMetricId) {
      result.sort((a, b) => (b[firstMetricId] || 0) - (a[firstMetricId] || 0));
    }

    return result;
  }, [reportConfig, evaluations]);

  // Totais
  const totals = useMemo(() => {
    if (!reportConfig || !reportData.length) return {};
    
    const result = {};
    reportConfig.metrics.forEach(metric => {
      const values = reportData.map(r => r[metric.id] || 0);
      if (metric.type === 'average' || metric.type === 'percentage') {
        result[metric.id] = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
      } else {
        result[metric.id] = values.reduce((a, b) => a + b, 0);
      }
    });
    return result;
  }, [reportConfig, reportData]);

  if (!reportConfig) {
    return (
      <Card className="border-0 shadow-lg">
        <CardContent className="py-12 text-center">
          <BarChart3 className="w-16 h-16 mx-auto mb-4 text-slate-300" />
          <h3 className="text-lg font-semibold text-slate-600">Nenhum Relatório Gerado</h3>
          <p className="text-slate-500 mt-2">Configure e gere um relatório no painel ao lado.</p>
        </CardContent>
      </Card>
    );
  }

  const renderChart = () => {
    if (reportData.length === 0) {
      return (
        <div className="text-center py-12">
          <p className="text-slate-500">Sem dados para exibir com os filtros selecionados.</p>
        </div>
      );
    }

    const firstMetricId = reportConfig.metrics[0]?.id;
    const displayData = reportData.slice(0, 15); // Limitar para visualização

    switch (reportConfig.chartType) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={displayData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis 
                dataKey="name" 
                tick={{ fontSize: 10 }} 
                angle={-45} 
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                }} 
              />
              <Legend />
              {reportConfig.metrics.map((metric, idx) => (
                <Bar 
                  key={metric.id} 
                  dataKey={metric.id} 
                  name={metric.name}
                  fill={COLORS[idx % COLORS.length]} 
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        );

      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={350}>
            <PieChart>
              <Pie
                data={displayData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name.substring(0, 15)}... (${(percent * 100).toFixed(0)}%)`}
                outerRadius={120}
                fill="#8884d8"
                dataKey={firstMetricId}
              >
                {displayData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        );

      case 'line':
        return (
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={displayData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis 
                dataKey="name" 
                tick={{ fontSize: 10 }} 
                angle={-45} 
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px'
                }} 
              />
              <Legend />
              {reportConfig.metrics.map((metric, idx) => (
                <Line 
                  key={metric.id}
                  type="monotone"
                  dataKey={metric.id}
                  name={metric.name}
                  stroke={COLORS[idx % COLORS.length]}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        );

      case 'table':
      default:
        return (
          <ScrollArea className="h-[400px]">
            <table className="w-full text-sm">
              <thead className="bg-slate-100 sticky top-0">
                <tr>
                  {reportConfig.dimensions.map(dim => (
                    <th key={dim.id} className="px-4 py-3 text-left font-semibold text-slate-700">
                      {dim.icon} {dim.name}
                    </th>
                  ))}
                  {reportConfig.metrics.map(metric => (
                    <th key={metric.id} className="px-4 py-3 text-right font-semibold text-slate-700">
                      {metric.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reportData.map((row, idx) => (
                  <tr key={idx} className="border-b hover:bg-slate-50">
                    {reportConfig.dimensions.map(dim => (
                      <td key={dim.id} className="px-4 py-3 text-slate-700">
                        {row[dim.id]}
                      </td>
                    ))}
                    {reportConfig.metrics.map(metric => (
                      <td key={metric.id} className="px-4 py-3 text-right font-medium">
                        {metric.type === 'percentage' || metric.id.includes('score') 
                          ? `${row[metric.id]}%` 
                          : row[metric.id]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-100 font-semibold">
                <tr>
                  <td className="px-4 py-3" colSpan={reportConfig.dimensions.length}>
                    TOTAL / MÉDIA
                  </td>
                  {reportConfig.metrics.map(metric => (
                    <td key={metric.id} className="px-4 py-3 text-right">
                      {metric.type === 'percentage' || metric.id.includes('score')
                        ? `${totals[metric.id]}%`
                        : totals[metric.id]}
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </ScrollArea>
        );
    }
  };

  const ChartIcon = {
    table: Table,
    bar: BarChart3,
    pie: PieIcon,
    line: TrendingUp
  }[reportConfig.chartType] || Table;

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="bg-gradient-to-r from-slate-700 to-slate-800 text-white rounded-t-xl">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ChartIcon className="w-5 h-5" />
              {reportConfig.name}
            </CardTitle>
            <div className="flex gap-2 mt-2">
              {reportConfig.metrics.map(m => (
                <Badge key={m.id} className="bg-white/20 text-white text-xs">
                  {m.name}
                </Badge>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={onRefresh} className="text-white hover:bg-white/20">
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button size="sm" variant="ghost" onClick={onExportCSV} className="text-white hover:bg-white/20">
              <FileSpreadsheet className="w-4 h-4 mr-1" />
              CSV
            </Button>
            <Button size="sm" variant="ghost" onClick={onExportPDF} className="text-white hover:bg-white/20">
              <FileText className="w-4 h-4 mr-1" />
              PDF
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4">
        {/* Stats rápidas */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div className="bg-indigo-50 rounded-lg p-3 text-center">
            <p className="text-2xl font-bold text-indigo-700">{reportData.length}</p>
            <p className="text-xs text-indigo-600">Registros</p>
          </div>
          {reportConfig.metrics.slice(0, 3).map(metric => (
            <div key={metric.id} className="bg-purple-50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-purple-700">
                {metric.type === 'percentage' || metric.id.includes('score')
                  ? `${totals[metric.id] || 0}%`
                  : totals[metric.id] || 0}
              </p>
              <p className="text-xs text-purple-600 truncate">{metric.name}</p>
            </div>
          ))}
        </div>

        {/* Gráfico/Tabela */}
        {renderChart()}
      </CardContent>
    </Card>
  );
}