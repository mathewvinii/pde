import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Client } from '@/entities/Client';
import { Revenda } from '@/entities/Revenda';
import { Canal } from '@/entities/Canal';
import { User } from '@/entities/User';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, UploadCloud, Filter, RotateCcw, Store, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from '@/components/ui/checkbox';

import ClientFormModal from '../components/pos/ClientFormModal';
import ClientCard from '../components/pos/ClientCard';
import ImportClientsModal from '../components/pos/ImportClientsModal';
import DeleteClientsModal from '../components/pos/DeleteClientsModal';
import { LazyLoadWrapper } from '../components/ui/LazyLoadWrapper';
import { VirtualizedList } from '../components/ui/VirtualizedList';
import { useDataCache } from '../components/hooks/useDataCache';

const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];
const CLIENTS_PER_PAGE = 20;

export default function PontosDeVendaPage() {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  // Explicit useState for data that was previously implicitly managed by useDataCache for the main display
  const [clients, setClients] = useState([]);
  const [allRevendas, setAllRevendas] = useState([]);
  const [allCanalFDSNames, setAllCanalFDSNames] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  
  const [filters, setFilters] = useState({
    searchTerm: '',
    state: '',
    revendaId: '', // Preserving this key as it's used in the Select component
    channel: '',
    status: '',
    // The outline suggested adding resaleName, salespersonName, prioritizationMatrix,
    // but these are not used in filtering logic or UI components in the provided code,
    // so they are omitted to maintain a functional component.
  });
  
  // Renamed variables as per outline
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null); // Renamed from selectedClientForForm
  const [expandedRevendas, setExpandedRevendas] = useState({});
  const [visibleCounts, setVisibleCounts] = useState({});
  
  const [selectedClients, setSelectedClients] = useState([]);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [clientToDelete, setClientToDelete] = useState(null);

  const { toast } = useToast();

  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

  // Debounce para o campo de pesquisa
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(filters.searchTerm);
    }, 400);

    return () => clearTimeout(timer);
  }, [filters.searchTerm]);

  // CACHE INTELIGENTE para dados auxiliares (Revendas e Canais)
  // These variables (cachedRevendas, cachedCanais) are used as fallback/initial values
  // in the `loadData` function, but the component's state (`allRevendas`, `allCanalFDSNames`)
  // will be set by the result of `loadData`.
  const { data: cachedRevendas } = useDataCache(
    'cache_revendas_ativas',
    () => Revenda.filter({ status: 'ativa' }),
    { ttl: 10 * 60 * 1000, maxItems: 50 } // 10 minutos, máximo 50 itens
  );

  const { data: cachedCanais } = useDataCache(
    'cache_canais',
    () => Canal.list(),
    { ttl: 15 * 60 * 1000, maxItems: 20 } // 15 minutos, máximo 20 itens
  );

  // loadData function replaces multiple useEffects for data fetching
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Buscar usuário sempre fresco
      const userData = await User.me();
      setCurrentUser(userData);

      // Usar dados em cache para revendas e canais se disponíveis, senão buscar.
      // O `setAllRevendas` e `setAllCanalFDSNames` atualizarão o estado do componente.
      const revendasData = cachedRevendas || await Revenda.filter({ status: 'ativa' });
      const canaisData = cachedCanais || await Canal.list();
      const usersData = await User.list(); // Usuários são sempre buscados frescos

      setAllRevendas(revendasData.sort((a, b) => a.name.localeCompare(b.name)));
      setAllCanalFDSNames([...new Set(canaisData.map(c => c.nome))].sort());
      setAllUsers(usersData);

      // CLIENTES: NUNCA usar cache, sempre buscar fresco do backend
      let clientsData = [];
      const userRevendaIds = userData.revendaIds || [];

      if (userData.tipo_usuario === 'Administrador') {
        clientsData = await Client.list('-fantasyName');
      } else if (userRevendaIds.length > 0) {
        const clientPromises = userRevendaIds.map(rid => 
          Client.filter({ revendaId: rid })
        );
        const clientArrays = await Promise.all(clientPromises);
        clientsData = clientArrays.flat();
      }

      setClients(clientsData.sort((a, b) => (a.fantasyName || '').localeCompare(b.fantasyName || '')));
      
    } catch (err) {
      console.error("Erro ao carregar dados:", err);
      setError(err.message || "Erro ao carregar dados");
      toast({
        title: "Erro",
        description: err.message || "Não foi possível carregar os dados",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false); // Garante que o loading é desativado em qualquer cenário
    }
  }, [cachedRevendas, cachedCanais, toast]); // Dependencies for useCallback

  // Efeito para carregar os dados iniciais
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Função para recarregar tudo (após criar/editar/excluir)
  const reloadAll = useCallback(() => {
    loadData();
    setSelectedClients([]); // Clear selection on reload
  }, [loadData]);

  const filteredClients = useMemo(() => {
    let result = [...clients]; // clients is now a state variable

    if (debouncedSearchTerm) {
      const term = debouncedSearchTerm.toLowerCase();
      result = result.filter(c =>
        c.fantasyName?.toLowerCase().includes(term) ||
        c.companyName?.toLowerCase().includes(term) ||
        c.codeERP?.toLowerCase().includes(term) ||
        c.city?.toLowerCase().includes(term)
      );
    }

    if (filters.state) {
      result = result.filter(c => c.state === filters.state);
    }

    if (filters.revendaId) {
      result = result.filter(c => c.revendaId === filters.revendaId);
    }

    if (filters.channel) {
      result = result.filter(c => c.channel === filters.channel);
    }

    if (filters.status) {
      result = result.filter(c => c.status === filters.status);
    }

    return result;
  }, [clients, debouncedSearchTerm, filters]); // Depends on `clients` state

  const filteredByResale = useMemo(() => {
    const grouped = {};
    
    // Ensure all Revendas appear, even if they have no clients.
    (allRevendas || []).forEach(revenda => {
      if (!grouped[revenda.id]) {
        grouped[revenda.id] = [];
      }
    });

    filteredClients.forEach(client => {
      const revendaId = client.revendaId || 'sem_revenda'; // Group clients without revendaId
      if (!grouped[revendaId]) {
        grouped[revendaId] = [];
      }
      grouped[revendaId].push(client);
    });

    return grouped;
  }, [filteredClients, allRevendas]); // Depends on `allRevendas` state

  const totalClients = filteredClients.length;

  const handleFilterChange = useCallback((key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters({
      searchTerm: '',
      state: '',
      revendaId: '',
      channel: '',
      status: '',
    });
  }, []);

  const handleAddClient = useCallback(() => {
    setEditingClient(null); // Renamed from setSelectedClientForForm
    setIsFormOpen(true); // Renamed from setIsFormModalOpen
  }, []);

  const handleEditClient = useCallback((client) => {
    setEditingClient(client); // Renamed from setSelectedClientForForm
    setIsFormOpen(true); // Renamed from setIsFormModalOpen
  }, []);

  const handleDeleteClient = useCallback((client) => {
    setClientToDelete(client);
    setIsDeleteModalOpen(true);
  }, []);

  const handleToggleRevenda = useCallback((revendaId) => {
    setExpandedRevendas(prev => ({
      ...prev,
      [revendaId]: !prev[revendaId]
    }));
  }, []);

  const handleShowMore = useCallback((revendaId) => {
    setVisibleCounts(prev => ({
      ...prev,
      [revendaId]: (prev[revendaId] || CLIENTS_PER_PAGE) + CLIENTS_PER_PAGE
    }));
  }, []);

  const handleSelectClient = useCallback((clientId) => {
    setSelectedClients(prev => {
      if (prev.includes(clientId)) {
        return prev.filter(id => id !== clientId);
      } else {
        return [...prev, clientId];
      }
    });
  }, []);

  const handleSelectAllInRevenda = useCallback((revendaId) => {
    const revendaClients = filteredByResale[revendaId] || [];
    const revendaClientIds = revendaClients.map(c => c.id);
    
    const allSelectedInRevenda = revendaClientIds.length > 0 && revendaClientIds.every(id => selectedClients.includes(id));
    
    if (allSelectedInRevenda) {
      setSelectedClients(prev => prev.filter(id => !revendaClientIds.includes(id)));
    } else {
      setSelectedClients(prev => [...new Set([...prev, ...revendaClientIds])]);
    }
  }, [filteredByResale, selectedClients]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedClients.length === 0) {
      toast({
        title: "Nenhum cliente selecionado",
        description: "Selecione pelo menos um cliente para excluir",
        variant: "destructive"
      });
      return;
    }
    setClientToDelete(null); // Clear single delete client
    setIsDeleteModalOpen(true);
  }, [selectedClients, toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen" style={{ background: '#F5F7FA' }}>
         <div className="px-6 pt-6 pb-8" style={{ background: '#ffffff', borderBottom: '1px solid #E5E7EB' }}>
           <Skeleton className="h-8 w-52 rounded-xl" />
        </div>
        <div className="p-4 md:p-6 space-y-4 max-w-7xl mx-auto">
          <Skeleton className="h-[120px] w-full rounded-2xl" />
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-red-600 font-medium">Erro ao carregar a página</p>
            <p className="text-sm text-red-500 mt-2">{error}</p>
            <Button 
              onClick={reloadAll} 
              className="mt-4"
              variant="outline"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Tentar Novamente
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
    {/* Header padronizado */}
    <div className="px-4 md:px-6 pt-5 pb-6" style={{ background: '#ffffff', borderBottom: '1px solid #E5E7EB' }}>
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center border border-slate-200" style={{ background: '#EFF6FF' }}>
            <Store className="w-5 h-5" style={{ color: '#2563EB' }} />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-slate-800 leading-tight">Pontos de Venda</h1>
             <p className="text-slate-500 text-xs mt-0.5">{totalClients} {totalClients === 1 ? 'cliente' : 'clientes'} {filters.searchTerm || filters.state || filters.revendaId || filters.channel || filters.status ? 'filtrado(s)' : 'cadastrado(s)'}</p>
          </div>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          {selectedClients.length > 0 && (
            <Button variant="destructive" size="sm" onClick={handleDeleteSelected} className="gap-2 rounded-xl">
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Excluir ({selectedClients.length})</span>
              <span className="sm:hidden">({selectedClients.length})</span>
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setIsImportModalOpen(true)} className="gap-2 rounded-xl border-slate-300 text-slate-700 hover:bg-slate-50">
            <UploadCloud className="w-4 h-4" />
            <span className="hidden sm:inline">Importar</span>
          </Button>
          <Button size="sm" onClick={handleAddClient} style={{ background: '#2563EB', color: '#ffffff' }} className="gap-2 rounded-xl font-semibold hover:opacity-90">
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Novo Cliente</span>
            <span className="sm:hidden">Novo</span>
          </Button>
        </div>
      </div>
    </div>

    <div className="p-4 md:p-6 space-y-6 min-h-screen" style={{ background: '#F5F7FA' }}>
      <div className="max-w-7xl mx-auto">

      {/* Filtros */}
      <Card className="rounded-2xl border border-slate-200 shadow-sm bg-white">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Nome, código, cidade..."
                value={filters.searchTerm}
                onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
                className="pl-9 h-9 rounded-xl border-slate-200 bg-slate-50 text-sm"
              />
            </div>

            <Select value={filters.state || ''} onValueChange={(v) => handleFilterChange('state', v)}>
              <SelectTrigger className="h-9 rounded-xl border-slate-200 bg-slate-50 text-sm">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Todos os estados</SelectItem>
                {UFS.map(uf => <SelectItem key={uf} value={uf}>{uf}</SelectItem>)}
              </SelectContent>
            </Select>

            <Select value={filters.revendaId || ''} onValueChange={(v) => handleFilterChange('revendaId', v)}>
              <SelectTrigger className="h-9 rounded-xl border-slate-200 bg-slate-50 text-sm">
                <SelectValue placeholder="Revenda" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Todas as revendas</SelectItem>
                {(allRevendas || []).map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
              </SelectContent>
            </Select>

            <Select value={filters.channel || ''} onValueChange={(v) => handleFilterChange('channel', v)}>
              <SelectTrigger className="h-9 rounded-xl border-slate-200 bg-slate-50 text-sm">
                <SelectValue placeholder="Canal" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Todos os canais</SelectItem>
                {(allCanalFDSNames || []).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>

            <Select value={filters.status || ''} onValueChange={(v) => handleFilterChange('status', v)}>
              <SelectTrigger className="h-9 rounded-xl border-slate-200 bg-slate-50 text-sm">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Todos os status</SelectItem>
                <SelectItem value="ativo">Ativo</SelectItem>
                <SelectItem value="inativo">Inativo</SelectItem>
                <SelectItem value="prospeccao">Prospecção</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(filters.searchTerm || filters.state || filters.revendaId || filters.channel || filters.status) && (
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
              <span className="text-xs text-slate-500">
                <span className="font-semibold text-slate-700">{totalClients}</span> cliente{totalClients !== 1 ? 's' : ''} encontrado{totalClients !== 1 ? 's' : ''}
              </span>
              <Button variant="ghost" size="sm" onClick={handleClearFilters} className="text-slate-500 hover:text-red-600 gap-1.5 rounded-xl text-xs h-7">
                <RotateCcw className="w-3 h-3" /> Limpar
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Lista de Clientes por Revenda - COM LAZY LOADING */}
      <div className="space-y-4">
        {Object.entries(filteredByResale).map(([revendaId, revendaClients]) => {
          const revenda = (allRevendas || []).find(r => r.id === revendaId);

          if (revendaClients.length === 0 && (!revenda && revendaId !== 'sem_revenda') && revendaId !== filters.revendaId && !filters.searchTerm && !filters.state && !filters.channel && !filters.status) {
            return null; // Don't render card for empty/unknown revenda unless it's a specific filter result
          }
          
          const isExpanded = expandedRevendas[revendaId];
          const visibleCount = visibleCounts[revendaId] || CLIENTS_PER_PAGE;
          const displayClients = revendaClients.slice(0, visibleCount);
          const hasMore = revendaClients.length > visibleCount;

          const allRevendaClientsSelected = revendaClients.length > 0 && revendaClients.every(c => selectedClients.includes(c.id));
          const someRevendaClientsSelected = revendaClients.some(c => selectedClients.includes(c.id));

          return (
            <Card key={revendaId} className="rounded-2xl border border-slate-200 shadow-sm bg-white overflow-hidden">
              <CardHeader 
                className="cursor-pointer hover:bg-slate-50 transition-colors px-4 py-3.5"
                onClick={() => handleToggleRevenda(revendaId)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={allRevendaClientsSelected}
                      onCheckedChange={() => handleSelectAllInRevenda(revendaId)}
                      onClick={(e) => e.stopPropagation()}
                      className={someRevendaClientsSelected && !allRevendaClientsSelected ? "data-[state=checked]:bg-purple-200" : ""}
                    />
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: '#EFF6FF' }}>
                      <Store className="w-4 h-4" style={{ color: '#2563EB' }} />
                    </div>
                    <div>
                      <CardTitle className="text-sm font-bold text-slate-800">{revenda?.name || 'Revenda Não Atribuída'}</CardTitle>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {revendaClients.length} {revendaClients.length === 1 ? 'cliente' : 'clientes'}
                      </p>
                    </div>
                  </div>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors`} style={isExpanded ? { background: '#EFF6FF' } : { background: '#F3F4F6' }}>
                     {isExpanded ? <ChevronUp className="w-3.5 h-3.5" style={{ color: '#2563EB' }} /> : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
                  </div>
                </div>
              </CardHeader>

              {isExpanded && (
                <CardContent className="pt-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {displayClients.map((client) => (
                      <LazyLoadWrapper 
                        key={client.id}
                        placeholder={<Skeleton className="h-[180px] w-full rounded-lg" />} // Adjust skeleton height as needed
                      >
                        <ClientCard
                          client={client}
                          onEdit={handleEditClient}
                          onDelete={handleDeleteClient}
                          isSelected={selectedClients.includes(client.id)}
                          onSelect={handleSelectClient}
                        />
                      </LazyLoadWrapper>
                    ))}
                  </div>

                  {hasMore && (
                    <div className="mt-4 text-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation(); // Prevent card collapse when clicking load more
                          handleShowMore(revendaId);
                        }}
                      >
                        Carregar mais ({revendaClients.length - visibleCount} restantes)
                      </Button>
                    </div>
                  )}
                </CardContent>
              )}
            </Card>
          );
        })}

        {totalClients === 0 && (
          <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
            <CardContent className="text-center py-14">
              <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Store className="w-6 h-6 text-slate-400" />
              </div>
              <p className="text-sm font-semibold text-slate-700">Nenhum cliente encontrado</p>
              <p className="text-xs text-slate-400 mt-1">
                {filters.searchTerm || filters.state || filters.revendaId || filters.channel || filters.status ? 
                  'Tente ajustar os filtros' : 
                  'Comece adicionando um novo cliente'}
              </p>
              {(filters.searchTerm || filters.state || filters.revendaId || filters.channel || filters.status) && (
                <Button variant="outline" size="sm" onClick={handleClearFilters} className="mt-4 rounded-xl text-xs">
                  Limpar filtros
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Modais */}
      <ClientFormModal
        isOpen={isFormOpen}
        onClose={(refresh) => {
          setIsFormOpen(false);
          setEditingClient(null);
          if (refresh) reloadAll();
        }}
        client={editingClient}
        onSuccess={reloadAll}
        allRevendas={allRevendas || []}
        allCanalFDSNames={allCanalFDSNames || []}
        allUsers={allUsers || []}
      />

      <ImportClientsModal
        isOpen={isImportModalOpen}
        onClose={(refresh) => {
          setIsImportModalOpen(false);
          if (refresh) reloadAll();
        }}
        allRevendas={allRevendas || []}
        allCanalFDSNames={allCanalFDSNames || []}
      />

      <DeleteClientsModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setClientToDelete(null);
          setSelectedClients([]);
        }}
        clientToDelete={clientToDelete || selectedClients}
        selectedClients={
          Array.isArray(clientToDelete) && clientToDelete.length > 0
            ? (clients || []).filter(c => clientToDelete.includes(c.id))
            : selectedClients.length > 0
              ? (clients || []).filter(c => selectedClients.includes(c.id))
              : []
        }
        onSuccess={() => {
          reloadAll();
          setSelectedClients([]);
        }}
      />
      </div>
    </div>
    </>
  );
}