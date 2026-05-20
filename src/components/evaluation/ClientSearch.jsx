import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Client } from '@/entities/Client';
import { User } from '@/entities/User';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from "@/components/ui/skeleton";
import { Store, Search, Hash, MapPin, Building, User as UserIcon, RotateCcw, Map } from 'lucide-react';
import { motion } from 'framer-motion';

const ClientCardItem = React.memo(({ client, onSelect }) => (
  <div
    className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer overflow-hidden"
    onClick={() => onSelect(client)}
  >
    <div className="h-1" style={{ background: '#2563EB' }} />
    <div className="p-4">
      <div className="flex items-start gap-3">
        <div className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
          <Store className="w-5 h-5" style={{ color: '#2563EB' }} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <h3 className="font-bold text-slate-800 text-sm leading-tight truncate flex-1">
              {client.fantasyName}
            </h3>
            <span className={`flex-shrink-0 text-[9px] font-semibold px-2 py-0.5 rounded-full border ${
              client.latitude && client.longitude
                ? 'bg-green-50 text-green-600 border-green-200'
                : 'bg-amber-50 text-amber-600 border-amber-200'
            }`}>
              {client.latitude && client.longitude ? 'GPS ✓' : 'Sem GPS'}
            </span>
          </div>

          <div className="space-y-1 text-xs text-slate-500 mb-2.5">
            <div className="flex items-center gap-1.5">
              <Building className="w-3 h-3 shrink-0" style={{ color: '#60A5FA' }} />
              <span className="truncate">{client.companyName}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Hash className="w-3 h-3 shrink-0" style={{ color: '#60A5FA' }} />
              <span className="font-medium text-slate-600">{client.codeERP}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3 h-3 shrink-0" style={{ color: '#60A5FA' }} />
              <span className="truncate">{client.city} - {client.state}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <span className="text-[9px] font-medium px-2 py-0.5 rounded-full" style={{ background: '#EFF6FF', color: '#2563EB', border: '1px solid #BFDBFE' }}>
              {client.channel}
            </span>
            <span className="text-[9px] font-medium px-2 py-0.5 rounded-full" style={{ background: '#F0FDF4', color: '#059669', border: '1px solid #BBF7D0' }}>
              {client.resaleName}
            </span>
          </div>

          {client.salespersonName && (
            <div className="flex items-center gap-1.5 mt-2 text-[10px] text-slate-500 bg-slate-50 px-2 py-1 rounded-lg">
              <UserIcon className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">{client.salespersonName}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
));

const ClientSearch = ({ onSelectClient, initialClient = null, onOpenMap, clients = [], loading = false }) => {
  const [filters, setFilters] = useState({
    searchTerm: '',
    state: '',
    channel: '',
    resaleName: '',
    salespersonName: ''
  });
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    setIsSearching(true);
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.searchTerm);
      setIsSearching(false);
    }, 300);
    return () => { clearTimeout(timer); setIsSearching(false); };
  }, [filters.searchTerm]);

  const handleFilterChange = useCallback((key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  const distinctValues = useMemo(() => ({
    states: [...new Set(clients.map(c => c.state).filter(Boolean))].sort(),
    channels: [...new Set(clients.map(c => c.channel).filter(Boolean))].sort(),
    resales: [...new Set(clients.map(c => c.resaleName).filter(Boolean))].sort(),
    salespeople: [...new Set(clients.map(c => c.salespersonName).filter(Boolean))].sort()
  }), [clients]);

  const filteredClients = useMemo(() => {
    const term = debouncedSearch.toLowerCase();
    return clients.filter(c => {
      if (filters.state && c.state !== filters.state) return false;
      if (filters.channel && c.channel !== filters.channel) return false;
      if (filters.resaleName && c.resaleName !== filters.resaleName) return false;
      if (filters.salespersonName && c.salespersonName !== filters.salespersonName) return false;
      if (!term) return true;
      return (
        c.fantasyName?.toLowerCase().includes(term) ||
        c.companyName?.toLowerCase().includes(term) ||
        c.codeERP?.toLowerCase().includes(term) ||
        c.city?.toLowerCase().includes(term) ||
        c.salespersonName?.toLowerCase().includes(term) ||
        c.resaleName?.toLowerCase().includes(term)
      );
    });
  }, [clients, debouncedSearch, filters]);

  const displayedClients = useMemo(() => filteredClients.slice(0, 50), [filteredClients]);
  const hasActiveFilters = filters.searchTerm || filters.state || filters.channel || filters.resaleName || filters.salespersonName;
  const clearFilters = () => setFilters({ searchTerm: '', state: '', channel: '', resaleName: '', salespersonName: '' });

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-36 rounded-2xl" />
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />)}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="h-1" style={{ background: '#2563EB' }} />
        <div className="p-4">
          <h2 className="text-base font-bold text-slate-800">Selecione o Ponto de Venda</h2>
          <p className="text-xs text-slate-500 mt-0.5">Escolha o PDV para iniciar a avaliação de execução</p>
        </div>
      </div>

      {/* Banner Mapa */}
      {onOpenMap && (
        <button
          onClick={onOpenMap}
          className="w-full flex items-center gap-4 text-white rounded-2xl px-4 py-3.5 shadow-lg active:opacity-90 transition-opacity cursor-pointer"
          style={{ background: '#1E3A5F' }}
        >
          <div className="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.12)' }}>
            <Map className="w-6 h-6 text-white" />
          </div>
          <div className="text-left flex-1">
            <p className="font-bold text-sm leading-tight">Ver clientes no mapa</p>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.6)' }}>Encontre clientes próximos à sua localização</p>
          </div>
          <div className="flex-shrink-0"><svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" style={{ color: 'rgba(255,255,255,0.5)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg></div>
        </button>
      )}

      {/* Busca + Filtros */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome, ERP, cidade, vendedor..."
            value={filters.searchTerm}
            onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-sm rounded-xl bg-slate-50 focus:outline-none"
            style={{ border: '1px solid #E5E7EB' }}
          />
          {isSearching && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <div className="w-3.5 h-3.5 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: '#2563EB', borderTopColor: 'transparent' }} />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Select value={filters.state} onValueChange={(v) => handleFilterChange('state', v === '_all' ? '' : v)}>
            <SelectTrigger className="h-9 text-xs rounded-xl bg-slate-50" style={{ borderColor: '#E5E7EB' }}><SelectValue placeholder="Estado" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">Todos</SelectItem>
              {distinctValues.states.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filters.channel} onValueChange={(v) => handleFilterChange('channel', v === '_all' ? '' : v)}>
            <SelectTrigger className="h-9 text-xs rounded-xl bg-slate-50" style={{ borderColor: '#E5E7EB' }}><SelectValue placeholder="Canal" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">Todos</SelectItem>
              {distinctValues.channels.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filters.resaleName} onValueChange={(v) => handleFilterChange('resaleName', v === '_all' ? '' : v)}>
            <SelectTrigger className="h-9 text-xs rounded-xl bg-slate-50" style={{ borderColor: '#E5E7EB' }}><SelectValue placeholder="Revenda" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">Todas</SelectItem>
              {distinctValues.resales.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filters.salespersonName} onValueChange={(v) => handleFilterChange('salespersonName', v === '_all' ? '' : v)}>
            <SelectTrigger className="h-9 text-xs rounded-xl bg-slate-50" style={{ borderColor: '#E5E7EB' }}><SelectValue placeholder="Vendedor" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">Todos</SelectItem>
              {distinctValues.salespeople.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="mt-2 w-full flex items-center justify-center gap-1.5 text-xs py-1.5 rounded-xl transition-colors hover:bg-slate-50"
            style={{ color: '#2563EB' }}
          >
            <RotateCcw className="w-3 h-3" /> Limpar Filtros
          </button>
        )}
      </div>

      {/* Contador */}
      {filteredClients.length > 0 && (
        <p className="text-xs text-slate-500 px-1">
          {displayedClients.length} de {filteredClients.length} cliente(s)
          {filteredClients.length > 50 && ' (primeiros 50)'}
        </p>
      )}

      {/* Lista */}
      <div className="space-y-2">
        {displayedClients.length > 0 ? (
          displayedClients.map((client) => (
            <ClientCardItem key={client.id} client={client} onSelect={onSelectClient} />
          ))
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-8 text-center">
            <Store className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-500">Nenhum cliente encontrado.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientSearch;