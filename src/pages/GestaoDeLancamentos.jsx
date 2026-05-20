import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EstoqueMovimentacao } from '@/entities/EstoqueMovimentacao';
import { MaterialMerch } from '@/entities/MaterialMerch';
import { Client } from '@/entities/Client';
import { User } from '@/entities/User';
import { Revenda } from '@/entities/Revenda';
import { EstoqueRevenda } from '@/entities/EstoqueRevenda';
import { TipoUsuario } from '@/entities/TipoUsuario';
import { FileText, Plus, Filter, Calendar, TrendingUp, TrendingDown, RotateCcw, Building, Edit, Trash2, Eye, Sparkles, Activity, Package } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { SearchableComboBox } from '@/components/ui/SearchableComboBox';
import MobileFilters from '@/components/ui/MobileFilters';
import PageHeader from '@/components/shared/PageHeader';
import { motion, AnimatePresence } from 'framer-motion';
import { useUserNicknames } from '@/components/hooks/useUserNicknames';

// Hook personalizado para debounce
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

// Hook para persistência de estado do formulário
const useFormPersistence = (key, initialState) => {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : initialState;
    } catch (error) {
      console.warn('Erro ao carregar estado persistido:', error);
      return initialState;
    }
  });

  const setPersistedState = useCallback((newState) => {
    setState(newState);
    try {
      localStorage.setItem(key, JSON.stringify(newState));
    } catch (error) {
      console.warn('Erro ao persistir estado:', error);
    }
  }, [key]);

  const clearPersistedState = useCallback(() => {
    setState(initialState);
    localStorage.removeItem(key);
  }, [key, initialState]);

  return [state, setPersistedState, clearPersistedState];
};

// Componente memoizado para item da tabela
const MovimentacaoTableRow = React.memo(({ 
  mov, 
  materiais, 
  clientes, 
  onView, 
  onEdit, 
  onDelete, 
  hasEditPermission, 
  hasDeletePermission 
}) => {
  const material = useMemo(() => materiais.find(m => m.id === mov.material_id), [materiais, mov.material_id]);
  const cliente = useMemo(() => clientes.find(c => c.id === mov.ponto_venda_id), [clientes, mov.ponto_venda_id]);

  const getTipoColor = (tipo) => {
    switch (tipo) {
      case 'Entrada': return 'bg-green-100 text-green-700';
      case 'Saída': return 'bg-red-100 text-red-700';
      case 'Ajuste': return 'bg-yellow-100 text-yellow-700';
      case 'Saldo Inicial': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getTipoIcon = (tipo) => {
    switch (tipo) {
      case 'Entrada': return <TrendingUp className="w-4 h-4" />;
      case 'Saída': return <TrendingDown className="w-4 h-4" />;
      case 'Ajuste': return <RotateCcw className="w-4 h-4" />;
      case 'Saldo Inicial': return <RotateCcw className="w-4 h-4" />;
      default: return <RotateCcw className="w-4 h-4" />;
    }
  };

  return (
    <TableRow className="block md:table-row mb-4 p-4 border border-slate-200 rounded-xl shadow-sm bg-white hover:shadow-md transition-all md:border-b md:border-l-0 md:border-r-0 md:border-t-0 md:shadow-none md:p-0 md:rounded-none hover:bg-slate-50/50">
      <TableCell className="flex justify-between items-center md:table-cell p-0 md:px-6 md:py-4 md:text-left text-right border-b md:border-b-0 pb-2 md:pb-4">
        <span className="font-semibold md:hidden mr-2 text-slate-600">Data/Hora:</span>
        <span className="font-mono text-sm text-slate-700">
          {format(new Date(mov.data_movimentacao), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
        </span>
      </TableCell>
      <TableCell className="flex justify-between items-start md:table-cell p-0 md:px-6 md:py-4 md:text-left text-right border-b md:border-b-0 pb-2 md:pb-4">
        <span className="font-semibold md:hidden mr-2 text-slate-600">Material:</span>
        <div className="md:text-left">
          <p className="font-medium text-sm text-slate-800 max-w-xs">
            {material?.codigo_material}
          </p>
          <p className="text-xs text-slate-500 truncate max-w-xs">
            {material?.descricao_material}
          </p>
        </div>
      </TableCell>
      <TableCell className="flex justify-between items-center md:table-cell p-0 md:px-6 md:py-4 md:text-left text-right border-b md:border-b-0 pb-2 md:pb-4">
        <span className="font-semibold md:hidden mr-2 text-slate-600">Tipo:</span>
        <Badge className={`${getTipoColor(mov.tipo_movimentacao)} flex items-center gap-1 w-fit rounded-lg text-xs`}>
          {getTipoIcon(mov.tipo_movimentacao)}
          {mov.tipo_movimentacao}
        </Badge>
      </TableCell>
      <TableCell className="flex justify-between items-center md:table-cell p-0 md:px-6 md:py-4 md:text-right text-right border-b md:border-b-0 pb-2 md:pb-4">
        <span className="font-semibold md:hidden mr-2 text-slate-600">Quantidade:</span>
        <span className={`font-semibold text-lg ${
          mov.tipo_movimentacao === 'Entrada' ? 'text-green-600' :
          mov.tipo_movimentacao === 'Saída' ? 'text-red-600' : 'text-yellow-600'
        }`}>
          {mov.tipo_movimentacao === 'Entrada' ? '+' :
           mov.tipo_movimentacao === 'Saída' ? '-' : '='}{mov.quantidade}
        </span>
      </TableCell>
      <TableCell className="flex justify-between items-center md:table-cell p-0 md:px-6 md:py-4 md:text-left text-right border-b md:border-b-0 pb-2 md:pb-4">
        <span className="font-semibold md:hidden mr-2 text-slate-600">Usuário:</span>
        <span className="text-sm text-slate-700">
          {mov.usuario_nome}
        </span>
      </TableCell>
      <TableCell className="flex justify-between items-center md:table-cell p-0 md:px-6 md:py-4 md:text-left text-right border-b md:border-b-0 pb-2 md:pb-4">
        <span className="font-semibold md:hidden mr-2 text-slate-600">PDV:</span>
        <span className="text-sm text-slate-600 truncate max-w-xs">
          {cliente?.fantasyName || '-'}
        </span>
      </TableCell>
      <TableCell className="flex justify-between items-center md:table-cell p-0 md:px-6 md:py-4 md:text-left text-right border-b md:border-b-0 pb-2 md:pb-4">
        <span className="font-semibold md:hidden mr-2 text-slate-600">Obs:</span>
        <span className="text-sm text-slate-600 truncate max-w-xs">
          {mov.observacoes || '-'}
        </span>
      </TableCell>
      {(hasEditPermission || hasDeletePermission) && (
        <TableCell className="p-0 md:px-6 md:py-4 pt-3 border-t-2 md:border-t-0 md:border-b-0">
          <div className="flex items-center justify-start md:justify-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onView(mov)}
              title="Visualizar Detalhes"
              className="flex-1 md:flex-none hover:bg-purple-100/50 text-purple-700 rounded-lg text-xs"
            >
              <Eye className="w-4 h-4 mr-1" /><span className="hidden md:inline">Ver</span>
            </Button>
            {hasEditPermission && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onEdit(mov)}
                title="Editar Movimentação"
                className="flex-1 md:flex-none hover:bg-slate-200/50 text-slate-700 rounded-lg text-xs"
              >
                <Edit className="w-4 h-4 mr-1" /><span className="hidden md:inline">Editar</span>
              </Button>
            )}
            {hasDeletePermission && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onDelete(mov)}
                title="Excluir Movimentação"
                className="flex-1 md:flex-none hover:bg-red-100/50 text-red-700 rounded-lg text-xs"
              >
                <Trash2 className="w-4 h-4 mr-1" /><span className="hidden md:inline">Excluir</span>
              </Button>
            )}
          </div>
        </TableCell>
      )}
    </TableRow>
  );
});

