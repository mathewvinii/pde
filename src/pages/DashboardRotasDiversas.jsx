import React, { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { InsightReport } from '@/entities/InsightReport';
import { RotaAssessment } from '@/entities/RotaAssessment';
import { Evaluation, CustomForm, Revenda } from '@/entities';
import { useToast } from "@/components/ui/use-toast";
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Filter, Trash2, Download, Lightbulb, BarChart3, TrendingUp, Users, FileText, Plus, Maximize, Trophy } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from "@/components/ui/label";

import EvaluationDetailsModal from '@/components/dashboard/EvaluationDetailsModal';
import EvaluationTable from '@/components/routes/EvaluationTable';
import InsightsTab from '@/components/dashboard/InsightsTab';
import RotasAssessmentView from '@/components/routes/RotasAssessmentView';
import CadastrarRotasModal from '@/components/routes/CadastrarRotasModal';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line, LabelList } from 'recharts';
import { format, parseISO, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMediaQuery } from '@/components/hooks/useMediaQuery';
import MobileFilters from '@/components/ui/MobileFilters';
import RankingList from '@/components/dashboard/RankingList';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import DashboardPDFExport from '@/components/dashboard/DashboardPDFExport';
import StandardFiltersPanel from '@/components/filters/StandardFiltersPanel';
import { useUserNicknames } from '@/components/hooks/useUserNicknames';

const InteractiveDashboard = lazy(() => import('@/components/dashboard/InteractiveDashboard'));
const AIFormInsights = lazy(() => import('@/components/ai/AIFormInsights'));
const AIPredictiveWidget = lazy(() => import('@/components/ai/AIPredictiveWidget'));
const ComparativoDesempenho = lazy(() => import('@/components/dashboard/ComparativoDesempenho'));

const TABS = {
  SUMMARY: 'summary',
  INTERACTIVE: 'interactive',
  INSIGHTS: 'insights',
  COMPARATIVO: 'comparativo'
};

// ANALYSIS_TYPES moved to InsightsTab component

// Debounce hook
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

