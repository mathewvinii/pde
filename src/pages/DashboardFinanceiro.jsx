import React, { useState, useEffect, useMemo } from 'react';
import { Revenda } from '@/entities/Revenda';
import { User } from '@/entities/User';
import { PaymentRecord } from '@/entities/PaymentRecord';
import { createPageUrl } from '@/utils';
import { Link } from "react-router-dom";
import { format, parse, isValid, startOfMonth, endOfMonth, isSameMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Users, 
  Building, 
  AlertTriangle, 
  MapPin, 
  Info,
  ArrowRight,
  Calendar,
  Filter,
  RotateCcw
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion, AnimatePresence } from 'framer-motion';

// Constantes para cores
const COLORS = {
  PAID: "#22c55e", // Verde
  PENDING: "#f59e0b", // Amarelo
  OVERDUE: "#ef4444", // Vermelho
  ESTIMATED: "#6366f1" // Roxo
};

const CHART_COLORS = ["#6366f1", "#8b5cf6", "#d946ef", "#ec4899", "#f43f5e", "#f97316", "#eab308", "#84cc16", "#22c55e"];
const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", 
             "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

export default function DashboardFinanceiro() {
  const [loading, setLoading] = useState(true);
  const [revendas, setRevendas] = useState([]);
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [error, setError] = useState(null);
  const { toast } = useToast();

  // Filtros
  const [filters, setFilters] = useState({
    month: format(new Date(), 'yyyy-MM'),
    state: '',
    status: ''
  });
  
  // Dados calculados
  const [summaryData, setSummaryData] = useState({
    totalRevendas: 0,
    totalUsers: 0,
    estimatedRevenue: 0,
    confirmedRevenue: 0
  });

  // Carrega dados iniciais
  useEffect(() => {
    loadData();
  }, []);

  // Carrega dados das APIs
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Carrega todas as revendas, usuários e pagamentos em paralelo
      const [revendasData, usersData, paymentsData] = await Promise.all([
        Revenda.list(),
        User.list(),
        PaymentRecord.list()
      ]);
      
      setRevendas(revendasData);
      setUsers(usersData);
      setPayments(paymentsData);
      
      // Processa resumo
      processData(revendasData, usersData, paymentsData);
    } catch (err) {
      console.error("Erro ao carregar dados:", err);
      setError("Falha ao carregar os dados financeiros. Tente novamente.");
      toast({ title: "Erro de Carregamento", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Processa e calcula os dados para o dashboard
  const processData = (revendasData, usersData, paymentsData) => {
    // Calcula total de usuários ativos (que possuem revendaId)
    const activeUsers = usersData.filter(user => user.revendaId);
    
    // Calcula faturamento estimado (usuários ativos * valor por licença da revenda)
    let totalEstimatedRevenue = 0;
    
    activeUsers.forEach(user => {
      const userRevenda = revendasData.find(r => r.id === user.revendaId);
      if (userRevenda) {
        totalEstimatedRevenue += (userRevenda.licenseValuePerUser || 50); // Valor padrão 50 se não estiver definido
      }
    });
    
    // Calcula faturamento confirmado (do mês atual)
    const currentMonth = new Date();
    const confirmedRevenue = paymentsData
      .filter(payment => {
        try {
          const paymentDate = new Date(payment.paymentDate);
          return (
            paymentDate.getMonth() === currentMonth.getMonth() && 
            paymentDate.getFullYear() === currentMonth.getFullYear()
          );
        } catch (e) {
          return false;
        }
      })
      .reduce((sum, payment) => sum + (payment.amountPaid || 0), 0);
    
    // Atualiza o estado com os dados calculados
    setSummaryData({
      totalRevendas: revendasData.length,
      totalUsers: activeUsers.length,
      estimatedRevenue: totalEstimatedRevenue,
      confirmedRevenue: confirmedRevenue
    });
  };

  // Aplica filtros aos dados
  const applyFilters = () => {
    // A implementação específica dos filtros será aplicada diretamente nas funções de dados filtrados
  };
  
  // Resetar filtros
  const resetFilters = () => {
    setFilters({
      month: format(new Date(), 'yyyy-MM'),
      state: '',
      status: ''
    });
  };

  // Dados filtrados para os componentes
  const filteredData = useMemo(() => {
    // Aplicar filtros aos dados gerais
    let filteredRevendas = [...revendas];
    
    if (filters.state) {
      filteredRevendas = filteredRevendas.filter(r => r.state === filters.state);
    }
    
    if (filters.status) {
      filteredRevendas = filteredRevendas.filter(r => r.financialStatus === filters.status);
    }
    
    // Filtrar usuários associados às revendas filtradas
    const revendaIds = filteredRevendas.map(r => r.id);
    const filteredUsers = users.filter(u => revendaIds.includes(u.revendaId));
    
    // Filtrar pagamentos por mês selecionado e revendas filtradas
    let filteredPayments = payments;
    
    if (filters.month) {
      // Parse do mês selecionado
      const selectedDate = parse(filters.month, 'yyyy-MM', new Date());
      
      if (isValid(selectedDate)) {
        const startDate = startOfMonth(selectedDate);
        const endDate = endOfMonth(selectedDate);
        
        filteredPayments = payments.filter(payment => {
          const paymentDate = new Date(payment.paymentDate);
          return paymentDate >= startDate && paymentDate <= endDate && 
                 revendaIds.includes(payment.revendaId);
        });
      }
    } else {
      filteredPayments = payments.filter(p => revendaIds.includes(p.revendaId));
    }
    
    return {
      revendas: filteredRevendas,
      users: filteredUsers,
      payments: filteredPayments
    };
  }, [revendas, users, payments, filters]);

  // Dados para os cards de resumo
  const dashboardSummary = useMemo(() => {
    if (loading) return summaryData;
    
    // Implementar cálculos com base nos filtros aplicados
    const activeUsers = filteredData.users.length;
    
    let estimatedRevenue = 0;
    filteredData.users.forEach(user => {
      const userRevenda = filteredData.revendas.find(r => r.id === user.revendaId);
      if (userRevenda) {
        estimatedRevenue += (userRevenda.licenseValuePerUser || 50);
      }
    });
    
    let confirmedRevenue = 0;
    if (filters.month) {
      const selectedDate = parse(filters.month, 'yyyy-MM', new Date());
      
      if (isValid(selectedDate)) {
        confirmedRevenue = filteredData.payments
          .filter(payment => {
            try {
              const paymentDate = new Date(payment.paymentDate);
              return isSameMonth(paymentDate, selectedDate);
            } catch (e) {
              return false;
            }
          })
          .reduce((sum, payment) => sum + (payment.amountPaid || 0), 0);
      }
    } else {
      // Se não houver mês selecionado, mostrar o total do mês atual
      const currentMonth = new Date();
      confirmedRevenue = filteredData.payments
        .filter(payment => {
          try {
            const paymentDate = new Date(payment.paymentDate);
            return isSameMonth(paymentDate, currentMonth);
          } catch (e) {
            return false;
          }
        })
        .reduce((sum, payment) => sum + (payment.amountPaid || 0), 0);
    }
    
    return {
      totalRevendas: filteredData.revendas.length,
      totalUsers: activeUsers,
      estimatedRevenue,
      confirmedRevenue
    };
  }, [filteredData, loading, summaryData, filters.month]);

  // Dados para o gráfico de histórico de faturamento
  const revenueHistoryData = useMemo(() => {
    if (loading || !payments.length) return [];
    
    // Agrupar pagamentos por mês
    const monthlyData = {};
    
    // 1. Processar pagamentos reais
    payments.forEach(payment => {
      try {
        if (!payment.paymentDate) return;
        
        const paymentDate = new Date(payment.paymentDate);
        const monthKey = format(paymentDate, 'yyyy-MM');
        const monthLabel = format(paymentDate, 'MMM/yy', { locale: ptBR });
        
        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = { 
            month: monthLabel, 
            received: 0,
            estimated: 0,
            monthKey // Guardar a chave para ordenar depois
          };
        }
        
        monthlyData[monthKey].received += (payment.amountPaid || 0);
      } catch (e) {
        console.warn("Erro ao processar data de pagamento:", e);
      }
    });
    
    // 2. Estimar faturamento potencial (se o pagamento não ocorreu)
    const revendasMap = revendas.reduce((acc, r) => {
      acc[r.id] = r;
      return acc;
    }, {});
    
    // Criar mapa de usuários por revenda
    const usersByRevenda = {};
    users.forEach(user => {
      if (!user.revendaId) return;
      
      if (!usersByRevenda[user.revendaId]) {
        usersByRevenda[user.revendaId] = [];
      }
      usersByRevenda[user.revendaId].push(user);
    });
    
    // Para cada revenda, calcular faturamento estimado por mês
    // (simplificado - assumindo número constante de usuários)
    Object.keys(usersByRevenda).forEach(revendaId => {
      const revenda = revendasMap[revendaId];
      if (!revenda) return;
      
      const usersCount = usersByRevenda[revendaId].length;
      const valuePerUser = revenda.licenseValuePerUser || 50;
      const monthlyValue = usersCount * valuePerUser;
      
      // Obter os últimos 6 meses
      const today = new Date();
      for (let i = 0; i < 6; i++) {
        const monthDate = new Date(today);
        monthDate.setMonth(today.getMonth() - i);
        const monthKey = format(monthDate, 'yyyy-MM');
        const monthLabel = format(monthDate, 'MMM/yy', { locale: ptBR });
        
        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = { 
            month: monthLabel, 
            received: 0,
            estimated: 0,
            monthKey
          };
        }
        
        monthlyData[monthKey].estimated += monthlyValue;
      }
    });
    
    // Ordenar por mês e limitar aos últimos 12 meses
    return Object.values(monthlyData)
      .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
      .slice(-12);
      
  }, [loading, payments, revendas, users]);
  
  // Dados para revendas com maior inadimplência
  const overdueResellersData = useMemo(() => {
    if (loading) return [];
    
    // Clone das revendas para não modificar o original
    const revendasWithOverdue = filteredData.revendas
      .filter(r => r.financialStatus === 'Bloqueado' || r.financialStatus === 'Pendente')
      .map(revenda => {
        // Calcula total de usuários da revenda
        const revendaUsers = filteredData.users.filter(u => u.revendaId === revenda.id);
        const valuePerUser = revenda.licenseValuePerUser || 50;
        const pendingValue = revendaUsers.length * valuePerUser;
        
        // Determinar mês em atraso
        let overdueMonth = 'N/A';
        if (revenda.lastPaymentMonthReference) {
          try {
            const lastPaid = parse(revenda.lastPaymentMonthReference, 'yyyy-MM', new Date());
            if (isValid(lastPaid)) {
              // Adiciona 1 mês, já que o último pagamento está ok
              lastPaid.setMonth(lastPaid.getMonth() + 1);
              overdueMonth = format(lastPaid, 'MMM/yy', { locale: ptBR });
            }
          } catch (e) {
            console.warn("Erro ao processar último mês de pagamento:", e);
          }
        } else {
          // Se não há registro de pagamento, usa o mês atual
          overdueMonth = format(new Date(), 'MMM/yy', { locale: ptBR });
        }
        
        return {
          ...revenda,
          userCount: revendaUsers.length,
          pendingValue,
          overdueMonth
        };
      })
      .sort((a, b) => b.pendingValue - a.pendingValue) // Ordenar por maior valor pendente
      .slice(0, 10); // Top 10
    
    return revendasWithOverdue;
  }, [filteredData, loading]);
  
  // Dados para distribuição por estado
  const stateDistributionData = useMemo(() => {
    if (loading) return [];
    
    const stateData = {};
    
    // Calcular dados por estado
    filteredData.revendas.forEach(revenda => {
      const state = revenda.state;
      if (!state) return;
      
      if (!stateData[state]) {
        stateData[state] = {
          state,
          resellerCount: 0,
          resellerOverdueCount: 0,
          totalValue: 0,
          activeUsers: 0
        };
      }
      
      stateData[state].resellerCount++;
      
      if (revenda.financialStatus === 'Bloqueado' || revenda.financialStatus === 'Pendente') {
        stateData[state].resellerOverdueCount++;
      }
      
      // Usuários ativos da revenda
      const revendaUsers = filteredData.users.filter(u => u.revendaId === revenda.id);
      stateData[state].activeUsers += revendaUsers.length;
      
      // Valor estimado
      const valuePerUser = revenda.licenseValuePerUser || 50;
      stateData[state].totalValue += revendaUsers.length * valuePerUser;
    });
    
    // Calcular percentuais e formatar para gráfico
    return Object.values(stateData)
      .map(item => ({
        ...item,
        overduePercentage: item.resellerCount > 0 
          ? (item.resellerOverdueCount / item.resellerCount) * 100 
          : 0,
      }))
      .sort((a, b) => b.totalValue - a.totalValue);
  }, [filteredData, loading]);
  
  // Dados para ranking de revendas por valor
  const topResellersData = useMemo(() => {
    if (loading) return [];
    
    // Mapear revendas com dados de valor
    const revendasWithValue = filteredData.revendas.map(revenda => {
      // Usuários ativos da revenda
      const revendaUsers = filteredData.users.filter(u => u.revendaId === revenda.id);
      const valuePerUser = revenda.licenseValuePerUser || 50;
      const monthlyValue = revendaUsers.length * valuePerUser;
      
      return {
        ...revenda,
        userCount: revendaUsers.length,
        monthlyValue,
      };
    })
    .sort((a, b) => b.monthlyValue - a.monthlyValue) // Ordenar por maior valor
    .slice(0, 10); // Top 10
    
    return revendasWithValue;
  }, [filteredData, loading]);

  // Renderização condicional - carregamento
  if (loading && !revendas.length) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-12 w-48 mb-6" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
        <Skeleton className="h-80 mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 bg-gradient-to-br from-slate-100 to-slate-200">
      <div className="max-w-7xl mx-auto">
        {/* Cabeçalho */}
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 flex items-center">
            <DollarSign className="w-8 h-8 mr-3 text-purple-600" /> Dashboard Financeiro
          </h1>
          <p className="text-slate-600 mt-1">Visão geral da saúde financeira, faturamento e controle de revendas.</p>
        </header>

        {/* Filtros */}
        <Card className="mb-8 bg-white shadow-lg border border-slate-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center">
              <Filter className="w-5 h-5 mr-2 text-purple-600" /> Filtros
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-end">
              <div>
                <Label htmlFor="month" className="text-sm font-medium text-slate-600">Mês de Referência</Label>
                <Input 
                  id="month" 
                  type="month" 
                  value={filters.month} 
                  onChange={(e) => setFilters(prev => ({ ...prev, month: e.target.value }))} 
                  className="mt-1"
                />
              </div>
              
              <div>
                <Label htmlFor="state" className="text-sm font-medium text-slate-600">Estado (UF)</Label>
                <Select value={filters.state} onValueChange={(val) => setFilters(prev => ({ ...prev, state: val }))}>
                  <SelectTrigger id="state" className="mt-1">
                    <SelectValue placeholder="Todos os Estados" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>Todos os Estados</SelectItem>
                    {UFS.map(uf => <SelectItem key={uf} value={uf}>{uf}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="status" className="text-sm font-medium text-slate-600">Status Financeiro</Label>
                <Select value={filters.status} onValueChange={(val) => setFilters(prev => ({ ...prev, status: val }))}>
                  <SelectTrigger id="status" className="mt-1">
                    <SelectValue placeholder="Todos os Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>Todos os Status</SelectItem>
                    <SelectItem value="Em dia">Em dia</SelectItem>
                    <SelectItem value="Pendente">Pendente</SelectItem>
                    <SelectItem value="Bloqueado">Bloqueado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-3 ml-auto">
                <Button 
                  variant="outline" 
                  onClick={resetFilters}
                  className="whitespace-nowrap"
                >
                  <RotateCcw className="mr-2 h-4 w-4" /> Limpar
                </Button>
                <Button 
                  onClick={applyFilters}
                  className="bg-purple-600 hover:bg-purple-700 whitespace-nowrap"
                >
                  <Filter className="mr-2 h-4 w-4" /> Aplicar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cards de Resumo */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          {/* Total de Revendas */}
          <Card className="bg-white shadow-lg hover:shadow-xl transition-shadow border-t-4 border-purple-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wider">
                Total de Revendas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-3xl font-bold text-slate-800">{dashboardSummary.totalRevendas}</p>
                  <p className="text-sm text-slate-500 mt-1">Revendas ativas</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-full">
                  <Building className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Total de Usuários */}
          <Card className="bg-white shadow-lg hover:shadow-xl transition-shadow border-t-4 border-blue-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wider">
                Total de Usuários
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-3xl font-bold text-slate-800">{dashboardSummary.totalUsers}</p>
                  <p className="text-sm text-slate-500 mt-1">Usuários ativos</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-full">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Estimativa de Faturamento */}
          <Card className="bg-white shadow-lg hover:shadow-xl transition-shadow border-t-4 border-green-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wider">
                Faturamento Estimado
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-3xl font-bold text-slate-800">R$ {dashboardSummary.estimatedRevenue.toLocaleString('pt-BR')}</p>
                  <p className="text-sm text-slate-500 mt-1">Valor mensal potencial</p>
                </div>
                <div className="p-3 bg-green-100 rounded-full">
                  <TrendingUp className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Faturamento Confirmado */}
          <Card className="bg-white shadow-lg hover:shadow-xl transition-shadow border-t-4 border-amber-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wider">
                Faturamento Confirmado
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-3xl font-bold text-slate-800">R$ {dashboardSummary.confirmedRevenue.toLocaleString('pt-BR')}</p>
                  <p className="text-sm text-slate-500 mt-1">{filters.month ? `Recebido em ${filters.month}` : 'Mês atual'}</p>
                </div>
                <div className="p-3 bg-amber-100 rounded-full">
                  <DollarSign className="h-6 w-6 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Gráfico: Histórico de Faturamento */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-white shadow-lg mb-8 border border-slate-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-xl text-slate-800">Histórico de Faturamento Mensal</CardTitle>
              <CardDescription>Comparação entre valores estimados e recebidos</CardDescription>
            </CardHeader>
            <CardContent className="p-1 sm:p-6 h-80">
              {revenueHistoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueHistoryData} margin={{ top: 20, right: 30, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="month" 
                      tick={{ fontSize: 12, fill: '#666' }}
                      tickLine={{ stroke: '#ccc' }}
                    />
                    <YAxis 
                      tick={{ fontSize: 12, fill: '#666' }}
                      tickFormatter={(value) => `R$ ${value.toLocaleString('pt-BR')}`}
                      tickLine={{ stroke: '#ccc' }}
                    />
                    <Tooltip 
                      formatter={(value) => [`R$ ${value.toLocaleString('pt-BR')}`, '']}
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        border: '1px solid #e2e8f0'
                      }}
                      labelStyle={{ color: '#1e293b', fontWeight: 'bold', marginBottom: '4px' }}
                    />
                    <Legend wrapperStyle={{ paddingTop: 20 }} />
                    <Bar 
                      dataKey="received" 
                      name="Faturamento Realizado" 
                      fill={COLORS.PAID} 
                      radius={[4, 4, 0, 0]}
                      barSize={20}
                    />
                    <Bar 
                      dataKey="estimated" 
                      name="Faturamento Estimado" 
                      fill={COLORS.ESTIMATED} 
                      radius={[4, 4, 0, 0]} 
                      barSize={20}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center">
                  <p className="text-slate-500">Não há dados históricos suficientes para exibição</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Grid de 2 colunas para dados detalhados */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Tabela: Revendas com maior inadimplência */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="h-full bg-white shadow-lg overflow-hidden border border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-xl text-slate-800 flex items-center">
                  <AlertTriangle className="w-5 h-5 mr-2 text-amber-500" /> 
                  Revendas com maior inadimplência
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {overdueResellersData.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-slate-50">
                        <TableRow>
                          <TableHead className="w-[30%]">Revenda</TableHead>
                          <TableHead>Mês Pendente</TableHead>
                          <TableHead>Usuários</TableHead>
                          <TableHead className="text-right">Valor</TableHead>
                          <TableHead className="w-[10%]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {overdueResellersData.map((revenda) => (
                          <TableRow key={revenda.id} className="hover:bg-slate-50">
                            <TableCell className="font-medium">{revenda.name}</TableCell>
                            <TableCell>{revenda.overdueMonth}</TableCell>
                            <TableCell>{revenda.userCount}</TableCell>
                            <TableCell className="text-right font-medium">
                              R$ {revenda.pendingValue.toLocaleString('pt-BR')}
                            </TableCell>
                            <TableCell>
                              <Link to={createPageUrl("GestaoFinanceira")}>
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  className="p-0 h-8 w-8 rounded-full"
                                >
                                  <ArrowRight className="h-4 w-4" />
                                </Button>
                              </Link>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="flex items-center justify-center p-6">
                    <p className="text-slate-500">Não há revendas com inadimplência</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Distribuição por Estado */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="h-full bg-white shadow-lg border border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-xl text-slate-800 flex items-center">
                  <MapPin className="w-5 h-5 mr-2 text-purple-500" /> 
                  Distribuição por Estado
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                {stateDistributionData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart 
                      data={stateDistributionData.slice(0, 10)} // Top 10 para não sobrecarregar
                      margin={{ top: 5, right: 30, left: 5, bottom: 5 }}
                      layout="vertical"
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                      <XAxis 
                        type="number" 
                        tick={{ fontSize: 12, fill: '#666' }}
                        tickFormatter={(value) => `R$ ${value.toLocaleString('pt-BR', {notation: 'compact'})}`}
                      />
                      <YAxis 
                        dataKey="state" 
                        type="category" 
                        tick={{ fontSize: 12, fill: '#666' }}
                        width={30}
                      />
                      <Tooltip 
                        formatter={(value, name) => [
                          name === 'totalValue' ? `R$ ${value.toLocaleString('pt-BR')}` : `${value.toFixed(1)}%`,
                          name === 'totalValue' ? 'Faturamento Estimado' : '% Inadimplência'
                        ]}
                        contentStyle={{ 
                          backgroundColor: 'white', 
                          borderRadius: '8px',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                          border: '1px solid #e2e8f0'
                        }}
                        labelStyle={{ color: '#1e293b', fontWeight: 'bold', marginBottom: '4px' }}
                      />
                      <Legend />
                      <Bar 
                        dataKey="totalValue" 
                        name="Faturamento Estimado"
                        fill={COLORS.ESTIMATED} 
                        radius={[0, 4, 4, 0]} 
                        barSize={14}
                      >
                        {stateDistributionData.slice(0, 10).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                      <Bar 
                        dataKey="overduePercentage" 
                        name="% Inadimplência" 
                        fill={COLORS.OVERDUE} 
                        radius={[0, 4, 4, 0]} 
                        barSize={14}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-slate-500">Sem dados por estado para exibição</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Ranking de Revendas */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-8"
        >
          <Card className="bg-white shadow-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-xl text-slate-800 flex items-center">
                <TrendingUp className="w-5 h-5 mr-2 text-green-500" />
                Ranking de Revendas com maior valor financeiro ativo
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {topResellersData.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-slate-50">
                      <TableRow>
                        <TableHead className="w-[10%]">Posição</TableHead>
                        <TableHead className="w-[30%]">Revenda</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead>Usuários</TableHead>
                        <TableHead className="text-right">Valor Estimado</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {topResellersData.map((revenda, index) => (
                        <TableRow key={revenda.id} className="hover:bg-slate-50">
                          <TableCell className="font-bold">{index + 1}º</TableCell>
                          <TableCell className="font-medium">{revenda.name}</TableCell>
                          <TableCell>{revenda.state}</TableCell>
                          <TableCell>{revenda.userCount}</TableCell>
                          <TableCell className="text-right font-medium">
                            R$ {revenda.monthlyValue.toLocaleString('pt-BR')}
                          </TableCell>
                          <TableCell>
                            <Badge className={`
                              ${revenda.financialStatus === 'Em dia' ? 'bg-green-100 text-green-800 hover:bg-green-200' : 
                                revenda.financialStatus === 'Pendente' ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200' :
                                'bg-red-100 text-red-800 hover:bg-red-200'}
                            `}>
                              {revenda.financialStatus}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex items-center justify-center p-6">
                  <p className="text-slate-500">Sem dados para exibição</p>
                </div>
              )}
            </CardContent>
            <CardFooter className="bg-slate-50 p-4 border-t border-slate-200">
              <Link 
                to={createPageUrl("GestaoFinanceira")}
                className="text-sm font-medium text-purple-600 hover:text-purple-800 transition-colors flex items-center ml-auto"
              >
                Ver todas as revendas
                <ArrowRight className="ml-1 w-4 h-4" />
              </Link>
            </CardFooter>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}