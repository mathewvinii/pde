import React from 'react';
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Filter, RotateCcw } from 'lucide-react';
import { Label } from '@/components/ui/label';

const EvaluationHistoryFilters = ({ filters, setFilters, onApply, onReset, distinctValues }) => {
  const handleInputChange = (name, value) => {
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="p-4 bg-white rounded-lg shadow-md mb-6 border border-slate-200">
      <h4 className="text-base font-semibold text-slate-700 mb-4">Filtrar Histórico</h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div>
          <Label htmlFor="hist_startDate" className="text-xs font-medium text-slate-500">Data Inicial</Label>
          <Input id="hist_startDate" type="date" name="startDate" value={filters.startDate} onChange={e => handleInputChange('startDate', e.target.value)} className="mt-1 bg-slate-50 text-sm"/>
        </div>
        <div>
          <Label htmlFor="hist_endDate" className="text-xs font-medium text-slate-500">Data Final</Label>
          <Input id="hist_endDate" type="date" name="endDate" value={filters.endDate} onChange={e => handleInputChange('endDate', e.target.value)} className="mt-1 bg-slate-50 text-sm"/>
        </div>
        <div>
          <Label htmlFor="hist_channel" className="text-xs font-medium text-slate-500">Canal</Label>
          <Select value={filters.channel || ''} onValueChange={value => handleInputChange('channel', value === 'all' ? '' : value)}>
            <SelectTrigger id="hist_channel" className="mt-1 bg-slate-50 text-sm"><SelectValue placeholder="Todos" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {distinctValues.channels?.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="hist_state" className="text-xs font-medium text-slate-500">Estado (UF)</Label>
          <Select value={filters.state || ''} onValueChange={value => handleInputChange('state', value === 'all' ? '' : value)}>
            <SelectTrigger id="hist_state" className="mt-1 bg-slate-50 text-sm"><SelectValue placeholder="Todos" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {distinctValues.states?.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="hist_status" className="text-xs font-medium text-slate-500">Status</Label>
          <Select value={filters.status || ''} onValueChange={value => handleInputChange('status', value === 'all' ? '' : value)}>
            <SelectTrigger id="hist_status" className="mt-1 bg-slate-50 text-sm"><SelectValue placeholder="Todos" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="Aprovada">Aprovada</SelectItem>
              <SelectItem value="Pendente">Pendente</SelectItem>
              <SelectItem value="Reprovada">Reprovada</SelectItem>
              <SelectItem value="Enviada">Enviada</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="hist_evaluatorName" className="text-xs font-medium text-slate-500">Avaliador</Label>
          <Select value={filters.evaluatorName || ''} onValueChange={value => handleInputChange('evaluatorName', value === 'all' ? '' : value)}>
            <SelectTrigger id="hist_evaluatorName" className="mt-1 bg-slate-50 text-sm"><SelectValue placeholder="Todos" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
               {distinctValues.evaluatorNames?.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="hist_formTitle" className="text-xs font-medium text-slate-500">Formulário</Label>
          <Select value={filters.formTitle || ''} onValueChange={value => handleInputChange('formTitle', value === 'all' ? '' : value)}>
            <SelectTrigger id="hist_formTitle" className="mt-1 bg-slate-50 text-sm"><SelectValue placeholder="Todos" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {distinctValues.formTitles?.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="mt-4 flex justify-end space-x-2">
        <Button variant="outline" size="sm" onClick={onReset} className="text-slate-600 border-slate-300 hover:bg-slate-100">
          <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Limpar
        </Button>
        <Button size="sm" onClick={onApply} className="bg-indigo-600 hover:bg-indigo-700 text-white">
          <Filter className="w-3.5 h-3.5 mr-1.5" /> Aplicar
        </Button>
      </div>
    </div>
  );
};

export default EvaluationHistoryFilters;