export default function DashboardRotasDiversas() {
  const [activeTab, setActiveTab] = useState(TABS.SUMMARY);
  const [visitedTabs, setVisitedTabs] = useState(new Set([TABS.SUMMARY]));
  const { user: currentUser } = useAuth();
  const { getDisplayName } = useUserNicknames();
  
  // Limite dinâmico: padrão só mês corrente (rápido), sobe para 5000 quando filtro de data é aplicado
  const [fetchLimit, setFetchLimit] = useState(300);
  
  // Mês corrente para filtro padrão
  const currentMonthStart = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  }, []);
  
  // State para dados
  const [evaluations, setEvaluations] = useState([]);
  const [forms, setForms] = useState([]);
  const [rotasAssessment, setRotasAssessment] = useState([]);
  const [revendas, setRevendas] = useState([]);
  const [loadingEvals, setLoadingEvals] = useState(false);
  const [loadingForms, setLoadingForms] = useState(false);
  
  const queryClient = useQueryClient();
  
  // Load data
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoadingEvals(true);
        const evals = await Evaluation.filter({ evaluationType: 'Custom' }, '-created_date', fetchLimit);
        setEvaluations(evals || []);
      } catch (err) {
        console.error('Erro ao carregar avaliações:', err);
      } finally {
        setLoadingEvals(false);
      }
    };
    loadData();
  }, [fetchLimit]);
  
  useEffect(() => {
    const loadForms = async () => {
      try {
        setLoadingForms(true);
        const formsList = await CustomForm.filter({ status: 'ativo' });
        setForms(formsList || []);
      } catch (err) {
        console.error('Erro ao carregar formulários:', err);
      } finally {
        setLoadingForms(false);
      }
    };
    loadForms();
  }, []);
  

  
  useEffect(() => {
    const loadRotas = async () => {
      try {
        const rotas = await RotaAssessment.filter({ status: 'ativo' });
        setRotasAssessment(rotas || []);
      } catch (err) {
        console.error('Erro ao carregar rotas:', err);
      }
    };
    loadRotas();
  }, []);
  
  useEffect(() => {
    const loadRevendas = async () => {
      try {
        const revendasList = await Revenda.filter({ status: 'ativa' });
        setRevendas(revendasList || []);
      } catch (err) {
        console.error('Erro ao carregar revendas:', err);
      }
    };
    loadRevendas();
  }, []);

  const loading = loadingEvals || loadingForms;

  // Flag para renderizar widgets pesados de IA somente após o conteúdo principal
  const [mountAIWidgets, setMountAIWidgets] = useState(false);
  useEffect(() => {
    if (!loading) {
      const t = setTimeout(() => setMountAIWidgets(true), 400);
      return () => clearTimeout(t);
    }
  }, [loading]);
  const isAdmin = currentUser?.tipo_usuario === 'Administrador' || currentUser?.role === 'admin';

  // Summary Tab Filters
  const [summaryFilters, setSummaryFilters] = useState({
    startDate: '',
    endDate: '',
    formTitle: '',
    evaluatorName: '',
    revendaName: ''
  });

  // clientName com debounce para evitar recálculo a cada tecla
  const [clientNameInput, setClientNameInput] = useState('');
  const debouncedClientName = useDebounce(clientNameInput, 300);

  // Insight state moved to InsightsTab component

  // Modal States
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedEvaluationDetails, setSelectedEvaluationDetails] = useState(null);
  const [isCadastrarRotasModalOpen, setIsCadastrarRotasModalOpen] = useState(false);
  const [editingRota, setEditingRota] = useState(null);
  const [isRotasViewModalOpen, setIsRotasViewModalOpen] = useState(false);

  const isMobile = useMediaQuery('(max-width: 768px)');
  const { toast } = useToast();

  const handleTabChange = useCallback((tab) => {
    setActiveTab(tab);
    setVisitedTabs(prev => new Set([...prev, tab]));
    // When opening Insights tab, load full history so all periods are available
    if (tab === TABS.INSIGHTS) setFetchLimit(5000);
  }, []);

  // Função para carregar html2canvas dinamicamente
  const loadHtml2Canvas = () => {
    return new Promise((resolve, reject) => {
      if (window.html2canvas) { resolve(window.html2canvas); return; }
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js';
      script.onload = () => window.html2canvas ? resolve(window.html2canvas) : reject(new Error('html2canvas não carregou'));
      script.onerror = () => reject(new Error('Falha ao carregar html2canvas'));
      document.head.appendChild(script);
    });
  };

  const downloadRotasAssessmentPNG = async () => {
    const contentElement = document.querySelector('[data-rotas-assessment-content]');
    if (!contentElement) {
      toast({ title: "Erro", description: "Não foi possível encontrar o conteúdo.", variant: "destructive" });
      return;
    }
    try {
      const html2canvas = await loadHtml2Canvas();
      const clonedElement = contentElement.cloneNode(true);
      clonedElement.style.cssText = `position:absolute;top:-9999px;left:-9999px;width:${contentElement.offsetWidth}px;height:auto;max-height:none;overflow:visible;background:#fff;padding:20px`;
      clonedElement.querySelectorAll('[data-radix-scroll-area-viewport]').forEach(el => {
        el.style.height = 'auto'; el.style.maxHeight = 'none'; el.style.overflow = 'visible';
      });
      document.body.appendChild(clonedElement);
      await new Promise(r => setTimeout(r, 100));
      const canvas = await html2canvas(clonedElement, { useCORS: true, scale: 1.5, backgroundColor: '#ffffff', logging: false });
      document.body.removeChild(clonedElement);
      const dateStr = new Date().toISOString().split('T')[0];
      canvas.toBlob(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `Acompanhamento_Rotas_Assessment_${dateStr}.png`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast({ title: "Download concluído" });
      }, 'image/png');
    } catch (error) {
      toast({ title: "Erro no download", variant: "destructive" });
    }
  };





  const distinctValues = useMemo(() => {
    const evaluatorNames = new Set();
    const formTitles = new Set();
    const salespersonNames = new Set();
    const revendaNames = new Set();
    const availablePeriods = new Set();
    // Use ALL evaluations (unfiltered) so periods from previous months appear in Insights
    for (const e of evaluations) {
      if (e.evaluatorName) evaluatorNames.add(e.evaluatorName);
      if (e.formTitle) formTitles.add(e.formTitle);
      if (e.salespersonName && e.salespersonName !== 'N/A') salespersonNames.add(e.salespersonName);
      if (e.resaleName) revendaNames.add(e.resaleName);
      if (e.evaluationDate) {
        const date = new Date(e.evaluationDate);
        availablePeriods.add(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
      }
    }
    return {
      evaluatorNames: [...evaluatorNames].sort(),
      formTitles: [...formTitles].sort(),
      salespersonNames: [...salespersonNames].sort(),
      revendaNames: [...revendaNames].sort(),
      availablePeriods: [...availablePeriods].sort().reverse()
    };
  }, [evaluations]);

  // Quando o usuário aplica datas fora do mês corrente, aumenta o limite de fetch
  useEffect(() => {
    const hasDateFilter = summaryFilters.startDate || summaryFilters.endDate;
    if (hasDateFilter && fetchLimit < 5000) {
      setFetchLimit(5000);
    }
  }, [summaryFilters.startDate, summaryFilters.endDate]);

  // filteredEvaluations como useMemo — sem data filter = exibe apenas mês corrente
  const filteredEvaluations = useMemo(() => {
    let filtered = evaluations;
    // Filtro padrão: mês corrente quando não há filtro de data
    const effectiveStart = summaryFilters.startDate || currentMonthStart;
    filtered = filtered.filter(e => new Date(e.evaluationDate) >= new Date(effectiveStart));
    if (summaryFilters.endDate) filtered = filtered.filter(e => new Date(e.evaluationDate) <= new Date(summaryFilters.endDate));
    if (summaryFilters.formTitle) filtered = filtered.filter(e => e.formTitle === summaryFilters.formTitle);
    if (summaryFilters.evaluatorName) filtered = filtered.filter(e => e.evaluatorName === summaryFilters.evaluatorName);
    if (debouncedClientName) filtered = filtered.filter(e => e.clientName && e.clientName.toLowerCase().includes(debouncedClientName.toLowerCase()));
    if (summaryFilters.revendaName) filtered = filtered.filter(e => e.resaleName === summaryFilters.revendaName);
    return filtered;
  }, [summaryFilters, evaluations, debouncedClientName, currentMonthStart]);

  const summaryData = useMemo(() => {
    const totalEvaluations = filteredEvaluations.length;
    const totalForms = [...new Set(filteredEvaluations.map(e => e.formTitle))].length;
    const totalEvaluators = [...new Set(filteredEvaluations.map(e => e.evaluatorName))].length;
    const averageScore = filteredEvaluations.length > 0
      ? (filteredEvaluations.reduce((sum, e) => sum + (e.score || 0), 0) / filteredEvaluations.length).toFixed(1)
      : 0;
    return { totalEvaluations, totalForms, totalEvaluators, averageScore };
  }, [filteredEvaluations]);

  const formData = useMemo(() => {
    const formStats = {};
    filteredEvaluations.forEach(e => {
      if (!formStats[e.formTitle]) formStats[e.formTitle] = { count: 0, totalScore: 0 };
      formStats[e.formTitle].count += 1;
      formStats[e.formTitle].totalScore += (e.score || 0);
    });
    return Object.entries(formStats).map(([name, stats]) => ({
      name, count: stats.count,
      averageScore: stats.count > 0 ? (stats.totalScore / stats.count).toFixed(1) : 0
    })).sort((a, b) => b.count - a.count);
  }, [filteredEvaluations]);

  const sellerChartData = useMemo(() => {
    const sellerStats = {};
    filteredEvaluations.forEach(e => {
      const displayName = getDisplayName(e.salespersonName, e.salespersonNickname) || 'Não identificado';
      if (!sellerStats[displayName]) sellerStats[displayName] = { name: displayName, count: 0 };
      sellerStats[displayName].count += 1;
    });
    return Object.values(sellerStats).sort((a, b) => b.count - a.count).slice(0, 10);
  }, [filteredEvaluations, getDisplayName]);

  const userResponseData = useMemo(() => {
    const userStats = {};
    filteredEvaluations.forEach(e => {
      const displayName = getDisplayName(e.evaluatorName, e.evaluatorNickname) || 'Não identificado';
      if (!userStats[displayName]) userStats[displayName] = { name: displayName, count: 0 };
      userStats[displayName].count += 1;
    });
    return Object.values(userStats).sort((a, b) => b.count - a.count).slice(0, 10);
  }, [filteredEvaluations, getDisplayName]);

  const activeFiltersCount = useMemo(() =>
    Object.values(summaryFilters).filter(v => v && v !== '').length + (clientNameInput ? 1 : 0),
    [summaryFilters, clientNameInput]);

  const activeFiltersList = useMemo(() => {
    const filters = [];
    if (summaryFilters.formTitle) filters.push({ label: "Form", value: summaryFilters.formTitle });
    if (summaryFilters.evaluatorName) filters.push({ label: "Avaliador", value: summaryFilters.evaluatorName });
    if (clientNameInput) filters.push({ label: "Cliente", value: clientNameInput });
    if (summaryFilters.revendaName) filters.push({ label: "Revenda", value: summaryFilters.revendaName });
    return filters;
  }, [summaryFilters, clientNameInput]);

  const filteredRotasAssessment = useMemo(() => {
    if (!summaryFilters.evaluatorName || summaryFilters.evaluatorName === 'all') return rotasAssessment;
    return rotasAssessment.filter(rota => rota.avaliadorNome === summaryFilters.evaluatorName);
  }, [rotasAssessment, summaryFilters.evaluatorName]);

  const timelineData = useMemo(() => {
    const monthStats = {};
    filteredEvaluations.forEach(e => {
      if (isValid(parseISO(e.evaluationDate))) {
        const monthKey = format(parseISO(e.evaluationDate), 'yyyy-MM');
        if (!monthStats[monthKey]) monthStats[monthKey] = { count: 0, totalScore: 0 };
        monthStats[monthKey].count += 1;
        monthStats[monthKey].totalScore += (e.score || 0);
      }
    });
    return Object.entries(monthStats)
      .map(([month, stats]) => ({
        month: format(parseISO(`${month}-01`), 'MMM/yy', { locale: ptBR }),
        rawMonth: month,
        count: stats.count,
        averageScore: stats.count > 0 ? (stats.totalScore / stats.count).toFixed(1) : 0
      }))
      .sort((a, b) => a.rawMonth.localeCompare(b.rawMonth));
  }, [filteredEvaluations]);

  const clearSummaryFilters = useCallback(() => {
    setSummaryFilters({ startDate: '', endDate: '', formTitle: '', evaluatorName: '', revendaName: '' });
    setClientNameInput('');
  }, []);

  const handleViewDetails = useCallback((evaluation) => {
    setSelectedEvaluationDetails(evaluation);
    setIsDetailsModalOpen(true);
  }, []);

  const handleRotasCadastroSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['rotasAssessment'] });
    toast({ title: "Dados atualizados com sucesso!", variant: "success" });
    setEditingRota(null);
  }, [queryClient, toast]);

  const handleEditRota = useCallback((rota) => {
    setEditingRota(rota);
    setIsCadastrarRotasModalOpen(true);
  }, []);

  const handleDeleteRota = useCallback(async (rota) => {
    if (!confirm(`Tem certeza que deseja excluir a rota assessment de ${rota.avaliadorNome}?`)) return;
    try {
      await RotaAssessment.update(rota.id, { status: 'inativo' });
      toast({ title: "Rota Assessment excluída com sucesso!", variant: "success" });
      queryClient.invalidateQueries({ queryKey: ['rotasAssessment'] });
    } catch (error) {
      toast({ title: "Erro ao excluir rota assessment", variant: "destructive" });
    }
  }, [queryClient, toast]);

  const handleCloseCadastrarModal = useCallback(() => {
    setIsCadastrarRotasModalOpen(false);
    setEditingRota(null);
  }, []);

  if (loading) {
    return (
      <div className="p-4 md:px-8 md:py-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <div className="h-7 w-48 bg-slate-100 rounded-xl animate-pulse" />
            <div className="h-4 w-64 bg-slate-50 rounded-lg animate-pulse" />
          </div>
          <div className="h-9 w-40 bg-slate-100 rounded-full animate-pulse" />
        </div>
        <div className="h-10 w-80 bg-slate-100 rounded-full animate-pulse" />
        <div className="h-24 w-full bg-white rounded-2xl border border-slate-100 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1,2,3,4].map(i => <div key={i} className="h-24 bg-white rounded-2xl border border-slate-100 animate-pulse" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-72 bg-white rounded-2xl border border-slate-100 animate-pulse" />
          <div className="h-72 bg-white rounded-2xl border border-slate-100 animate-pulse" />
        </div>
      </div>
    );
  }

  const handleApplySummaryFilters = () => {
    // Filtros se aplicam automaticamente em filteredEvaluations via useMemo
  };

  const FilterControls = (
    <StandardFiltersPanel
      filters={summaryFilters}
      setFilters={setSummaryFilters}
      onApply={handleApplySummaryFilters}
      onReset={clearSummaryFilters}
      distinctValues={{
        resales: distinctValues.revendaNames,
        evaluatorNames: distinctValues.evaluatorNames,
        channels: [],
        formTitles: distinctValues.formTitles,
      }}
      showForm={true}
      showStatus={false}
    />
  );

  return (
    <div>
      {/* Header Enterprise BI */}
      <div className="bg-white border-b border-[#E5E7EB] px-6 pt-5 pb-5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#EFF6FF] rounded-xl flex items-center justify-center border border-[#BFDBFE]">
              <BarChart3 className="w-5 h-5 text-[#2563EB]" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-extrabold text-[#111827] leading-tight">Rotas Assessment</h1>
              <p className="text-[#6B7280] text-xs mt-0.5">Desempenho e análise dos formulários</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isMobile && (
              <DashboardPDFExport
                activeTab={activeTab}
                summaryData={summaryData}
                summaryFilters={summaryFilters}
                filteredCount={filteredEvaluations.length}
              />
            )}
            {isAdmin && (
              <Button onClick={() => { setEditingRota(null); setIsCadastrarRotasModalOpen(true); }}
                style={{ background: '#2563EB' }}
                className="text-white rounded-xl text-xs md:text-sm px-4 py-2 hover:opacity-90"
                size={isMobile ? "sm" : "default"}>
                <Plus className="w-4 h-4 mr-1.5" />
                {isMobile ? "Cadastrar" : "Cadastrar Rotas Assessment"}
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 md:px-8 md:py-6">
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="bg-white border border-slate-200 p-1 rounded-full h-9 inline-flex gap-0.5 shadow-sm mb-6">
          <TabsTrigger value={TABS.SUMMARY} className="data-[state=active]:bg-[#2563EB] data-[state=active]:text-white data-[state=active]:shadow-sm rounded-full text-[11px] md:text-sm px-4 text-slate-500 font-medium">Resumo</TabsTrigger>
          <TabsTrigger value={TABS.INTERACTIVE} className="data-[state=active]:bg-[#2563EB] data-[state=active]:text-white data-[state=active]:shadow-sm rounded-full text-[11px] md:text-sm px-4 text-slate-500 font-medium">Interativo</TabsTrigger>
          <TabsTrigger value={TABS.INSIGHTS} className="data-[state=active]:bg-[#2563EB] data-[state=active]:text-white data-[state=active]:shadow-sm rounded-full text-[11px] md:text-sm px-4 text-slate-500 font-medium">IA Insights</TabsTrigger>
          <TabsTrigger value={TABS.COMPARATIVO} className="data-[state=active]:bg-[#2563EB] data-[state=active]:text-white data-[state=active]:shadow-sm rounded-full text-[11px] md:text-sm px-4 text-slate-500 font-medium">Comparativo</TabsTrigger>
        </TabsList>

        <TabsContent value={TABS.SUMMARY} className="mt-0">
          {fetchLimit === 300 && (
            <div className="mb-4 flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-700">
              <span>📅 Exibindo dados do <strong>mês corrente</strong>. Altere o filtro de data para buscar outros períodos (o sistema carregará o histórico completo).</span>
            </div>
          )}
          <div className="mb-6">
            {FilterControls}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 md:p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] md:text-xs font-semibold text-slate-400 uppercase tracking-wide">Avaliações</span>
                <div className="p-1.5 rounded-lg bg-violet-50"><FileText className="h-3.5 w-3.5 text-violet-500" /></div>
              </div>
              <p className="text-2xl md:text-3xl font-bold text-slate-900">{summaryData.totalEvaluations}</p>
              <p className="text-[10px] text-slate-400 mt-1">total no período</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 md:p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] md:text-xs font-semibold text-slate-400 uppercase tracking-wide">Formulários</span>
                <div className="p-1.5 rounded-lg bg-indigo-50"><BarChart3 className="h-3.5 w-3.5 text-indigo-500" /></div>
              </div>
              <p className="text-2xl md:text-3xl font-bold text-slate-900">{summaryData.totalForms}</p>
              <p className="text-[10px] text-slate-400 mt-1">tipos distintos</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 md:p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] md:text-xs font-semibold text-slate-400 uppercase tracking-wide">Avaliadores</span>
                <div className="p-1.5 rounded-lg bg-emerald-50"><Users className="h-3.5 w-3.5 text-emerald-500" /></div>
              </div>
              <p className="text-2xl md:text-3xl font-bold text-slate-900">{summaryData.totalEvaluators}</p>
              <p className="text-[10px] text-slate-400 mt-1">ativos no período</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 md:p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] md:text-xs font-semibold text-slate-400 uppercase tracking-wide">Pontuação</span>
                <div className="p-1.5 rounded-lg bg-amber-50"><TrendingUp className="h-3.5 w-3.5 text-amber-500" /></div>
              </div>
              <p className="text-2xl md:text-3xl font-bold text-slate-900">{summaryData.averageScore}<span className="text-lg font-semibold text-slate-400">%</span></p>
              <p className="text-[10px] text-slate-400 mt-1">média geral</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
              <div className="px-5 pt-5 pb-3 border-b border-slate-50">
                <p className="text-sm font-semibold text-slate-700">Avaliações por Formulário</p>
              </div>
              <div className="p-4 h-64 md:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={formData} layout="vertical" margin={{ top: 5, right: 40, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fill: '#475569', fontSize: 12 }} />
                    <YAxis dataKey="name" type="category" width={150} tick={{ fill: '#475569', fontSize: 10 }} />
                    <Tooltip formatter={(value) => [value, "Avaliações"]} contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }} />
                    <Bar dataKey="count" fill="#2563EB" name="Avaliações" radius={[0, 4, 4, 0]}>
                      <LabelList dataKey="count" position="right" style={{ fill: '#475569', fontSize: 12 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
              <div className="px-5 pt-5 pb-3 border-b border-slate-50 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />Ranking de Vendedores
                </p>
              </div>
              <div className="p-4 h-64 md:h-72">
                <RankingList data={sellerChartData} valueLabel="Avaliações" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
              <div className="px-5 pt-5 pb-3 border-b border-slate-50 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-emerald-400" />
                <p className="text-sm font-semibold text-slate-700">Usuários com Mais Respostas</p>
              </div>
              <div className="p-4 h-64 md:h-72">
                <RankingList data={userResponseData} valueLabel="Respostas" />
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
              <div className="px-5 pt-5 pb-3 border-b border-slate-50 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-700">Acompanhamento de Rotas</p>
                <button onClick={() => setIsRotasViewModalOpen(true)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
                  <Maximize className="h-4 w-4" />
                </button>
              </div>
              <div className="p-4 h-64 md:h-72">
                <RotasAssessmentView
                   rotasAssessment={filteredRotasAssessment} evaluations={evaluations}
                   onEdit={handleEditRota} onDelete={handleDeleteRota} isAdmin={isAdmin}
                   startDate={summaryFilters.startDate} endDate={summaryFilters.endDate}
                 />
              </div>
            </div>
          </div>

          {mountAIWidgets && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
              <Suspense fallback={<div className="h-40 rounded-2xl bg-slate-50 animate-pulse" />}>
                <AIFormInsights evaluations={filteredEvaluations} forms={forms} onInsightAction={() => {}} />
              </Suspense>
              <Suspense fallback={<div className="h-40 rounded-2xl bg-slate-50 animate-pulse" />}>
                <AIPredictiveWidget evaluations={filteredEvaluations} title="Previsão de Tendências (IA)" />
              </Suspense>
            </div>
          )}
          {!mountAIWidgets && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
              <div className="h-40 rounded-2xl bg-slate-50 animate-pulse" />
              <div className="h-40 rounded-2xl bg-slate-50 animate-pulse" />
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm mb-6">
            <div className="px-5 pt-5 pb-3 border-b border-slate-50">
              <p className="text-sm font-semibold text-slate-700">Evolução Mensal</p>
            </div>
            <div className="p-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timelineData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="left" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line yAxisId="left" type="monotone" dataKey="count" stroke="#2563EB" name="Quantidade" strokeWidth={2.5} dot={{ r: 3, fill: '#2563EB' }} />
                  <Line yAxisId="right" type="monotone" dataKey="averageScore" stroke="#06b6d4" name="Pontuação Média" strokeWidth={2.5} dot={{ r: 3, fill: '#06b6d4' }}>
                    <LabelList dataKey="averageScore" position="top" formatter={(value) => `${value}%`} style={{ fill: '#06b6d4', fontSize: 11, fontWeight: '600' }} />
                  </Line>
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <EvaluationTable evaluations={filteredEvaluations} onViewDetails={handleViewDetails} isCustomFormResponseList={true} />
        </TabsContent>

        <TabsContent value={TABS.INTERACTIVE} className="mt-0">
          {visitedTabs.has(TABS.INTERACTIVE) && (
            <Suspense fallback={<div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 text-[#2563EB] animate-spin" /></div>}>
              <InteractiveDashboard evaluations={evaluations} revendas={revendas} />
            </Suspense>
          )}
        </TabsContent>

        <TabsContent value={TABS.COMPARATIVO} className="mt-0">
          {visitedTabs.has(TABS.COMPARATIVO) && (
            <Suspense fallback={<div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 text-[#2563EB] animate-spin" /></div>}>
              <ComparativoDesempenho evaluations={evaluations} forms={forms} />
            </Suspense>
          )}
        </TabsContent>

        <TabsContent value={TABS.INSIGHTS} className="mt-0">
          {visitedTabs.has(TABS.INSIGHTS) && (
            <InsightsTab
              evaluations={evaluations}
              forms={forms}
              currentUser={currentUser}
              isAdmin={isAdmin}
              distinctValues={distinctValues}
            />
          )}
        </TabsContent>
      </Tabs>

      <EvaluationDetailsModal
        isOpen={isDetailsModalOpen} onClose={() => setIsDetailsModalOpen(false)}
        title={`Detalhes: ${selectedEvaluationDetails?.formTitle || 'Formulário'}`}
        evaluation={selectedEvaluationDetails} isSingleView={true}
      />

      </div>{/* end inner p-4 */}

      <CadastrarRotasModal
        isOpen={isCadastrarRotasModalOpen} onClose={handleCloseCadastrarModal}
        onSuccess={handleRotasCadastroSuccess} rotaToEdit={editingRota}
      />

      <Dialog open={isRotasViewModalOpen} onOpenChange={setIsRotasViewModalOpen}>
        <DialogContent className="max-w-6xl h-[80vh] flex flex-col rounded-3xl border-0 p-0 overflow-hidden">
          <div className="bg-white border-b border-[#E5E7EB] px-6 py-4 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-[#EFF6FF] rounded-xl flex items-center justify-center border border-[#BFDBFE]">
                <Maximize className="w-4 h-4 text-[#2563EB]" />
              </div>
              <h2 className="text-[#111827] font-bold text-sm">Acompanhamento de Rotas Assessment</h2>
            </div>
            <Button onClick={downloadRotasAssessmentPNG} variant="outline" className="border-[#E5E7EB] text-[#374151] rounded-xl h-8 text-xs gap-1.5 hover:bg-[#F5F7FA]">
              <Download className="w-3.5 h-3.5" />Baixar PNG
            </Button>
          </div>
          <div className="flex-1 overflow-auto p-4" data-rotas-assessment-content>
            <RotasAssessmentView
              rotasAssessment={filteredRotasAssessment} evaluations={evaluations}
              onEdit={handleEditRota} onDelete={handleDeleteRota} isAdmin={isAdmin}
              startDate={summaryFilters.startDate} endDate={summaryFilters.endDate}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}