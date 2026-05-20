
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { MaterialMerch } from '@/entities/MaterialMerch';
import { EstoqueMovimentacao } from '@/entities/EstoqueMovimentacao';
import { SolicitacaoMaterial } from '@/entities/SolicitacaoMaterial';
import { SolicitacaoItem } from '@/entities/SolicitacaoItem';
import { Client } from '@/entities/Client';
import { User } from '@/entities/User';
import { Revenda } from '@/entities/Revenda';
import { BarChart3, PieChart, TrendingUp, Download, Package, Store, Users, AlertTriangle, Eye, Filter, Trash2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart as RechartsPieChart, Cell, Pie, LabelList, CartesianGrid } from 'recharts';
import { format, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import MobileFilters from '@/components/ui/MobileFilters';

export default function RelatoriosMateriais() {
  const [materiais, setMateriais] = useState([]);
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [solicitacoes, setSolicitacoes] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userRevendas, setUserRevendas] = useState([]);
  const [selectedRevendaId, setSelectedRevendaId] = useState('');

  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [cardModalData, setCardModalData] = useState({
    title: '',
    materials: [],
    type: ''
  });

  const [filtros, setFiltros] = useState({
    startDate: format(subMonths(new Date(), 11), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
    tipo_material: 'all'
  });


  const activeFiltersCount = Object.values(filtros).filter(value => value && value !== 'all' && (typeof value === 'string' ? value.trim() !== '' : true)).length;

  const activeFiltersArray = Object.entries(filtros)
    .filter(([, value]) => value && value !== 'all' && (typeof value === 'string' ? value.trim() !== '' : true))
    .map(([key, value]) => {
      const labels = {
        startDate: 'Data Inicial',
        endDate: 'Data Final',
        tipo_material: 'Tipo Material',
      };
      return { label: labels[key] || key, value: typeof value === 'string' && value.includes('-') ? format(new Date(value), 'dd/MM/yyyy') : value };
    });

  const checkMateriaisPermission = useCallback((user, action = 'visualizar') => {
    if (!user) return false;
    if (user.tipo_usuario === "Administrador") return true;
    if (user.tipo_usuario === 'Trade' || user.tipo_usuario === 'Trade Marketing') return true;
    
    const materiaisPermissions = user.permissoes?.RelatoriosMateriais;
    if (action === 'visualizar') return materiaisPermissions?.visualizar === true;
    if (action === 'editar') return materiaisPermissions?.editar === true;
    if (action === 'executar') return materiaisPermissions?.executar === true;
    
    return false;
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const userData = await User.me();
        setCurrentUser(userData);

        if (!checkMateriaisPermission(userData, 'visualizar')) {
          setLoading(false);
          return;
        }

        let revendasParaCarregar = [];

        if (userData.tipo_usuario === "Administrador") {
          revendasParaCarregar = await Revenda.list();
        } else {
          let revendaIds = [];
          if (userData.revendaIds && Array.isArray(userData.revendaIds) && userData.revendaIds.length > 0) {
            revendaIds = userData.revendaIds;
          } else if (userData.revenda_id) {
            revendaIds = [userData.revenda_id];
          } else if (userData.revendaId) {
            revendaIds = [userData.revendaId];
          }

          if (revendaIds.length > 0) {
            const processedIds = revendaIds.map(id => {
              if (typeof id === 'string') return id;
              if (typeof id === 'object' && id) {
                return id.id || id._id || id.revendaId || id.revenda_id || null;
              }
              return null;
            }).filter(Boolean);

            if (processedIds.length > 0) {
              revendasParaCarregar = (await Promise.all(processedIds.map(id => Revenda.get(id).catch(() => null)))).filter(Boolean);
            }
          }
        }

        setUserRevendas(revendasParaCarregar);

        if (revendasParaCarregar.length > 0) {
          setSelectedRevendaId(revendasParaCarregar[0].id);
        } else {
          setSelectedRevendaId('');
        }

      } catch (error) {
        console.error("Erro ao carregar dados:", error);
        setCurrentUser(null);
        setUserRevendas([]);
        setSelectedRevendaId('');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [checkMateriaisPermission]);

  useEffect(() => {
    const loadDataForRevenda = async () => {
      if (!selectedRevendaId) {
        setMovimentacoes([]);
        setSolicitacoes([]);
        setMateriais([]);
        setClientes([]);
        return;
      }

      setLoading(true);
      try {
        const [movimentacoesData, solicitacoesData, materiaisData, clientesData] = await Promise.all([
          EstoqueMovimentacao.filter({ revenda_id: selectedRevendaId }, '-data_movimentacao'),
          SolicitacaoMaterial.filter({ revenda_id: selectedRevendaId }, '-data_solicitacao'),
          MaterialMerch.list(),
          Client.filter({ revendaId: selectedRevendaId })
        ]);

        const solicitacoesComItems = await Promise.all(
          solicitacoesData.map(async (sol) => {
            try {
              const items = await SolicitacaoItem.filter({ solicitacao_id: sol.id });
              return { ...sol, items };
            } catch (error) {
              return { ...sol, items: [] };
            }
          })
        );
        
        setMateriais(materiaisData);
        setMovimentacoes(movimentacoesData);
        setSolicitacoes(solicitacoesComItems);
        setClientes(clientesData);
      } catch (error) {
        console.error('Erro ao carregar dados da revenda:', error);
      } finally {
        setLoading(false);
      }
    };

    loadDataForRevenda();
  }, [selectedRevendaId]);
  
  const calculateAllStock = () => {
    const stockData = new Map();
    
    materiais.forEach(m => {
        stockData.set(m.id, { material: m, stock: 0 });
    });

    movimentacoes.forEach(mov => {
        if (stockData.has(mov.material_id)) {
            let item = stockData.get(mov.material_id);
            if (mov.tipo_movimentacao === 'Entrada' || mov.tipo_movimentacao === 'Saldo Inicial') {
                item.stock += mov.quantidade;
            } else if (mov.tipo_movimentacao === 'Saída') {
                item.stock -= mov.quantidade;
            }
        }
    });

    return Array.from(stockData.values());
  };

  const getGiroMateriais = () => {
    const startDate = new Date(filtros.startDate);
    const endDate = new Date(filtros.endDate);
    
    const movimentacoesFiltradas = movimentacoes.filter(mov => {
      const movDate = new Date(mov.data_movimentacao);
      const tipoMatch = filtros.tipo_material === 'all' || 
        materiais.find(m => m.id === mov.material_id)?.tipo_material === filtros.tipo_material;
      return movDate >= startDate && movDate <= endDate && mov.tipo_movimentacao === 'Saída' && tipoMatch;
    });

    const giroMap = new Map();
    movimentacoesFiltradas.forEach(mov => {
      const material = materiais.find(m => m.id === mov.material_id);
      if (material) {
        if (!giroMap.has(mov.material_id)) {
          giroMap.set(mov.material_id, {
            material: material,
            totalSaidas: 0,
            movimentacoes: 0
          });
        }
        const item = giroMap.get(mov.material_id);
        item.totalSaidas += mov.quantidade;
        item.movimentacoes += 1;
      }
    });

    return Array.from(giroMap.values())
      .sort((a, b) => b.totalSaidas - a.totalSaidas)
      .slice(0, 10);
  };

  const getProporcaoTipos = () => {
    const tipos = ['Material Leve', 'Semi Durável', 'Material Pesado'];
    const startDate = new Date(filtros.startDate);
    const endDate = new Date(filtros.endDate);
    
    const movimentacoesFiltradas = movimentacoes.filter(mov => {
      const movDate = new Date(mov.data_movimentacao);
      return movDate >= startDate && movDate <= endDate && mov.tipo_movimentacao === 'Saída';
    });

    return tipos.map(tipo => {
      const materiaisTipo = materiais.filter(m => m.tipo_material === tipo);
      const totalSaidas = movimentacoesFiltradas
        .filter(mov => materiaisTipo.some(m => m.id === mov.material_id))
        .reduce((sum, mov) => sum + mov.quantidade, 0);
      
      return {
        name: tipo,
        value: totalSaidas,
        color: tipo === 'Material Leve' ? '#8b5cf6' : 
               tipo === 'Semi Durável' ? '#6366f1' : '#4f46e5'
      };
    }).filter(item => item.value > 0);
  };

  const getRankingPDVs = () => {
    const startDate = new Date(filtros.startDate);
    const endDate = new Date(filtros.endDate);
    
    const movimentacoesFiltradas = movimentacoes.filter(mov => {
      const movDate = new Date(mov.data_movimentacao);
      const tipoMatch = filtros.tipo_material === 'all' || 
        materiais.find(m => m.id === mov.material_id)?.tipo_material === filtros.tipo_material;
      return movDate >= startDate && movDate <= endDate && mov.tipo_movimentacao === 'Saída' && mov.ponto_venda_id && tipoMatch;
    });

    const pdvMap = new Map();
    movimentacoesFiltradas.forEach(mov => {
      const cliente = clientes.find(c => c.id === mov.ponto_venda_id);
      if (cliente) {
        if (!pdvMap.has(mov.ponto_venda_id)) {
          pdvMap.set(mov.ponto_venda_id, {
            cliente: cliente,
            totalMateriais: 0,
            movimentacoes: 0
          });
        }
        const item = pdvMap.get(mov.ponto_venda_id);
        item.totalMateriais += mov.quantidade;
        item.movimentacoes += 1;
      }
    });

    const total = Array.from(pdvMap.values()).reduce((sum, item) => sum + item.totalMateriais, 0);
    
    return Array.from(pdvMap.values())
      .map(item => ({
        ...item,
        percentual: total > 0 ? ((item.totalMateriais / total) * 100).toFixed(1) : 0
      }))
      .sort((a, b) => b.totalMateriais - a.totalMateriais);
  };

  const getRankingSolicitantes = () => {
    const startDate = new Date(filtros.startDate);
    const endDate = new Date(filtros.endDate);
    
    const solicitacoesFiltradas = solicitacoes.filter(sol => {
      const solDate = new Date(sol.data_solicitacao);
      return solDate >= startDate && solDate <= endDate && sol.status === 'Entregue';
    });

    const solicitantesMap = new Map();
    solicitacoesFiltradas.forEach(sol => {
      if (!solicitantesMap.has(sol.solicitante_id)) {
        solicitantesMap.set(sol.solicitante_id, {
          nome: sol.solicitante_nome,
          totalSolicitacoes: 0,
          totalUnidades: 0
        });
      }
      const item = solicitantesMap.get(sol.solicitante_id);
      item.totalSolicitacoes += 1;
      
      if (sol.items) {
        sol.items.forEach(itemSol => {
          const tipoMatch = filtros.tipo_material === 'all' || 
            materiais.find(m => m.id === itemSol.material_id)?.tipo_material === filtros.tipo_material;
          if (tipoMatch) {
            item.totalUnidades += itemSol.quantidade;
          }
        });
      }
    });

    return Array.from(solicitantesMap.values())
      .sort((a, b) => b.totalUnidades - a.totalUnidades);
  };

  const getPerdasAjustes = () => {
    const startDate = new Date(filtros.startDate);
    const endDate = new Date(filtros.endDate);
    
    return movimentacoes.filter(mov => {
      const movDate = new Date(mov.data_movimentacao);
      const tipoMatch = filtros.tipo_material === 'all' || 
        materiais.find(m => m.id === mov.material_id)?.tipo_material === filtros.tipo_material;
      return movDate >= startDate && movDate <= endDate && mov.tipo_movimentacao === 'Ajuste' && tipoMatch;
    }).sort((a, b) => new Date(b.data_movimentacao) - new Date(a.data_movimentacao));
  };

  const getVisaoGeralEstoque = () => {
    const allStockLevels = calculateAllStock();

    const materiaisFiltrados = filtros.tipo_material === 'all' 
      ? allStockLevels 
      : allStockLevels.filter(item => item.material.tipo_material === filtros.tipo_material);
    
    const totalQuantidade = materiaisFiltrados.reduce((sum, item) => sum + item.stock, 0);
    const materiaisZerados = materiaisFiltrados.filter(item => item.stock <= 0).length;
    const materiaisBaixos = materiaisFiltrados.filter(item => item.stock > 0 && item.stock < 10).length;
    
    return {
      totalMateriais: materiaisFiltrados.length,
      totalQuantidade,
      materiaisZerados,
      materiaisBaixos,
      materiaisPorTipo: ['Material Leve', 'Semi Durável', 'Material Pesado'].map(tipo => {
        const quantidade = allStockLevels
            .filter(item => item.material.tipo_material === tipo)
            .reduce((sum, item) => sum + item.stock, 0);
        return { tipo, quantidade };
      }).filter(item => item.quantidade > 0)
    };
  };

  const exportCSV = (data, filename) => {
    if (!data || data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => {
        const value = row[header];
        return (typeof value === 'string' && (value.includes(',') || value.includes('\n'))) 
          ? `"${value.replace(/"/g, '""')}"` 
          : value;
      }).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCardClick = (type) => {
    const allStockLevels = calculateAllStock();
    let title = '';
    let materials = [];

    switch (type) {
      case 'all':
        title = 'Todos os Materiais';
        materials = allStockLevels.map(item => ({
          ...item.material,
          estoque_atual: item.stock
        }));
        break;
      
      case 'zerados':
        title = 'Materiais com Estoque Zerado';
        materials = allStockLevels
          .filter(item => item.stock <= 0)
          .map(item => ({
            ...item.material,
            estoque_atual: item.stock
          }));
        break;
      
      case 'baixos':
        title = 'Materiais com Estoque Baixo (< 10)';
        materials = allStockLevels
          .filter(item => item.stock > 0 && item.stock < 10)
          .map(item => ({
            ...item.material,
            estoque_atual: item.stock
          }));
        break;
      
      default:
        return;
    }

    setCardModalData({ title, materials, type });
    setIsCardModalOpen(true);
  };


  if (loading && !currentUser) {
    return (
      <div className="bg-white min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser || !checkMateriaisPermission(currentUser, 'visualizar')) {
    return (
      <div className="bg-white min-h-screen p-6 flex items-center justify-center">
        <Card className="shadow-md text-center p-8">
          <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Acesso Negado</h2>
          <p className="text-gray-600">Você não tem permissão para visualizar esta página.</p>
          <p className="text-gray-600">Entre em contato com o administrador do sistema.</p>
        </Card>
      </div>
    );
  }


  const giroMateriais = getGiroMateriais();
  const proporcaoTipos = getProporcaoTipos();
  const rankingPDVs = getRankingPDVs();
  const rankingSolicitantes = getRankingSolicitantes();
  const perdasAjustes = getPerdasAjustes();
  const visaoGeral = getVisaoGeralEstoque();

  const COLORS = ['#8b5cf6', '#6366f1', '#4f46e5', '#3b82f6', '#0ea5e9'];

  const FiltersComponent = () => (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="startDate" className="text-slate-700">Data Inicial</Label>
          <Input
            id="startDate"
            type="date"
            value={filtros.startDate}
            onChange={(e) => setFiltros(prev => ({ ...prev, startDate: e.target.value }))}
            className="bg-white border-slate-300"
          />
        </div>
        <div>
          <Label htmlFor="endDate" className="text-slate-700">Data Final</Label>
          <Input
            id="endDate"
            type="date"
            value={filtros.endDate}
            onChange={(e) => setFiltros(prev => ({ ...prev, endDate: e.target.value }))}
            className="bg-white border-slate-300"
          />
        </div>
        <div>
          <Label htmlFor="tipoMaterial" className="text-slate-700">Tipo de Material</Label>
          <Select 
            value={filtros.tipo_material} 
            onValueChange={(value) => setFiltros(prev => ({ ...prev, tipo_material: value }))}
          >
            <SelectTrigger id="tipoMaterial" className="bg-white border-slate-300">
              <SelectValue placeholder="Todos os tipos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os tipos</SelectItem>
              <SelectItem value="Material Leve">Material Leve</SelectItem>
              <SelectItem value="Semi Durável">Semi Durável</SelectItem>
              <SelectItem value="Material Pesado">Material Pesado</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      
      <div className="mt-4">
        {userRevendas.length > 0 ? (
            <div className={userRevendas.length > 1 ? '' : ''}>
                <Label htmlFor="select-revenda" className="text-slate-700">
                    {userRevendas.length > 1 ? 'Selecionar Revenda' : 'Revenda'}
                </Label>
                {userRevendas.length > 1 ? (
                    <Select
                        value={selectedRevendaId}
                        onValueChange={setSelectedRevendaId}
                    >
                        <SelectTrigger id="select-revenda" className="bg-white border-slate-300">
                            <SelectValue placeholder="Selecione uma revenda" />
                        </SelectTrigger>
                        <SelectContent>
                            {userRevendas.map(revenda => (
                                <SelectItem key={revenda.id} value={revenda.id}>
                                    {revenda.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                ) : (
                    <div className="mt-1 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-blue-800 font-semibold">{userRevendas[0].name}</p>
                    </div>
                )}
            </div>
        ) : !loading && (
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-amber-700 text-sm font-medium">Nenhuma revenda associada ou disponível.</p>
            </div>
        )}
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-100">
      <div className="relative overflow-hidden">
        <div className="bg-gradient-to-br from-purple-600 via-purple-700 to-indigo-800 relative">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 left-0 w-32 h-32 bg-white rounded-full -translate-x-16 -translate-y-16"></div>
            <div className="absolute bottom-0 right-0 w-24 h-24 bg-purple-300 rounded-full translate-x-12 translate-y-12"></div>
          </div>
          <div className="relative p-6 max-w-7xl mx-auto">
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">Relatórios e Dashboards</h1>
            <p className="text-purple-100 text-sm">Análises e estatísticas de materiais de merchandising</p>
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto p-4 md:p-6">
        <MobileFilters
          activeFiltersCount={activeFiltersCount}
          activeFilters={activeFiltersArray}
          onClearAll={() => setFiltros({
            startDate: format(subMonths(new Date(), 11), 'yyyy-MM-dd'),
            endDate: format(new Date(), 'yyyy-MM-dd'),
            tipo_material: 'all'
          })}
          onApply={() => {}}
          title="Filtros de Relatórios"
        >
          <div className="p-1">
            <FiltersComponent />
          </div>
        </MobileFilters>

        <Card className="mb-6 bg-white shadow-sm border hidden md:block">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2 text-slate-700">
              <Filter className="w-5 h-5 text-purple-600" />
              Filtros
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <FiltersComponent />
            <div className="mt-4 flex justify-end">
                <Button variant="outline" onClick={() => setFiltros({
                  startDate: format(subMonths(new Date(), 11), 'yyyy-MM-dd'),
                  endDate: format(new Date(), 'yyyy-MM-dd'),
                  tipo_material: 'all'
                })} className="border-slate-300 hover:bg-slate-50">
                    <Trash2 className="w-4 h-4 mr-2" />
                    Limpar Filtros
                </Button>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="giro" className="w-full">
          <div className="overflow-x-auto custom-scrollbar pb-2">
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 bg-white/90 backdrop-blur-sm p-1 rounded-xl shadow-sm border">
                <TabsTrigger value="giro" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white rounded-lg flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" /> Giro
                </TabsTrigger>
                <TabsTrigger value="pdvs" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white rounded-lg flex items-center gap-2">
                    <Store className="w-4 h-4" /> PDVs
                </TabsTrigger>
                <TabsTrigger value="solicitantes" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white rounded-lg flex items-center gap-2">
                    <Users className="w-4 h-4" /> Solicitantes
                </TabsTrigger>
                <TabsTrigger value="perdas" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white rounded-lg flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" /> Ajustes
                </TabsTrigger>
                <TabsTrigger value="visao-geral" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white rounded-lg flex items-center gap-2">
                    <Package className="w-4 h-4" /> Estoque
                </TabsTrigger>
            </TabsList>
          </div>

          {loading && selectedRevendaId ? (
             <div className="animate-pulse space-y-4 mt-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="h-80 bg-gray-200 rounded-lg"></div>
                    <div className="h-80 bg-gray-200 rounded-lg"></div>
                </div>
              </div>
          ) : !selectedRevendaId && !loading ? (
            <Card className="mt-6 bg-white shadow-sm border">
              <CardContent className="py-12 flex flex-col items-center justify-center text-center">
                <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-slate-600">Nenhuma Revenda Selecionada</h3>
                <p className="text-slate-500 mt-2">Por favor, selecione uma revenda nos filtros para carregar os relatórios.</p>
              </CardContent>
            </Card>
          ) : (
            <>
              <TabsContent value="giro" className="space-y-6 pt-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card className="shadow-md bg-white">
                    <CardHeader>
                      <div className="flex justify-between items-center">
                        <CardTitle className="text-base md:text-lg flex items-center text-slate-800">
                          <BarChart3 className="w-5 h-5 mr-2 text-purple-600" />
                          Top 10 Materiais (Saídas)
                        </CardTitle>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => exportCSV(
                            giroMateriais.map(item => ({
                              'Código': item.material.codigo_material,
                              'Descrição': item.material.descricao_material,
                              'Tipo de Material': item.material.tipo_material,
                              'Total Saídas': item.totalSaidas,
                              'Movimentações': item.movimentacoes
                            })),
                            'top10_materiais'
                          )}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          CSV
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={giroMateriais.slice(0, 10)} layout="vertical" margin={{ top: 5, right: 40, left: 10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis type="number" tick={{ fill: '#475569', fontSize: 12 }} />
                            <YAxis dataKey="material.descricao_material" type="category" width={150} tick={{ fill: '#475569', fontSize: 10 }} />
                            <Tooltip 
                                formatter={(value) => [value, "Saídas"]} 
                                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                            />
                            <Bar dataKey="totalSaidas" fill="#8b5cf6" radius={[0, 4, 4, 0]}>
                              <LabelList dataKey="totalSaidas" position="right" style={{ fill: '#333', fontSize: '12px' }} />
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="shadow-md bg-white">
                    <CardHeader>
                      <CardTitle className="text-base md:text-lg flex items-center text-slate-800">
                        <PieChart className="w-5 h-5 mr-2 text-purple-600" />
                        Proporção por Tipo de Material
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Pie
                              data={proporcaoTipos}
                              cx="50%"
                              cy="50%"
                              outerRadius={100}
                              dataKey="value"
                              nameKey="name"
                              label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                            >
                              {proporcaoTipos.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}/>
                          </RechartsPieChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
              <TabsContent value="pdvs" className="space-y-6 pt-4">
                <Card className="shadow-md bg-white">
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <CardTitle className="text-base md:text-lg flex items-center text-slate-800">
                        <Store className="w-5 h-5 mr-2 text-purple-600" />
                        Ranking de PDVs por Materiais Recebidos
                      </CardTitle>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => exportCSV(
                          rankingPDVs.map(item => ({
                            'PDV': item.cliente.fantasyName,
                            'Código ERP': item.cliente.codeERP,
                            'Canal': item.cliente.channel,
                            'Total Materiais': item.totalMateriais,
                            'Percentual': item.percentual + '%',
                            'Movimentações': item.movimentacoes
                          })),
                          'ranking_pdvs'
                        )}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        CSV
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto hidden md:block">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-slate-50">
                            <TableHead>#</TableHead>
                            <TableHead>PDV</TableHead>
                            <TableHead>Código ERP</TableHead>
                            <TableHead>Canal</TableHead>
                            <TableHead className="text-center">Total Materiais</TableHead>
                            <TableHead className="text-center">% do Total</TableHead>
                            <TableHead className="text-center">Movimentações</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {rankingPDVs.map((item, index) => (
                            <TableRow key={item.cliente.id} className="hover:bg-slate-50">
                              <TableCell className="font-semibold">
                                {index + 1}
                              </TableCell>
                              <TableCell>{item.cliente.fantasyName}</TableCell>
                              <TableCell className="font-mono">{item.cliente.codeERP}</TableCell>
                              <TableCell>{item.cliente.channel}</TableCell>
                              <TableCell className="text-center font-semibold text-purple-600">
                                {item.totalMateriais}
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant="secondary">
                                  {item.percentual}%
                                </Badge>
                              </TableCell>
                              <TableCell className="text-center">
                                {item.movimentacoes}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                    
                    <div className="space-y-3 md:hidden">
                      {rankingPDVs.map((item, index) => (
                        <Card key={item.cliente.id} className="p-3 bg-slate-50 border">
                          <div className="flex justify-between items-start">
                            <p className="font-bold text-sm text-slate-800 pr-2">{index + 1}. {item.cliente.fantasyName}</p>
                            <Badge variant="secondary">{item.percentual}%</Badge>
                          </div>
                          <div className="text-xs text-slate-600 mt-2 space-y-1">
                            <p><strong>Canal:</strong> {item.cliente.channel}</p>
                            <p><strong>ERP:</strong> <span className="font-mono">{item.cliente.codeERP}</span></p>
                            <div className="flex justify-between pt-2 border-t mt-2">
                              <p><strong>Total:</strong> <span className="font-bold text-purple-600">{item.totalMateriais}</span></p>
                              <p><strong>Nº Mov:</strong> <span className="font-bold">{item.movimentacoes}</span></p>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>

                    {rankingPDVs.length === 0 && (
                      <div className="text-center py-12">
                        <Store className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-600 mb-2">
                          Nenhum PDV encontrado
                        </h3>
                        <p className="text-gray-500">
                          Não há movimentações de saída para PDVs no período selecionado
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="solicitantes" className="space-y-6 pt-4">
                <Card className="shadow-md bg-white">
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <CardTitle className="text-base md:text-lg flex items-center text-slate-800">
                        <Users className="w-5 h-5 mr-2 text-purple-600" />
                        Ranking de Solicitantes
                      </CardTitle>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => exportCSV(
                          rankingSolicitantes.map(item => ({
                            'Nome': item.nome,
                            'Total Solicitações': item.totalSolicitacoes,
                            'Total Unidades': item.totalUnidades
                          })),
                          'ranking_solicitantes'
                        )}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        CSV
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto hidden md:block">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-slate-50">
                            <TableHead>#</TableHead>
                            <TableHead>Nome do Solicitante</TableHead>
                            <TableHead className="text-center">Total de Solicitações</TableHead>
                            <TableHead className="text-center">Total de Unidades</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {rankingSolicitantes.map((item, index) => (
                            <TableRow key={index} className="hover:bg-slate-50">
                              <TableCell className="font-semibold">
                                {index + 1}
                              </TableCell>
                              <TableCell className="font-medium">{item.nome}</TableCell>
                              <TableCell className="text-center">
                                <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                                  {item.totalSolicitacoes}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-center font-semibold text-purple-600">
                                {item.totalUnidades}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>

                    <div className="space-y-3 md:hidden">
                      {rankingSolicitantes.map((item, index) => (
                        <Card key={index} className="p-3 bg-slate-50 border">
                          <p className="font-bold text-sm text-slate-800 pr-2">{index + 1}. {item.nome}</p>
                          <div className="text-xs text-slate-600 mt-2 flex justify-between items-center pt-2 border-t">
                            <p><strong>Solicitações:</strong> <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-xs">{item.totalSolicitacoes}</Badge></p>
                            <p><strong>Unidades:</strong> <span className="font-bold text-purple-600">{item.totalUnidades}</span></p>
                          </div>
                        </Card>
                      ))}
                    </div>

                    {rankingSolicitantes.length === 0 && (
                      <div className="text-center py-12">
                        <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-600 mb-2">
                          Nenhum solicitante encontrado
                        </h3>
                        <p className="text-gray-500">
                          Não há solicitações entregues no período selecionado
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="perdas" className="space-y-6 pt-4">
                <Card className="shadow-md bg-white">
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <CardTitle className="text-base md:text-lg flex items-center text-slate-800">
                        <AlertTriangle className="w-5 h-5 mr-2 text-yellow-500" />
                        Perdas e Ajustes de Estoque
                      </CardTitle>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => exportCSV(
                          perdasAjustes.map(mov => {
                            const material = materiais.find(m => m.id === mov.material_id);
                            return {
                              'Data': format(new Date(mov.data_movimentacao), 'dd/MM/yyyy HH:mm', { locale: ptBR }),
                              'Material': material?.descricao_material,
                              'Código': material?.codigo_material,
                              'Tipo de Material': material?.tipo_material,
                              'Quantidade': mov.quantidade,
                              'Usuário': mov.usuario_nome,
                              'Observacoes': mov.observacoes || '-'
                            };
                          }),
                          'perdas_ajustes'
                        )}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        CSV
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto hidden md:block">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-slate-50">
                            <TableHead>Data/Hora</TableHead>
                            <TableHead>Material</TableHead>
                            <TableHead>Código</TableHead>
                            <TableHead className="text-center">Quantidade</TableHead>
                            <TableHead>Usuário</TableHead>
                            <TableHead>Observações</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {perdasAjustes.map((mov) => {
                            const material = materiais.find(m => m.id === mov.material_id);
                            
                            return (
                              <TableRow key={mov.id} className="hover:bg-slate-50">
                                <TableCell className="font-mono text-sm">
                                  {format(new Date(mov.data_movimentacao), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                                </TableCell>
                                <TableCell>{material?.descricao_material}</TableCell>
                                <TableCell className="font-mono">{material?.codigo_material}</TableCell>
                                <TableCell className="text-center">
                                  <Badge className="bg-yellow-100 text-yellow-800">
                                    ={mov.quantidade}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-sm">{mov.usuario_nome}</TableCell>
                                <TableCell className="text-sm max-w-48 truncate">
                                  {mov.observacoes || '-'}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                    
                    <div className="space-y-3 md:hidden">
                      {perdasAjustes.map((mov) => {
                        const material = materiais.find(m => m.id === mov.material_id);
                        return (
                          <Card key={mov.id} className="p-3 bg-slate-50 border">
                            <div className="flex justify-between items-start">
                              <p className="font-bold text-sm text-slate-800 pr-2">{material?.descricao_material}</p>
                              <Badge className="bg-yellow-100 text-yellow-800">={mov.quantidade}</Badge>
                            </div>
                            <div className="text-xs text-slate-600 mt-2 space-y-1">
                              <p><strong>Data:</strong> {format(new Date(mov.data_movimentacao), 'dd/MM/yy HH:mm', { locale: ptBR })}</p>
                              <p><strong>Usuário:</strong> {mov.usuario_nome}</p>
                              <p><strong>Obs:</strong> {mov.observacoes || '-'}</p>
                            </div>
                          </Card>
                        );
                      })}
                    </div>

                    {perdasAjustes.length === 0 && (
                      <div className="text-center py-12">
                        <AlertTriangle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-600 mb-2">
                          Nenhum ajuste encontrado
                        </h3>
                        <p className="text-gray-500">
                          Não há movimentações de ajuste no período selecionado
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="visao-geral" className="space-y-6 pt-4">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card 
                    className="shadow-md cursor-pointer hover:shadow-lg transition-shadow duration-200 hover:bg-blue-50/50"
                    onClick={() => handleCardClick('all')}
                  >
                    <CardContent className="p-4 md:p-6 text-center">
                      <Package className="w-8 h-8 md:w-12 md:h-12 mx-auto mb-2 md:mb-4 text-blue-600" />
                      <div className="text-xl md:text-3xl font-bold text-blue-600">{visaoGeral.totalMateriais}</div>
                      <div className="text-xs md:text-sm text-gray-500">Total de Materiais</div>
                    </CardContent>
                  </Card>
                  
                  <Card className="shadow-md bg-white">
                    <CardContent className="p-4 md:p-6 text-center">
                      <TrendingUp className="w-8 h-8 md:w-12 md:h-12 mx-auto mb-2 md:mb-4 text-purple-600" />
                      <div className="text-xl md:text-3xl font-bold text-purple-600">{visaoGeral.totalQuantidade}</div>
                      <div className="text-xs md:text-sm text-gray-500">Estoque Total</div>
                    </CardContent>
                  </Card>
                  
                  <Card 
                    className="shadow-md cursor-pointer hover:shadow-lg transition-shadow duration-200 hover:bg-red-50/50"
                    onClick={() => handleCardClick('zerados')}
                  >
                    <CardContent className="p-4 md:p-6 text-center">
                      <AlertTriangle className="w-8 h-8 md:w-12 md:h-12 mx-auto mb-2 md:mb-4 text-red-600" />
                      <div className="text-xl md:text-3xl font-bold text-red-600">{visaoGeral.materiaisZerados}</div>
                      <div className="text-xs md:text-sm text-gray-500">Materiais Zerados</div>
                    </CardContent>
                  </Card>
                  
                  <Card 
                    className="shadow-md cursor-pointer hover:shadow-lg transition-shadow duration-200 hover:bg-yellow-50/50"
                    onClick={() => handleCardClick('baixos')}
                  >
                    <CardContent className="p-4 md:p-6 text-center">
                      <Eye className="w-8 h-8 md:w-12 md:h-12 mx-auto mb-2 md:mb-4 text-yellow-600" />
                      <div className="text-xl md:text-3xl font-bold text-yellow-600">{visaoGeral.materiaisBaixos}</div>
                      <div className="text-xs md:text-sm text-gray-500">Estoque Baixo</div>
                    </CardContent>
                  </Card>
                </div>

                <Card className="shadow-md bg-white">
                  <CardHeader>
                    <CardTitle className="text-base md:text-lg flex items-center text-slate-800">
                      <BarChart3 className="w-5 h-5 mr-2 text-purple-600" />
                      Estoque por Tipo de Material
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={visaoGeral.materiaisPorTipo} layout="vertical" margin={{ top: 5, right: 40, left: 20, bottom: 5 }}>
                           <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis type="number" tick={{ fill: '#475569', fontSize: 12 }} />
                          <YAxis dataKey="tipo" type="category" width={100} tick={{ fill: '#475569', fontSize: 11 }} />
                          <Tooltip formatter={(value) => [value, "Unidades"]} contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}/>
                          <Bar dataKey="quantidade" fill="#8b5cf6" radius={[0, 4, 4, 0]}>
                            <LabelList dataKey="quantidade" position="right" style={{ fill: '#333' }}/>
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </>
          )}
        </Tabs>

        <Dialog open={isCardModalOpen} onOpenChange={setIsCardModalOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col bg-white">
            <DialogHeader className="bg-slate-50 p-4 rounded-t-lg border-b">
              <DialogTitle className="flex items-center gap-2 text-slate-800">
                <Package className="w-5 h-5 text-purple-600" />
                {cardModalData.title}
              </DialogTitle>
            </DialogHeader>
            
            <div className="flex-1 overflow-auto custom-scrollbar p-1">
              {cardModalData.materials.length > 0 ? (
                <>
                  <Table className="hidden md:table">
                    <TableHeader>
                      <TableRow className="bg-slate-100">
                        <TableHead>Código</TableHead>
                        <TableHead>Descrição</TableHead>
                        <TableHead>Tipo de Material</TableHead>
                        <TableHead className="text-center">Estoque Atual</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {cardModalData.materials.map((material) => (
                        <TableRow key={material.id} className="hover:bg-slate-50">
                          <TableCell className="font-mono">{material.codigo_material}</TableCell>
                          <TableCell className="font-medium">{material.descricao_material}</TableCell>
                          <TableCell>
                            <Badge 
                              className={
                                material.tipo_material === 'Material Leve' ? 'bg-green-100 text-green-800' :
                                material.tipo_material === 'Semi Durável' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-red-100 text-red-800'
                              }
                            >
                              {material.tipo_material}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center font-semibold">
                            {material.estoque_atual}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge 
                              variant="outline"
                              className={
                                material.estoque_atual <= 0 ? 'border-red-500 text-red-600 bg-red-50' :
                                material.estoque_atual < 10 ? 'border-yellow-500 text-yellow-600 bg-yellow-50' :
                                'border-green-500 text-green-600 bg-green-50'
                              }
                            >
                              {material.estoque_atual <= 0 ? 'Zerado' :
                               material.estoque_atual < 10 ? 'Baixo' :
                               'Normal'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  
                  <div className="space-y-3 md:hidden p-1">
                    {cardModalData.materials.map((material) => (
                       <Card key={material.id} className="p-3 bg-slate-50 border">
                        <div className="flex justify-between items-start">
                          <p className="font-bold text-sm text-slate-800 pr-2">{material.descricao_material}</p>
                          <Badge 
                              variant="outline"
                              className={
                                material.estoque_atual <= 0 ? 'border-red-500 text-red-600 bg-red-50 text-xs' :
                                material.estoque_atual < 10 ? 'border-yellow-500 text-yellow-600 bg-yellow-50 text-xs' :
                                'border-green-500 text-green-600 bg-green-50 text-xs'
                              }
                            >
                              {material.estoque_atual <= 0 ? 'Zerado' :
                               material.estoque_atual < 10 ? 'Baixo' :
                               'Normal'}
                            </Badge>
                        </div>
                        <div className="text-xs text-slate-600 mt-2 space-y-1">
                          <p><strong>Estoque:</strong> <span className="font-bold">{material.estoque_atual}</span></p>
                          <p><strong>Código:</strong> <span className="font-mono">{material.codigo_material}</span></p>
                           <p><strong>Tipo:</strong> <Badge 
                              variant="secondary"
                              className={
                                `text-xs ` +
                                (material.tipo_material === 'Material Leve' ? 'bg-green-100 text-green-800' :
                                material.tipo_material === 'Semi Durável' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-red-100 text-red-800')
                              }
                            >
                              {material.tipo_material}
                            </Badge>
                          </p>
                        </div>
                      </Card>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">Nenhum material encontrado para esta categoria.</p>
                </div>
              )}
            </div>
            
            <div className="border-t p-4 mt-2">
              <Button 
                onClick={() => setIsCardModalOpen(false)}
                className="w-full"
                variant="outline"
              >
                Fechar
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