export default function GestaoDeLancamentos() {
  const { getDisplayName } = useUserNicknames();
  
  // Estados principais
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [filteredMovimentacoes, setFilteredMovimentacoes] = useState([]);
  const [materiais, setMateriais] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [userRevendas, setUserRevendas] = useState([]);
  const [selectedRevendaId, setSelectedRevendaId] = useState('');
  const [selectedPontoVenda, setSelectedPontoVenda] = useState(null);
  const [userTipo, setUserTipo] = useState(null);

  // Estados para paginação
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(25); // 25 itens por página para melhor performance em tabelas compactas

  // Estados para edição
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingMovimentacao, setEditingMovimentacao] = useState(null);

  // Estados para visualização
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewingMovimentacao, setViewingMovimentacao] = useState(null);

  // Filtros com debounce
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    tipo_movimentacao: 'all',
    material_id: 'all',
    usuario_id: 'all'
  });

  // Debounce nos filtros para evitar muitas requisições
  const debouncedFilters = useDebounce(filters, 300);

  // Persistência do formulário de nova movimentação
  const [novaMovimentacao, setNovaMovimentacao, clearNovaMovimentacao] = useFormPersistence('gestao-lancamentos-nova-movimentacao', {
    data_movimentacao: new Date().toISOString().slice(0, 16),
    tipo_movimentacao: 'Entrada',
    ponto_venda_id: null,
    observacoes: '',
    itens: []
  });

  // Persistência do item sendo adicionado
  const [novoItem, setNovoItem, clearNovoItem] = useFormPersistence('gestao-lancamentos-novo-item', {
    material_id: '',
    quantidade: 0
  });

  // Cache dos dados principais em localStorage
  const cacheData = useCallback((key, data) => {
    try {
      localStorage.setItem(`cache-${key}`, JSON.stringify({
        data,
        timestamp: Date.now(),
        ttl: 5 * 60 * 1000 // 5 minutos de TTL
      }));
    } catch (error) {
      console.warn('Erro ao cachear dados:', error);
    }
  }, []);

  const getCachedData = useCallback((key) => {
    try {
      const cached = localStorage.getItem(`cache-${key}`);
      if (cached) {
        const { data, timestamp, ttl } = JSON.parse(cached);
        if (Date.now() - timestamp < ttl) {
          return data;
        }
        localStorage.removeItem(`cache-${key}`);
      }
    } catch (error) {
      console.warn('Erro ao recuperar cache:', error);
    }
    return null;
  }, []);

  // Opções para os selects pesquisáveis - Adaptadas para o SearchableComboBox
  const materialOptions = useMemo(() =>
    materiais.map(m => ({
        value: m.id,
        label: m.descricao_material,
        subtitle: `${m.codigo_material} - ${m.tipo_material}`
    })), [materiais]);

  const clienteOptions = useMemo(() => [
    { value: null, label: 'Nenhum PDV' },
    ...clientes.map(c => ({
        value: c.id,
        label: c.fantasyName,
        subtitle: `${c.codeERP} - ${c.city}/${c.state}`
    }))
  ], [clientes]);

  // Sistema de verificação de permissões MEMOIZADO
  const hasPermission = useCallback((action) => {
    if (!currentUser) return false;
    if (currentUser.role === 'admin' || currentUser.tipo_usuario === "Administrador") return true;

    const userPermission = currentUser.permissoes?.GestaoDeLancamentos?.[action];
    if (userPermission !== undefined) {
        return userPermission;
    }

    const tipoPermission = userTipo?.permissoes?.GestaoDeLancamentos?.[action];
    if (tipoPermission !== undefined) {
        return tipoPermission;
    }
    
    if (currentUser.tipo_usuario === 'Trade' || currentUser.tipo_usuario === 'Trade Marketing') {
      return true; 
    }

    return false;
  }, [currentUser, userTipo]);

  const loadDataForRevendaFromAPI = useCallback(async () => {
    if (!selectedRevendaId) return;
    console.log('Buscando dados da revenda da API...');
    try {
      const [movData, matData, clientsData] = await Promise.all([
        EstoqueMovimentacao.filter({ revenda_id: selectedRevendaId }, '-data_movimentacao'),
        MaterialMerch.list(),
        Client.filter({ revendaId: selectedRevendaId }),
      ]);

      setMovimentacoes(movData);
      setMateriais(matData);
      setClientes(clientsData);

      // Cache os dados
      cacheData(`revenda-${selectedRevendaId}`, { // Changed cache key here
        movimentacoes: movData,
        materiais: matData,
        clientes: clientsData
      });

    } catch (error) {
      console.error("Erro ao carregar dados da API:", error);
    }
  }, [selectedRevendaId, cacheData]);

  // Carregamento de dados otimizado com cache
  const loadDataForRevenda = useCallback(async () => {
    if (!selectedRevendaId) {
      setMovimentacoes([]);
      setMateriais([]);
      setClientes([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      
      // Tentar carregar do cache primeiro
      const cacheKey = `revenda-${selectedRevendaId}`; // Changed cache key here
      const cachedData = getCachedData(cacheKey);
      
      if (cachedData) {
        console.log('Carregando dados do cache...');
        setMovimentacoes(cachedData.movimentacoes);
        setMateriais(cachedData.materiais);
        setClientes(cachedData.clientes);
        setLoading(false);
        
        // Carregar dados atualizados em background
        setTimeout(() => {
          loadDataForRevendaFromAPI();
        }, 100);
        return;
      }
      
      await loadDataForRevendaFromAPI();
      
    } catch (error) {
      console.error("Erro ao carregar dados da revenda:", error);
    } finally {
      setLoading(false);
    }
  }, [selectedRevendaId, getCachedData, loadDataForRevendaFromAPI]);

  // Carregamento inicial otimizado
  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const userData = await User.me();
      setCurrentUser(userData);

      let tipoData = null;
      if (userData && userData.tipo_usuario) {
        const tipos = await TipoUsuario.filter({ nome: userData.tipo_usuario });
        if (tipos.length > 0) {
          tipoData = tipos[0];
          setUserTipo(tipoData);
        }
      }

      const canView = (user, tipo) => {
        if (!user) return false;
        if (user.role === 'admin' || user.tipo_usuario === 'Administrador') return true;
        const userPerm = user.permissoes?.GestaoDeLancamentos?.visualizar;
        if (userPerm !== undefined) return userPerm;
        const tipoPerm = tipo?.permissoes?.GestaoDeLancamentos?.visualizar;
        if (tipoPerm !== undefined) return tipoPerm;
        if (user.tipo_usuario === 'Trade' || user.tipo_usuario === 'Trade Marketing') return true;
        return false;
      };

      if (!canView(userData, tipoData)) {
        console.error("Usuário sem permissão para acessar Gestão de Lançamentos");
        setLoading(false);
        return;
      }
      
      try {
        const usersData = await User.list();
        setUsers(usersData);
      } catch (userError) {
        console.warn("Usuário não tem permissão para listar outros usuários. Filtro por usuário será desabilitado.", userError);
        setUsers([]);
      }

      const isAdmin = userData.role === 'admin' || userData.tipo_usuario === 'Administrador';

      if (isAdmin) {
        try {
          const allRevendas = await Revenda.list();
          const sortedRevendas = allRevendas.sort((a, b) => a.name.localeCompare(b.name));
          setUserRevendas(sortedRevendas);
          if (sortedRevendas.length > 0) {
            setSelectedRevendaId(sortedRevendas[0].id);
          } else {
            setSelectedRevendaId('');
          }
        } catch (revendaError) {
          console.error("Erro ao carregar revendas:", revendaError);
          setUserRevendas([]);
          setSelectedRevendaId('');
        }
      } else {
        if (userData.revendaIds && Array.isArray(userData.revendaIds) && userData.revendaIds.length > 0) {
          const validRevendaIds = userData.revendaIds.filter(id => typeof id === 'string' && id.trim() !== '');
          if (validRevendaIds.length > 0) {
            const revendasPromises = validRevendaIds.map(id => Revenda.get(id).catch(e => {
              console.warn(`Erro ao buscar revenda ${id}:`, e);
              return null;
            }));
            const revendasData = (await Promise.all(revendasPromises)).filter(Boolean);
            setUserRevendas(revendasData);
            if (revendasData.length > 0) {
              setSelectedRevendaId(revendasData[0].id);
            } else {
              setSelectedRevendaId('');
            }
          } else {
            setUserRevendas([]);
            setSelectedRevendaId('');
          }
        } else if (userData.revendaId && typeof userData.revendaId === 'string' && userData.revendaId.trim() !== '') {
          try {
            const revendaData = await Revenda.get(userData.revendaId);
            setUserRevendas([revendaData]);
            setSelectedRevendaId(revendaData.id);
          } catch (revendaError) {
            console.error("Erro ao buscar revenda do usuário:", revendaError);
            setUserRevendas([]);
            setSelectedRevendaId('');
          }
        } else {
          setUserRevendas([]);
          setSelectedRevendaId('');
        }
      }
    } catch (error) {
      console.error("Erro ao carregar dados iniciais:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Effects
  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    if (selectedRevendaId) {
      loadDataForRevenda();
    }
  }, [selectedRevendaId, loadDataForRevenda]);

  // Aplicação de filtros com debounce
  const applyFilters = useCallback(() => {
    let filtered = [...movimentacoes];

    if (debouncedFilters.startDate) {
      const startDate = new Date(debouncedFilters.startDate);
      filtered = filtered.filter(mov => new Date(mov.data_movimentacao).setHours(0, 0, 0, 0) >= startDate.setHours(0, 0, 0, 0));
    }
    if (debouncedFilters.endDate) {
      const endDate = new Date(debouncedFilters.endDate);
      filtered = filtered.filter(mov => new Date(mov.data_movimentacao).setHours(23, 59, 59, 999) <= endDate.setHours(23, 59, 59, 999));
    }
    if (debouncedFilters.tipo_movimentacao !== 'all') {
      filtered = filtered.filter(mov => mov.tipo_movimentacao === debouncedFilters.tipo_movimentacao);
    }
    if (debouncedFilters.material_id !== 'all') {
      filtered = filtered.filter(mov => mov.material_id === debouncedFilters.material_id);
    }
    if (debouncedFilters.usuario_id !== 'all') {
      filtered = filtered.filter(mov => mov.usuario_id === debouncedFilters.usuario_id);
    }

    setFilteredMovimentacoes(filtered);
    setCurrentPage(1); // Reset para primeira página quando filtrar
  }, [movimentacoes, debouncedFilters]);

  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

  // Dados paginados
  const paginatedMovimentacoes = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredMovimentacoes.slice(startIndex, endIndex);
  }, [filteredMovimentacoes, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredMovimentacoes.length / itemsPerPage);

  const updateEstoqueRevenda = async (materialId, type, quantity, revendaId, originalMovimentacao = null, isReversion = false) => {
    const estoqueRevendaList = await EstoqueRevenda.filter({
      material_id: materialId,
      revenda_id: revendaId
    });
    let estoqueRevenda = estoqueRevendaList.length > 0 ? estoqueRevendaList[0] : null;
    let novoEstoque = estoqueRevenda ? estoqueRevenda.estoque_atual : 0;

    if (isReversion) { // Used for deletion
      if (type === 'Entrada') {
        novoEstoque -= quantity;
      } else if (type === 'Saída') {
        novoEstoque += quantity;
      }
      // For 'Ajuste'/'Saldo Inicial' reversion during deletion:
      // Deleting an Ajuste/Saldo Inicial record means it never happened.
      // However, if 'Ajuste'/'Saldo Inicial' sets the stock to a specific value, "reverting" it doesn't mean +/-.
      // A more complex system would require a full stock ledger to rebuild historical states.
      // For now, consistent with existing 'Ajuste' deletion, no specific quantity adjustment here.
    } else if (originalMovimentacao) { // Used for update
      // 1. Revert original movement's effect (on its original material)
      if (originalMovimentacao.material_id === materialId) { // Only revert if material is the same
        if (originalMovimentacao.tipo_movimentacao === 'Entrada') {
          novoEstoque -= originalMovimentacao.quantidade;
        } else if (originalMovimentacao.tipo_movimentacao === 'Saída') {
          novoEstoque += originalMovimentacao.quantidade;
        }
        // If original was Ajuste/Saldo Inicial, its previous impact is conceptually overwritten by the new operation.
      } else {
        // If material changed during update, revert old material's stock
        const oldMaterialStockList = await EstoqueRevenda.filter({ material_id: originalMovimentacao.material_id, revenda_id: revendaId });
        let oldMaterialStock = oldMaterialStockList.length > 0 ? oldMaterialStockList[0] : null;
        if (oldMaterialStock) {
            let tempOldMaterialStock = oldMaterialStock.estoque_atual;
            if (originalMovimentacao.tipo_movimentacao === 'Entrada') {
                tempOldMaterialStock -= originalMovimentacao.quantidade;
            } else if (originalMovimentacao.tipo_movimentacao === 'Saída') {
                tempOldMaterialStock += originalMovimentacao.quantidade;
            }
            await EstoqueRevenda.update(oldMaterialStock.id, { estoque_atual: Math.max(0, tempOldMaterialStock) });
        }
      }

      // 2. Apply new movement's effect
      if (type === 'Entrada') {
        novoEstoque += quantity;
      } else if (type === 'Saída') {
        novoEstoque -= quantity;
      } else { // Ajuste or Saldo Inicial
        novoEstoque = quantity; // New Ajuste/Saldo Inicial sets stock directly
      }

    } else { // Used for creation (initial save)
      if (type === 'Entrada') {
        novoEstoque += quantity;
      } else if (type === 'Saída') {
        novoEstoque -= quantity;
      } else { // Ajuste or Saldo Inicial
        novoEstoque = quantity;
      }
    }

    if (novoEstoque < 0) novoEstoque = 0; // Prevent negative stock

    if (estoqueRevenda) {
      await EstoqueRevenda.update(estoqueRevenda.id, { estoque_atual: novoEstoque });
    } else {
      await EstoqueRevenda.create({
        material_id: materialId,
        revenda_id: revendaId,
        estoque_atual: novoEstoque
      });
    }
  };

  // Nova função para adicionar item à lista
  const handleAdicionarItem = () => {
    if (!novoItem.material_id || novoItem.quantidade <= 0) {
      alert('Selecione um material e informe uma quantidade válida.');
      return;
    }

    // Verificar se o material já foi adicionado
    const materialJaAdicionado = novaMovimentacao.itens.some(item => item.material_id === novoItem.material_id);
    if (materialJaAdicionado) {
      alert('Este material já foi adicionado à lista.');
      return;
    }

    const material = materiais.find(m => m.id === novoItem.material_id);
    
    setNovaMovimentacao(prev => ({
      ...prev,
      itens: [...prev.itens, {
        ...novoItem,
        material_codigo: material?.codigo_material,
        material_descricao: material?.descricao_material,
        quantidade: parseInt(novoItem.quantidade)
      }]
    }));

    // Resetar o formulário de novo item
    setNovoItem({
      material_id: '',
      quantidade: 0
    });
  };

  // Nova função para remover item da lista
  const handleRemoverItem = (index) => {
    setNovaMovimentacao(prev => ({
      ...prev,
      itens: prev.itens.filter((_, i) => i !== index)
    }));
  };

  const resetNovaMovimentacao = useCallback(() => {
    const initialState = {
      data_movimentacao: new Date().toISOString().slice(0, 16),
      tipo_movimentacao: 'Entrada',
      ponto_venda_id: null,
      observacoes: '',
      itens: []
    };
    setNovaMovimentacao(initialState);
    clearNovaMovimentacao();
    
    const initialItem = {
      material_id: '',
      quantidade: 0
    };
    setNovoItem(initialItem);
    clearNovoItem();
    
    setSelectedPontoVenda(null);
  }, [setNovaMovimentacao, clearNovaMovimentacao, setNovoItem, clearNovoItem]);

  const handleSaveMovimentacao = async () => {
    if (!hasPermission('criar')) {
      alert('Você não tem permissão para criar movimentações.');
      return;
    }
    if (!selectedRevendaId) {
      console.error("Nenhuma revenda selecionada.");
      alert('Por favor, selecione uma revenda.');
      return;
    }

    if (novaMovimentacao.itens.length === 0) {
      alert('Adicione pelo menos um material à movimentação.');
      return;
    }

    if (!novaMovimentacao.tipo_movimentacao) {
      alert('Por favor, selecione o tipo de movimentação.');
      return;
    }

    try {
      // Criar uma movimentação para cada material
      const movimentacoesPromises = novaMovimentacao.itens.map(async (item) => {
        const movimentacaoData = {
                            material_id: item.material_id,
                            data_movimentacao: new Date(novaMovimentacao.data_movimentacao).toISOString(),
                            tipo_movimentacao: novaMovimentacao.tipo_movimentacao,
                            quantidade: item.quantidade,
                            usuario_id: currentUser.id,
                            usuario_nome: currentUser.full_name,
                            usuario_apelido: currentUser.apelido || '',
                            revenda_id: selectedRevendaId,
                            ponto_venda_id: novaMovimentacao.ponto_venda_id === '' ? null : novaMovimentacao.ponto_venda_id,
                            observacoes: novaMovimentacao.observacoes
                          };

        // Criar a movimentação
        const movimentacaoCriada = await EstoqueMovimentacao.create(movimentacaoData);

        // Atualizar o estoque
        await updateEstoqueRevenda(
          item.material_id,
          novaMovimentacao.tipo_movimentacao,
          item.quantidade,
          selectedRevendaId
        );

        return movimentacaoCriada;
      });

      await Promise.all(movimentacoesPromises);

      resetNovaMovimentacao();
      setIsModalOpen(false);
      loadDataForRevenda(); // Refresh data and cache
      
      const totalItens = novaMovimentacao.itens.length;
      alert(`${totalItens} movimentação(ões) criada(s) com sucesso!`);
      
    } catch (error) {
      console.error("Erro ao salvar movimentações:", error);
      alert('Erro ao salvar movimentações.');
    }
  };

  const handleEditMovimentacao = (movimentacao) => {
    if (!hasPermission('editar')) {
      alert('Você não tem permissão para editar movimentações.');
      return;
    }
    setEditingMovimentacao(movimentacao);
    setNovaMovimentacao({ // When editing, novaMovimentacao is temporarily re-purposed for a single item
      material_id: movimentacao.material_id,
      quantidade: movimentacao.quantidade,
      tipo_movimentacao: movimentacao.tipo_movimentacao,
      // Format to YYYY-MM-DDTHH:mm for datetime-local input
      data_movimentacao: format(new Date(movimentacao.data_movimentacao), "yyyy-MM-dd'T'HH:mm"),
      // Ensure ponto_venda_id is null if it's an empty string from old data
      ponto_venda_id: movimentacao.ponto_venda_id === '' ? null : movimentacao.ponto_venda_id,
      observacoes: movimentacao.observacoes,
      itens: [] // Ensure items is empty for single-item edit context
    });
    // Find PDV based on possibly null/empty string ID
    const pdv = clientes.find(c => c.id === movimentacao.ponto_venda_id);
    setSelectedPontoVenda(pdv || null);
    setIsEditModalOpen(true);
  };

  const handleUpdateMovimentacao = async () => {
    if (!hasPermission('editar')) {
      alert('Você não tem permissão para atualizar movimentações.');
      return;
    }
    if (!editingMovimentacao || !selectedRevendaId) {
      console.error("No movimentation selected for update or no revenda selected.");
      alert('Nenhuma movimentação selecionada para atualização ou nenhuma revenda selecionada.');
      return;
    }

    // When updating, we refer to novaMovimentacao's single-item properties
    const quantity = parseInt(novaMovimentacao.quantidade);
    if (!novaMovimentacao.material_id || isNaN(quantity) || quantity < 0 || !novaMovimentacao.tipo_movimentacao) {
      alert('Por favor, preencha todos os campos obrigatórios (Material, Quantidade, Tipo). A Quantidade deve ser um número não negativo.');
      return;
    }

    try {
      // Update the movement record
      await EstoqueMovimentacao.update(editingMovimentacao.id, {
        material_id: novaMovimentacao.material_id,
        tipo_movimentacao: novaMovimentacao.tipo_movimentacao,
        quantidade: quantity,
        data_movimentacao: new Date(novaMovimentacao.data_movimentacao).toISOString(),
        usuario_id: currentUser.id, // Ensure current user is recorded as updater
        usuario_nome: currentUser.full_name,
        usuario_apelido: currentUser.apelido || '',
        revenda_id: selectedRevendaId,
        // Ensure ponto_venda_id is null if not selected
        ponto_venda_id: novaMovimentacao.ponto_venda_id === '' ? null : novaMovimentacao.ponto_venda_id,
        observacoes: novaMovimentacao.observacoes
      });

      // Update stock, considering the original state and new state
      await updateEstoqueRevenda(
        novaMovimentacao.material_id,
        novaMovimentacao.tipo_movimentacao,
        quantity,
        selectedRevendaId,
        editingMovimentacao // Pass original movimentation to calculate delta
      );
      
      resetNovaMovimentacao();
      setIsEditModalOpen(false);
      setEditingMovimentacao(null);
      loadDataForRevenda(); // Refresh data and cache
      alert('Movimentação atualizada com sucesso!');
    } catch (error) {
      console.error("Erro ao atualizar movimentação:", error);
      alert('Erro ao atualizar movimentação.');
    }
  };

  const handleDeleteMovimentacao = async (movimentacao) => {
    if (!hasPermission('excluir')) {
      alert('Você não tem permissão para excluir movimentações.');
      return;
    }
    if (window.confirm('Tem certeza que deseja excluir esta movimentação? Esta ação é irreversível e ajustará o estoque.')) {
      try {
        await EstoqueMovimentacao.delete(movimentacao.id);
        
        // Revert the impact on stock: treat original as reverse of its type
        // For 'Ajuste' or 'Saldo Inicial', the type remains the same as there's no direct "reverse" operation.
        const reverseType = movimentacao.tipo_movimentacao === 'Entrada' ? 'Saída' : 
                           movimentacao.tipo_movimentacao === 'Saída' ? 'Entrada' : movimentacao.tipo_movimentacao; 
        
        await updateEstoqueRevenda(movimentacao.material_id, reverseType, movimentacao.quantidade, selectedRevendaId, null, true);
        
        loadDataForRevenda(); // Refresh data and cache
        alert('Movimentação excluída com sucesso!');
      } catch (error) {
        console.error("Erro ao excluir movimentação:", error);
        alert('Erro ao excluir movimentação.');
      }
    }
  };

  const handleViewMovimentacao = (movimentacao) => {
    setViewingMovimentacao(movimentacao);
    setIsViewModalOpen(true);
  };

  const resetFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      tipo_movimentacao: 'all',
      material_id: 'all',
      usuario_id: 'all'
    });
  };

  const getTipoColor = (tipo) => {
    switch (tipo) {
      case 'Entrada': return 'bg-green-100 text-green-700';
      case 'Saída': return 'bg-red-100 text-red-700';
      case 'Ajuste': return 'bg-yellow-100 text-yellow-700';
      case 'Saldo Inicial': return 'bg-blue-100 text-blue-700'; // New color for Saldo Inicial
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getTipoIcon = (tipo) => {
    switch (tipo) {
      case 'Entrada': return <TrendingUp className="w-4 h-4" />;
      case 'Saída': return <TrendingDown className="w-4 h-4" />;
      case 'Ajuste': return <RotateCcw className="w-4 h-4" />;
      case 'Saldo Inicial': return <RotateCcw className="w-4 h-4" />; // Reusing RotateCcw for Saldo Inicial
      default: return <RotateCcw className="w-4 h-4" />;
    }
  };

  const handlePontoVendaChange = (pontoVendaId) => {
    // pontoVendaId will be null if 'Nenhum' is selected
    const pdv = clientes.find(c => c.id === pontoVendaId);
    setSelectedPontoVenda(pdv || null);
    setNovaMovimentacao(prev => ({ ...prev, ponto_venda_id: pontoVendaId }));
  };

  // Contar filtros ativos para mobile
  const activeFiltersCount = useMemo(() => {
    return Object.values(filters).filter(value => value && value !== '' && value !== 'all').length;
  }, [filters]);
  
  // Criar array de filtros ativos para mobile
  const activeFiltersArray = useMemo(() => {
    const labels = {
      startDate: 'Data Inicial',
      endDate: 'Data Final',
      tipo_movimentacao: 'Tipo',
      material_id: 'Material',
      usuario_id: 'Usuário'
    };

    return Object.entries(filters)
     .filter(([key, value]) => value && value !== '' && value !== 'all')
     .map(([key, value]) => {
       let displayValue = String(value);
       if (key === 'material_id') {
         const material = materiais.find(m => m.id === value);
         displayValue = material ? `${material.codigo_material} - ${material.descricao_material}` : 'Desconhecido';
       } else if (key === 'usuario_id') {
         const user = users.find(u => u.id === value);
         displayValue = user ? getDisplayName(user.full_name, user.apelido) : 'Desconhecido';
       } else if (key === 'startDate' || key === 'endDate') {
         try {
           displayValue = format(new Date(value), 'dd/MM/yyyy', { locale: ptBR });
         } catch (e) {
           // If date is invalid, use raw value
         }
       }
       return {
         label: labels[key] || key,
         value: displayValue
       };
     });
  }, [filters, materiais, users]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <PageHeader
          icon={<FileText className="w-8 h-8 text-white" />}
          title="Gestão de Lançamentos"
          subtitle="Controle de movimentações de estoque"
        />
        <div className="max-w-7xl mx-auto p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-slate-200 rounded w-1/4"></div>
            <div className="h-64 bg-slate-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  // A verificação de permissão principal agora é feita durante o carregamento de dados.
  // Se o usuário não tiver permissão, o componente para de carregar e mostra uma tela branca.
  if (!loading && !hasPermission('visualizar')) {
    return (
      <div className="min-h-screen bg-slate-50">
        <PageHeader
          icon={<FileText className="w-8 h-8 text-white" />}
          title="Gestão de Lançamentos"
          subtitle="Controle de movimentações de estoque"
        />
        <div className="max-w-7xl mx-auto text-center py-20">
          <h2 className="text-2xl font-bold text-slate-800 mb-4">Acesso Negado</h2>
          <p className="text-slate-600">Você não tem permissão para visualizar esta página.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        icon={<FileText className="w-8 h-8 text-white" />}
        title="Gestão de Lançamentos"
        subtitle="Controle de movimentações de estoque"
      >
        <div className="flex flex-col md:flex-row items-end gap-4">
          {userRevendas.length > 0 && (
            <div className="min-w-64">
              <Label className="text-xs font-medium text-purple-200 mb-1 block">Revenda Ativa</Label>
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
          {hasPermission('criar') && (
            <Button
              onClick={() => {
                resetNovaMovimentacao();
                setIsModalOpen(true);
              }}
              className="bg-white text-purple-700 hover:bg-purple-50 h-10 text-sm px-6 gap-2 font-semibold"
              disabled={!selectedRevendaId}
            >
              <Plus className="w-4 h-4" />
              Nova Movimentação
            </Button>
          )}
        </div>
      </PageHeader>

      <div className="max-w-7xl mx-auto p-4 sm:p-6">
        {/* Filtros Mobile Otimizados */}
        <div className="md:hidden mb-6">
          <MobileFilters
            activeFiltersCount={activeFiltersCount}
            activeFilters={activeFiltersArray}
            onClearAll={resetFilters}
            onApply={() => {} /* Os filtros já são aplicados automaticamente */}
            title="Filtros de Movimentações"
          >
            <div className="space-y-4">
              <div>
                <Label htmlFor="mobile-start-date">Data Inicial</Label>
                <Input
                  id="mobile-start-date"
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="mobile-end-date">Data Final</Label>
                <Input
                  id="mobile-end-date"
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="mobile-tipo-movimentacao">Tipo</Label>
                <Select
                  value={filters.tipo_movimentacao}
                  onValueChange={(value) => setFilters(prev => ({ ...prev, tipo_movimentacao: value }))}
                >
                  <SelectTrigger id="mobile-tipo-movimentacao" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="Entrada">Entrada</SelectItem>
                    <SelectItem value="Saída">Saída</SelectItem>
                    <SelectItem value="Ajuste">Ajuste</SelectItem>
                    <SelectItem value="Saldo Inicial">Saldo Inicial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="mobile-material">Material</Label>
                <Select
                  value={filters.material_id}
                  onValueChange={(value) => setFilters(prev => ({ ...prev, material_id: value }))}
                >
                  <SelectTrigger id="mobile-material" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {materiais.map(material => (
                      <SelectItem key={material.id} value={material.id}>
                        {material.codigo_material} - {material.descricao_material}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {users.length > 0 && (
                <div>
                  <Label htmlFor="mobile-usuario">Usuário</Label>
                  <Select
                    value={filters.usuario_id}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, usuario_id: value }))}
                  >
                    <SelectTrigger id="mobile-usuario" className="mt-1">
                    <SelectValue placeholder="Todos" />
                    </SelectTrigger>
                    <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {users.map(user => (
                      <SelectItem key={user.id} value={user.id}>{getDisplayName(user.full_name, user.apelido)}</SelectItem>
                    ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </MobileFilters>
        </div>

        {/* Filtros Desktop Compactos */}
        <div className="hidden md:block mb-6 bg-white rounded-xl border border-purple-200 p-4 shadow-md">
          <div className="flex items-center gap-3 mb-4">
            <Filter className="w-4 h-4 text-purple-600" />
            <span className="text-sm font-semibold text-purple-700">Filtros</span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
            <div>
              <Label className="text-xs text-slate-700 block mb-1">Data Inicial</Label>
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                className="h-9 text-xs border-purple-200 focus:border-purple-500"
              />
            </div>
            <div>
              <Label className="text-xs text-slate-700 block mb-1">Data Final</Label>
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                className="h-9 text-xs border-purple-200 focus:border-purple-500"
              />
            </div>
            <div>
              <Label className="text-xs text-slate-700 block mb-1">Tipo</Label>
              <Select value={filters.tipo_movimentacao} onValueChange={(value) => setFilters(prev => ({ ...prev, tipo_movimentacao: value }))}>
                <SelectTrigger className="h-9 text-xs border-purple-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="Entrada">Entrada</SelectItem>
                  <SelectItem value="Saída">Saída</SelectItem>
                  <SelectItem value="Ajuste">Ajuste</SelectItem>
                  <SelectItem value="Saldo Inicial">Saldo Inicial</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-slate-700 block mb-1">Material</Label>
              <Select value={filters.material_id} onValueChange={(value) => setFilters(prev => ({ ...prev, material_id: value }))}>
                <SelectTrigger className="h-9 text-xs border-purple-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {materiais.map(material => (
                    <SelectItem key={material.id} value={material.id} className="text-xs">
                      {material.codigo_material}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" onClick={resetFilters} className="h-9 text-xs border-purple-200 text-purple-700 hover:bg-purple-50 mt-5">
              <RotateCcw className="w-3 h-3 mr-1" />
              Limpar
            </Button>
          </div>
        </div>

        {/* Tabela Compacta */}
        <div className="bg-white rounded-xl border border-purple-200 overflow-hidden shadow-md">
          {/* Header da Tabela */}
          <div className="bg-purple-50 border-b border-purple-200 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-purple-600" />
              <h3 className="text-sm font-semibold text-purple-900">
                Histórico de Movimentações
                <span className="text-purple-600 font-normal ml-2">({filteredMovimentacoes.length})</span>
              </h3>
            </div>
            {filteredMovimentacoes.length > 0 && (
              <div className="hidden sm:flex gap-4 text-xs">
                <div className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-green-600" />
                  <span className="font-semibold text-green-700">{filteredMovimentacoes.filter(m => m.tipo_movimentacao === 'Entrada').length}</span>
                  <span className="text-slate-600">Entradas</span>
                </div>
                <div className="flex items-center gap-1">
                  <TrendingDown className="w-3 h-3 text-red-600" />
                  <span className="font-semibold text-red-700">{filteredMovimentacoes.filter(m => m.tipo_movimentacao === 'Saída').length}</span>
                  <span className="text-slate-600">Saídas</span>
                </div>
              </div>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-purple-200 bg-purple-50">
                  <th className="text-left px-4 py-2 font-semibold text-purple-700 text-xs">Data/Hora</th>
                  <th className="text-left px-4 py-2 font-semibold text-purple-700 text-xs">Material</th>
                  <th className="text-left px-4 py-2 font-semibold text-purple-700 text-xs">Tipo</th>
                  <th className="text-right px-4 py-2 font-semibold text-purple-700 text-xs">Qtd.</th>
                  <th className="text-left px-4 py-2 font-semibold text-purple-700 text-xs">Usuário</th>
                  <th className="text-left px-4 py-2 font-semibold text-purple-700 text-xs hidden lg:table-cell">PDV</th>
                  <th className="text-left px-4 py-2 font-semibold text-purple-700 text-xs hidden xl:table-cell">Obs.</th>
                  <th className="text-center px-4 py-2 font-semibold text-purple-700 text-xs">Ações</th>
                </tr>
              </thead>
              <tbody>
                {paginatedMovimentacoes.length > 0 ? (
                  paginatedMovimentacoes.map((mov) => {
                    const material = materiais.find(m => m.id === mov.material_id);
                    const cliente = clientes.find(c => c.id === mov.ponto_venda_id);
                    const tipoColor = mov.tipo_movimentacao === 'Entrada' ? 'bg-green-100 text-green-700' :
                                    mov.tipo_movimentacao === 'Saída' ? 'bg-red-100 text-red-700' :
                                    'bg-yellow-100 text-yellow-700';
                    const tipoSign = mov.tipo_movimentacao === 'Entrada' ? '+' :
                                   mov.tipo_movimentacao === 'Saída' ? '-' : '=';

                    return (
                      <tr key={mov.id} className="border-b border-purple-100 hover:bg-purple-50/70 transition-all duration-200">
                        <td className="px-4 py-2 text-slate-700 font-mono text-xs">
                          {format(new Date(mov.data_movimentacao), 'dd/MM HH:mm', { locale: ptBR })}
                        </td>
                        <td className="px-4 py-2 text-slate-800">
                          <div className="text-xs font-medium">{material?.codigo_material}</div>
                          <div className="text-slate-500 text-xs truncate max-w-32">{material?.descricao_material}</div>
                        </td>
                        <td className="px-4 py-2">
                          <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${tipoColor}`}>
                            {mov.tipo_movimentacao === 'Entrada' && <TrendingUp className="w-3 h-3 mr-1" />}
                            {mov.tipo_movimentacao === 'Saída' && <TrendingDown className="w-3 h-3 mr-1" />}
                            {mov.tipo_movimentacao}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-right font-semibold text-slate-700">
                          <span className={mov.tipo_movimentacao === 'Entrada' ? 'text-green-600' : mov.tipo_movimentacao === 'Saída' ? 'text-red-600' : 'text-yellow-600'}>
                            {tipoSign}{mov.quantidade}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-slate-700 text-xs">{getDisplayName(mov.usuario_nome, mov.usuario_apelido)}</td>
                        <td className="px-4 py-2 text-slate-600 text-xs hidden lg:table-cell">{cliente?.fantasyName || '-'}</td>
                        <td className="px-4 py-2 text-slate-600 text-xs hidden xl:table-cell truncate max-w-32">{mov.observacoes || '-'}</td>
                        <td className="px-4 py-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button size="sm" variant="ghost" onClick={() => handleViewMovimentacao(mov)} className="h-7 w-7 p-0 text-purple-600 hover:bg-purple-100" title="Ver">
                              <Eye className="w-3 h-3" />
                            </Button>
                            {hasPermission('editar') && (
                              <Button size="sm" variant="ghost" onClick={() => handleEditMovimentacao(mov)} className="h-7 w-7 p-0 text-purple-600 hover:bg-purple-100" title="Editar">
                                <Edit className="w-3 h-3" />
                              </Button>
                            )}
                            {hasPermission('excluir') && (
                              <Button size="sm" variant="ghost" onClick={() => handleDeleteMovimentacao(mov)} className="h-7 w-7 p-0 text-red-600 hover:bg-red-100" title="Excluir">
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="8" className="px-4 py-12 text-center text-slate-500">
                      <FileText className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                      <p className="font-medium mb-1">Nenhuma movimentação encontrada</p>
                      <p className="text-xs">{Object.values(filters).some(f => f && f !== 'all') ? 'Ajuste os filtros' : 'Registre uma nova movimentação'}</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Paginação Compacta */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-purple-200 bg-purple-50 text-xs">
              <span className="text-purple-700">
                {((currentPage - 1) * itemsPerPage) + 1}–{Math.min(currentPage * itemsPerPage, filteredMovimentacoes.length)} de {filteredMovimentacoes.length}
              </span>
              <div className="flex gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="h-7 px-2 text-xs border-purple-200 text-purple-700 hover:bg-purple-100"
                >
                  ← Ant.
                </Button>
                <span className="px-2 py-1 bg-purple-200 text-purple-900 rounded text-xs font-medium">{currentPage}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="h-7 px-2 text-xs border-purple-200 text-purple-700 hover:bg-purple-100"
                >
                  Prox. →
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Nova Movimentação - Atualizado */}
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent 
            onPointerDownOutside={(e) => {
              if (e.target.closest('[data-radix-popper-content-wrapper]')) {
                e.preventDefault();
              }
            }}
            className="max-w-4xl max-h-[90vh] overflow-y-auto custom-scrollbar"
          >
            <DialogHeader>
              <DialogTitle className="flex items-center text-lg text-slate-900">
                <Plus className="w-5 h-5 mr-2 text-purple-600" />
                Nova Movimentação - Múltiplos Materiais
              </DialogTitle>
            </DialogHeader>

            <div className="grid gap-6 py-4">
              {/* Informações Gerais */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-100 rounded-lg">
                <div>
                  <Label htmlFor="data_movimentacao_new">Data e Hora *</Label>
                  <Input
                    id="data_movimentacao_new"
                    type="datetime-local"
                    value={novaMovimentacao.data_movimentacao}
                    onChange={(e) => setNovaMovimentacao(prev => ({ ...prev, data_movimentacao: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="tipo_movimentacao_new">Tipo de Movimentação *</Label>
                  <Select
                    value={novaMovimentacao.tipo_movimentacao}
                    onValueChange={(value) => setNovaMovimentacao(prev => ({ ...prev, tipo_movimentacao: value }))}
                  >
                    <SelectTrigger id="tipo_movimentacao_new">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Entrada">Entrada</SelectItem>
                      <SelectItem value="Saída">Saída</SelectItem>
                      <SelectItem value="Ajuste">Ajuste</SelectItem>
                      <SelectItem value="Saldo Inicial">Saldo Inicial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Ponto de Venda */}
              <div>
                <Label htmlFor="ponto_venda_id_new">Ponto de Venda (opcional)</Label>
                <SearchableComboBox
                  options={clienteOptions}
                  value={novaMovimentacao.ponto_venda_id}
                  onValueChange={(value) => {
                    const pdv = clientes.find(c => c.id === value);
                    setSelectedPontoVenda(pdv || null);
                    setNovaMovimentacao(prev => ({ ...prev, ponto_venda_id: value }));
                  }}
                  placeholder="Selecione um PDV..."
                  searchPlaceholder="Digite o nome ou código do PDV..."
                  className="mt-1"
                />
              </div>

              {/* Resumo do PDV (se selecionado) */}
              {selectedPontoVenda && (
                <div className="p-3 bg-slate-100 border border-slate-300 rounded-md">
                  <h4 className="text-sm font-medium text-slate-700 mb-2">PDV Selecionado</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                    <div><strong>Nome:</strong> {selectedPontoVenda.fantasyName}</div>
                    <div><strong>Código:</strong> {selectedPontoVenda.codeERP}</div>
                    <div><strong>Canal:</strong> {selectedPontoVenda.channel}</div>
                    <div><strong>Cidade:</strong> {selectedPontoVenda.city}/{selectedPontoVenda.state}</div>
                  </div>
                </div>
              )}

              {/* Adicionar Materiais */}
              <div className="border rounded-lg p-4">
                <h3 className="text-lg font-semibold mb-4 text-slate-800">Materiais da Movimentação</h3>

                {/* Formulário para adicionar novo item */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4 p-3 bg-purple-50 border border-purple-200 rounded-md">
                  <div>
                    <Label htmlFor="novo_material">Material *</Label>
                    <SearchableComboBox
                      options={materialOptions}
                      value={novoItem.material_id}
                      onValueChange={(value) => setNovoItem(prev => ({ ...prev, material_id: value }))}
                      placeholder="Selecione um material..."
                      searchPlaceholder="Digite código ou descrição..."
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="nova_quantidade">Quantidade *</Label>
                    <Input
                      id="nova_quantidade"
                      type="number"
                      value={novoItem.quantidade}
                      onChange={(e) => setNovoItem(prev => ({ ...prev, quantidade: e.target.value }))}
                      min="0"
                      className="mt-1"
                    />
                  </div>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      onClick={handleAdicionarItem}
                      className="bg-purple-600 hover:bg-purple-700 text-white w-full"
                      disabled={!novoItem.material_id || novoItem.quantidade <= 0}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar
                    </Button>
                  </div>
                </div>

                {/* Lista de itens adicionados */}
                {novaMovimentacao.itens.length > 0 ? (
                  <div className="space-y-2">
                    <h4 className="font-medium text-slate-700">Itens da Movimentação ({novaMovimentacao.itens.length})</h4>
                    {novaMovimentacao.itens.map((item, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-md">
                        <div className="flex-1">
                          <p className="font-medium text-sm">{item.material_codigo}</p>
                          <p className="text-xs text-slate-500">{item.material_descricao}</p>
                        </div>
                        <div className="text-center mx-4">
                          <p className="font-semibold text-lg">{item.quantidade}</p>
                          <p className="text-xs text-slate-500">unidades</p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoverItem(index)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500">
                    <Package className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                    <p>Nenhum material adicionado ainda</p>
                    <p className="text-sm">Use o formulário acima para adicionar materiais</p>
                  </div>
                )}
              </div>

              {/* Observações */}
              <div>
                <Label htmlFor="observacoes_new">Observações</Label>
                <Textarea
                  id="observacoes_new"
                  value={novaMovimentacao.observacoes}
                  onChange={(e) => setNovaMovimentacao(prev => ({ ...prev, observacoes: e.target.value }))}
                  placeholder="Descreva o motivo da movimentação..."
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsModalOpen(false)} className="w-full sm:w-auto border-slate-200">
                Cancelar
              </Button>
              <Button
                onClick={handleSaveMovimentacao}
                className="bg-purple-600 hover:bg-purple-700 text-white w-full sm:w-auto"
                disabled={!selectedRevendaId || !hasPermission('criar') || novaMovimentacao.itens.length === 0}
              >
                Salvar {novaMovimentacao.itens.length > 0 ? `${novaMovimentacao.itens.length} Movimentação(ões)` : 'Movimentação'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal Editar Movimentação */}
        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
          <DialogContent 
            onPointerDownOutside={(e) => {
              if (e.target.closest('[data-radix-popper-content-wrapper]')) {
                e.preventDefault();
              }
            }}
            className="max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar"
          >
            <DialogHeader>
              <DialogTitle className="flex items-center text-lg text-slate-900">
                <Edit className="w-5 h-5 mr-2 text-slate-600" />
                Editar Movimentação
              </DialogTitle>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="material_id_edit">Material *</Label>
                  <SearchableComboBox
                    options={materialOptions}
                    value={novaMovimentacao.material_id}
                    onValueChange={(value) => setNovaMovimentacao(prev => ({ ...prev, material_id: value }))}
                    placeholder="Selecione um material..."
                    searchPlaceholder="Digite o código ou descrição..."
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="tipo_movimentacao_edit">Tipo de Movimentação *</Label>
                  <Select
                    value={novaMovimentacao.tipo_movimentacao}
                    onValueChange={(value) => setNovaMovimentacao(prev => ({ ...prev, tipo_movimentacao: value }))}
                  >
                    <SelectTrigger id="tipo_movimentacao_edit">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Entrada">Entrada</SelectItem>
                      <SelectItem value="Saída">Saída</SelectItem>
                      <SelectItem value="Ajuste">Ajuste</SelectItem>
                      <SelectItem value="Saldo Inicial">Saldo Inicial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="data_movimentacao_edit">Data e Hora *</Label>
                  <Input
                    id="data_movimentacao_edit"
                    type="datetime-local"
                    value={novaMovimentacao.data_movimentacao}
                    onChange={(e) => setNovaMovimentacao(prev => ({ ...prev, data_movimentacao: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="quantidade_edit">Quantidade *</Label>
                  <Input
                    id="quantidade_edit"
                    type="number"
                    value={novaMovimentacao.quantidade}
                    onChange={(e) => setNovaMovimentacao(prev => ({ ...prev, quantidade: e.target.value }))}
                    min="0"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="ponto_venda_id_edit">Ponto de Venda (opcional)</Label>
                 <SearchableComboBox
                  options={clienteOptions}
                  value={novaMovimentacao.ponto_venda_id}
                  onValueChange={handlePontoVendaChange}
                  placeholder="Selecione um PDV..."
                  searchPlaceholder="Digite o nome ou código do PDV..."
                  className="mt-1"
                />
              </div>

              {/* Resumo do Ponto de Venda (for edit modal) */}
              {selectedPontoVenda && (
                <div className="p-3 bg-slate-100 border border-slate-300 rounded-md">
                  <h4 className="text-sm font-medium text-slate-700 mb-2">Resumo do PDV</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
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
                <Label htmlFor="observacoes_edit">Observações</Label>
                <Textarea
                  id="observacoes_edit"
                  value={novaMovimentacao.observacoes}
                  onChange={(e) => setNovaMovimentacao(prev => ({ ...prev, observacoes: e.target.value }))}
                  placeholder="Descreva o motivo da movimentação..."
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditModalOpen(false)} className="w-full sm:w-auto border-slate-200">
                Cancelar
              </Button>
              <Button
                onClick={handleUpdateMovimentacao}
                className="bg-slate-700 hover:bg-slate-800 text-white w-full sm:w-auto"
                disabled={!selectedRevendaId || !hasPermission('editar')}
              >
                Atualizar Movimentação
              </Button>
            </DialogFooter>
            </DialogContent>
            </Dialog>

            {/* Modal Visualizar Movimentação */}
            <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
            <DialogContent className="max-w-2xl">
            <DialogHeader className="bg-gradient-to-r from-purple-50 via-blue-50 to-purple-50 -mx-6 px-6 py-4 border-b border-purple-100">
              <DialogTitle className="flex items-center text-lg text-slate-900">
                <Eye className="w-5 h-5 mr-2 text-purple-600" />
                Detalhes da Movimentação
              </DialogTitle>
            </DialogHeader>

            {viewingMovimentacao && (
               <div className="space-y-3 py-4">
                {/* Seção Principal - Material - Destaque */}
                <div className="bg-blue-50 rounded-lg p-4 border-0">
                  <p className="text-xs font-semibold text-blue-600 mb-2 uppercase tracking-wider">Material</p>
                  <p className="font-bold text-lg text-slate-900">
                    {materiais.find(m => m.id === viewingMovimentacao.material_id)?.codigo_material || 'N/A'}
                  </p>
                  <p className="text-sm text-slate-600 mt-1">
                    {materiais.find(m => m.id === viewingMovimentacao.material_id)?.descricao_material || 'N/A'}
                  </p>
                </div>

                {/* Seção Movimento - Grid 2 colunas */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white rounded-lg p-4 border border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Data e Hora</p>
                    <p className="text-base font-semibold text-slate-900">
                      {format(new Date(viewingMovimentacao.data_movimentacao), 'dd/MM/yyyy', { locale: ptBR })}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {format(new Date(viewingMovimentacao.data_movimentacao), 'HH:mm', { locale: ptBR })}
                    </p>
                  </div>

                  <div className="bg-white rounded-lg p-4 border border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Tipo</p>
                    <Badge className={`${getTipoColor(viewingMovimentacao.tipo_movimentacao)} flex items-center gap-2 w-fit text-xs font-medium`}>
                      {getTipoIcon(viewingMovimentacao.tipo_movimentacao)}
                      {viewingMovimentacao.tipo_movimentacao}
                    </Badge>
                  </div>
                </div>

                {/* Quantidade Destaque - Pastel conforme tipo */}
                <div className={`rounded-lg p-4 border-0 ${
                  viewingMovimentacao.tipo_movimentacao === 'Entrada' ? 'bg-green-50' :
                  viewingMovimentacao.tipo_movimentacao === 'Saída' ? 'bg-red-50' : 'bg-yellow-50'
                }`}>
                  <p className={`text-xs font-semibold mb-2 uppercase tracking-wider ${
                    viewingMovimentacao.tipo_movimentacao === 'Entrada' ? 'text-green-600' :
                    viewingMovimentacao.tipo_movimentacao === 'Saída' ? 'text-red-600' : 'text-yellow-600'
                  }`}>Quantidade</p>
                  <p className={`font-bold text-2xl ${
                    viewingMovimentacao.tipo_movimentacao === 'Entrada' ? 'text-green-600' :
                    viewingMovimentacao.tipo_movimentacao === 'Saída' ? 'text-red-600' : 'text-yellow-600'
                  }`}>
                    {viewingMovimentacao.tipo_movimentacao === 'Entrada' ? '+' :
                     viewingMovimentacao.tipo_movimentacao === 'Saída' ? '-' : '='}{viewingMovimentacao.quantidade}
                  </p>
                </div>

                {/* Seção Responsáveis - Grid 2 colunas */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white rounded-lg p-4 border border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Usuário Responsável</p>
                    <p className="text-sm font-semibold text-slate-900">{getDisplayName(viewingMovimentacao.usuario_nome, viewingMovimentacao.usuario_apelido) || 'N/A'}</p>
                  </div>

                  <div className="bg-white rounded-lg p-4 border border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Ponto de Venda</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {clientes.find(c => c.id === viewingMovimentacao.ponto_venda_id)?.fantasyName || 'N/A'}
                    </p>
                    {viewingMovimentacao.ponto_venda_id && (
                      <p className="text-xs text-slate-400 mt-1">
                        {clientes.find(c => c.id === viewingMovimentacao.ponto_venda_id)?.codeERP || ''}
                      </p>
                    )}
                  </div>
                </div>

                {viewingMovimentacao.observacoes && (
                  <div className="bg-purple-50 rounded-lg p-4 border-0">
                    <p className="text-xs font-semibold text-purple-600 mb-2 uppercase tracking-wider">Observações</p>
                    <p className="text-sm text-slate-700">{viewingMovimentacao.observacoes}</p>
                  </div>
                )}

                {/* Seção Auditoria */}
                <div className="bg-slate-50 rounded-lg p-4 border-0">
                  <p className="text-xs font-semibold text-slate-600 mb-3 uppercase tracking-wider">Informações de Auditoria</p>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="space-y-2">
                      <div>
                        <p className="font-semibold text-slate-700">ID</p>
                        <p className="font-mono text-slate-500 break-all text-[10px] mt-0.5">{viewingMovimentacao.id}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-700">Data de Criação</p>
                        <p className="font-mono text-slate-500 mt-0.5">{format(new Date(viewingMovimentacao.created_date), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div>
                        <p className="font-semibold text-slate-700">Última Atualização</p>
                        <p className="font-mono text-slate-500 mt-0.5">{format(new Date(viewingMovimentacao.updated_date), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-700">Criado por</p>
                        <p className="font-mono text-slate-500 break-all text-[10px] mt-0.5">{viewingMovimentacao.created_by}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsViewModalOpen(false)}>
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}