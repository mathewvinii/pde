import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Evaluation } from '@/entities/Evaluation';
import { PrioritizationMatrix } from '@/entities/PrioritizationMatrix'; // Usado para categorias de cliente
import GlobalFilters from '../components/dashboard/GlobalFilters';
import SummaryCard from '../components/dashboard/SummaryCard';
import EvaluationDetailsModal from '../components/dashboard/EvaluationDetailsModal';
import EvolutionChart from '../components/dashboard/EvolutionChart';
import ChannelPillarSummary from '../components/dashboard/ChannelPillarSummary';
import { CheckCircle, AlertCircle, XCircle, Users, BarChart2, MapPin, TrendingUp, TrendingDown, Award, List as ListIcon, LayoutGrid, Clock, CheckSquare, Copy as CopyIcon, Activity, Route } from 'lucide-react'; // Adicionar ícones para toggle
import { format, parseISO, isValid, subMonths, getMonth, getYear } from 'date-fns';
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"; // Para alternar views
import { motion } from 'framer-motion';
import { Button } from "@/components/ui/button"; // Importar Button

import SellerRanking from '../components/dashboard/SellerRanking';
import ClientPerformance from '../components/dashboard/ClientPerformance';
import ClientCategoryAnalysis from '../components/dashboard/ClientCategoryAnalysis';
import RecentEvaluationsSummary from '../components/dashboard/RecentEvaluationsSummary';
import ScoreSummaryBySellerReseller from '../components/dashboard/ScoreSummaryBySellerReseller';
import BestPracticesCard from '../components/dashboard/BestPracticesCard';
import StandardFiltersPanel from '../components/filters/StandardFiltersPanel';

// Componentes para Histórico de Avaliações
import EvaluationHistoryFilters from '../components/dashboard/EvaluationHistoryFilters';
import EvaluationHistoryCard from '../components/dashboard/EvaluationHistoryCard';
import { User } from '@/entities/User';

const EditEvaluationModal = React.lazy(() => import('../components/dashboard/EditEvaluationModal'));
const DeleteEvaluationDialog = React.lazy(() => import('../components/dashboard/DeleteEvaluationDialog'));
const CopyEvaluationModal = React.lazy(() => import('../components/dashboard/CopyEvaluationModal'));
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationNext, PaginationLink, PaginationEllipsis } from "@/components/ui/pagination";

// Adicionar import do novo componente
import InteractiveDashboard from '../components/dashboard/InteractiveDashboard';
import DashboardOverview from '../components/dashboard/DashboardOverview';
import DashboardHistory from '../components/dashboard/DashboardHistory';

const DashboardCustomizer = React.lazy(() => import('../components/dashboard/DashboardCustomizer'));
const CustomChartBuilder = React.lazy(() => import('../components/dashboard/CustomChartBuilder'));
import AIPredictiveWidget from '../components/ai/AIPredictiveWidget';
import AIProactiveInsights from '../components/ai/AIProactiveInsights';
import { Tarefa } from '@/entities/Tarefa';
import TradeRoutesTab from '../components/dashboard/TradeRoutesTab';
import { useAuth } from '@/lib/AuthContext';

// Definição de widgets disponíveis para personalização
const DASHBOARD_WIDGETS = [
  { id: 'summary_cards', label: 'Cards de Resumo', description: 'Aprovadas, Pendentes, Reprovadas', defaultVisible: true, defaultOrder: 0 },
  { id: 'ai_proactive', label: 'Insights Proativos (IA)', description: 'Tendências, treinamento e correlações', defaultVisible: true, defaultOrder: 1 },
  { id: 'best_practices', label: 'Boas Práticas', description: 'Card de boas práticas', defaultVisible: true, defaultOrder: 2 },
  { id: 'seller_ranking', label: 'Ranking de Vendedores', description: 'Top vendedores por avaliação', defaultVisible: true, defaultOrder: 3 },
  { id: 'client_performance', label: 'Performance de Clientes', description: 'Desempenho dos PDVs', defaultVisible: true, defaultOrder: 4 },
  { id: 'category_analysis', label: 'Análise por Categoria', description: 'Distribuição por matriz', defaultVisible: true, defaultOrder: 5 },
  { id: 'recent_evaluations', label: 'Avaliações Recentes', description: 'Últimas avaliações', defaultVisible: true, defaultOrder: 6 },
  { id: 'score_summary', label: 'Resumo por Vendedor/Revenda', description: 'Pontuações consolidadas', defaultVisible: true, defaultOrder: 7 },
  { id: 'evolution_chart', label: 'Gráfico de Evolução', description: 'Evolução mensal', defaultVisible: true, defaultOrder: 8 },
  { id: 'map_placeholder', label: 'Mapa de Execução', description: 'Visualização geográfica', defaultVisible: true, defaultOrder: 9 },
  { id: 'channel_pillar', label: 'Resumo por Canal/Pilar', description: 'Análise de pilares', defaultVisible: true, defaultOrder: 10 },
  { id: 'ai_predictive', label: 'Previsão IA', description: 'Tendências e previsões com IA', defaultVisible: true, defaultOrder: 11 }
];

