import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Building, Package, Warehouse, Search, ChevronLeft, ChevronRight, Eye, Filter, RotateCcw, TrendingUp, TrendingDown } from 'lucide-react';
import { MaterialMerch } from '@/entities/MaterialMerch';
import { EstoqueMovimentacao } from '@/entities/EstoqueMovimentacao';
import { Revenda } from '@/entities/Revenda';
import { User } from '@/entities/User';
import { Client } from '@/entities/Client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { format, startOfMonth, endOfMonth, addMonths, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import SaidasDetalhesModal from '../components/estoque/SaidasDetalhesModal';
import { useMediaQuery } from '../components/hooks/useMediaQuery';
import EstoqueItemCard from '../components/estoque/EstoqueItemCard';
import { Skeleton } from '@/components/ui/skeleton';
import MobileFilters from '@/components/ui/MobileFilters';
import { motion, AnimatePresence } from 'framer-motion';
import PageHeader from '@/components/shared/PageHeader';

// Componente para navegar entre os meses - Modernizado
const MonthNavigator = ({ currentMonth, onMonthChange }) => (
  <div className="flex items-center gap-2">
    <Button 
      variant="ghost" 
      size="icon" 
      onClick={() => onMonthChange(subMonths(currentMonth, 1))} 
      className="border-white/20 bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm rounded-lg h-10 w-10"
    >
      <ChevronLeft className="h-4 w-4" />
    </Button>
    <div className="text-base font-semibold text-white px-4 py-2 bg-white/10 backdrop-blur-sm rounded-lg border border-white/20 min-w-40 text-center capitalize h-10 flex items-center justify-center">
      {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
    </div>
    <Button 
      variant="ghost" 
      size="icon" 
      onClick={() => onMonthChange(addMonths(currentMonth, 1))} 
      className="border-white/20 bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm rounded-lg h-10 w-10"
    >
      <ChevronRight className="h-4 w-4" />
    </Button>
  </div>
);

// Função para verificar permissões de materiais
const checkMateriaisPermission = (user, action = 'visualizar') => {
  if (!user) return false;
  if (user.tipo_usuario === "Administrador") return true;
  if (user.tipo_usuario === 'Trade' || user.tipo_usuario === 'Trade Marketing') return true;

  const materiaisPermissions = user.permissoes?.Estoque;
  if (action === 'visualizar') return materiaisPermissions?.visualizar === true;
  if (action === 'editar') return materiaisPermissions?.editar === true;
  if (action === 'executar') return materiaisPermissions?.executar === true;

  return false;
};

const calculateStockReport = (movements, materials, month) => {
    const startDate = startOfMonth(month);
    const endDate = endOfMonth(month);
    const materialsMap = materials.reduce((acc, mat) => ({ ...acc, [mat.id]: mat }), {});

    const reportData = {};

    movements.forEach(mov => {
      if (!reportData[mov.material_id]) {
        reportData[mov.material_id] = {
          material_id: mov.material_id,
          initialStock: 0,
          entries: 0,
          exits: 0,
        };
      }

      const movementDate = new Date(mov.data_movimentacao);
      const quantity = mov.quantidade;

      if (movementDate < startDate) {
        // Movimentações de meses anteriores
        if (mov.tipo_movimentacao === 'Entrada' || mov.tipo_movimentacao === 'Ajuste' || mov.tipo_movimentacao === 'Saldo Inicial') {
          reportData[mov.material_id].initialStock += quantity;
        } else if (mov.tipo_movimentacao === 'Saída') {
          reportData[mov.material_id].initialStock -= quantity;
        }
      } else if (movementDate >= startDate && movementDate <= endDate) {
        // Movimentações do mês corrente
        if (mov.tipo_movimentacao === 'Entrada' || mov.tipo_movimentacao === 'Ajuste') {
          reportData[mov.material_id].entries += quantity;
        } else if (mov.tipo_movimentacao === 'Saída') {
          reportData[mov.material_id].exits += quantity;
        } else if (mov.tipo_movimentacao === 'Saldo Inicial') {
          // Saldo inicial no mês corrente vai para o estoque inicial, não para entradas
          reportData[mov.material_id].initialStock += quantity;
        }
      }
    });

    // Garantir que todos os materiais com estoque inicial apareçam, mesmo sem movimentação no mês
    materials.forEach(mat => {
      if (!reportData[mat.id]) {
        // Se não houve NENHUMA movimentação para este material, seu estoque é 0.
        // A lógica acima já lida com estoque inicial de meses anteriores.
        // Para ser mais robusto, poderíamos ter uma entidade `EstoqueInicial` ou buscar até a primeira movimentação.
        // Por ora, se não está em `reportData`, é porque nunca teve movimento.
      }
    });

    return Object.values(reportData).map(data => ({
      ...data,
      material: materialsMap[data.material_id],
      finalBalance: data.initialStock + data.entries - data.exits,
    })).filter(item => item.material && (item.initialStock !== 0 || item.entries !== 0 || item.exits !== 0)); // Mostrar apenas materiais com movimento
  };

export default function Estoque() {
  const [stockReport, setStockReport] = useState([]);
  const [materialsList, setMaterialsList] = useState([]);
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [clients, setClients] = useState([]);
  const [filteredReport, setFilteredReport] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userRevendas, setUserRevendas] = useState([]);
  const [selectedRevendaId, setSelectedRevendaId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedMaterialMovements, setSelectedMaterialMovements] = useState([]);
  const [selectedMaterialName, setSelectedMaterialName] = useState('');
  const isMobile = useMediaQuery('(max-width: 768px)');

  const clientMap = useMemo(() => {
    return clients.reduce((acc, client) => {
      acc[client.id] = client.fantasyName;
      return acc;
    }, {});
  }, [clients]);

  // Para os filtros mobile
  const activeFiltersCount = (searchTerm ? 1 : 0);
  const activeFiltersArray = [
    ...(searchTerm ? [{ label: 'Busca', value: searchTerm }] : []),
  ];

  const loadData = useCallback(async (revendaId, month) => {
    if (!revendaId) return;
    try {
      setLoading(true);
      const [movementsData, materialsData, clientsData] = await Promise.all([
        EstoqueMovimentacao.filter({ revenda_id: revendaId }),
        MaterialMerch.list(),
        Client.filter({ revendaId: revendaId })
      ]);

      setMovimentacoes(movementsData);
      setClients(clientsData);
      setMaterialsList(materialsData);
      const report = calculateStockReport(movementsData, materialsData, month);
      setStockReport(report);
    } catch (error) {
      console.error("Erro ao carregar dados de estoque:", error);
      setStockReport([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadInitialUserAndRevendas = useCallback(async () => {
    try {
      setLoading(true);
      const userData = await User.me();

      if (!checkMateriaisPermission(userData, 'visualizar')) {
        console.error("Usuário sem permissão para acessar Estoque");
        setLoading(false);
        return;
      }

      let revendasParaCarregar = [];

      if (userData.tipo_usuario === "Administrador") {
        revendasParaCarregar = await Revenda.list();
      } else {
        if (userData.revendaIds && userData.revendaIds.length > 0) {
          const revendaIds = userData.revendaIds.map(item => 
            typeof item === 'object' && item !== null ? item.id || item.value : item
          ).filter(Boolean);

          const revendasPromises = revendaIds.map((id) => Revenda.get(id));
          revendasParaCarregar = await Promise.all(revendasPromises);
        } else if (userData.revendaId) {
          const revendaData = await Revenda.get(userData.revendaId);
          revendasParaCarregar = [revendaData];
        }
      }
      
      setUserRevendas(revendasParaCarregar);
      
      if (revendasParaCarregar.length > 0) {
        setSelectedRevendaId(revendasParaCarregar[0].id);
      } else {
        setLoading(false);
      }
    } catch (error) {
      console.error("Erro ao carregar dados do usuário:", error);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialUserAndRevendas();
  }, [loadInitialUserAndRevendas]);

  useEffect(() => {
    if (selectedRevendaId) {
      loadData(selectedRevendaId, selectedMonth);
    } else {
      setStockReport([]);
      setMaterialsList([]);
      setMovimentacoes([]);
      setClients([]);
      setLoading(false);
    }
  }, [selectedRevendaId, selectedMonth, loadData]);

  useEffect(() => {
    let filtered = [...stockReport];
    if (searchTerm) {
      filtered = filtered.filter(item =>
        item.material?.descricao_material.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.material?.codigo_material.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    setFilteredReport(filtered);
  }, [searchTerm, stockReport]);

  const handleViewDetails = (materialId, materialName) => {
    const startDate = startOfMonth(selectedMonth);
    const endDate = endOfMonth(selectedMonth);

    const exitsOfMonth = movimentacoes.filter(mov =>
      mov.material_id === materialId &&
      mov.tipo_movimentacao === 'Saída' &&
      new Date(mov.data_movimentacao) >= startDate &&
      new Date(mov.data_movimentacao) <= endDate
    );

    setSelectedMaterialMovements(exitsOfMonth);
    setSelectedMaterialName(materialName);
    setIsDetailsModalOpen(true);
  };

  const renderSkeletons = () => (
    [...Array(3)].map((_, i) => (
      <motion.div 
        key={i} 
        className="p-4 border rounded-2xl shadow-lg bg-white"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: i * 0.1 }}
      >
        <div className="flex items-center gap-4">
          <Skeleton className="w-16 h-16 rounded-md" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-5 w-1/4" />
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
        </div>
      </motion.div>
    ))
  );

  const FilterContent = () => (
    <div>
      <Label htmlFor="search" className="text-sm font-medium text-slate-600 mb-1 block">Buscar Material</Label>
      <div className="relative">
        <Input
          id="search"
          placeholder="Buscar por código ou descrição..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="pl-8 h-9 border-slate-200 focus:border-[#2563EB]"
        />
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen" style={{ background: '#F5F7FA' }}>
      {/* Header Impactante com PageHeader */}
      <PageHeader
        icon={<Warehouse className="w-8 h-8 text-white" />}
        title="Estoque por Revenda"
        subtitle="Análise mensal de saldo de materiais por revenda"
      >
        <div className="flex flex-col md:flex-row items-end gap-4">
          {userRevendas.length > 1 && (
            <div className="min-w-64">
              <Label className="text-xs font-medium text-slate-500 mb-1 block">Revenda</Label>
              <Select value={selectedRevendaId} onValueChange={setSelectedRevendaId}>
                  <SelectTrigger className="bg-white/20 border-white/30 text-white h-10 focus:border-white">
                      <SelectValue placeholder="Selecione uma revenda" />
                  </SelectTrigger>
                  <SelectContent>
                      {userRevendas.map(r => (
                          <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                      ))}
                  </SelectContent>
              </Select>
            </div>
          )}
          <div>
            <Label className="text-xs font-medium text-slate-500 mb-1 block">Período</Label>
            <MonthNavigator currentMonth={selectedMonth} onMonthChange={setSelectedMonth} />
          </div>
        </div>
      </PageHeader>

      <div className="max-w-7xl mx-auto p-6">
        {/* Filtros Mobile */}
        <MobileFilters
          activeFiltersCount={searchTerm ? 1 : 0}
          activeFilters={searchTerm ? [{ label: 'Busca', value: searchTerm }] : []}
          onClearAll={() => setSearchTerm('')}
          onApply={() => {}}
          title="Filtros de Estoque"
        >
          <FilterContent />
        </MobileFilters>

        {/* Filtros Desktop - Compacto */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6"
        >
          <Card className="bg-white shadow-sm rounded-2xl border-slate-200 hidden md:block">
            <CardContent className="p-4">
              <div className="flex items-end justify-between gap-4">
                <div className="flex-grow max-w-sm">
                    <Label htmlFor="search-desktop" className="text-sm font-medium text-slate-700 mb-1 block">Buscar por material</Label>
                    <div className="relative">
                        <Input
                            id="search-desktop"
                            placeholder="Código ou descrição..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="pl-8 h-10 border-slate-200 focus:border-[#2563EB]"
                        />
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    </div>
                </div>
                <Button 
                    variant="outline" 
                    onClick={() => setSearchTerm('')}
                    className="border-slate-200 hover:bg-slate-50 text-slate-700"
                >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Limpar
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Card Principal Modernizado */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <Card className="shadow-2xl bg-white rounded-2xl overflow-hidden">
            <CardHeader className="bg-slate-50 border-b">
              <div className="flex justify-between items-center flex-wrap gap-4">
                <CardTitle className="flex items-center text-lg md:text-xl text-slate-800">
                  <div className="p-2 rounded-lg mr-3" style={{ background: '#EFF6FF' }}>
                    <Package className="w-6 h-6" style={{ color: '#2563EB' }} />
                  </div>
                  Materiais em Estoque ({filteredReport.length})
                </CardTitle>
                {/* Estatísticas Rápidas Modernizadas */}
                <div className="flex gap-4">
                  {filteredReport.length > 0 && (
                    <>
                      <div className="text-center bg-white/60 backdrop-blur-sm rounded-xl px-4 py-2 border border-purple-100">
                        <div className="flex items-center gap-1 text-green-600">
                          <TrendingUp className="w-4 h-4" />
                          <span className="font-bold text-lg">
                            {filteredReport.reduce((acc, item) => acc + item.entries, 0)}
                          </span>
                        </div>
                        <div className="text-xs text-gray-600 font-medium">Entradas</div>
                      </div>
                      <div className="text-center bg-white/60 backdrop-blur-sm rounded-xl px-4 py-2 border border-purple-100">
                        <div className="flex items-center gap-1 text-red-600">
                          <TrendingDown className="w-4 h-4" />
                          <span className="font-bold text-lg">
                            {filteredReport.reduce((acc, item) => acc + item.exits, 0)}
                          </span>
                        </div>
                        <div className="text-xs text-gray-600 font-medium">Saídas</div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isMobile ? (
                <div className="p-4 space-y-4" style={{ background: '#F9FAFB' }}>
                  <AnimatePresence mode="wait">
                    {loading ? (
                      renderSkeletons()
                    ) : filteredReport.length > 0 ? (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="space-y-4"
                      >
                        {filteredReport.map((item, index) => (
                          <motion.div
                            key={item.material_id}
                            initial={{ opacity: 0, y: 20, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ delay: index * 0.05, duration: 0.3 }}
                            whileHover={{ scale: 1.02, y: -2 }}
                            className="transform transition-all duration-300"
                          >
                            <EstoqueItemCard
                              item={item}
                              onViewDetails={handleViewDetails}
                            />
                          </motion.div>
                        ))}
                      </motion.div>
                    ) : (
                      <motion.div 
                        className="text-center py-16"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                      >
                        <div className="rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6" style={{ background: '#EFF6FF' }}>
                            <Package className="w-12 h-12" style={{ color: '#93C5FD' }} />
                        </div>
                        <p className="text-xl mb-2 text-slate-700 font-semibold">
                          {selectedRevendaId ? 'Nenhuma movimentação encontrada' : 'Selecione uma revenda'}
                        </p>
                        <p className="text-sm text-slate-500">
                          {selectedRevendaId ? 'Tente ajustar os filtros ou selecionar outro período.' : 'Escolha uma revenda nos filtros para visualizar o estoque.'}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-md">
                    <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4" style={{ color: '#2563EB' }} />
                        <h3 className="text-sm font-semibold text-slate-800">
                          Materiais em Estoque
                          <span className="font-normal ml-2" style={{ color: '#2563EB' }}>({filteredReport.length})</span>
                        </h3>
                      </div>
                      {filteredReport.length > 0 && (
                        <div className="hidden sm:flex gap-4 text-xs">
                          <div className="flex items-center gap-1">
                            <TrendingUp className="w-3 h-3 text-green-600" />
                            <span className="font-semibold text-green-700">{filteredReport.reduce((acc, item) => acc + item.entries, 0)}</span>
                            <span className="text-slate-600">Entradas</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <TrendingDown className="w-3 h-3 text-red-600" />
                            <span className="font-semibold text-red-700">{filteredReport.reduce((acc, item) => acc + item.exits, 0)}</span>
                            <span className="text-slate-600">Saídas</span>
                          </div>
                        </div>
                      )}
                    </div>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50">
                          <th className="text-left px-4 py-2 font-semibold text-slate-600 text-xs">Imagem</th>
                          <th className="text-left px-4 py-2 font-semibold text-slate-600 text-xs">Código</th>
                          <th className="text-left px-4 py-2 font-semibold text-slate-600 text-xs">Descrição</th>
                          <th className="text-left px-4 py-2 font-semibold text-slate-600 text-xs">Tipo</th>
                          <th className="text-right px-4 py-2 font-semibold text-slate-600 text-xs">Saldo Ant.</th>
                          <th className="text-right px-4 py-2 font-semibold text-slate-600 text-xs">Entradas</th>
                          <th className="text-right px-4 py-2 font-semibold text-slate-600 text-xs">Saídas</th>
                          <th className="text-right px-4 py-2 font-semibold text-slate-600 text-xs">Saldo Final</th>
                          <th className="text-center px-4 py-2 font-semibold text-slate-600 text-xs">Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loading ? (
                          <tr>
                            <td colSpan={9} className="text-center py-10">
                              <div className="flex items-center justify-center gap-2">
                                <div className="animate-spin rounded-full h-6 w-6 border-b-2" style={{ borderColor: '#2563EB' }}></div>
                                  <span className="font-medium" style={{ color: '#2563EB' }}>Carregando...</span>
                              </div>
                            </td>
                          </tr>
                        ) : filteredReport.length > 0 ? (
                          <>
                            {filteredReport.map((item, index) => (
                              <tr key={item.material_id} className="border-b border-slate-100 hover:bg-slate-50 transition-all duration-200">
                                <td className="px-4 py-2">
                                  <img 
                                    src={item.material?.imagem_material || 'https://via.placeholder.com/40'} 
                                    alt={item.material?.descricao_material || 'Material'} 
                                    className="w-10 h-10 object-cover rounded-lg border border-slate-200"
                                  />
                                </td>
                                <td className="px-4 py-2 font-mono text-xs font-medium text-slate-700">
                                  {item.material?.codigo_material}
                                </td>
                                <td className="px-4 py-2 text-slate-800">
                                  <div className="text-xs font-medium">{item.material?.descricao_material}</div>
                                </td>
                                <td className="px-4 py-2">
                                  <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
                                    item.material?.tipo_material === 'Material Leve' ? 'bg-green-100 text-green-700' :
                                    item.material?.tipo_material === 'Semi Durável' ? 'bg-yellow-100 text-yellow-700' :
                                    item.material?.tipo_material === 'Material Pesado' ? 'bg-red-100 text-red-700' :
                                    'bg-gray-100 text-gray-700'
                                  }`}>
                                    {item.material?.tipo_material || 'N/A'}
                                  </span>
                                </td>
                                <td className="px-4 py-2 text-right font-medium text-slate-700 text-xs">
                                  {item.initialStock}
                                </td>
                                <td className="px-4 py-2 text-right text-green-600 font-bold text-xs">
                                  +{item.entries}
                                </td>
                                <td className="px-4 py-2 text-right text-red-600 font-bold text-xs">
                                  -{item.exits}
                                </td>
                                <td className="px-4 py-2 text-right font-bold text-sm" style={{ color: '#2563EB' }}>
                                  {item.finalBalance}
                                </td>
                                <td className="px-4 py-2 text-center">
                                  {item.exits > 0 && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleViewDetails(item.material_id, item.material.descricao_material)}
                                      title="Ver detalhes de saídas"
                                      style={{ color: '#2563EB' }} className="h-7 w-7 p-0 hover:bg-blue-50"
                                    >
                                      <Eye className="w-3 h-3" />
                                    </Button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </>
                        ) : (
                          <tr>
                            <td colSpan={9} className="px-4 py-12 text-center text-slate-500">
                              <Package className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                              <p className="font-medium mb-1">Nenhuma movimentação encontrada</p>
                              <p className="text-xs">{searchTerm ? 'Ajuste os filtros' : 'Registre uma nova movimentação'}</p>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
      
      <SaidasDetalhesModal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        movements={selectedMaterialMovements}
        materialName={selectedMaterialName}
        clientMap={clientMap}
      />
    </div>
  );
}