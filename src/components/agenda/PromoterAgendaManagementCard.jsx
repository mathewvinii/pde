import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { Trash2, Briefcase, Mail, Search } from 'lucide-react';
import { format, addDays, addWeeks, startOfWeek, parseISO, isValid, endOfYear } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

const FREQUENCY_OPTIONS = [
  { value: 'unica', label: 'Única vez', color: 'bg-slate-100 text-slate-600' },
  { value: 'semanal', label: 'Semanal', color: 'bg-blue-100 text-blue-700' },
  { value: 'quinzenal', label: 'Quinzenal', color: 'bg-purple-100 text-purple-700' },
  { value: 'mensal', label: 'Mensal', color: 'bg-green-100 text-green-700' },
];


const DayColumn = ({ dayDate, scheduledClients, allClientsForReseller, onAddClient, onRemoveClient, promoterId }) => {
  const [popoverOpen, setPopoverOpen] = useState(false);

  const handleClientSelect = (client) => {
    onAddClient(dayDate, client, 'unica');
    // Não fecha o popover para permitir selecionar múltiplos clientes
  };

  const availableClientsForDropdown = useMemo(() => {
    const scheduledClientIds = new Set(scheduledClients.map(sc => sc.clientId));
    return allClientsForReseller.filter(client => !scheduledClientIds.has(client.id));
  }, [scheduledClients, allClientsForReseller]);

  return (
    <div className="flex-shrink-0 w-1/3 sm:w-1/4 md:w-1/5 lg:w-1/6 p-1">
      <div className="bg-slate-100 rounded-lg h-full flex flex-col shadow-sm border border-slate-200">
        {/* Header - Dia/Data */}
        <div className="px-2 py-1.5 border-b border-slate-200 flex-shrink-0">
          <h4 className="font-semibold text-[11px] text-center text-slate-700 truncate">
            {format(dayDate, 'EEE', { locale: ptBR }).substring(0, 3)}
          </h4>
          <p className="text-[10px] text-center text-slate-500">{format(dayDate, 'dd/MM')}</p>
        </div>

        {/* Lista de Clientes */}
        <div className="space-y-0.5 flex-grow overflow-y-auto max-h-[140px] custom-scrollbar px-1.5 py-1.5">
          <AnimatePresence>
            {scheduledClients.map(agendaItem => (
              <motion.div
                key={agendaItem.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                layout
                className="bg-white p-1 rounded border border-slate-200 flex items-start justify-between gap-1 group hover:bg-red-50 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[9px] font-medium text-slate-700 truncate leading-tight">{agendaItem.clientName}</div>
                  {agendaItem.frequenciaVisita && agendaItem.frequenciaVisita !== 'unica' && (
                    <div className={`text-[8px] font-semibold mt-0.5 ${
                      agendaItem.frequenciaVisita === 'semanal' ? 'text-blue-600' :
                      agendaItem.frequenciaVisita === 'quinzenal' ? 'text-purple-600' : 'text-green-600'
                    }`}>
                      {FREQUENCY_OPTIONS.find(f => f.value === agendaItem.frequenciaVisita)?.label}
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => onRemoveClient(agendaItem.id)}
                  className="flex-shrink-0 text-slate-300 group-hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Busca de Cliente */}
        <div className="mt-auto pt-1.5 border-t border-slate-200 px-1.5 pb-1.5 flex-shrink-0">
          <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="w-full h-7 text-[10px] px-2 bg-white border-slate-300 hover:bg-slate-50 justify-center"
              >
                <Search className="w-3 h-3 mr-1" />
                Buscar
              </Button>
            </PopoverTrigger>
            <PopoverContent 
              className="p-0 w-64"
              side="top"
              align="center" 
              sideOffset={8}
            >
              <Command>
                <CommandInput placeholder="Pesquisar cliente..." className="h-8 text-xs border-b" />
                <CommandList className="max-h-[200px]">
                  <CommandEmpty className="py-2 text-center text-xs text-slate-500">Nenhum encontrado</CommandEmpty>
                  <CommandGroup>
                    {availableClientsForDropdown.length > 0 ? 
                     availableClientsForDropdown.map(client => (
                        <CommandItem
                          key={client.id}
                          value={`${client.fantasyName || ''} ${client.companyName || ''} ${client.codeERP || ''} ${client.city || ''}`}
                          onSelect={() => handleClientSelect(client)}
                          className="text-xs cursor-pointer hover:bg-purple-50 py-1.5 px-2"
                        >
                          <div className="flex flex-col gap-0.5 min-w-0 w-full">
                            <span className="font-medium text-slate-800 text-[10px]">{client.fantasyName}</span>
                            <span className="text-slate-500 text-[9px] truncate">{client.companyName}</span>
                            {(client.codeERP || client.city) && (
                              <div className="flex items-center gap-1 text-[8px] text-slate-400">
                                {client.codeERP && <span>#{client.codeERP}</span>}
                                {client.city && <span>{client.city}</span>}
                              </div>
                            )}
                          </div>
                        </CommandItem>
                      )) : (
                          <div className="p-2 text-xs text-slate-500 text-center">Agendados</div>
                       )}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </div>
  );
};

const PromoterAgendaManagementCard = ({ promoter, clients, agendaItems, onUpdateAgenda }) => {
  const [currentWeekStart, setCurrentWeekStart] = useState(startOfWeek(new Date(), { locale: ptBR }));
  const [pendingChanges, setPendingChanges] = useState([]); // Rastreia mudanças pendentes
  const [isSyncing, setIsSyncing] = useState(false);

  const weekDays = useMemo(() => {
    const start = currentWeekStart;
    return Array.from({ length: 7 }).map((_, i) => addDays(start, i)); // Agora 7 dias (seg-dom)
  }, [currentWeekStart]);

  const promoterAgendaForWeek = useMemo(() => {
    // Garantir que agendaItems seja um array antes de chamar filter
    return Array.isArray(agendaItems) ? agendaItems.filter(item => {
      // Verificação completa para evitar erros
      if (!item || !item.promoterId || item.promoterId !== promoter.id) return false;
      
      const itemDate = item.scheduledDate ? parseISO(item.scheduledDate) : null;
      if (!itemDate || !isValid(itemDate)) return false;
      
      return itemDate >= weekDays[0] && itemDate <= weekDays[weekDays.length - 1];
    }) : [];
  }, [agendaItems, promoter.id, weekDays]);

  const clientsForReseller = useMemo(() => {
    // Se o promotor tiver múltiplas revendas, precisamos considerar todas.
    // Se tiver apenas uma revenda principal (revendaId), usamos essa.
    const promoterResaleIds = promoter.revendaIds && promoter.revendaIds.length > 0 ? 
      promoter.revendaIds : 
      (promoter.revendaId ? [promoter.revendaId] : []);
    
    if (promoterResaleIds.length === 0) return [];
    
    // Garantir que clients seja um array
    return Array.isArray(clients) ? 
      clients.filter(client => client && promoterResaleIds.includes(client.revendaId)) : 
      [];
  }, [clients, promoter.revendaId, promoter.revendaIds]);

  const scheduledClientsByDay = useMemo(() => {
    const removedIds = new Set(pendingChanges.filter(p => p.action === 'remove').map(p => p.id));
    const map = {};

    weekDays.forEach(dayDate => {
      const dayStr = format(dayDate, 'yyyy-MM-dd');

      const persisted = Array.isArray(promoterAgendaForWeek)
        ? promoterAgendaForWeek.filter(item =>
            item && item.scheduledDate &&
            format(parseISO(item.scheduledDate), 'yyyy-MM-dd') === dayStr &&
            !removedIds.has(item.id)
          )
        : [];

      const pendingAdds = pendingChanges
        .filter(p => p.action === 'add' && p.scheduledDate === dayStr)
        .map((p, idx) => ({ ...p, id: `pending-${dayStr}-${idx}` }));

      map[dayStr] = [...persisted, ...pendingAdds];
    });

    return map;
  }, [promoterAgendaForWeek, pendingChanges, weekDays]);
  
  const handleWeekChange = (direction) => {
    setCurrentWeekStart(prev => addDays(prev, direction === 'next' ? 7 : -7));
  };

  const handleAddClientToAgenda = (date, client, frequency = 'unica') => {
    if (!client) return;

    const baseItem = {
      promoterId: promoter.id,
      promoterName: promoter.full_name,
      clientId: client.id,
      clientName: client.fantasyName,
      clientAddress: client.address,
      clientLatitude: client.latitude,
      clientLongitude: client.longitude,
      status: 'Agendado',
      frequenciaVisita: frequency,
      scheduledDate: format(date, 'yyyy-MM-dd'),
    };

    // Adicionar à lista de pendências
    setPendingChanges(prev => [...prev, { ...baseItem, action: 'add' }]);
  };

  const handleRemoveClientFromAgenda = (agendaItemId) => {
    setPendingChanges(prev => [...prev, { id: agendaItemId, action: 'remove' }]);
  };

  const handleSyncAgenda = async () => {
    if (pendingChanges.length === 0 || !onUpdateAgenda) return;
    
    setIsSyncing(true);
    try {
      // Separar adds e removes
      const adds = pendingChanges.filter(p => p.action === 'add').map(({ action, ...item }) => item);
      const removes = pendingChanges.filter(p => p.action === 'remove');

      // Sincronizar em batch
      if (adds.length > 0) {
        onUpdateAgenda(adds, adds.length === 1 ? 'add' : 'addBulk');
      }
      
      for (const item of removes) {
        onUpdateAgenda(item, 'remove');
      }

      setPendingChanges([]);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <Card className="mb-4 sm:mb-6 shadow-sm sm:shadow-lg border-slate-200 bg-white rounded-lg sm:rounded-xl">
      <CardHeader className="pb-3 sm:pb-4 border-b border-slate-200 p-3 sm:p-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <Avatar className="h-10 sm:h-12 w-10 sm:w-12 border-2 border-purple-500 flex-shrink-0">
              <AvatarImage src={promoter.avatarUrl || undefined} alt={promoter.full_name} />
              <AvatarFallback className="bg-purple-100 text-purple-700 text-xs sm:text-base">{promoter.full_name?.substring(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <CardTitle className="text-sm sm:text-lg font-semibold text-slate-800 truncate">{promoter.full_name}</CardTitle>
              <div className="flex flex-col gap-0.5 text-[10px] sm:text-xs text-slate-500 mt-0.5">
                {promoter.cargo && <span className="flex items-center gap-1"><Briefcase className="w-3 h-3 flex-shrink-0" /><span className="truncate">{promoter.cargo}</span></span>}
                <span className="flex items-center gap-1"><Mail className="w-3 h-3 flex-shrink-0" /><span className="truncate">{promoter.email}</span></span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 justify-end">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => handleWeekChange('prev')} 
              className="h-7 sm:h-8 text-xs px-2 sm:px-3"
            >
              ← Ant.
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => handleWeekChange('next')} 
              className="h-7 sm:h-8 text-xs px-2 sm:px-3"
            >
              Próx. →
            </Button>
            {pendingChanges.length > 0 && (
              <Button 
                size="sm" 
                onClick={handleSyncAgenda}
                disabled={isSyncing}
                className="h-7 sm:h-8 text-xs px-2 sm:px-3 bg-green-600 hover:bg-green-700"
              >
                {isSyncing ? 'Sincronizando...' : `Sincronizar (${pendingChanges.length})`}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-1.5 sm:p-3">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex flex-row gap-1.5">
            {weekDays.map(date => (
              <DayColumn
                key={format(date, 'yyyy-MM-dd')}
                dayDate={date}
                scheduledClients={scheduledClientsByDay[format(date, 'yyyy-MM-dd')] || []}
                allClientsForReseller={clientsForReseller}
                onAddClient={handleAddClientToAgenda}
                onRemoveClient={handleRemoveClientFromAgenda}
                promoterId={promoter.id}
              />
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default PromoterAgendaManagementCard;