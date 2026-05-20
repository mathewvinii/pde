import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EstoqueMovimentacao } from '@/entities/EstoqueMovimentacao';
import { MaterialMerch } from '@/entities/MaterialMerch';
import { Client } from '@/entities/Client';
import { EstoqueRevenda } from '@/entities/EstoqueRevenda';
import { User } from '@/entities/User';
import { Revenda } from '@/entities/Revenda';
import { Store, Search, Eye, MapPin, User as UserIcon, Calendar, History, AlertTriangle, Activity, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useToast } from "@/components/ui/use-toast";
import PageHeader from '@/components/shared/PageHeader';
import { useDebounce } from '@/components/hooks/useDebounce';
import { useScrollSentinel } from '@/components/hooks/useInfiniteScroll';
import PDVDetailModal from '@/components/pdv/PDVDetailModal';
import HistoricoTab from '@/components/pdv/HistoricoTab';

const HISTORICO_PAGE_SIZE = 60;

const TIPO_COLOR = {
  'Entrada':       'bg-green-100 text-green-800 border border-green-200',
  'Saída':         'bg-red-100 text-red-800 border border-red-200',
  'Ajuste':        'bg-yellow-100 text-yellow-800 border border-yellow-200',
  'Saldo Inicial': 'bg-blue-100 text-blue-800 border border-blue-200',
};
const getTipoColor = (tipo) => TIPO_COLOR[tipo] || 'bg-gray-100 text-gray-700 border border-gray-200';