const CHART_FIELDS = [
  { key: 'state', label: 'Estado', type: 'text' },
  { key: 'resaleName', label: 'Revenda', type: 'text' },
  { key: 'channel', label: 'Canal', type: 'text' },
  { key: 'evaluatorName', label: 'Avaliador', type: 'text' },
  { key: 'salespersonName', label: 'Vendedor', type: 'text' },
  { key: 'status', label: 'Status', type: 'text' },
  { key: 'score', label: 'Pontuação', type: 'number' }
];

const { start: CUR_MONTH_START, end: CUR_MONTH_END } = currentMonthRange();

const initialGlobalFilters = {
  startDate: CUR_MONTH_START,
  endDate: CUR_MONTH_END,
  state: '',
  resaleName: '',
  channel: '',
  clientType: '',
  pillar: '',
  evaluatorRole: '',
  evaluatorName: '',
  status: 'Aprovada',
};

const initialHistoryFilters = {
  startDate: CUR_MONTH_START,
  endDate: CUR_MONTH_END,
  state: '',
  channel: '',
  status: '',
  evaluatorName: '',
  formTitle: '',
};


const COLORS_CATEGORIES = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#A28CFF', '#FF008E', '#8E44AD'];
const COLORS_PILLARS = ['#4CAF50', '#2196F3', '#FFC107', '#FF9800', '#9E9E9E'];


// Retorna primeiro/último dia do mês corrente em formato YYYY-MM-DD
function currentMonthRange() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const last = new Date(y, d.getMonth() + 1, 0).getDate();
  return { start: `${y}-${m}-01`, end: `${y}-${m}-${last}` };
}

