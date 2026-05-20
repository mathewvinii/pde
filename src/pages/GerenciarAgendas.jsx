import React, { useState, useEffect, useCallback } from 'react';
import { User } from '@/entities/User';
import { Client } from '@/entities/Client';
import { Agenda } from '@/entities/Agenda';
import { Revenda } from '@/entities/Revenda';
import PromoterAgendaManagementCard from '../components/agenda/PromoterAgendaManagementCard';
import { AlertTriangle, Loader2, Users, Filter as FilterIcon } from 'lucide-react'; // Renomeado Filter para FilterIcon
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

const AUTHORIZED_ROLES = ["Administrador", "Supervisor", "Gerente", "Trade"];

export default function GerenciarAgendas() {
  const [currentUser, setCurrentUser] = useState(null);
  const [promoters, setPromoters] = useState([]);
  const [clients, setClients] = useState([]);
  const [agendaItems, setAgendaItems] = useState([]);
  const [resellers, setResellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { toast } = useToast();

  const [filters, setFilters] = useState({ name: '', resellerId: '', state: '' });
  const [filteredPromoters, setFilteredPromoters] = useState([]);

  const fetchInitialData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const user = await User.me();
      setCurrentUser(user);

      if (!AUTHORIZED_ROLES.includes(user.tipo_usuario)) {
        setError("Acesso negado. Você não tem permissão para visualizar esta página.");
        setLoading(false);
        return;
      }

      let promotersQuery = { tipo_usuario: "Promotor" };
      // Se o usuário logado não for admin, filtrar promotores por suas revendas
      if (user.tipo_usuario !== "Administrador" && user.revendaIds && user.revendaIds.length > 0) {
        // A API de User.filter atualmente não suporta 'IN' diretamente para revendaIds.
        // Vamos carregar todos os promotores e filtrar no cliente por enquanto.
        // Idealmente, o backend deveria suportar isso.
        // Se for uma única revenda principal, podemos usar:
        // promotersQuery = { ...promotersQuery, revendaId: user.revendaId };
      }


      const [promotersData, clientsData, agendaData, resellersData] = await Promise.all([
        User.filter(promotersQuery),
        Client.list(), // Carregar todos os clientes, o card de agenda irá filtrar
        Agenda.list('-scheduledDate', 1000), // Pegar mais itens, ordenado por data
        Revenda.list()
      ]);
      
      // Filtrar promotores no cliente se não for admin e tiver revendaIds
      let finalPromoters = promotersData;
      if (user.tipo_usuario !== "Administrador" && user.revendaIds && user.revendaIds.length > 0) {
        finalPromoters = promotersData.filter(p => 
          (p.revendaId && user.revendaIds.includes(p.revendaId)) || // Verifica revendaId principal
          (p.revendaIds && p.revendaIds.some(prId => user.revendaIds.includes(prId))) // Verifica lista de revendaIds
        );
      }


      setPromoters(finalPromoters);
      setFilteredPromoters(finalPromoters);
      setClients(clientsData);
      setAgendaItems(agendaData);
      setResellers(resellersData);

    } catch (err) {
      console.error("Erro ao carregar dados da agenda:", err);
      setError("Falha ao carregar os dados. Tente novamente mais tarde.");
       toast({
        title: "Erro ao carregar dados",
        description: err.message || "Não foi possível buscar os dados necessários.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  useEffect(() => {
    let tempPromoters = [...promoters];
    if (filters.name) {
      tempPromoters = tempPromoters.filter(p => p.full_name.toLowerCase().includes(filters.name.toLowerCase()));
    }
    if (filters.resellerId) {
      // Ajustar para checar revendaIds também, se o promotor puder ter múltiplas
      tempPromoters = tempPromoters.filter(p => p.revendaId === filters.resellerId || (p.revendaIds && p.revendaIds.includes(filters.resellerId)));
    }
    if (filters.state) {
      // O estado do promotor é um campo único no User.json, não uma lista.
      // Se os promotores atuarem em múltiplos estados, o User.json precisaria de um campo 'states' (array).
      // Por ora, assume-se que o filtro de estado no promotor é para o seu estado principal.
      tempPromoters = tempPromoters.filter(p => p.state === filters.state);
    }
    setFilteredPromoters(tempPromoters);
  }, [filters, promoters]);


  const handleUpdateAgenda = async (itemData, action) => {
    try {
      if (action === 'add') {
        const newAgenda = await Agenda.create(itemData);
        setAgendaItems(prev => [newAgenda, ...prev]);
        toast({
          title: "Cliente Agendado",
          description: `${itemData.clientName} foi adicionado à agenda de ${itemData.promoterName}.`,
          variant: "success",
        });
      } else if (action === 'addBulk') {
        // itemData é um array de itens
        const created = await Promise.all(itemData.map(item => Agenda.create(item)));
        setAgendaItems(prev => [...created, ...prev]);
        toast({
          title: "Agenda Criada",
          description: `${created.length} visita(s) agendadas para ${itemData[0].clientName}.`,
          variant: "success",
        });
      } else if (action === 'remove') {
        await Agenda.delete(itemData.id);
        const removedItem = agendaItems.find(item => item.id === itemData.id);
        setAgendaItems(prev => prev.filter(item => item.id !== itemData.id));
        if (removedItem) {
            toast({
            title: "Cliente Removido",
            description: `${removedItem.clientName} foi removido da agenda.`,
          });
        }
      }
    } catch (err) {
      console.error(`Erro ao ${action === 'add' ? 'adicionar' : 'remover'} item da agenda:`, err);
      setError(`Falha ao atualizar agenda. Tente novamente.`);
      toast({
        title: `Erro ao ${action === 'add' ? 'Agendar' : 'Remover'}`,
        description: err.message || `Não foi possível ${action === 'add' ? 'agendar' : 'remover'} o cliente.`,
        variant: "destructive",
      });
    }
  };
  
  if (loading) {
    return (
      <div className="p-6 space-y-6 bg-slate-50 min-h-screen">
        <div className="mb-6 p-4 bg-white rounded-lg shadow">
           <Skeleton className="h-8 w-1/4 mb-3" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
            </div>
        </div>
        {[1, 2].map(i => (
          <div key={i} className="bg-white rounded-xl shadow-lg p-4 space-y-3">
            <div className="flex items-center space-x-4">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-[250px]" />
                <Skeleton className="h-3 w-[200px]" />
              </div>
            </div>
            <ScrollArea className="w-full whitespace-nowrap">
                <div className="flex p-2 space-x-2">
                {[...Array(5)].map((_, dayIdx) => (
                    <div key={dayIdx} className="flex-shrink-0 w-full sm:w-1/3 md:w-1/5 p-2">
                        <Skeleton className="h-40 w-full rounded-lg" />
                    </div>
                ))}
                </div>
                <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </div>
        ))}
      </div>
    );
  }

  // toast de erro movido para dentro do fetchInitialData — não chamar durante render
  
  if (error && error.includes("Acesso negado")) {
    return (
      <div className="p-6 text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-red-500" />
        <p className="mt-4 text-xl font-semibold text-red-700">Acesso Negado</p>
        <p className="text-gray-600">{error}</p>
        <Button onClick={() => window.history.back()} className="mt-6 bg-indigo-600 hover:bg-indigo-700 text-white">
            Voltar
        </Button>
      </div>
    );
  }
  
  const uniqueStates = [...new Set(promoters.map(p => p.state).filter(Boolean))].sort();

  return (
    <div className="p-2 sm:p-4 md:p-6 bg-slate-50 min-h-screen">
      <div className="mb-4 sm:mb-6 p-3 sm:p-4 md:p-5 bg-white rounded-lg sm:rounded-xl shadow-sm sm:shadow-lg border border-slate-200">
        <h2 className="text-base sm:text-lg md:text-xl font-semibold text-slate-800 mb-3 flex items-center">
          <FilterIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-indigo-600"/> Filtros
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 sm:gap-3 md:gap-4">
          <Input 
            placeholder="Nome" 
            value={filters.name}
            onChange={e => setFilters(prev => ({...prev, name: e.target.value}))}
            className="bg-slate-50 border-slate-300 focus:border-indigo-500 focus:ring-indigo-500 text-sm h-9"
          />
          <Select value={filters.resellerId} onValueChange={value => setFilters(prev => ({...prev, resellerId: value === 'all' ? '' : value}))}>
            <SelectTrigger className="bg-slate-50 border-slate-300 focus:border-indigo-500 focus:ring-indigo-500 text-sm h-9"><SelectValue placeholder="Revenda" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {resellers.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filters.state} onValueChange={value => setFilters(prev => ({...prev, state: value === 'all' ? '' : value}))}>
            <SelectTrigger className="bg-slate-50 border-slate-300 focus:border-indigo-500 focus:ring-indigo-500 text-sm h-9"><SelectValue placeholder="Estado" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {uniqueStates.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {filteredPromoters.length === 0 && !loading && (
        <div className="text-center py-8 sm:py-12 bg-white rounded-lg sm:rounded-xl shadow-sm sm:shadow-md border border-slate-200">
            <Users className="mx-auto h-12 sm:h-16 w-12 sm:w-16 text-slate-300" />
            <p className="mt-3 sm:mt-5 text-base sm:text-xl font-medium text-slate-600">Nenhum promotor encontrado</p>
            <p className="text-slate-500 mt-1 text-xs sm:text-sm">Ajuste os filtros para visualizar dados.</p>
        </div>
      )}

      {filteredPromoters.map(promoter => (
        <PromoterAgendaManagementCard
          key={promoter.id}
          promoter={promoter}
          clients={clients}
          agendaItems={agendaItems}
          onUpdateAgenda={handleUpdateAgenda}
        />
      ))}
    </div>
  );
}