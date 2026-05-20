import React from 'react';
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Filter, RotateCcw } from 'lucide-react';
import { Label } from '@/components/ui/label';

const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", 
             "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

const FinancialFilters = ({ filters, onFilterChange, onResetFilters, revendaList }) => {
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);
  const months = Array.from({ length: 12 }, (_, i) => ({
    value: String(i + 1).padStart(2, '0'),
    label: new Date(0, i).toLocaleString('pt-BR', { month: 'long' })
  }));

  return (
    <div className="p-4 bg-white rounded-xl shadow-lg mb-6 border border-slate-200">
      <h3 className="text-lg font-semibold text-slate-700 mb-4 flex items-center">
        <Filter className="w-5 h-5 mr-2 text-purple-600" /> Filtros
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-end">
        <div>
          <Label htmlFor="monthFilter" className="text-sm font-medium text-slate-600">Mês Referência</Label>
          <Select
            value={filters.month}
            onValueChange={(value) => onFilterChange('month', value)}
          >
            <SelectTrigger id="monthFilter" className="mt-1"><SelectValue placeholder="Todos os Meses" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Todos os Meses</SelectItem>
              {months.map(month => (
                <SelectItem key={month.value} value={month.value}>{month.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="yearFilter" className="text-sm font-medium text-slate-600">Ano Referência</Label>
          <Select
            value={filters.year}
            onValueChange={(value) => onFilterChange('year', value)}
          >
            <SelectTrigger id="yearFilter" className="mt-1"><SelectValue placeholder="Todos os Anos" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Todos os Anos</SelectItem>
              {years.map(year => (
                <SelectItem key={year} value={String(year)}>{year}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="stateFilter" className="text-sm font-medium text-slate-600">Estado (UF)</Label>
          <Select value={filters.state} onValueChange={val => onFilterChange('state', val)}>
            <SelectTrigger id="stateFilter" className="mt-1"><SelectValue placeholder="Todos Estados" /></SelectTrigger>
            <SelectContent>
                <SelectItem value={null}>Todos Estados</SelectItem>
                {UFS.map(uf => <SelectItem key={uf} value={uf}>{uf}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="statusFilter" className="text-sm font-medium text-slate-600">Status Pagamento</Label>
          <Select value={filters.status} onValueChange={val => onFilterChange('status', val)}>
            <SelectTrigger id="statusFilter" className="mt-1"><SelectValue placeholder="Todos Status" /></SelectTrigger>
            <SelectContent>
                <SelectItem value={null}>Todos Status</SelectItem>
                <SelectItem value="Em dia">Em dia</SelectItem>
                <SelectItem value="Pendente">Pendente</SelectItem>
                <SelectItem value="Bloqueado">Bloqueado</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="xl:col-span-1">
          <Label htmlFor="revendaFilter" className="text-sm font-medium text-slate-600">Revenda</Label>
          <Select value={filters.revendaId} onValueChange={val => onFilterChange('revendaId', val)}>
            <SelectTrigger id="revendaFilter" className="mt-1"><SelectValue placeholder="Todas Revendas" /></SelectTrigger>
            <SelectContent>
                <SelectItem value={null}>Todas Revendas</SelectItem>
                {revendaList?.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="mt-6 flex justify-end">
        <Button 
          variant="ghost" 
          onClick={onResetFilters} 
          className="text-slate-600 hover:text-purple-700 hover:bg-purple-50 flex items-center gap-2 transition-all"
        >
          <RotateCcw size={16} /> Limpar Filtros
        </Button>
      </div>
    </div>
  );
};

export default FinancialFilters;