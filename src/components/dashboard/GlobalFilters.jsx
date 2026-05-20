import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Filter, RotateCcw } from 'lucide-react';
import MobileFilters from '@/components/ui/MobileFilters';

const GlobalFilters = ({ filters, setFilters, onApplyFilters, onResetFilters, distinctValues }) => {
  // Contar filtros ativos
  const activeFiltersCount = Object.values(filters).filter(value => value && value !== '' && value !== 'all').length;
  
  // Criar array de filtros ativos para exibição em chips
  const activeFiltersArray = Object.entries(filters)
    .filter(([key, value]) => value && value !== '' && value !== 'all')
    .map(([key, value]) => {
      const labels = {
        startDate: 'Data Inicial',
        endDate: 'Data Final',
        state: 'Estado',
        resaleName: 'Revenda',
        channel: 'Canal',
        clientType: 'Tipo Cliente',
        pillar: 'Pilar',
        evaluatorRole: 'Cargo',
        evaluatorName: 'Avaliador'
      };
      return {
        label: labels[key] || key,
        value: value
      };
    });

  const FilterContent = ({ isDesktop = false }) => (
    <div className={isDesktop ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3" : "space-y-4"}>
      <div>
        <Label htmlFor="startDate" className="text-xs text-slate-600">Data Inicial</Label>
        <Input
          id="startDate"
          type="date"
          value={filters.startDate}
          onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
          className="mt-1 h-9"
        />
      </div>
      <div>
        <Label htmlFor="endDate" className="text-xs text-slate-600">Data Final</Label>
        <Input
          id="endDate"
          type="date"
          value={filters.endDate}
          onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
          className="mt-1 h-9"
        />
      </div>
      <div>
        <Label htmlFor="state" className="text-xs text-slate-600">Estado</Label>
        <Select value={filters.state} onValueChange={(value) => setFilters(prev => ({ ...prev, state: value === 'all' ? '' : value }))}>
          <SelectTrigger className="mt-1 h-9">
            <SelectValue placeholder="Todos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {distinctValues.states.map(state => (
              <SelectItem key={state} value={state}>{state}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="resale" className="text-xs text-slate-600">Revenda</Label>
        <Select value={filters.resaleName} onValueChange={(value) => setFilters(prev => ({ ...prev, resaleName: value === 'all' ? '' : value }))}>
          <SelectTrigger className="mt-1 h-9">
            <SelectValue placeholder="Todas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            {distinctValues.resales.map(resale => (
              <SelectItem key={resale} value={resale}>{resale}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="channel" className="text-xs text-slate-600">Canal</Label>
        <Select value={filters.channel} onValueChange={(value) => setFilters(prev => ({ ...prev, channel: value === 'all' ? '' : value }))}>
          <SelectTrigger className="mt-1 h-9">
            <SelectValue placeholder="Todos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {distinctValues.channels.map(channel => (
              <SelectItem key={channel} value={channel}>{channel}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="clientType" className="text-xs text-slate-600">Tipo Cliente</Label>
        <Select value={filters.clientType} onValueChange={(value) => setFilters(prev => ({ ...prev, clientType: value === 'all' ? '' : value }))}>
          <SelectTrigger className="mt-1 h-9">
            <SelectValue placeholder="Todos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {distinctValues.clientTypes.map(type => (
              <SelectItem key={type} value={type}>{type}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="pillar" className="text-xs text-slate-600">Pilar</Label>
        <Select value={filters.pillar} onValueChange={(value) => setFilters(prev => ({ ...prev, pillar: value === 'all' ? '' : value }))}>
          <SelectTrigger className="mt-1 h-9">
            <SelectValue placeholder="Todos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {distinctValues.pillars.map(pillar => (
              <SelectItem key={pillar} value={pillar}>{pillar}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="evaluatorRole" className="text-xs text-slate-600">Cargo</Label>
        <Select value={filters.evaluatorRole} onValueChange={(value) => setFilters(prev => ({ ...prev, evaluatorRole: value === 'all' ? '' : value }))}>
          <SelectTrigger className="mt-1 h-9">
            <SelectValue placeholder="Todos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {distinctValues.evaluatorRoles.map(role => (
              <SelectItem key={role} value={role}>{role}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="evaluatorName" className="text-xs text-slate-600">Avaliador</Label>
        <Select value={filters.evaluatorName} onValueChange={(value) => setFilters(prev => ({ ...prev, evaluatorName: value === 'all' ? '' : value }))}>
          <SelectTrigger className="mt-1 h-9">
            <SelectValue placeholder="Todos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {distinctValues.evaluatorNames.map(name => (
              <SelectItem key={name} value={name}>{name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {isDesktop && (
        <div className="flex items-end gap-2">
          <Button variant="outline" size="sm" onClick={onResetFilters} className="h-9">
            <RotateCcw className="w-3.5 h-3.5" />
          </Button>
          <Button size="sm" onClick={onApplyFilters} className="h-9 bg-purple-600 hover:bg-purple-700">
            <Filter className="w-3.5 h-3.5 mr-1" />
            Filtrar
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile Filters */}
      <MobileFilters
        activeFiltersCount={activeFiltersCount}
        activeFilters={activeFiltersArray}
        onClearAll={onResetFilters}
        onApply={onApplyFilters}
        title="Filtros do Dashboard"
      >
        <FilterContent />
      </MobileFilters>

      {/* Desktop Filters */}
      <Card className="mb-6 hidden md:block shadow-sm border-slate-200">
        <CardContent className="p-4">
          <FilterContent isDesktop={true} />
        </CardContent>
      </Card>
    </>
  );
};

export default GlobalFilters;