export default function Dashboard() {
  const { user: authUser } = useAuth();
  const [allEvaluations, setAllEvaluations] = useState([]);
  const [filteredGlobalEvaluations, setFilteredGlobalEvaluations] = useState([]); // Para a Visão Geral
  const [filteredHistoryEvaluations, setFilteredHistoryEvaluations] = useState([]); // Para o Histórico
  const [hasFullData, setHasFullData] = useState(false); // true após busca sem limite
  
  const [globalFilters, setGlobalFilters] = useState(initialGlobalFilters);
  const [historyFilters, setHistoryFilters] = useState(initialHistoryFilters);
  
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview"); // overview | history | interactive | trade_routes
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalEvaluationDetails, setModalEvaluationDetails] = useState(null); // Dados para o modal
  
  // Novos estados para funcionalidades de admin
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedEvaluation, setSelectedEvaluation] = useState(null);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
  const [evaluationToCopy, setEvaluationToCopy] = useState(null);
  const [allTarefas, setAllTarefas] = useState([]);

  // Estados para paginação do histórico
  const [historyCurrentPage, setHistoryCurrentPage] = useState(1);
  const [historyItemsPerPage] = useState(10); // Mostrar 10 por página

  // Adicionando os estados que estavam faltando
  const [distinctFilterValues, setDistinctFilterValues] = useState({
    states: [],
    resales: [],
    channels: [],
    clientTypes: [],
    pillars: [],
    evaluatorRoles: [],
    evaluatorNames: [],
    formTitles: [] // Novo campo para formulários
  });
  
  const [activeClientCategories, setActiveClientCategories] = useState([]);

  // Novo estado para controlar a visualização (lista ou cards)
  const [historyViewMode, setHistoryViewMode] = useState('list'); // 'list' ou 'cards'
  
  // Estados para seleção múltipla
  const [selectedEvaluations, setSelectedEvaluations] = useState([]);
  const [isBulkCopyModalOpen, setIsBulkCopyModalOpen] = useState(false);

  // Estados para personalização de dashboard
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [isChartBuilderOpen, setIsChartBuilderOpen] = useState(false);
  const [dashboardConfig, setDashboardConfig] = useState(null);
  const [customCharts, setCustomCharts] = useState([]);

  // Estado para mapa de usuários (nome -> apelido)
  const [usersMap, setUsersMap] = useState({});


  // Sincronizar permissões e preferências com o authUser do contexto global
  useEffect(() => {
    if (authUser) {
      setIsAdminUser(authUser.tipo_usuario === "Administrador");
      if (authUser.dashboardPreferences?.['main-dashboard']) {
        setDashboardConfig(authUser.dashboardPreferences['main-dashboard']);
      }
      if (authUser.customCharts) {
        setCustomCharts(authUser.customCharts);
      }
    }
  }, [authUser]);

  useEffect(() => {
    loadInitialData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Carregar mapa de usuários para exibir apelidos
  useEffect(() => {
    const loadUsersMap = async () => {
      try {
        const users = await User.list();
        const map = {};
        users.forEach(user => {
          if (user.full_name) map[user.full_name] = user.apelido || user.nickname;
        });
        setUsersMap(map);
      } catch (err) {
        console.error('Erro ao carregar usuários:', err);
      }
    };
    loadUsersMap();
  }, []);

  const processEvaluationsForOverview = (evaluationsData) => { // Usado na visão geral
    const processed = {};
    // Otimização: processa apenas avaliações do último ano por padrão na visão geral
    const oneYearAgo = subMonths(new Date(), 12);

    evaluationsData
      .filter(e => e.status === 'Aprovada' && isValid(parseISO(e.evaluationDate)) && parseISO(e.evaluationDate) >= oneYearAgo)
      .sort((a,b) => parseISO(b.evaluationDate) - parseISO(a.evaluationDate)) 
      .forEach(e => {
        const monthYearKey = `${getMonth(parseISO(e.evaluationDate))}-${getYear(parseISO(e.evaluationDate))}`;
        const clientMonthKey = `${e.clientId}-${monthYearKey}`;
        if (!processed[clientMonthKey]) {
          processed[clientMonthKey] = e; // Pega a mais recente do mês para cada cliente (já está ordenado)
        }
      });
    return Object.values(processed);
  };
  
  const loadInitialData = useCallback(async (forceFullLoad = false) => {
    setIsLoading(true);
    try {
      const matrixPromise = PrioritizationMatrix.filter({ status: 'ativo' });
      const tarefasPromise = Tarefa.list('-created_date', 100);

      let evalData;
      if (forceFullLoad || hasFullData) {
        // Busca completa — só quando o usuário pede período fora do mês corrente
        evalData = await Evaluation.list('-evaluationDate', 3000);
        setHasFullData(true);
      } else {
        // Carga rápida: mês corrente apenas (limite conservador)
        evalData = await Evaluation.filter(
          { evaluationDate: { $gte: CUR_MONTH_START, $lte: CUR_MONTH_END } },
          '-evaluationDate',
          300
        ).catch(() => Evaluation.list('-evaluationDate', 300));
      }

      setAllEvaluations(evalData);
      const processedOverviewEvals = processEvaluationsForOverview(evalData);
      setFilteredGlobalEvaluations(processedOverviewEvals);

      // Histórico: mês corrente por padrão
      const curStart = parseISO(CUR_MONTH_START);
      const curEnd = parseISO(CUR_MONTH_END);
      const histDefault = evalData.filter(e => {
        const d = parseISO(e.evaluationDate);
        return isValid(d) && d >= curStart && d <= curEnd;
      });
      setFilteredHistoryEvaluations(histDefault);
      setHistoryCurrentPage(1);
      extractDistinctValues(evalData, []);
      setIsLoading(false);

      const [matrixCategoriesData, tarefasData] = await Promise.all([matrixPromise, tarefasPromise]);
      setAllTarefas(tarefasData);
      const categoryNames = matrixCategoriesData.map(cat => cat.name).sort();
      setActiveClientCategories(categoryNames);
      extractDistinctValues(evalData, categoryNames);
    } catch (error) {
      console.error("Erro ao carregar dados iniciais do dashboard:", error);
      setIsLoading(false);
    }
  }, [hasFullData]);

  const extractDistinctValues = (data, clientCategories = []) => {
    const states = [...new Set(data.map(item => item.state).filter(Boolean))].sort();
    const resales = [...new Set(data.map(item => item.resaleName).filter(Boolean))].sort();
    const channels = [...new Set(data.map(item => item.channel).filter(Boolean))].sort();
    
    // clientType agora usará PrioritizationMatrix (activeClientCategories)
    
    const allPillars = new Set();
    data.forEach(ev => {
      if (ev.pillar) allPillars.add(ev.pillar);
      ev.criteria_results?.forEach(cr => {
        if (cr.pillar) allPillars.add(cr.pillar);
      });
    });
    const pillars = [...allPillars].filter(Boolean).sort();

    const evaluatorRoles = [...new Set(data.map(item => item.evaluatorRole).filter(Boolean))].sort();
    const evaluatorNames = [...new Set(data.map(item => item.evaluatorName).filter(Boolean))].sort();
    
    // Adicionar títulos de formulários para o filtro
    const formTitles = [...new Set(data.map(item => item.formTitle).filter(Boolean))].sort();
    
    setDistinctFilterValues({ 
        states, 
        resales, 
        channels, 
        clientTypes: clientCategories, // Usando categorias da matriz
        pillars, 
        evaluatorRoles, 
        evaluatorNames,
        formTitles // Novo campo para formulários
    });
  };
  
  // Garantir que temos dados completos quando o filtro de data está fora do mês corrente
  const ensureFullData = async () => {
    if (!hasFullData) {
      await loadInitialData(true);
      return false; // retornar false = vai reprocessar após o load
    }
    return true;
  };

  // Aplicar filtros para a Visão Geral
  const applyGlobalFilters = useCallback(async () => {
    const isOutsideCurrent = globalFilters.startDate !== CUR_MONTH_START || globalFilters.endDate !== CUR_MONTH_END;
    if (isOutsideCurrent && !hasFullData) {
      await loadInitialData(true);
      return; // loadInitialData vai setar os dados; filtros serão aplicados pelo usuário novamente
    }
    setIsLoading(true);
    let tempEvaluations = processEvaluationsForOverview(allEvaluations); // Começa com as processadas para overview

    if (globalFilters.startDate) {
      const startDate = parseISO(globalFilters.startDate);
      tempEvaluations = tempEvaluations.filter(e => parseISO(e.evaluationDate) >= startDate);
    }
    if (globalFilters.endDate) {
      const endDate = parseISO(globalFilters.endDate);
      tempEvaluations = tempEvaluations.filter(e => parseISO(e.evaluationDate) <= endDate);
    }
    if (globalFilters.state) tempEvaluations = tempEvaluations.filter(e => e.state === globalFilters.state);
    if (globalFilters.resaleName) tempEvaluations = tempEvaluations.filter(e => e.resaleName === globalFilters.resaleName);
    if (globalFilters.channel) tempEvaluations = tempEvaluations.filter(e => e.channel === globalFilters.channel);
    if (globalFilters.clientType) tempEvaluations = tempEvaluations.filter(e => e.clientType === globalFilters.clientType); // clientType é a categoria da Matriz
    
    if (globalFilters.pillar) {
      tempEvaluations = tempEvaluations.filter(e => 
        e.pillar === globalFilters.pillar || 
        e.criteria_results?.some(cr => cr.pillar === globalFilters.pillar)
      );
    }
    if (globalFilters.evaluatorRole) tempEvaluations = tempEvaluations.filter(e => e.evaluatorRole === globalFilters.evaluatorRole);
    if (globalFilters.evaluatorName) tempEvaluations = tempEvaluations.filter(e => e.evaluatorName === globalFilters.evaluatorName);
    // globalFilters.status já é 'Aprovada' por padrão na Visão Geral
    
    setFilteredGlobalEvaluations(tempEvaluations);
    setIsLoading(false);
  }, [globalFilters, hasFullData, allEvaluations, loadInitialData]);
  
  const resetGlobalFilters = useCallback(() => {
    setGlobalFilters(initialGlobalFilters);
    // Reaplica filtro do mês corrente
    const curStart = parseISO(CUR_MONTH_START);
    const curEnd = parseISO(CUR_MONTH_END);
    const curMonth = allEvaluations.filter(e => {
      const d = parseISO(e.evaluationDate);
      return isValid(d) && d >= curStart && d <= curEnd && e.status === 'Aprovada';
    });
    setFilteredGlobalEvaluations(processEvaluationsForOverview(curMonth.length ? curMonth : allEvaluations));
  }, [allEvaluations]);

  // Aplicar filtros para o Histórico de Avaliações
  const applyHistoryFilters = useCallback(async () => {
    const isOutsideCurrent = historyFilters.startDate !== CUR_MONTH_START || historyFilters.endDate !== CUR_MONTH_END;
    if (isOutsideCurrent && !hasFullData) {
      await loadInitialData(true);
      return;
    }
    setIsLoading(true);
    let tempEvaluations = [...allEvaluations]; // Começa com todas as avaliações

    if (historyFilters.startDate) {
        const startDate = parseISO(historyFilters.startDate);
        tempEvaluations = tempEvaluations.filter(e => {
            const evalDate = parseISO(e.evaluationDate);
            return isValid(evalDate) && evalDate >= startDate;
        });
    }
    if (historyFilters.endDate) {
        const endDate = parseISO(historyFilters.endDate);
        tempEvaluations = tempEvaluations.filter(e => {
            const evalDate = parseISO(e.evaluationDate);
            return isValid(evalDate) && evalDate <= endDate;
        });
    }
    if (historyFilters.state) tempEvaluations = tempEvaluations.filter(e => e.state === historyFilters.state);
    if (historyFilters.channel) tempEvaluations = tempEvaluations.filter(e => e.channel === historyFilters.channel);
    if (historyFilters.status) tempEvaluations = tempEvaluations.filter(e => e.status === historyFilters.status);
    if (historyFilters.evaluatorName) tempEvaluations = tempEvaluations.filter(e => e.evaluatorName === historyFilters.evaluatorName);
    if (historyFilters.formTitle) tempEvaluations = tempEvaluations.filter(e => e.formTitle === historyFilters.formTitle); // Novo filtro
    
    setFilteredHistoryEvaluations(tempEvaluations.sort((a,b) => parseISO(b.evaluationDate) - parseISO(a.evaluationDate)));
    setHistoryCurrentPage(1); // Resetar para a primeira página após filtrar
    setIsLoading(false);
  }, [historyFilters, hasFullData, allEvaluations, loadInitialData]);

  const resetHistoryFilters = useCallback(() => {
    setHistoryFilters(initialHistoryFilters);
    const curStart = parseISO(CUR_MONTH_START);
    const curEnd = parseISO(CUR_MONTH_END);
    const histDefault = allEvaluations.filter(e => {
      const d = parseISO(e.evaluationDate);
      return isValid(d) && d >= curStart && d <= curEnd;
    }).sort((a,b) => parseISO(b.evaluationDate) - parseISO(a.evaluationDate));
    setFilteredHistoryEvaluations(histDefault);
    setHistoryCurrentPage(1);
  }, [allEvaluations]);


  const summaryCounts = useMemo(() => {
    const approved = filteredGlobalEvaluations.length; // Baseado nas filtradas para overview
    
    // Para pendentes e reprovadas, precisamos contar de allEvaluations ou ter uma fonte diferente
    // Simulando com base em allEvaluations para ter uma ideia, mas isso não respeitaria filtros de data para Pendente/Reprovada
    const pending = allEvaluations.filter(e => e.status === 'Pendente').length;
    const reproved = allEvaluations.filter(e => e.status === 'Reprovada').length;
    
    return {
      approved: approved,
      pending: pending, // Ajustar se necessário para respeitar filtros de data
      reproved: reproved, // Ajustar se necessário
    };
  }, [filteredGlobalEvaluations, allEvaluations]);

  const openModalWithEvaluationDetails = (evaluation) => {
    setModalEvaluationDetails(evaluation);
    setIsModalOpen(true);
  };

  // Funções para lidar com edição e exclusão
  const handleEditEvaluation = (evaluation) => {
    setSelectedEvaluation(evaluation);
    setIsEditModalOpen(true);
  };
  
  const handleDeleteEvaluation = (evaluation) => {
    setSelectedEvaluation(evaluation);
    setIsDeleteDialogOpen(true);
  };

  const handleCopyEvaluation = (evaluation) => {
    setEvaluationToCopy(evaluation);
    setIsCopyModalOpen(true);
  };
  
  const handleEditModalClose = (refreshData = false) => {
    setIsEditModalOpen(false);
    if (refreshData) {
      // Recarregar dados se houve alterações
      loadInitialData();
    }
  };
  
  const handleDeleteDialogClose = (deleted = false) => {
    setIsDeleteDialogOpen(false);
    if (deleted) {
      // Recarregar dados se houve exclusão
      loadInitialData();
    }
  };

  const handleCopyModalClose = (refreshData = false) => {
    setIsCopyModalOpen(false);
    if (refreshData) {
      loadInitialData();
    }
  };

  // Calcula os itens paginados para o histórico
  const paginatedHistoryEvaluations = useMemo(() => {
    const startIndex = (historyCurrentPage - 1) * historyItemsPerPage;
    return filteredHistoryEvaluations.slice(startIndex, startIndex + historyItemsPerPage);
  }, [filteredHistoryEvaluations, historyCurrentPage, historyItemsPerPage]);

  const totalHistoryPages = Math.ceil(filteredHistoryEvaluations.length / historyItemsPerPage);

  const handleHistoryPageChange = (page) => {
    if (page >= 1 && page <= totalHistoryPages) {
      setHistoryCurrentPage(page);
    }
  };

  // Funções para seleção múltipla
  const handleSelectEvaluation = (evaluationId) => {
    setSelectedEvaluations(prev => {
      if (prev.includes(evaluationId)) {
        return prev.filter(id => id !== evaluationId);
      } else {
        return [...prev, evaluationId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedEvaluations.length === paginatedHistoryEvaluations.length) {
      setSelectedEvaluations([]);
    } else {
      setSelectedEvaluations(paginatedHistoryEvaluations.map(e => e.id));
    }
  };

  const handleClearSelection = () => {
    setSelectedEvaluations([]);
  };

  const handleBulkCopy = () => {
    const evaluationsToCopy = paginatedHistoryEvaluations.filter(e => 
      selectedEvaluations.includes(e.id)
    );
    if (evaluationsToCopy.length > 0) {
      setEvaluationToCopy(evaluationsToCopy); // Passa array de avaliações
      setIsBulkCopyModalOpen(true);
    }
  };

  const handleBulkCopyModalClose = (refreshData = false) => {
    setIsBulkCopyModalOpen(false);
    setSelectedEvaluations([]);
    if (refreshData) {
      loadInitialData();
    }
  };

  // Funções para personalização
  const handleSaveDashboardConfig = (config) => {
    setDashboardConfig(config);
  };

  const handleSaveCustomChart = async (chartConfig) => {
    const newChart = { ...chartConfig, id: Date.now().toString() };
    const updatedCharts = [...customCharts, newChart];
    setCustomCharts(updatedCharts);
    
    try {
      await User.updateMe({ customCharts: updatedCharts });
    } catch (err) {
      console.error('Erro ao salvar gráfico:', err);
    }
  };

  const isWidgetVisible = (widgetId) => {
    if (!dashboardConfig?.widgets) return true;
    const widget = dashboardConfig.widgets.find(w => w.id === widgetId);
    return widget?.visible ?? true;
  };

  const getWidgetOrder = (widgetId) => {
    if (!dashboardConfig?.widgets) {
      const defaultWidget = DASHBOARD_WIDGETS.find(w => w.id === widgetId);
      return defaultWidget?.defaultOrder ?? 999;
    }
    const widget = dashboardConfig.widgets.find(w => w.id === widgetId);
    return widget?.order ?? 999;
  };


  const tradeRouteEvaluations = useMemo(() => {
    return allEvaluations
      .filter(e => e.evaluationType === 'Trade' && e.status === 'Aprovada')
      .sort((a, b) => new Date(b.evaluationDate) - new Date(a.evaluationDate));
  }, [allEvaluations]);

  if (isLoading && allEvaluations.length === 0) {
    return (
      <div className="p-4 md:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-9 w-56 rounded-xl" />
          <Skeleton className="h-9 w-72 rounded-full" />
        </div>
        <Skeleton className="h-14 w-full rounded-2xl" />
        <div className="grid grid-cols-3 gap-4">
          {[1,2,3].map(i => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => <Skeleton key={i} className="h-64 w-full rounded-2xl" />)}
        </div>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  // Animações mínimas para máxima performance
  const mainContentAnimation = {
    initial: { opacity: 1 },
    animate: { opacity: 1 },
    transition: { duration: 0 }
  };

  const cardAnimation = {
    initial: { opacity: 1 },
    animate: { opacity: 1 },
    transition: { duration: 0 }
  };

  const renderContent = () => {
    if (activeTab === "interactive") {
      return <InteractiveDashboard evaluations={allEvaluations} />;
    }

    if (activeTab === "trade_routes") {
      return (
        <TradeRoutesTab
          evaluations={tradeRouteEvaluations}
          isLoading={isLoading}
          onOpenDetails={openModalWithEvaluationDetails}
          onEdit={isAdminUser ? handleEditEvaluation : undefined}
          onDelete={isAdminUser ? handleDeleteEvaluation : undefined}
          showAdminControls={isAdminUser}
        />
      );
    }

    if (activeTab === "overview") {
      return (
        <DashboardOverview
          filteredGlobalEvaluations={filteredGlobalEvaluations}
          allEvaluations={allEvaluations}
          globalFilters={globalFilters}
          setGlobalFilters={setGlobalFilters}
          applyGlobalFilters={applyGlobalFilters}
          resetGlobalFilters={resetGlobalFilters}
          distinctFilterValues={distinctFilterValues}
          isLoading={isLoading}
          isWidgetVisible={isWidgetVisible}
          openModalWithEvaluationDetails={openModalWithEvaluationDetails}
          setIsCustomizerOpen={setIsCustomizerOpen}
          setIsChartBuilderOpen={setIsChartBuilderOpen}
          loadInitialData={loadInitialData}
          allTarefas={allTarefas}
          activeClientCategories={activeClientCategories}
        />
      );
    } else {
      return (
        <DashboardHistory
          filteredHistoryEvaluations={filteredHistoryEvaluations}
          historyFilters={historyFilters}
          setHistoryFilters={setHistoryFilters}
          applyHistoryFilters={applyHistoryFilters}
          resetHistoryFilters={resetHistoryFilters}
          distinctFilterValues={distinctFilterValues}
          isLoading={isLoading}
          historyCurrentPage={historyCurrentPage}
          setHistoryCurrentPage={setHistoryCurrentPage}
          historyItemsPerPage={historyItemsPerPage}
          historyViewMode={historyViewMode}
          setHistoryViewMode={setHistoryViewMode}
          selectedEvaluations={selectedEvaluations}
          setSelectedEvaluations={setSelectedEvaluations}
          usersMap={usersMap}
          isAdminUser={isAdminUser}
          hasFullData={hasFullData}
          openModalWithEvaluationDetails={openModalWithEvaluationDetails}
          handleEditEvaluation={handleEditEvaluation}
          handleDeleteEvaluation={handleDeleteEvaluation}
          handleCopyEvaluation={handleCopyEvaluation}
          handleBulkCopy={handleBulkCopy}
        />
      );
    }
  };

  return (
    <>
    {/* Header enterprise BI */}
    <div className="px-6 pt-5 pb-5" style={{ background: '#ffffff', borderBottom: '1px solid #E5E7EB' }}>
      <div className="max-w-7xl mx-auto flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: '#EFF6FF' }}>
          <BarChart2 className="w-5 h-5" style={{ color: '#2563EB' }} />
        </div>
        <div>
          <h1 className="text-lg font-bold leading-tight" style={{ color: '#111827', letterSpacing: '-0.02em' }}>Circuito de Execução</h1>
          <p className="text-xs mt-0.5" style={{ color: '#6B7280' }}>Visão geral das avaliações de trade marketing</p>
        </div>
      </div>
    </div>

    <motion.div 
        className="p-4 md:p-6 min-h-screen"
        {...mainContentAnimation}
    >
      <div className="max-w-7xl mx-auto">
      {/* Header Tabs */}
      <div className="flex justify-start md:justify-end mb-5 overflow-x-auto pb-1">
        <div className="bg-white border border-slate-200 p-1 rounded-full inline-flex gap-0.5 shadow-sm min-w-max">
           <button
             onClick={() => setActiveTab("overview")}
             className={`flex items-center justify-center px-3 py-1.5 text-[11px] md:text-sm font-medium rounded-full transition-all whitespace-nowrap ${
               activeTab === "overview" 
                 ? "text-white shadow-sm" 
                 : "text-slate-500 hover:text-slate-700"
             }`}
             style={activeTab === "overview" ? { background: '#2563EB' } : {}}
             >
             <LayoutGrid className="w-3.5 h-3.5 mr-1.5"/> Visão Geral
           </button>
           <button
             onClick={() => setActiveTab("interactive")}
             className={`flex items-center justify-center px-3 py-1.5 text-[11px] md:text-sm font-medium rounded-full transition-all whitespace-nowrap ${
               activeTab === "interactive" 
                 ? "text-white shadow-sm" 
                 : "text-slate-500 hover:text-slate-700"
             }`}
             style={activeTab === "interactive" ? { background: '#2563EB' } : {}}
             >
             <Activity className="w-3.5 h-3.5 mr-1.5"/> Interativo
           </button>
           <button
             onClick={() => setActiveTab("history")}
             className={`flex items-center justify-center px-3 py-1.5 text-[11px] md:text-sm font-medium rounded-full transition-all whitespace-nowrap ${
               activeTab === "history" 
                 ? "text-white shadow-sm" 
                 : "text-slate-500 hover:text-slate-700"
             }`}
             style={activeTab === "history" ? { background: '#2563EB' } : {}}
             >
             <Clock className="w-3.5 h-3.5 mr-1.5"/> Histórico
           </button>
           <button
             onClick={() => setActiveTab("trade_routes")}
             className={`flex items-center justify-center px-3 py-1.5 text-[11px] md:text-sm font-medium rounded-full transition-all whitespace-nowrap ${
               activeTab === "trade_routes" 
                 ? "text-white shadow-sm" 
                 : "text-slate-500 hover:text-slate-700"
             }`}
             style={activeTab === "trade_routes" ? { background: '#2563EB' } : {}}
             >
             <Route className="w-3.5 h-3.5 mr-1.5"/> Rotas Trade
           </button>
         </div>
        </div>

      {renderContent()}
      </div>
    </motion.div>

      <EvaluationDetailsModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalEvaluationDetails?.title || "Detalhes da Avaliação"}
        evaluation={modalEvaluationDetails?.evaluations?.[0]} // Passa uma única avaliação para o modal
        isSingleView={modalEvaluationDetails?.singleView} // Indica ao modal que é uma visualização única detalhada
      />

      {/* Modais de edição e exclusão (apenas para administradores - lazy loaded) */}
      {isAdminUser && (
        <>
          <React.Suspense fallback={null}>
            <EditEvaluationModal
              isOpen={isEditModalOpen}
              onClose={handleEditModalClose}
              evaluation={selectedEvaluation}
            />
          </React.Suspense>
          
          <React.Suspense fallback={null}>
            <DeleteEvaluationDialog
              isOpen={isDeleteDialogOpen}
              onClose={handleDeleteDialogClose}
              evaluation={selectedEvaluation}
            />
          </React.Suspense>

          <React.Suspense fallback={null}>
            <CopyEvaluationModal
              isOpen={isCopyModalOpen}
              onClose={handleCopyModalClose}
              evaluation={evaluationToCopy}
            />
          </React.Suspense>

          <React.Suspense fallback={null}>
            <CopyEvaluationModal
              isOpen={isBulkCopyModalOpen}
              onClose={handleBulkCopyModalClose}
              evaluation={evaluationToCopy}
              isBulkMode={true}
            />
          </React.Suspense>
        </>
      )}

      {/* Modais de Personalização - lazy loaded */}
      <React.Suspense fallback={null}>
        <DashboardCustomizer
          isOpen={isCustomizerOpen}
          onClose={() => setIsCustomizerOpen(false)}
          dashboardId="main-dashboard"
          availableWidgets={DASHBOARD_WIDGETS}
          currentConfig={dashboardConfig}
          onSave={handleSaveDashboardConfig}
        />
      </React.Suspense>

      <React.Suspense fallback={null}>
        <CustomChartBuilder
          isOpen={isChartBuilderOpen}
          onClose={() => setIsChartBuilderOpen(false)}
          data={filteredGlobalEvaluations}
          availableFields={CHART_FIELDS}
          onSaveChart={handleSaveCustomChart}
        />
      </React.Suspense>
    </>
  );
}