export default function GestaoDosPDVs() {
  const [pdvsComMovimentacao, setPdvsComMovimentacao] = useState([]);
  const [filteredPDVs, setFilteredPDVs] = useState([]);
  const [materiais, setMateriais] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedPDV, setSelectedPDV] = useState(null);

  // Permission and revenda handling
  const [currentUser, setCurrentUser] = useState(null);
  const [userRevendas, setUserRevendas] = useState([]);
  const [selectedRevendaId, setSelectedRevendaId] = useState(null);
  const [hasPermission, setHasPermission] = useState(false);

  // Histórico: paginação server-side + infinite scroll
  const [historicoMovimentacoes, setHistoricoMovimentacoes] = useState([]);
  const [historicoCursor, setHistoricoCursor] = useState(0);
  const [historicoHasMore, setHistoricoHasMore] = useState(true);
  const [loadingHistorico, setLoadingHistorico] = useState(false);
  const [loadingHistoricoMore, setLoadingHistoricoMore] = useState(false);
  const [revendas, setRevendas] = useState([]);
  const [materiaisMap, setMateriaisMap] = useState(new Map());
  const [clientsMap, setClientsMap] = useState(new Map());

  const [historicoFilters, setHistoricoFilters] = useState({
    nome: '', erp: '', revenda: 'all', canal: 'all',
    vendedor: '', startDate: '', endDate: '', tipoMovimentacao: 'all'
  });

  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const debouncedNome = useDebounce(historicoFilters.nome, 300);
  const debouncedErp = useDebounce(historicoFilters.erp, 300);
  const debouncedVendedor = useDebounce(historicoFilters.vendedor, 300);

  const historicoTableRef = useRef(null);
  const loadMoreHistoricoRef = useRef(null);
  const { toast } = useToast();

  // ─── Inicialização ──────────────────────────────────────────────────────────
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoading(true);
        const userData = await User.me();
        setCurrentUser(userData);
        setHasPermission(true);

        const isAdmin = userData.tipo_usuario === "Administrador";
        const todasRevendas = await Revenda.list();
        setRevendas(todasRevendas);

        if (isAdmin) {
          setUserRevendas(todasRevendas);
          setSelectedRevendaId(null);
        } else {
          const ids = userData.revendaIds?.length
            ? userData.revendaIds
            : userData.revendaId
              ? [userData.revendaId]
              : [];
          const userRevs = todasRevendas.filter(r => ids.includes(r.id));
          setUserRevendas(userRevs);
          setSelectedRevendaId(userRevs[0]?.id || null);
        }
      } catch (error) {
        console.error("Erro ao carregar dados iniciais:", error);
        setHasPermission(false);
      } finally {
        setLoading(false);
      }
    };
    loadInitialData();
  }, []);

  // ─── Mapas de referência (materiais + clientes) — carregados 1x por revenda ─
  useEffect(() => {
    if (!currentUser || !hasPermission || selectedRevendaId === undefined) return;
    const isAdmin = currentUser.tipo_usuario === "Administrador";
    const loadRefData = async () => {
      const [materiaisData, clientsData] = await Promise.all([
        MaterialMerch.list(),
        isAdmin && selectedRevendaId === null
          ? Client.list()
          : selectedRevendaId
            ? Client.filter({ revendaId: selectedRevendaId })
            : Promise.resolve([])
      ]);
      setMateriaisMap(new Map(materiaisData.map(m => [m.id, m])));
      setClientsMap(new Map(clientsData.map(c => [c.id, c])));
      setMateriais(materiaisData);
    };
    loadRefData();
  }, [currentUser, hasPermission, selectedRevendaId]);

  // ─── Visão Geral — só busca movimentações dos clientes já conhecidos ─────────
  const loadData = useCallback(async () => {
    if (clientsMap.size === 0) return;
    try {
      setLoading(true);
      const isAdmin = currentUser?.tipo_usuario === "Administrador";
      const allClientsData = Array.from(clientsMap.values());

      // Busca estoques por revenda (já é filtrado)
      let allEstoquesData = [];
      if (selectedRevendaId) {
        allEstoquesData = await EstoqueRevenda.filter({ revenda_id: selectedRevendaId });
      } else if (isAdmin && selectedRevendaId === null) {
        allEstoquesData = await EstoqueRevenda.list();
      }

      // Para a Visão Geral, buscamos movimentações filtradas por cada cliente via
      // um único .list() paginado com limite razoável para montar os cards de resumo.
      // Não precisamos de TODAS as movimentações — apenas as mais recentes para
      // calcular totais e última data.
      const clientIds = new Set(allClientsData.map(c => c.id));
      const recentMovs = await EstoqueMovimentacao.list('-data_movimentacao', 2000);
      const relevantMovs = recentMovs.filter(m => m.ponto_venda_id && clientIds.has(m.ponto_venda_id));

      // Monta mapa de PDV
      const pdvsMap = new Map();
      allClientsData.forEach(cliente => {
        pdvsMap.set(cliente.id, {
          cliente, movimentacoes: [], totalEntradas: 0, totalSaidas: 0, ultimaMovimentacao: null
        });
      });

      relevantMovs.forEach(mov => {
        if (!mov.ponto_venda_id || !pdvsMap.has(mov.ponto_venda_id)) return;
        const d = pdvsMap.get(mov.ponto_venda_id);
        d.movimentacoes.push(mov);
        if (mov.tipo_movimentacao === 'Entrada') d.totalEntradas += mov.quantidade || 0;
        else if (mov.tipo_movimentacao === 'Saída') d.totalSaidas += mov.quantidade || 0;
        if (!d.ultimaMovimentacao || new Date(mov.data_movimentacao) > new Date(d.ultimaMovimentacao.data_movimentacao))
          d.ultimaMovimentacao = mov;
      });

      const pdvsList = Array.from(pdvsMap.values()).map(pdv => ({
        ...pdv,
        totalMovimentacoes: pdv.movimentacoes.length,
        tiposMovimentacao: new Set(pdv.movimentacoes.map(m => m.tipo_movimentacao)),
        materiaisUtilizados: new Set(pdv.movimentacoes.map(m => m.material_id)),
      })).sort((a, b) => {
        if (!a.ultimaMovimentacao && !b.ultimaMovimentacao) return 0;
        if (!a.ultimaMovimentacao) return 1;
        if (!b.ultimaMovimentacao) return -1;
        return new Date(b.ultimaMovimentacao.data_movimentacao) - new Date(a.ultimaMovimentacao.data_movimentacao);
      });

      setPdvsComMovimentacao(pdvsList);
      setFilteredPDVs(pdvsList);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
    }
  }, [currentUser, selectedRevendaId, clientsMap]);

  // Dispara loadData quando o clientsMap é populado
  useEffect(() => {
    if (clientsMap.size > 0 && currentUser && hasPermission) {
      loadData();
    }
  }, [clientsMap]);

  // ─── Histórico: paginação server-side ──────────────────────────────────────
  const loadHistoricoPage = useCallback(async (cursor = 0, append = false) => {
    if (cursor === 0) setLoadingHistorico(true);
    else setLoadingHistoricoMore(true);
    try {
      const isAdmin = currentUser?.tipo_usuario === "Administrador";
      let movimentacoesData = [];

      if (isAdmin && selectedRevendaId === null) {
        movimentacoesData = await EstoqueMovimentacao.list('-data_movimentacao', HISTORICO_PAGE_SIZE, cursor);
      } else if (selectedRevendaId && clientsMap.size > 0) {
        movimentacoesData = await EstoqueMovimentacao.list('-data_movimentacao', HISTORICO_PAGE_SIZE, cursor);
        movimentacoesData = movimentacoesData.filter(m => clientsMap.has(m.ponto_venda_id));
      }

      const enriched = movimentacoesData
        .map(mov => ({ ...mov, clienteInfo: clientsMap.get(mov.ponto_venda_id), materialInfo: materiaisMap.get(mov.material_id) }))
        .filter(h => h.clienteInfo && h.materialInfo);

      setHistoricoMovimentacoes(prev => append ? [...prev, ...enriched] : enriched);
      setHistoricoHasMore(movimentacoesData.length === HISTORICO_PAGE_SIZE);
      setHistoricoCursor(cursor + movimentacoesData.length);
    } catch (error) {
      console.error("Erro ao carregar histórico:", error);
    } finally {
      setLoadingHistorico(false);
      setLoadingHistoricoMore(false);
    }
  }, [currentUser, selectedRevendaId, clientsMap, materiaisMap]);

  const loadHistoricoMovimentacoes = useCallback(async () => {
    setHistoricoMovimentacoes([]);
    setHistoricoCursor(0);
    setHistoricoHasMore(true);
    await loadHistoricoPage(0, false);
  }, [loadHistoricoPage]);

  const loadMoreHistorico = useCallback(async () => {
    if (!historicoHasMore || loadingHistoricoMore) return;
    await loadHistoricoPage(historicoCursor, true);
  }, [loadHistoricoPage, historicoCursor, historicoHasMore, loadingHistoricoMore]);

  loadMoreHistoricoRef.current = loadMoreHistorico;

  const sentinelRef = useScrollSentinel(
    useCallback(() => loadMoreHistoricoRef.current?.(), []),
    historicoHasMore
  );

  // Re-carrega histórico quando mapas ficam prontos
  useEffect(() => {
    if (clientsMap.size > 0 && materiaisMap.size > 0 && currentUser && hasPermission) {
      loadHistoricoMovimentacoes();
    }
  }, [clientsMap, materiaisMap]);

  // Filtro de busca da Visão Geral (debounced)
  useEffect(() => {
    const lower = debouncedSearchTerm.toLowerCase();
    setFilteredPDVs(pdvsComMovimentacao.filter(pdv =>
      pdv.cliente.fantasyName.toLowerCase().includes(lower) ||
      pdv.cliente.codeERP.toLowerCase().includes(lower) ||
      pdv.cliente.channel.toLowerCase().includes(lower)
    ));
  }, [pdvsComMovimentacao, debouncedSearchTerm]);

  // Filtragem do histórico (memoizada)
  const filteredHistorico = useMemo(() => {
    let f = historicoMovimentacoes;
    if (debouncedNome) f = f.filter(h => h.clienteInfo?.fantasyName?.toLowerCase().includes(debouncedNome.toLowerCase()));
    if (debouncedErp) f = f.filter(h => h.clienteInfo?.codeERP?.toLowerCase().includes(debouncedErp.toLowerCase()));
    if (historicoFilters.revenda !== 'all') f = f.filter(h => h.clienteInfo?.revendaId === historicoFilters.revenda);
    if (historicoFilters.canal !== 'all') f = f.filter(h => h.clienteInfo?.channel === historicoFilters.canal);
    if (debouncedVendedor) f = f.filter(h => h.clienteInfo?.salespersonName?.toLowerCase().includes(debouncedVendedor.toLowerCase()));
    if (historicoFilters.startDate) f = f.filter(h => new Date(h.data_movimentacao) >= new Date(historicoFilters.startDate));
    if (historicoFilters.endDate) {
      const end = new Date(historicoFilters.endDate);
      end.setHours(23, 59, 59, 999);
      f = f.filter(h => new Date(h.data_movimentacao) <= end);
    }
    if (historicoFilters.tipoMovimentacao !== 'all') f = f.filter(h => h.tipo_movimentacao === historicoFilters.tipoMovimentacao);
    return f;
  }, [historicoMovimentacoes, debouncedNome, debouncedErp, debouncedVendedor,
      historicoFilters.revenda, historicoFilters.canal, historicoFilters.startDate,
      historicoFilters.endDate, historicoFilters.tipoMovimentacao]);

  const resetHistoricoFilters = () => {
    setHistoricoFilters({ nome: '', erp: '', revenda: 'all', canal: 'all', vendedor: '', startDate: '', endDate: '', tipoMovimentacao: 'all' });
    loadHistoricoMovimentacoes();
  };

  // ─── Download PNG ────────────────────────────────────────────────────────────
  const downloadHistoricoAsPNG = async () => {
    if (!historicoTableRef.current) return;
    try {
      let html2canvas = window.html2canvas;
      if (!html2canvas) {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js';
          s.onload = () => { html2canvas = window.html2canvas; resolve(); };
          s.onerror = reject;
          document.head.appendChild(s);
        });
      }
      const originalTable = historicoTableRef.current.querySelector('table');
      if (!originalTable) return;
      const tempContainer = document.createElement('div');
      Object.assign(tempContainer.style, { position: 'absolute', top: '-9999px', left: '0', width: '1400px', backgroundColor: '#fff', padding: '30px', boxSizing: 'border-box' });
      const title = document.createElement('h2');
      title.textContent = 'Histórico de Movimentações - PDVs';
      Object.assign(title.style, { textAlign: 'center', marginBottom: '25px', color: '#374151', fontSize: '28px', fontWeight: 'bold', fontFamily: 'Arial' });
      const clonedTable = originalTable.cloneNode(true);
      Object.assign(clonedTable.style, { width: '100%', borderCollapse: 'collapse', fontSize: '12px', fontFamily: 'Arial', tableLayout: 'fixed' });
      clonedTable.querySelectorAll('th').forEach(th => Object.assign(th.style, { backgroundColor: '#F3F4F6', padding: '12px 8px', border: '1px solid #D1D5DB', fontWeight: 'bold' }));
      clonedTable.querySelectorAll('td').forEach(td => {
        Object.assign(td.style, { padding: '10px 6px', border: '1px solid #E5E7EB', fontSize: '11px', whiteSpace: 'normal' });
        td.querySelectorAll('div').forEach(d => { d.classList.remove('truncate'); d.style.whiteSpace = 'normal'; });
      });
      tempContainer.appendChild(title);
      tempContainer.appendChild(clonedTable);
      document.body.appendChild(tempContainer);
      await new Promise(r => setTimeout(r, 200));
      const canvas = await html2canvas(tempContainer, { useCORS: true, scale: 1.5, backgroundColor: '#fff', logging: false });
      document.body.removeChild(tempContainer);
      const fileName = `Historico_PDV_${new Date().toISOString().split('T')[0]}.png`;
      canvas.toBlob(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = fileName;
        document.body.appendChild(a); a.click();
        document.body.removeChild(a); URL.revokeObjectURL(url);
        toast({ title: "Download Concluído", description: fileName });
      }, 'image/png');
    } catch (error) {
      toast({ title: "Erro no Download", description: error.message, variant: "destructive" });
    }
  };

  // ─── Estados de carregamento / permissão ────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-purple-500 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">Carregando gestão dos PDVs...</p>
        </div>
      </div>
    );
  }

  if (!hasPermission) {
    return (
      <div className="flex items-center justify-center min-h-64 text-center p-8">
        <div>
          <AlertTriangle className="mx-auto h-12 w-12 text-red-400 mb-4" />
          <h3 className="text-lg font-bold text-slate-700 mb-2">Acesso Negado</h3>
          <p className="text-slate-500">Entre em contato com o administrador do sistema.</p>
        </div>
      </div>
    );
  }

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-100 w-full">
      <div className="bg-gradient-to-br from-purple-200 via-purple-100 to-purple-50 p-6 sm:p-8 rounded-b-3xl shadow-sm">
        <div className="max-w-7xl mx-auto flex items-start justify-between gap-6 flex-wrap">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-purple-200/60 rounded-2xl">
                <Store className="w-6 h-6 text-purple-700" />
              </div>
              <h1 className="text-3xl font-bold text-slate-800">Gestão dos PDVs</h1>
            </div>
            <p className="text-slate-600 text-sm font-medium">Acompanhe as movimentações de materiais nos pontos de venda</p>
          </div>
          {currentUser && (currentUser.tipo_usuario === "Administrador" || userRevendas.length > 1) && (
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-purple-100 min-w-64">
              <Label className="text-xs font-semibold text-slate-700 mb-2 block uppercase tracking-wide">Revenda Ativa:</Label>
              <Select
                value={selectedRevendaId === null ? 'all' : selectedRevendaId}
                onValueChange={v => setSelectedRevendaId(v === 'all' ? null : v)}
              >
                <SelectTrigger className="bg-purple-50 border-purple-200 text-slate-700 h-9 text-sm focus:border-purple-400 focus:ring-purple-200">
                  <SelectValue placeholder="Selecionar revenda" />
                </SelectTrigger>
                <SelectContent>
                  {currentUser.tipo_usuario === "Administrador" && <SelectItem value="all">Todas as Revendas</SelectItem>}
                  {userRevendas.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 py-6">
        <Tabs defaultValue="visao-geral" className="w-full">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-5">
            <TabsList className="bg-white shadow-sm border border-slate-200 p-1 rounded-lg">
              <TabsTrigger value="visao-geral" className="flex items-center gap-2 text-sm data-[state=active]:bg-purple-600 data-[state=active]:text-white">
                <Activity className="w-4 h-4" /> Visão Geral
              </TabsTrigger>
              <TabsTrigger
                value="historico"
                className="flex items-center gap-2 text-sm data-[state=active]:bg-purple-600 data-[state=active]:text-white"
                onClick={() => historicoMovimentacoes.length === 0 && loadHistoricoMovimentacoes()}
              >
                <History className="w-4 h-4" /> Histórico
              </TabsTrigger>
            </TabsList>

            <div className="flex gap-2 sm:gap-3 w-full sm:w-auto">
              <div className="flex-1 sm:flex-none bg-white rounded-lg p-2.5 shadow-sm border border-slate-200">
                <div className="text-xl sm:text-2xl font-bold text-purple-600">{filteredPDVs.length}</div>
                <div className="text-xs text-slate-500 uppercase tracking-wide font-medium">PDVs Ativos</div>
              </div>
              <div className="flex-1 sm:flex-none bg-white rounded-lg p-2.5 shadow-sm border border-slate-200">
                <div className="text-xl sm:text-2xl font-bold text-indigo-600">
                  {filteredPDVs.reduce((acc, p) => acc + p.totalMovimentacoes, 0)}
                </div>
                <div className="text-xs text-slate-500 uppercase tracking-wide font-medium">Movimentações</div>
              </div>
            </div>
          </div>

          {/* ── Visão Geral ── */}
          <TabsContent value="visao-geral">
            <div className="mb-5">
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Buscar por nome, ERP ou canal..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="pl-9 h-10 text-sm border-slate-200 focus:border-purple-400"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredPDVs.map((pdv) => (
                <div
                  key={pdv.cliente.id}
                  className="group flex flex-col h-full bg-white rounded-2xl shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer border border-slate-100 overflow-hidden"
                  onClick={() => { setSelectedPDV(pdv); setIsDetailModalOpen(true); }}
                >
                  {/* Card top accent */}
                  <div className="h-1 bg-gradient-to-r from-purple-500 to-indigo-500 w-full" />

                  <div className="p-4">
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-bold text-slate-800 truncate group-hover:text-purple-600 transition-colors leading-tight">
                          {pdv.cliente.fantasyName}
                        </h3>
                        <p className="text-[10px] font-mono text-slate-400 bg-slate-50 px-2 py-0.5 rounded-lg mt-1.5 w-fit border border-slate-100">
                          {pdv.cliente.codeERP}
                        </p>
                      </div>
                      <div className="p-2 bg-purple-50 rounded-xl flex-shrink-0 group-hover:bg-purple-100 transition-colors">
                        <Eye className="w-3.5 h-3.5 text-purple-600" />
                      </div>
                    </div>

                    <div className="space-y-1.5 mb-3">
                      <div className="flex items-center text-slate-600 gap-1.5 text-xs">
                        <MapPin className="w-3 h-3 text-purple-400 flex-shrink-0" />
                        <span className="truncate font-medium">{pdv.cliente.channel}</span>
                        <span className="ml-auto text-[10px] font-bold text-purple-700 bg-purple-50 border border-purple-100 px-1.5 py-0.5 rounded-lg">
                          {pdv.cliente.state}
                        </span>
                      </div>
                      {pdv.cliente.salespersonName && (
                        <div className="flex items-center text-slate-500 gap-1.5 text-xs">
                          <UserIcon className="w-3 h-3 text-indigo-400 flex-shrink-0" />
                          <span className="truncate">{pdv.cliente.salespersonName}</span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="text-center p-2.5 bg-purple-50 rounded-xl border border-purple-100">
                        <div className="font-extrabold text-purple-600 text-base leading-tight">{pdv.totalMovimentacoes}</div>
                        <div className="text-[10px] text-slate-500 font-medium mt-0.5">Movimentações</div>
                      </div>
                      <div className="text-center p-2.5 bg-indigo-50 rounded-xl border border-indigo-100">
                        <div className="font-extrabold text-indigo-600 text-base leading-tight">{pdv.materiaisUtilizados.size}</div>
                        <div className="text-[10px] text-slate-500 font-medium mt-0.5">Materiais</div>
                      </div>
                    </div>
                  </div>

                  {(pdv.tiposMovimentacao.size > 0 || pdv.ultimaMovimentacao) && (
                    <div className="px-4 pb-3 pt-0 mt-auto">
                      <div className="bg-slate-50 rounded-xl border border-slate-100 p-2.5 flex flex-col gap-1.5">
                        <div className="flex gap-1 flex-wrap">
                          {Array.from(pdv.tiposMovimentacao).map(tipo => (
                            <Badge key={tipo} className={`${getTipoColor(tipo)} text-[10px] px-1.5 py-0.5 font-medium`}>{tipo}</Badge>
                          ))}
                        </div>
                        {pdv.ultimaMovimentacao && (
                          <div className="flex items-center text-xs justify-between">
                            <div className="flex items-center gap-1 text-slate-400">
                              <Calendar className="w-3 h-3" />
                              <span>Última mov.:</span>
                            </div>
                            <span className="text-purple-600 font-semibold text-[11px]">
                              {format(new Date(pdv.ultimaMovimentacao.data_movimentacao), 'dd/MM/yy', { locale: ptBR })}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {filteredPDVs.length === 0 && (
              <Card className="mt-12">
                <CardContent className="py-16 text-center">
                  <div className="p-4 bg-purple-50 rounded-full w-fit mx-auto mb-4">
                    <Store className="w-16 h-16 text-purple-300" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-600 mb-2">
                    {searchTerm ? 'Nenhum PDV encontrado' : 'Nenhum PDV com movimentações'}
                  </h3>
                  <p className="text-slate-500 max-w-md mx-auto">
                    {searchTerm ? 'Tente ajustar o termo de busca.' : 'As movimentações aparecerão aqui quando registradas.'}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* ── Histórico ── */}
          <TabsContent value="historico">
            <HistoricoTab
              filteredHistorico={filteredHistorico}
              loadingHistorico={loadingHistorico}
              loadingHistoricoMore={loadingHistoricoMore}
              historicoMovimentacoes={historicoMovimentacoes}
              filters={historicoFilters}
              setFilters={setHistoricoFilters}
              onReset={resetHistoricoFilters}
              revendas={revendas}
              sentinelRef={sentinelRef}
              historicoTableRef={historicoTableRef}
              onDownload={downloadHistoricoAsPNG}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Modal de detalhes */}
      <PDVDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        pdv={selectedPDV}
        materiais={materiais}
      />
    </div>
  );
}