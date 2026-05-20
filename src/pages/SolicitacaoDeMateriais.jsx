import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { SolicitacaoMaterial } from '@/entities/SolicitacaoMaterial';
import { SolicitacaoItem } from '@/entities/SolicitacaoItem';
import { MaterialMerch } from '@/entities/MaterialMerch';
import { EstoqueMovimentacao } from '@/entities/EstoqueMovimentacao';
import { Client } from '@/entities/Client';
import { User } from '@/entities/User';
import { Revenda } from '@/entities/Revenda';
import { AlertCircle, Plus, Eye, Check, X, RotateCcw, Package, ShoppingCart, UserCheck, Truck, Store, Edit, Trash2, FileText, CheckCircle, Clock, User as UserIcon } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { SearchableComboBox } from '@/components/ui/SearchableComboBox';

export default function SolicitacaoDeMateriais() {
  const [solicitacoes, setSolicitacoes] = useState([]);
  const [materiais, setMateriais] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [movimentacoes, setMovimentacoes] = useState([]); // Adicionar estado para movimentações

  // New states for revenda management
  const [userRevendas, setUserRevendas] = useState([]);
  const [selectedRevendaId, setSelectedRevendaId] = useState('');

  // Modais
  const [isNovaModalOpen, setIsNovaModalOpen] = useState(false);
  const [isAprovacaoModalOpen, setIsAprovacaoModalOpen] = useState(false);
  const [isExecucaoModalOpen, setIsExecucaoModalOpen] = useState(false);
  const [selectedSolicitacao, setSelectedSolicitacao] = useState(null); // Used for approval, execution, and view modals
  const [selectedItems, setSelectedItems] = useState([]); // This state seems unused, keep for now or remove if confirmed
  const [selectedPontoVenda, setSelectedPontoVenda] = useState(null);

  // New states for editing/viewing
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingSolicitacao, setEditingSolicitacao] = useState(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false); // For generic view details of any solicitation

  // Nova solicitação
  const [novaSolicitacao, setNovaSolicitacao] = useState({
    ponto_venda_id: '',
    data_solicitacao: new Date().toISOString().slice(0, 10),
    observacoes: '',
    items: []
  });

  // Aprovação
  const [aprovacaoData, setAprovacaoData] = useState({
    status: '',
    observacoes: ''
  });

  // Execução
  const [execucaoData, setExecucaoData] = useState({
    items: []
  });

  // CORRIGIDO: Definir roles ANTES do useCallback
  const isVendedor = currentUser?.tipo_usuario === 'Vendedor' || currentUser?.cargo?.includes('Vendedor');
  const isGerente = currentUser?.tipo_usuario === 'Gerente' || currentUser?.cargo?.includes('Gerente');
  const isTrade = currentUser?.tipo_usuario === 'Trade' || currentUser?.cargo?.includes('Trade');
  const isPromotor = currentUser?.tipo_usuario === 'Promotor' || currentUser?.cargo?.includes('Promotor');
  const isAdmin = currentUser?.tipo_usuario === 'Administrador';

  // CORRIGIDO: Sistema simplificado de permissões
  const hasPermission = useCallback((action) => {
    if (!currentUser) return false;
    if (isAdmin) return true; // Admin tem tudo
    
    // Permissões por perfil
    if (action === 'criar') {
      return isVendedor || isGerente || isTrade; // Vendedor, Gerente e Trade podem criar
    }
    if (action === 'aprovar') {
      return isGerente || isTrade; // Gerente e Trade podem aprovar
    }
    if (action === 'executar') {
      return isPromotor || isTrade; // Promotor e Trade podem executar
    }
    if (action === 'visualizar') {
      return true; // Todos podem visualizar
    }
    if (action === 'editar' || action === 'excluir') {
      return isGerente || isTrade; // Apenas gerentes, trade e admin podem editar/excluir
    }
    
    return false;
  }, [currentUser, isAdmin, isVendedor, isGerente, isTrade, isPromotor]);

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoading(true);
        const userData = await User.me();
        setCurrentUser(userData);
        
        const canView = userData?.tipo_usuario === "Administrador" || 
                       userData?.permissoes?.SolicitacaoDeMateriais?.visualizar !== false;
        
        if (!canView) {
          console.error("Usuário sem permissão para acessar Solicitação de Materiais");
          setLoading(false);
          return;
        }

        const revendasData = [];
        
        // CORRIGIDO: Administrador vê todas as revendas
        if (userData.tipo_usuario === "Administrador") {
          try {
            const todasRevendas = await Revenda.list();
            revendasData.push(...todasRevendas.filter(r => r.status === 'ativa'));
          } catch (error) {
            console.warn("Erro ao carregar todas as revendas:", error);
          }
        } else {
          // Para outros usuários, manter a lógica original
          if (userData.revendaIds && Array.isArray(userData.revendaIds) && userData.revendaIds.length > 0) {
            const validRevendaIds = userData.revendaIds.filter(id => id && typeof id === 'string');
            if (validRevendaIds.length > 0) {
              const revendasPromises = validRevendaIds.map(id => 
                Revenda.get(id).catch(error => {
                  console.warn(`Erro ao carregar revenda ${id}:`, error);
                  return null;
                })
              );
              const resolvedRevendas = await Promise.all(revendasPromises);
              revendasData.push(...resolvedRevendas.filter(Boolean));
            }
          } 
          else if (userData.revendaId && typeof userData.revendaId === 'string') {
             try {
               const revenda = await Revenda.get(userData.revendaId);
               if (revenda) revendasData.push(revenda);
             } catch (error) {
               console.warn(`Erro ao carregar revenda ${userData.revendaId}:`, error);
             }
          }
        }

        setUserRevendas(revendasData);

        if (revendasData.length > 0) {
          const initialRevendaId = revendasData[0].id;
          setSelectedRevendaId(initialRevendaId);
          await loadData(initialRevendaId); // Load data for the initial revenda
        } else {
          setLoading(false);
          setSolicitacoes([]); // Clear solicitations if no revenda found for the user
        }
      } catch (error) {
        console.error("Erro ao carregar dados do usuário e revendas:", error);
        setLoading(false);
      }
    };

    loadInitialData();
  }, []); // CORRIGIDO: Remover hasPermission das dependências para evitar loop

  const loadData = async (revendaId) => {
    if (!revendaId) {
      setSolicitacoes([]);
      setMateriais([]);
      setClientes([]);
      setUsers([]);
      setMovimentacoes([]); // Limpar movimentações
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const [solicitacoesData, materiaisData, clientesData, usersData, movimentacoesData] = await Promise.all([
        SolicitacaoMaterial.filter({ revenda_id: revendaId }, '-data_solicitacao'),
        MaterialMerch.list(),
        Client.filter({ revendaId: revendaId }),
        User.list(),
        EstoqueMovimentacao.filter({ revenda_id: revendaId }) // Carregar movimentações
      ]);

      // Carregar itens de cada solicitação (Preserving this critical functionality)
      const solicitacoesComItems = await Promise.all(
        (solicitacoesData || []).map(async (sol) => { // Garantir que solicitacoesData é um array
          try {
            const items = await SolicitacaoItem.filter({ solicitacao_id: sol.id });
            return { ...sol, items: items || [] }; // Garantir que items é um array
          } catch (error) {
            console.error(`Erro ao carregar itens da solicitação ${sol.id}:`, error);
            return { ...sol, items: [] };
          }
        })
      );

      setSolicitacoes(solicitacoesComItems);
      setMateriais(materiaisData);
      setClientes(clientesData);
      setUsers(usersData);
      setMovimentacoes(movimentacoesData); // Salvar movimentações no estado
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
      setSolicitacoes([]); // Clear solicitations on error
      setMateriais([]);
      setClientes([]);
      setUsers([]);
      setMovimentacoes([]);
    } finally {
      setLoading(false);
    }
  };

  const getCalculatedStock = (materialId, allMovements) => {
    if (!materialId || !allMovements) return 0;
    return allMovements
      .filter(m => m.material_id === materialId)
      .reduce((total, mov) => {
        switch (mov.tipo_movimentacao) {
          case 'Entrada':
          case 'Saldo Inicial':
            return total + mov.quantidade;
          case 'Saída':
            return total - mov.quantidade;
          // Ignorando 'Ajuste' por enquanto para evitar inconsistências
          default:
            return total;
        }
      }, 0);
  };

  const addMaterialToSolicitacao = () => {
    setNovaSolicitacao(prev => ({
      ...prev,
      items: [...prev.items, { material_id: '', quantidade: 1 }]
    }));
  };

  const removeMaterialFromSolicitacao = (index) => {
    setNovaSolicitacao(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const updateMaterialInSolicitacao = (index, field, value) => {
    setNovaSolicitacao(prev => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  const handleSaveSolicitacao = async () => {
    try {
      const cliente = clientes.find(c => c.id === novaSolicitacao.ponto_venda_id);

      const solicitacao = await SolicitacaoMaterial.create({
        solicitante_id: currentUser.id,
        solicitante_nome: currentUser.full_name,
        data_solicitacao: novaSolicitacao.data_solicitacao,
        observacoes: novaSolicitacao.observacoes,
        ponto_venda_id: novaSolicitacao.ponto_venda_id,
        ponto_venda_nome: cliente?.fantasyName || '',
        status: 'Aguardando Aprovação', // Explicitly set initial status
        revenda_id: selectedRevendaId, // Add revenda ID
      });

      // Criar itens da solicitação
      await Promise.all(
        novaSolicitacao.items.map(item =>
          SolicitacaoItem.create({
            solicitacao_id: solicitacao.id,
            material_id: item.material_id,
            quantidade: parseInt(item.quantidade)
          })
        )
      );

      resetNovaSolicitacao();
      setIsNovaModalOpen(false);
      loadData(selectedRevendaId); // Reload data for the current revenda
    } catch (error) {
      console.error("Erro ao salvar solicitação:", error);
    }
  };

  const handleEditSolicitacao = (solicitacao) => {
    setSelectedSolicitacao(solicitacao); // Set selectedSolicitacao for potential display in modal
    setEditingSolicitacao(solicitacao);
    setNovaSolicitacao({
      ponto_venda_id: solicitacao.ponto_venda_id,
      data_solicitacao: solicitacao.data_solicitacao.slice(0, 10), // Ensure YYYY-MM-DD for input type="date"
      observacoes: solicitacao.observacoes || '',
      items: (solicitacao.items || []).map(item => ({ // Garantir que items é um array
        material_id: item.material_id,
        quantidade: item.quantidade
      }))
    });
    // Manually set selectedPontoVenda for the summary box in the form
    const pdv = filteredPDVs.find(c => c.id === solicitacao.ponto_venda_id);
    setSelectedPontoVenda(pdv);
    setIsEditModalOpen(true);
  };

  const handleUpdateSolicitacao = async () => {
    try {
      const cliente = clientes.find(c => c.id === novaSolicitacao.ponto_venda_id);
      await SolicitacaoMaterial.update(editingSolicitacao.id, {
        ponto_venda_id: novaSolicitacao.ponto_venda_id,
        ponto_venda_nome: cliente?.fantasyName || '', // Update client name if changed
        data_solicitacao: novaSolicitacao.data_solicitacao,
        observacoes: novaSolicitacao.observacoes,
        // Other fields like solicitante_id, solicitante_nome, status, revenda_id are not updated via this form
      });

      // Update items of the solicitation
      // 1. Delete existing items
      const existingItems = await SolicitacaoItem.filter({ solicitacao_id: editingSolicitacao.id });
      for (const item of (existingItems || [])) { // Garantir que existingItems é um array
        await SolicitacaoItem.delete(item.id);
      }

      // 2. Create new items based on the updated list
      await Promise.all(
        novaSolicitacao.items.map(item =>
          SolicitacaoItem.create({
            solicitacao_id: editingSolicitacao.id,
            material_id: item.material_id,
            quantidade: parseInt(item.quantidade)
          })
        )
      );

      resetNovaSolicitacao();
      setIsEditModalOpen(false);
      setEditingSolicitacao(null);
      loadData(selectedRevendaId); // Reload data to reflect changes
    } catch (error) {
      console.error("Erro ao atualizar solicitação:", error);
    }
  };

  const handleDeleteSolicitacao = async (solicitacao) => {
    if (window.confirm(`Tem certeza que deseja excluir a solicitação #${solicitacao.id} para "${solicitacao.ponto_venda_nome}"? Esta ação é irreversível e removerá todos os itens relacionados.`)) {
      try {
        // 1. Delete associated SolicitacaoItems first
        const items = await SolicitacaoItem.filter({ solicitacao_id: solicitacao.id });
        for (const item of (items || [])) { // Garantir que items é um array
          await SolicitacaoItem.delete(item.id);
        }

        // 2. Then delete the SolicitacaoMaterial itself
        await SolicitacaoMaterial.delete(solicitacao.id);

        loadData(selectedRevendaId); // Reload data after deletion
      } catch (error) {
        console.error("Erro ao excluir solicitação:", error);
      }
    }
  };

  const handleAprovacao = async () => {
    try {
      const updateData = {
        status: aprovacaoData.status,
        data_aprovacao: new Date().toISOString()
      };

      if (isGerente) {
        updateData.gerente_aprovador_id = currentUser.id;
      } else if (isTrade) {
        updateData.trade_aprovador_id = currentUser.id;
      }

      await SolicitacaoMaterial.update(selectedSolicitacao.id, updateData);

      setIsAprovacaoModalOpen(false);
      loadData(selectedRevendaId); // Reload data for the current revenda
    } catch (error) {
      console.error("Erro na aprovação:", error);
    }
  };

  const handleExecucao = async () => {
    try {
      // Atualizar status da solicitação
      await SolicitacaoMaterial.update(selectedSolicitacao.id, {
        status: 'Entregue',
        promotor_responsavel_id: currentUser.id,
        data_entrega: new Date().toISOString()
      });

      // Criar movimentações de saída para cada item
      await Promise.all(
        execucaoData.items.map(async (item) => {
          // A única ação necessária é criar a movimentação de saída.
          // O saldo de estoque é calculado dinamicamente a partir das movimentações.
          await EstoqueMovimentacao.create({
            material_id: item.material_id,
            data_movimentacao: new Date().toISOString(),
            tipo_movimentacao: 'Saída',
            quantidade: item.quantidade_entregue,
            usuario_id: currentUser.id,
            usuario_nome: currentUser.full_name,
            ponto_venda_id: selectedSolicitacao.ponto_venda_id,
            observacoes: `Entrega de solicitação #${selectedSolicitacao.id}`
          });
        })
      );

      setIsExecucaoModalOpen(false);
      loadData(selectedRevendaId); // Reload data for the current revenda
    } catch (error) {
      console.error("Erro na execução:", error);
    }
  };

  const openAprovacaoModal = (solicitacao) => {
    setSelectedSolicitacao(solicitacao);
    setAprovacaoData({ status: '', observacoes: '' });
    setIsAprovacaoModalOpen(true);
  };

  const openExecucaoModal = (solicitacao) => {
    setSelectedSolicitacao(solicitacao);
    setExecucaoData({
      items: (solicitacao.items || []).map(item => ({ // Garantir que items é um array
        ...item,
        quantidade_entregue: item.quantidade
      }))
    });
    setIsExecucaoModalOpen(true);
  };

  const openViewModal = (solicitacao) => {
    setSelectedSolicitacao(solicitacao);
    setIsViewModalOpen(true);
  };

  const resetNovaSolicitacao = () => {
    setNovaSolicitacao({
      ponto_venda_id: '',
      data_solicitacao: new Date().toISOString().slice(0, 10),
      observacoes: '',
      items: []
    });
    setSelectedPontoVenda(null); // Resetar o PDV selecionado também
  };

  const handlePontoVendaChange = (pontoVendaId) => {
    const pdv = filteredPDVs.find(c => c.id === pontoVendaId);
    setSelectedPontoVenda(pdv);
    setNovaSolicitacao(prev => ({ ...prev, ponto_venda_id: pontoVendaId }));
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Aguardando Aprovação': return 'bg-yellow-100 text-yellow-700';
      case 'Aprovado': return 'bg-green-100 text-green-700';
      case 'Negado': return 'bg-red-100 text-red-700';
      case 'Revisar': return 'bg-orange-100 text-orange-700';
      case 'Entregue': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getSolicitacoesPorTipo = () => {
    // CORRIGIDO: Exibir todas as solicitações da revenda para Gerente/Trade/Admin
    const minhasSolicitacoes = solicitacoes.filter(s => {
      if (isAdmin || isGerente || isTrade) {
        return true; // Mostra tudo da revenda selecionada
      }
      return s.solicitante_id === currentUser?.id; // Outros perfis veem apenas os seus
    });
    const pendentesAprovacao = solicitacoes.filter(s => s.status === 'Aguardando Aprovação');
    const aprovadas = solicitacoes.filter(s => s.status === 'Aprovado');

    return { minhasSolicitacoes, pendentesAprovacao, aprovadas };
  };

  // Filter PDVs by selected revenda
  const filteredPDVs = clientes.filter(c => c.revendaId === selectedRevendaId);

  // Função para preparar opções dos PDVs para busca
  const getPDVOptions = () => {
    return filteredPDVs.map(cliente => ({
      value: cliente.id,
      label: cliente.fantasyName,
      subtitle: `${cliente.codeERP} - ${cliente.city}/${cliente.state}`
    }));
  };

  // Função para preparar opções dos materiais para busca
  const getMaterialOptions = () => {
    return materiais.map(material => ({
      value: material.id,
      label: material.descricao_material,
      subtitle: `${material.codigo_material} - ${material.tipo_material}`
    }));
  };

  if (loading) {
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

  // CORRIGIDO: Adicionar verificação mais robusta de permissões
  const canViewPage = currentUser && (
    currentUser.tipo_usuario === "Administrador" || 
    currentUser.permissoes?.SolicitacaoDeMateriais?.visualizar !== false
  );

  // Access Denied Screen
  if (currentUser && !canViewPage) {
    return (
      <div className="bg-white min-h-screen p-6">
        <div className="max-w-7xl mx-auto text-center py-20">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Acesso Negado</h2>
          <p className="text-gray-600">Você não tem permissão para visualizar esta página.</p>
          <p className="text-gray-600">Por favor, entre em contato com um administrador se acreditar que isso é um erro.</p>
        </div>
      </div>
    );
  }

  const { minhasSolicitacoes, pendentesAprovacao, aprovadas } = getSolicitacoesPorTipo();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-7xl mx-auto p-4 md:p-6">
        {/* Header Modernizado */}
        <div className="relative overflow-hidden rounded-2xl shadow-lg mb-6">
          <div className="relative" style={{ background: '#2563EB' }}>
            <div className="absolute inset-0 opacity-15">
              <div className="absolute top-0 right-0 w-24 h-24 bg-white rounded-full translate-x-12 -translate-y-12"></div>
              <div className="absolute bottom-0 left-0 w-20 h-20 bg-purple-300 rounded-full -translate-x-10 translate-y-10"></div>
            </div>
            
            <div className="relative p-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex-1">
                  <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3 mb-2">
                    <ShoppingCart className="w-6 h-6 md:w-8 md:h-8 text-green-400" />
                    Solicitação de Materiais
                  </h1>
                  <p className="text-purple-100 text-sm md:text-base">
                    Crie e gerencie solicitações de materiais para os PDVs
                  </p>
                </div>
                
                {userRevendas.length > 0 && ( // Changed from > 1 to > 0 to always show if any revendas are available
                  <div className="w-full md:w-64 bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/20">
                    <Label htmlFor="revenda-select" className="text-white/80 text-sm font-medium">
                       Revenda Ativa
                     </Label>
                    <Select value={selectedRevendaId} onValueChange={(id) => { setSelectedRevendaId(id); loadData(id); }}>
                      <SelectTrigger id="revenda-select" className="mt-1 bg-white/20 border-white/30 text-white">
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
              </div>
            </div>
          </div>
        </div>

        {/* Tabs Responsivas - CORRIGIDO */}
        <Tabs defaultValue="nova-solicitacao" className="w-full">
          <div className="mb-6 overflow-x-auto custom-scrollbar pb-2">
            <TabsList className="flex gap-2 p-0 bg-transparent h-auto w-fit min-w-full">
              <TabsTrigger 
                value="nova-solicitacao" 
                className="flex items-center gap-2 px-4 py-3 rounded-lg bg-white/80 backdrop-blur-sm shadow-lg border border-gray-200/50 data-[state=active]:text-white data-[state=active]:shadow-xl whitespace-nowrap" style={{ '--state-active-bg': '#2563EB' }}
                >
                <ShoppingCart className="w-4 h-4" />
                <span>Minhas ({minhasSolicitacoes.length})</span>
                </TabsTrigger>

                <TabsTrigger 
                value="aprovacao" 
                className="flex items-center gap-2 px-4 py-3 rounded-lg bg-white/80 backdrop-blur-sm shadow-lg border border-gray-200/50 data-[state=active]:text-white data-[state=active]:shadow-xl whitespace-nowrap" style={{ '--state-active-bg': '#2563EB' }}
                >
                <UserCheck className="w-4 h-4" />
                <span>Aprv ({pendentesAprovacao.length})</span>
                </TabsTrigger>

                <TabsTrigger 
                  value="execucao" 
                  className="flex items-center gap-2 px-4 py-3 rounded-lg bg-white/80 backdrop-blur-sm shadow-lg border border-gray-200/50 data-[state=active]:text-white data-[state=active]:shadow-xl whitespace-nowrap" style={{ '--state-active-bg': '#2563EB' }}
                >
                  <Truck className="w-4 h-4" />
                  <span>Exec ({aprovadas.length})</span>
                </TabsTrigger>
                </TabsList>
                <style>{`
                [data-state="active"] {
                  background-color: #2563EB !important;
                }
                `}</style>
                </div>

          {/* Aba 1: Minhas Solicitações - CARDS MODERNOS */}
          <TabsContent value="nova-solicitacao" className="space-y-6">
            <Card className="bg-white/95 backdrop-blur-sm shadow-xl rounded-2xl border border-gray-200/50">
              <CardHeader className="border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white rounded-t-2xl">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <CardTitle className="flex items-center text-lg md:text-xl">
                    <ShoppingCart className="w-5 h-5 mr-2 text-purple-600" />
                    Minhas Solicitações ({minhasSolicitacoes.length})
                  </CardTitle>
                  
                  {/* CORRIGIDO: Botão Nova Solicitação */}
                  {hasPermission('criar') && (
                    <Button
                      onClick={() => {
                        console.log('Clicou no botão Nova Solicitação');
                        resetNovaSolicitacao();
                        setIsNovaModalOpen(true);
                      }}
                      className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white shadow-lg w-full sm:w-auto"
                      disabled={!selectedRevendaId}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Nova Solicitação
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {minhasSolicitacoes.length > 0 ? (
                  <div className="grid gap-4">
                    {minhasSolicitacoes.map((sol) => (
                      <div key={sol.id} className="bg-gradient-to-r from-white to-gray-50 rounded-xl border border-gray-200/70 p-4 hover:shadow-md transition-all duration-300">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="flex-1 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                              <h3 className="font-semibold text-gray-900">{sol.ponto_venda_nome}</h3>
                              <Badge className={getStatusColor(sol.status)}>
                                {sol.status}
                              </Badge>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600">
                              <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-purple-500" />
                                {format(new Date(sol.data_solicitacao), 'dd/MM/yyyy', { locale: ptBR })}
                              </div>
                              <div className="flex items-center gap-2">
                                <Package className="w-4 h-4 text-indigo-500" />
                                {(sol.items || []).length} item(s)
                              </div>
                            </div>
                            
                            {sol.observacoes && (
                              <p className="text-sm text-gray-500 bg-gray-50 p-2 rounded-lg">
                                {sol.observacoes}
                              </p>
                            )}
                          </div>
                          
                          {(hasPermission('editar') || hasPermission('excluir') || hasPermission('visualizar')) && (
                            <div className="flex flex-col sm:flex-row gap-2 lg:w-auto w-full">
                              {hasPermission('visualizar') && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openViewModal(sol)}
                                  className="flex-1 sm:flex-none"
                                >
                                  <Eye className="w-4 h-4 mr-1" />
                                  <span className="sm:hidden">Ver</span>
                                  <span className="hidden sm:inline">Visualizar</span>
                                </Button>
                              )}
                              {hasPermission('editar') && (sol.status === 'Aguardando Aprovação' || sol.status === 'Revisar') && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleEditSolicitacao(sol)}
                                  className="flex-1 sm:flex-none"
                                >
                                  <Edit className="w-4 h-4 mr-1" />
                                  <span className="sm:hidden">Edit</span>
                                  <span className="hidden sm:inline">Editar</span>
                                </Button>
                              )}
                              {hasPermission('excluir') && (
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => handleDeleteSolicitacao(sol)}
                                  className="flex-1 sm:flex-none"
                                >
                                  <Trash2 className="w-4 h-4 mr-1" />
                                  <span className="sm:hidden">Del</span>
                                  <span className="hidden sm:inline">Excluir</span>
                                  </Button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-600 mb-2">
                      Nenhuma solicitação encontrada
                    </h3>
                    <p className="text-gray-500">
                      Comece criando uma nova solicitação de materiais
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba 2: Aprovação - CARDS MODERNOS */}
          <TabsContent value="aprovacao" className="space-y-6">
            <Card className="bg-white/95 backdrop-blur-sm shadow-xl rounded-2xl border border-gray-200/50">
              <CardHeader className="border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-t-2xl">
                <CardTitle className="flex items-center text-lg md:text-xl text-blue-800">
                  <UserCheck className="w-5 h-5 mr-2" />
                  Solicitações Pendentes de Aprovação
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                {pendentesAprovacao.length > 0 ? (
                  <div className="grid gap-4">
                    {pendentesAprovacao.map((sol) => (
                      <div key={sol.id} className="bg-gradient-to-r from-yellow-50 to-orange-50 rounded-xl border border-yellow-200/70 p-4 hover:shadow-md transition-all duration-300">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="flex-1 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                              <h3 className="font-semibold text-gray-900">{sol.ponto_venda_nome}</h3>
                              <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-200 border-yellow-300 w-fit">
                                Aguardando Aprovação
                              </Badge>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm text-gray-600">
                              <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-purple-500" />
                                {format(new Date(sol.data_solicitacao), 'dd/MM/yyyy', { locale: ptBR })}
                              </div>
                              <div className="flex items-center gap-2">
                                <UserIcon className="w-4 h-4 text-indigo-500" />
                                {sol.solicitante_nome}
                              </div>
                              <div className="flex items-center gap-2">
                                <Package className="w-4 h-4 text-green-500" />
                                {(sol.items || []).length} item(s)
                              </div>
                            </div>
                            
                            {sol.observacoes && (
                              <p className="text-sm text-gray-500 bg-white/80 p-2 rounded-lg">
                                {sol.observacoes}
                              </p>
                            )}
                          </div>
                          
                          {hasPermission('aprovar') && (
                            <div className="w-full lg:w-auto">
                              <Button
                                onClick={() => openAprovacaoModal(sol)}
                                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg w-full lg:w-auto"
                              >
                                <Eye className="w-4 h-4 mr-2" />
                                Analisar
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <UserCheck className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-600 mb-2">
                      Nenhuma solicitação pendente
                    </h3>
                    <p className="text-gray-500">
                      Não há solicitações aguardando aprovação no momento
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba 3: Execução - CARDS MODERNOS */}
          <TabsContent value="execucao" className="space-y-6">
            <Card className="bg-white/95 backdrop-blur-sm shadow-xl rounded-2xl border border-gray-200/50">
              <CardHeader className="border-b border-gray-100 bg-gradient-to-r from-green-50 to-emerald-50 rounded-t-2xl">
                <CardTitle className="flex items-center text-lg md:text-xl text-green-800">
                  <Truck className="w-5 h-5 mr-2" />
                  Solicitações Aprovadas para Execução
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                {aprovadas.length > 0 ? (
                  <div className="grid gap-4">
                    {aprovadas.map((sol) => {
                      const aprovador = users.find(u => u.id === sol.gerente_aprovador_id || u.id === sol.trade_aprovador_id);
                      return (
                        <div key={sol.id} className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200/70 p-4 hover:shadow-md transition-all duration-300">
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div className="flex-1 space-y-3">
                              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                                <h3 className="font-semibold text-gray-900">{sol.ponto_venda_nome}</h3>
                                <Badge className="bg-green-100 text-green-700 hover:bg-green-200 border-green-300 w-fit">
                                  Aprovado
                                </Badge>
                              </div>
                              
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-sm text-gray-600">
                                <div className="flex items-center gap-2">
                                  <Clock className="w-4 h-4 text-purple-500" />
                                  {format(new Date(sol.data_solicitacao), 'dd/MM/yyyy', { locale: ptBR })}
                                </div>
                                <div className="flex items-center gap-2">
                                  <UserIcon className="w-4 h-4 text-indigo-500" />
                                  {sol.solicitante_nome}
                                </div>
                                <div className="flex items-center gap-2">
                                  <Package className="w-4 h-4 text-green-500" />
                                  {(sol.items || []).length} item(s)
                                </div>
                                <div className="flex items-center gap-2">
                                  <CheckCircle className="w-4 h-4 text-blue-500" />
                                  {aprovador?.full_name || 'N/A'}
                                </div>
                              </div>
                            </div>
                            
                            {hasPermission('executar') && (
                              <div className="w-full lg:w-auto">
                                <Button
                                  onClick={() => openExecucaoModal(sol)}
                                  className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white shadow-lg w-full lg:w-auto"
                                >
                                  <Package className="w-4 h-4 mr-2" />
                                  Executar
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Truck className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-600 mb-2">
                      Nenhuma solicitação para executar
                    </h3>
                    <p className="text-gray-500">
                      Não há solicitações aprovadas aguardando execução
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Modal Nova Solicitação - DESIGN CLEAN MODERNIZADO */}
        <Dialog open={isNovaModalOpen} onOpenChange={(isOpen) => {
            setIsNovaModalOpen(isOpen);
            if (!isOpen) {
                resetNovaSolicitacao();
            }
        }}>
          <DialogContent className="max-w-4xl max-h-[95vh] p-0 overflow-hidden rounded-2xl">
            {/* Header Modernizado */}
            <div className="relative overflow-hidden" style={{ background: '#16a34a' }}>
              <div className="absolute inset-0 opacity-10">
                <div className="absolute top-0 right-0 w-20 h-20 bg-white rounded-full translate-x-10 -translate-y-10"></div>
                <div className="absolute bottom-0 left-0 w-16 h-16 bg-green-300 rounded-full -translate-x-8 translate-y-8"></div>
              </div>
              
              <DialogHeader className="relative p-6 text-white">
                <DialogTitle className="flex items-center text-xl font-bold">
                  <Plus className="w-6 h-6 mr-3 text-green-300" />
                  Nova Solicitação de Materiais
                </DialogTitle>
              </DialogHeader>
            </div>

            <ScrollArea className="flex-1 p-6" style={{ maxHeight: 'calc(95vh - 160px)' }}>
              <div className="space-y-6">
                {/* Informações Básicas */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">Ponto de Venda (PDV)</Label>
                    <SearchableComboBox
                      options={getPDVOptions()} // Using existing function
                      value={novaSolicitacao.ponto_venda_id}
                      onValueChange={handlePontoVendaChange}
                      placeholder="Busque um PDV..."
                      searchPlaceholder="Digite o nome ou código do PDV..."
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">Data da Solicitação</Label>
                    <Input
                      type="date"
                      value={novaSolicitacao.data_solicitacao}
                      onChange={(e) => setNovaSolicitacao(prev => ({ ...prev, data_solicitacao: e.target.value }))}
                      className="h-11"
                    />
                  </div>
                </div>

                {/* Resumo do PDV Selecionado */}
                {selectedPontoVenda && (
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200/50">
                    <h4 className="text-sm font-semibold text-blue-800 mb-3 flex items-center">
                      <Store className="w-4 h-4 mr-2" />
                      PDV Selecionado
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="bg-white/60 rounded-lg p-2">
                        <span className="font-medium text-gray-600">Nome:</span>
                        <p className="text-gray-800">{selectedPontoVenda.fantasyName}</p>
                      </div>
                      <div className="bg-white/60 rounded-lg p-2">
                        <span className="font-medium text-gray-600">Código:</span>
                        <p className="text-gray-800">{selectedPontoVenda.codeERP}</p>
                      </div>
                      <div className="bg-white/60 rounded-lg p-2">
                        <span className="font-medium text-gray-600">Canal:</span>
                        <p className="text-gray-800">{selectedPontoVenda.channel}</p>
                      </div>
                      <div className="bg-white/60 rounded-lg p-2">
                        <span className="font-medium text-gray-600">Localização:</span>
                        <p className="text-gray-800">{selectedPontoVenda.city}/{selectedPontoVenda.state}</p>
                      </div>
                      {selectedPontoVenda.salespersonName && (
                        <div className="bg-white/60 rounded-lg p-2 sm:col-span-2">
                          <span className="font-medium text-gray-600">Vendedor:</span>
                          <p className="text-gray-800">{selectedPontoVenda.salespersonName}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Observações */}
                <div className="space-y-2">
                  <Label className="text-sm font-semibold text-gray-700">Observações</Label>
                  <Textarea
                    value={novaSolicitacao.observacoes}
                    onChange={(e) => setNovaSolicitacao(prev => ({ ...prev, observacoes: e.target.value }))}
                    placeholder="Descreva a necessidade dos materiais..."
                    rows={3}
                    className="resize-none"
                  />
                </div>

                {/* Materiais Solicitados */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <Label className="text-lg font-semibold text-gray-800">Materiais Solicitados</Label>
                    <Button
                      onClick={addMaterialToSolicitacao}
                      variant="outline"
                      size="sm"
                      className="bg-green-50 hover:bg-green-100 text-green-700 border-green-200"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Material
                    </Button>
                  </div>

                  {novaSolicitacao.items.map((item, index) => (
                    <div key={index} className="bg-gray-50 rounded-xl p-4 border border-gray-200/50 space-y-3">
                      <div className="flex justify-between items-start">
                        <span className="text-sm font-medium text-gray-700">Material #{index + 1}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeMaterialFromSolicitacao(index)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2 space-y-1">
                          <Label className="text-xs text-gray-600">Material</Label>
                          <SearchableComboBox
                            options={getMaterialOptions()} // Using existing function
                            value={item.material_id}
                            onValueChange={(value) => updateMaterialInSolicitacao(index, 'material_id', value)}
                            placeholder="Busque um material..."
                            searchPlaceholder="Digite o código ou descrição..."
                          />
                        </div>
                        
                        <div className="space-y-1">
                          <Label className="text-xs text-gray-600">Quantidade</Label>
                          <Input
                            type="number"
                            value={item.quantidade}
                            onChange={(e) => updateMaterialInSolicitacao(index, 'quantidade', e.target.value)}
                            min="1"
                            placeholder="Qtd"
                          />
                        </div>
                      </div>

                      {/* Preview do Material Selecionado */}
                      {item.material_id && (() => {
                        const material = materiais.find(m => m.id === item.material_id);
                        return material ? (
                          <div className="bg-white rounded-lg p-3 border border-gray-200">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: '#EFF6FF' }}>
                                         <Package className="w-5 h-5" style={{ color: '#2563EB' }} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-900 truncate">{material.descricao_material}</p>
                                <p className="text-sm text-gray-500">{material.codigo_material}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-medium text-gray-900">Estoque:</p>
                                <p className="text-sm text-gray-600">{getCalculatedStock(material.id, movimentacoes)}</p>
                              </div>
                            </div>
                          </div>
                        ) : null;
                      })()}
                    </div>
                  ))}

                  {novaSolicitacao.items.length === 0 && (
                    <div className="text-center py-12 bg-gray-50 rounded-xl border border-gray-200">
                      <Package className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                      <p className="text-gray-500 font-medium">Nenhum material adicionado</p>
                      <p className="text-sm text-gray-400 mt-1">Clique em "Adicionar Material" para começar</p>
                    </div>
                  )}
                </div>
              </div>
            </ScrollArea>

            {/* Footer com Botões */}
            <div className="flex flex-col sm:flex-row justify-end gap-3 p-6 bg-gray-50 border-t">
              <Button 
                variant="outline" 
                onClick={() => setIsNovaModalOpen(false)}
                className="order-2 sm:order-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleSaveSolicitacao}
                className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white order-1 sm:order-2"
                disabled={!novaSolicitacao.ponto_venda_id || novaSolicitacao.items.length === 0}
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Criar Solicitação
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal Editar Solicitação */}
        <Dialog open={isEditModalOpen} onOpenChange={(isOpen) => {
            setIsEditModalOpen(isOpen);
            if (!isOpen) {
                resetNovaSolicitacao(); // Clear form data
                setEditingSolicitacao(null); // Clear editing state
            }
        }}>
          <DialogContent className="max-w-4xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <Edit className="w-5 h-5 mr-2 text-blue-600" />
                Editar Solicitação de Materiais
              </DialogTitle>
            </DialogHeader>

            <ScrollArea className="h-96 pr-4">
              <div className="grid gap-6 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Ponto de Venda (PDV)</Label>
                    <SearchableComboBox
                      options={getPDVOptions()}
                      value={novaSolicitacao.ponto_venda_id}
                      onValueChange={handlePontoVendaChange}
                      placeholder="Selecione um PDV..."
                      searchPlaceholder="Digite o nome ou código do PDV..."
                      className="mt-1"
                      disabled={!(editingSolicitacao?.status === 'Aguardando Aprovação' || editingSolicitacao?.status === 'Revisar')}
                    />
                  </div>
                  <div>
                    <Label>Data da Solicitação</Label>
                    <Input
                      type="date"
                      value={novaSolicitacao.data_solicitacao}
                      onChange={(e) => setNovaSolicitacao(prev => ({ ...prev, data_solicitacao: e.target.value }))}
                      disabled={!(editingSolicitacao?.status === 'Aguardando Aprovação' || editingSolicitacao?.status === 'Revisar')}
                      className="mt-1"
                    />
                  </div>
                </div>

                {/* Resumo do Ponto de Venda */}
                {selectedPontoVenda && (
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                        <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                            <Store className="w-4 h-4 mr-2" />
                            Resumo do PDV
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600">
                            <div><strong>Nome Fantasia:</strong> {selectedPontoVenda.fantasyName}</div>
                            <div><strong>Código ERP:</strong> {selectedPontoVenda.codeERP}</div>
                            <div><strong>Canal:</strong> {selectedPontoVenda.channel}</div>
                            <div><strong>Cidade/Estado:</strong> {selectedPontoVenda.city}/{selectedPontoVenda.state}</div>
                            {selectedPontoVenda.salespersonName && (
                                <div className="sm:col-span-2"><strong>Vendedor:</strong> {selectedPontoVenda.salespersonName}</div>
                            )}
                        </div>
                    </div>
                )}

                <div>
                  <Label>Observações</Label>
                  <Textarea
                    value={novaSolicitacao.observacoes}
                    onChange={(e) => setNovaSolicitacao(prev => ({ ...prev, observacoes: e.target.value }))}
                    placeholder="Descreva a necessidade dos materiais..."
                    rows={3}
                  />
                </div>

                {/* Lista de Materiais */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <Label className="text-lg font-semibold">Materiais Solicitados</Label>
                    <Button
                      onClick={addMaterialToSolicitacao}
                      variant="outline"
                      size="sm"
                      disabled={!(editingSolicitacao?.status === 'Aguardando Aprovação' || editingSolicitacao?.status === 'Revisar')}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Material
                    </Button>
                  </div>

                  {novaSolicitacao.items.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-2 items-end p-3 border rounded-lg bg-gray-50">
                      <div className="col-span-7">
                        <Label className="text-xs">Material</Label>
                        <SearchableComboBox
                          options={getMaterialOptions()}
                          value={item.material_id}
                          onValueChange={(value) => updateMaterialInSolicitacao(index, 'material_id', value)}
                          placeholder="Selecione um material..."
                          searchPlaceholder="Digite o código ou descrição..."
                          disabled={!(editingSolicitacao?.status === 'Aguardando Aprovação' || editingSolicitacao?.status === 'Revisar')}
                        />
                      </div>
                      <div className="col-span-3">
                        <Label className="text-xs">Quantidade</Label>
                        <Input
                          type="number"
                          value={item.quantidade}
                          onChange={(e) => updateMaterialInSolicitacao(index, 'quantidade', e.target.value)}
                          min="1"
                          disabled={!(editingSolicitacao?.status === 'Aguardando Aprovação' || editingSolicitacao?.status === 'Revisar')}
                        />
                      </div>
                      <div className="col-span-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => removeMaterialFromSolicitacao(index)}
                          className="text-red-600 hover:text-red-700 w-full"
                          disabled={!(editingSolicitacao?.status === 'Aguardando Aprovação' || editingSolicitacao?.status === 'Revisar')}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}

                  {novaSolicitacao.items.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <Package className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                      <p>Nenhum material adicionado</p>
                    </div>
                  )}
                </div>
              </div>
            </ScrollArea>

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>
                Cancelar
              </Button>
              <Button
                onClick={handleUpdateSolicitacao}
                className="bg-blue-600 hover:bg-blue-700"
                disabled={!novaSolicitacao.ponto_venda_id || novaSolicitacao.items.length === 0}
              >
                Atualizar Solicitação
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal de Aprovação - DESIGN MODERNIZADO */}
        <Dialog open={isAprovacaoModalOpen} onOpenChange={setIsAprovacaoModalOpen}>
          <DialogContent className="max-w-4xl max-h-[95vh] p-0 overflow-hidden rounded-2xl">
            {/* Header Modernizado */}
            <div className="relative overflow-hidden" style={{ background: '#2563EB' }}>
              <div className="absolute inset-0 opacity-10">
                <div className="absolute top-0 right-0 w-20 h-20 bg-white rounded-full translate-x-10 -translate-y-10"></div>
                <div className="absolute bottom-0 left-0 w-16 h-16 bg-blue-300 rounded-full -translate-x-8 translate-y-8"></div>
              </div>
              
              <DialogHeader className="relative p-6 text-white">
                <DialogTitle className="flex items-center text-xl font-bold">
                  <UserCheck className="w-6 h-6 mr-3 text-blue-300" />
                  Análise de Solicitação
                </DialogTitle>
              </DialogHeader>
            </div>

            <ScrollArea className="flex-1 px-6" style={{ maxHeight: 'calc(95vh - 180px)' }}>
              {selectedSolicitacao && (
                <div className="space-y-6 py-6">
                  {/* Dados da Solicitação */}
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
                    <h4 className="text-sm font-semibold text-blue-800 mb-4 flex items-center">
                      <FileText className="w-4 h-4 mr-2" />
                      Informações da Solicitação
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-white/60 rounded-lg p-3">
                        <Label className="text-xs text-gray-500">Solicitante</Label>
                        <p className="font-medium text-gray-800">{selectedSolicitacao.solicitante_nome}</p>
                      </div>
                      <div className="bg-white/60 rounded-lg p-3">
                        <Label className="text-xs text-gray-500">Data</Label>
                        <p className="font-medium text-gray-800">{format(new Date(selectedSolicitacao.data_solicitacao), 'dd/MM/yyyy', { locale: ptBR })}</p>
                      </div>
                      <div className="bg-white/60 rounded-lg p-3">
                        <Label className="text-xs text-gray-500">PDV</Label>
                        <p className="font-medium text-gray-800">{selectedSolicitacao.ponto_venda_nome}</p>
                      </div>
                      <div className="bg-white/60 rounded-lg p-3">
                        <Label className="text-xs text-gray-500">Status Atual</Label>
                        <Badge className={getStatusColor(selectedSolicitacao.status)}>
                          {selectedSolicitacao.status}
                        </Badge>
                      </div>
                      {selectedSolicitacao.observacoes && (
                        <div className="bg-white/60 rounded-lg p-3 md:col-span-2">
                          <Label className="text-xs text-gray-500">Observações</Label>
                          <p className="text-sm text-gray-700 mt-1">{selectedSolicitacao.observacoes}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Resumo do PDV */}
                  {(() => {
                    const pdv = filteredPDVs.find(c => c.id === selectedSolicitacao.ponto_venda_id);
                    return pdv ? (
                      <div className="rounded-xl p-4 border border-slate-200" style={{ background: '#F9FAFB' }}>
                        <h4 className="text-sm font-semibold mb-3 flex items-center" style={{ color: '#1f2937' }}>
                          <Store className="w-4 h-4 mr-2" />
                          Resumo do PDV
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="bg-white/60 rounded-lg p-2">
                            <span className="font-medium text-gray-600">Nome Fantasia:</span>
                            <p className="text-gray-800">{pdv.fantasyName}</p>
                          </div>
                          <div className="bg-white/60 rounded-lg p-2">
                            <span className="font-medium text-gray-600">Código ERP:</span>
                            <p className="text-gray-800">{pdv.codeERP}</p>
                          </div>
                          <div className="bg-white/60 rounded-lg p-2">
                            <span className="font-medium text-gray-600">Canal:</span>
                            <p className="text-gray-800">{pdv.channel}</p>
                          </div>
                          <div className="bg-white/60 rounded-lg p-2">
                            <span className="font-medium text-gray-600">Cidade/Estado:</span>
                            <p className="text-gray-800">{pdv.city}/{pdv.state}</p>
                          </div>
                          {pdv.salespersonName && (
                            <div className="bg-white/60 rounded-lg p-2 sm:col-span-2">
                              <span className="font-medium text-gray-600">Vendedor:</span>
                              <p className="text-gray-800">{pdv.salespersonName}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : null;
                  })()}

                  {/* Itens Solicitados */}
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-gray-800 flex items-center">
                      <Package className="w-5 h-5 mr-2 text-indigo-600" />
                      Itens Solicitados
                    </h4>
                    <div className="space-y-3">
                      {(selectedSolicitacao.items || []).map((item, index) => {
                        const material = materiais.find(m => m.id === item.material_id);
                        const estoqueAtual = getCalculatedStock(item.material_id, movimentacoes);
                        const temEstoque = estoqueAtual >= item.quantidade;
                        
                        return (
                          <div key={index} className={`rounded-xl p-4 border-2 ${temEstoque ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex-1">
                                <h5 className="font-medium text-gray-900">{material?.descricao_material || 'Material não encontrado'}</h5>
                                <p className="text-sm text-gray-600 font-mono">{material?.codigo_material}</p>
                              </div>
                              <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-sm">
                                <div className="text-center">
                                  <Label className="text-xs text-gray-500">Solicitado</Label>
                                  <p className="font-semibold text-gray-900">{item.quantidade}</p>
                                </div>
                                <div className="text-center">
                                  <Label className="text-xs text-gray-500">Estoque</Label>
                                  <p className={`font-semibold ${temEstoque ? 'text-green-600' : 'text-red-600'}`}>
                                    {estoqueAtual}
                                  </p>
                                </div>
                                <div className="flex items-center">
                                  {temEstoque ? (
                                    <CheckCircle className="w-5 h-5 text-green-500" />
                                  ) : (
                                    <AlertCircle className="w-5 h-5 text-red-500" />
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Decisão */}
                  <div className="space-y-4">
                    <Label className="text-lg font-semibold text-gray-800">Decisão de Aprovação</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <Button
                        variant={aprovacaoData.status === 'Aprovado' ? 'default' : 'outline'}
                        onClick={() => setAprovacaoData(prev => ({ ...prev, status: 'Aprovado' }))}
                        className={`w-full p-4 h-auto flex flex-col items-center gap-2 ${aprovacaoData.status === 'Aprovado' ? 'bg-green-600 hover:bg-green-700' : 'hover:bg-green-50 hover:border-green-300'}`}
                      >
                        <Check className="w-6 h-6" />
                        <span>Aprovar</span>
                      </Button>
                      <Button
                        variant={aprovacaoData.status === 'Negado' ? 'default' : 'outline'}
                        onClick={() => setAprovacaoData(prev => ({ ...prev, status: 'Negado' }))}
                        className={`w-full p-4 h-auto flex flex-col items-center gap-2 ${aprovacaoData.status === 'Negado' ? 'bg-red-600 hover:bg-red-700' : 'hover:bg-red-50 hover:border-red-300'}`}
                      >
                        <X className="w-6 h-6" />
                        <span>Negar</span>
                      </Button>
                      <Button
                        variant={aprovacaoData.status === 'Revisar' ? 'default' : 'outline'}
                        onClick={() => setAprovacaoData(prev => ({ ...prev, status: 'Revisar' }))}
                        className={`w-full p-4 h-auto flex flex-col items-center gap-2 ${aprovacaoData.status === 'Revisar' ? 'bg-orange-600 hover:bg-orange-700' : 'hover:bg-orange-50 hover:border-orange-300'}`}
                      >
                        <RotateCcw className="w-6 h-6" />
                        <span>Revisar</span>
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </ScrollArea>

            {/* Footer */}
            <div className="flex flex-col sm:flex-row justify-end gap-3 p-6 bg-gray-50 border-t">
              <Button 
                variant="outline" 
                onClick={() => setIsAprovacaoModalOpen(false)}
                className="order-2 sm:order-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={hasPermission('aprovar') ? handleAprovacao : undefined}
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white order-1 sm:order-2"
                disabled={!aprovacaoData.status || !hasPermission('aprovar')}
              >
                <UserCheck className="w-4 h-4 mr-2" />
                Confirmar Decisão
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal de Execução */}
        <Dialog open={isExecucaoModalOpen} onOpenChange={setIsExecucaoModalOpen}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <Truck className="w-5 h-5 mr-2 text-green-600" />
                Execução da Entrega
              </DialogTitle>
            </DialogHeader>

            {selectedSolicitacao && (
              <div className="space-y-6">
                {/* Dados da Solicitação */}
                <div className="grid grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <Label className="text-xs text-gray-500">Solicitante</Label>
                    <div className="font-medium">{selectedSolicitacao.solicitante_nome}</div>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">PDV</Label>
                    <div>{selectedSolicitacao.ponto_venda_nome}</div>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Data Aprovação</Label>
                    <div>
                      {selectedSolicitacao.data_aprovacao
                        ? format(new Date(selectedSolicitacao.data_aprovacao), 'dd/MM/yyyy', { locale: ptBR })
                        : '-'
                      }
                    </div>
                  </div>
                </div>

                {/* Resumo do Ponto de Venda */}
                {(() => {
                  const pdv = filteredPDVs.find(c => c.id === selectedSolicitacao.ponto_venda_id);
                  return pdv ? (
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                      <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                        <Store className="w-4 h-4 mr-2" />
                        Resumo do PDV
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600">
                        <div><strong>Nome Fantasia:</strong> {pdv.fantasyName}</div>
                        <div><strong>Código ERP:</strong> {pdv.codeERP}</div>
                        <div><strong>Canal:</strong> {pdv.channel}</div>
                        <div><strong>Cidade/Estado:</strong> {pdv.city}/{pdv.state}</div>
                        {pdv.salespersonName && (
                          <div className="sm:col-span-2"><strong>Vendedor:</strong> {pdv.salespersonName}</div>
                        )}
                      </div>
                    </div>
                  ) : null;
                })()}

                {/* Itens para Entrega */}
                <div>
                  <Label className="text-lg font-semibold">Confirmar Quantidades Entregues</Label>
                  <div className="mt-2 space-y-2">
                    {(execucaoData.items || []).map((item, index) => { // Garantir que items é um array
                      const material = materiais.find(m => m.id === item.material_id);
                      const estoqueAtual = getCalculatedStock(item.material_id, movimentacoes);
                      return (
                        <div key={index} className="grid grid-cols-12 gap-4 items-center p-3 border rounded-lg bg-gray-50">
                          <div className="col-span-6">
                            <div className="font-medium">{material?.descricao_material}</div>
                            <div className="text-sm text-gray-500 font-mono">{material?.codigo_material}</div>
                          </div>
                          <div className="col-span-2 text-center">
                            <Label className="text-xs">Solicitado</Label>
                            <div className="font-semibold">{item.quantidade}</div>
                          </div>
                          <div className="col-span-2 text-center">
                            <Label className="text-xs">Estoque</Label>
                            <div className={estoqueAtual >= item.quantidade ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold'}>
                              {estoqueAtual}
                            </div>
                          </div>
                          <div className="col-span-2">
                            <Label className="text-xs">Entregue</Label>
                            <Input
                              type="number"
                              value={item.quantidade_entregue}
                              onChange={(e) => {
                                const newItems = [...execucaoData.items];
                                newItems[index].quantidade_entregue = parseInt(e.target.value) || 0;
                                setExecucaoData(prev => ({ ...prev, items: newItems }));
                              }}
                              min="0"
                              max={Math.min(item.quantidade, estoqueAtual)}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setIsExecucaoModalOpen(false)}>
                Cancelar
              </Button>
              <Button
                onClick={hasPermission('executar') ? handleExecucao : undefined}
                className="bg-green-600 hover:bg-green-700"
                disabled={!hasPermission('executar')}
              >
                <Package className="w-4 h-4 mr-2" />
                Confirmar Entrega
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal de Detalhes da Solicitação (View Only) */}
        <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <Eye className="w-5 h-5 mr-2 text-gray-600" />
                Detalhes da Solicitação
              </DialogTitle>
            </DialogHeader>

            {selectedSolicitacao && (
              <div className="space-y-6">
                {/* Dados da Solicitação */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <Label className="text-xs text-gray-500">Solicitante</Label>
                    <div className="font-medium">{selectedSolicitacao.solicitante_nome}</div>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Data</Label>
                    <div>{format(new Date(selectedSolicitacao.data_solicitacao), 'dd/MM/yyyy', { locale: ptBR })}</div>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">PDV</Label>
                    <div>{selectedSolicitacao.ponto_venda_nome}</div>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Status Atual</Label>
                    <div><Badge className={getStatusColor(selectedSolicitacao.status)}>{selectedSolicitacao.status}</Badge></div>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs text-gray-500">Observações</Label>
                    <div className="text-sm">{selectedSolicitacao.observacoes || '-'}</div>
                  </div>
                </div>

                {/* Resumo do Ponto de Venda */}
                {(() => {
                  const pdv = filteredPDVs.find(c => c.id === selectedSolicitacao.ponto_venda_id);
                  return pdv ? (
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                      <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                        <Store className="w-4 h-4 mr-2" />
                        Resumo do PDV
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600">
                        <div><strong>Nome Fantasia:</strong> {pdv.fantasyName}</div>
                        <div><strong>Código ERP:</strong> {pdv.codeERP}</div>
                        <div><strong>Canal:</strong> {pdv.channel}</div>
                        <div><strong>Cidade/Estado:</strong> {pdv.city}/{pdv.state}</div>
                        {pdv.salespersonName && (
                          <div className="sm:col-span-2"><strong>Vendedor:</strong> {pdv.salespersonName}</div>
                        )}
                      </div>
                    </div>
                  ) : null;
                })()}

                {/* Itens Solicitados */}
                <div>
                  <Label className="text-lg font-semibold">Itens Solicitados</Label>
                  <div className="mt-2 border rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-gray-50">
                          <TableHead>Material</TableHead>
                          <TableHead>Código</TableHead>
                          <TableHead className="text-center">Quantidade Solicitada</TableHead>
                          <TableHead className="text-center">Estoque Atual</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(selectedSolicitacao.items || []).map((item, index) => { // Garantir que items é um array
                          const material = materiais.find(m => m.id === item.material_id);
                          const estoqueAtual = getCalculatedStock(item.material_id, movimentacoes);
                          return (
                            <TableRow key={index}>
                              <TableCell>{material?.descricao_material}</TableCell>
                              <TableCell className="font-mono">{material?.codigo_material}</TableCell>
                              <TableCell className="text-center font-semibold">{item.quantidade}</TableCell>
                              <TableCell className="text-center">
                                <span className={estoqueAtual >= item.quantidade ? 'text-green-600' : 'text-red-600'}>
                                  {estoqueAtual}
                                </span>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-4 border-t">
              <Button variant="outline" onClick={() => setIsViewModalOpen(false)}>
                Fechar
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}