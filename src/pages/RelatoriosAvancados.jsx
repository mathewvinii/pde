import React, { useState, useEffect } from 'react';
import { Evaluation } from '@/entities/Evaluation';
import { User } from '@/entities/User';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, FileBarChart, AlertCircle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import ReportBuilder from '@/components/reports/ReportBuilder';
import ReportViewer from '@/components/reports/ReportViewer';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function RelatoriosAvancados() {
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [reportConfig, setReportConfig] = useState(null);
  const [savedTemplates, setSavedTemplates] = useState([]);
  const [distinctValues, setDistinctValues] = useState({});
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [user, evalData] = await Promise.all([
        User.me(),
        Evaluation.list('-evaluationDate', 500)
      ]);
      
      setCurrentUser(user);
      setEvaluations(evalData);
      
      // Carregar templates salvos do usuário
      if (user.reportTemplates) {
        setSavedTemplates(user.reportTemplates);
      }

      // Extrair valores distintos para filtros
      const states = [...new Set(evalData.map(e => e.state).filter(Boolean))].sort();
      const resales = [...new Set(evalData.map(e => e.resaleName).filter(Boolean))].sort();
      const channels = [...new Set(evalData.map(e => e.channel).filter(Boolean))].sort();
      const evaluatorNames = [...new Set(evalData.map(e => e.salespersonName).filter(Boolean))].sort();
      
      setDistinctValues({ states, resales, channels, evaluatorNames });
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast({ title: 'Erro', description: 'Não foi possível carregar os dados.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = (config) => {
    setReportConfig(config);
    toast({ title: 'Relatório Gerado', description: `"${config.name}" foi gerado com sucesso.` });
  };

  const handleSaveTemplate = async (template) => {
    try {
      const updatedTemplates = [...savedTemplates, template];
      await User.updateMyUserData({ reportTemplates: updatedTemplates });
      setSavedTemplates(updatedTemplates);
    } catch (error) {
      toast({ title: 'Erro', description: 'Não foi possível salvar o template.', variant: 'destructive' });
    }
  };

  const handleDeleteTemplate = async (templateId) => {
    try {
      const updatedTemplates = savedTemplates.filter(t => t.id !== templateId);
      await User.updateMyUserData({ reportTemplates: updatedTemplates });
      setSavedTemplates(updatedTemplates);
      toast({ title: 'Template excluído', description: 'O template foi removido.' });
    } catch (error) {
      toast({ title: 'Erro', description: 'Não foi possível excluir o template.', variant: 'destructive' });
    }
  };

  const handleExportCSV = () => {
    if (!reportConfig) return;

    try {
      // Gerar dados do relatório
      let filteredData = [...evaluations];
      const { filters } = reportConfig;
      
      if (filters) {
        if (filters.startDate) filteredData = filteredData.filter(e => e.evaluationDate >= filters.startDate);
        if (filters.endDate) filteredData = filteredData.filter(e => e.evaluationDate <= filters.endDate);
        if (filters.state) filteredData = filteredData.filter(e => e.state === filters.state);
        if (filters.resaleName) filteredData = filteredData.filter(e => e.resaleName === filters.resaleName);
        if (filters.status) filteredData = filteredData.filter(e => e.status === filters.status);
      }

      // Criar cabeçalhos
      const headers = [
        ...reportConfig.dimensions.map(d => d.name),
        ...reportConfig.metrics.map(m => m.name)
      ];

      // Agrupar e calcular métricas (simplificado)
      const groupedData = {};
      filteredData.forEach(eval_ => {
        const key = reportConfig.dimensions.map(d => eval_[d.id] || 'N/A').join(' | ');
        if (!groupedData[key]) {
          groupedData[key] = { items: [], dims: reportConfig.dimensions.map(d => eval_[d.id] || 'N/A') };
        }
        groupedData[key].items.push(eval_);
      });

      const rows = Object.values(groupedData).map(group => {
        const metricsValues = reportConfig.metrics.map(metric => {
          const items = group.items;
          switch (metric.type) {
            case 'count': return items.length;
            case 'average': 
              const scores = items.map(i => i[metric.field] || 0);
              return scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
            case 'count_filter':
              return items.filter(i => Object.entries(metric.filter).every(([k, v]) => i[k] === v)).length;
            case 'percentage':
              const approved = items.filter(i => i.status === 'Aprovada').length;
              return items.length > 0 ? Math.round((approved / items.length) * 100) : 0;
            default: return 0;
          }
        });
        return [...group.dims, ...metricsValues];
      });

      // Converter para CSV
      const csvContent = [
        headers.join(';'),
        ...rows.map(row => row.join(';'))
      ].join('\n');

      // Download
      const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `relatorio_${format(new Date(), 'yyyy-MM-dd_HHmm')}.csv`;
      link.click();

      toast({ title: 'Exportado', description: 'Relatório exportado em CSV.' });
    } catch (error) {
      toast({ title: 'Erro', description: 'Não foi possível exportar.', variant: 'destructive' });
    }
  };

  const handleExportPDF = async () => {
    try {
      const { default: jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      
      // Título
      doc.setFontSize(18);
      doc.text(reportConfig?.name || 'Relatório', 20, 20);
      
      doc.setFontSize(10);
      doc.text(`Gerado em: ${format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}`, 20, 30);
      
      // Métricas e Dimensões
      doc.setFontSize(12);
      doc.text('Métricas: ' + reportConfig?.metrics.map(m => m.name).join(', '), 20, 45);
      doc.text('Dimensões: ' + reportConfig?.dimensions.map(d => d.name).join(', '), 20, 55);
      
      // Filtros aplicados
      const activeFilters = Object.entries(reportConfig?.filters || {})
        .filter(([_, v]) => v)
        .map(([k, v]) => `${k}: ${v}`);
      
      if (activeFilters.length > 0) {
        doc.text('Filtros: ' + activeFilters.join(', '), 20, 65);
      }

      doc.setFontSize(10);
      doc.text('Para dados detalhados, exporte em CSV.', 20, 80);
      
      doc.save(`relatorio_${format(new Date(), 'yyyy-MM-dd_HHmm')}.pdf`);
      toast({ title: 'Exportado', description: 'Relatório exportado em PDF.' });
    } catch (error) {
      toast({ title: 'Erro', description: 'Não foi possível exportar PDF.', variant: 'destructive' });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <FileBarChart className="w-8 h-8 text-indigo-600" />
            Relatórios Avançados
          </h1>
          <p className="text-slate-600 mt-1">Crie relatórios personalizados com métricas e dimensões</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <span>{evaluations.length} avaliações disponíveis</span>
        </div>
      </div>

      {evaluations.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 text-slate-300" />
            <h3 className="text-lg font-semibold text-slate-600">Sem Dados</h3>
            <p className="text-slate-500 mt-2">Não há avaliações para gerar relatórios.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Construtor - 2 colunas */}
          <div className="lg:col-span-2">
            <ReportBuilder
              evaluations={evaluations}
              distinctValues={distinctValues}
              onGenerateReport={handleGenerateReport}
              savedTemplates={savedTemplates}
              onSaveTemplate={handleSaveTemplate}
              onDeleteTemplate={handleDeleteTemplate}
            />
          </div>

          {/* Visualizador - 3 colunas */}
          <div className="lg:col-span-3">
            <ReportViewer
              reportConfig={reportConfig}
              evaluations={evaluations}
              onExportCSV={handleExportCSV}
              onExportPDF={handleExportPDF}
              onRefresh={() => setReportConfig({ ...reportConfig })}
            />
          </div>
        </div>
      )}
    </div>
  );
}