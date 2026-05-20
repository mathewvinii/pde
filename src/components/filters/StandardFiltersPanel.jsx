import React, { useState, useCallback, useEffect } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Filter, X } from 'lucide-react';

const StandardFiltersPanel = React.memo(({
  filters,
  setFilters,
  onApply,
  onReset,
  distinctValues = {},
  showForm = false,
  showStatus = false,
}) => {
  const [localFilters, setLocalFilters] = useState(filters);

  // Sync local state when external filters reset
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleDateChange = useCallback((field, value) => {
    setLocalFilters(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSelectChange = useCallback((field, value) => {
    setLocalFilters(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleApply = useCallback(() => {
    setFilters(localFilters);
    onApply();
  }, [localFilters, setFilters, onApply]);

  const handleReset = useCallback(() => {
    const resetFilters = {
      startDate: filters.startDate || '',
      endDate: filters.endDate || '',
      resaleName: '',
      evaluatorName: '',
      salespersonName: '',
      channel: '',
      ...(showForm && { formTitle: '' }),
      ...(showStatus && { status: '' }),
    };
    setLocalFilters(resetFilters);
    setFilters(resetFilters);
    onReset();
  }, [filters, showForm, showStatus, setFilters, onReset]);

  return (
    <Card className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-50 flex items-center gap-2">
        <Filter className="w-4 h-4 text-slate-600" />
        <span className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Filtros do Dashboard</span>
      </div>
      
      <div className="p-4">
        <div className="flex flex-wrap gap-3 items-end">
          {/* Data Inicial */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">Data Inicial</label>
            <div className="flex items-center bg-white border border-slate-200 rounded-lg px-3 py-2">
              <Input
                type="date"
                value={localFilters.startDate}
                onChange={(e) => handleDateChange('startDate', e.target.value)}
                className="border-0 p-0 h-auto text-sm focus:outline-none focus:ring-0"
              />
            </div>
          </div>

          {/* Data Final */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">Data Final</label>
            <div className="flex items-center bg-white border border-slate-200 rounded-lg px-3 py-2">
              <Input
                type="date"
                value={localFilters.endDate}
                onChange={(e) => handleDateChange('endDate', e.target.value)}
                className="border-0 p-0 h-auto text-sm focus:outline-none focus:ring-0"
              />
            </div>
          </div>

          {/* Revenda */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">Revenda</label>
            <Select value={localFilters.resaleName} onValueChange={(value) => handleSelectChange('resaleName', value)}>
              <SelectTrigger className="w-36 h-10 text-sm">
                <SelectValue placeholder="Todas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Todas</SelectItem>
                {distinctValues.resales?.map(resale => (
                  <SelectItem key={resale} value={resale}>{resale}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Avaliador */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">Avaliador</label>
            <Select value={localFilters.evaluatorName} onValueChange={(value) => handleSelectChange('evaluatorName', value)}>
              <SelectTrigger className="w-36 h-10 text-sm">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Todos</SelectItem>
                {distinctValues.evaluatorNames?.map(name => (
                  <SelectItem key={name} value={name}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Vendedor */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">Vendedor</label>
            <Select value={localFilters.salespersonName} onValueChange={(value) => handleSelectChange('salespersonName', value)}>
              <SelectTrigger className="w-36 h-10 text-sm">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Todos</SelectItem>
                {distinctValues.salespersonNames?.map(name => (
                  <SelectItem key={name} value={name}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Canal */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">Canal</label>
            <Select value={localFilters.channel} onValueChange={(value) => handleSelectChange('channel', value)}>
              <SelectTrigger className="w-36 h-10 text-sm">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Todos</SelectItem>
                {distinctValues.channels?.map(channel => (
                  <SelectItem key={channel} value={channel}>{channel}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Formulário (opcional) */}
          {showForm && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-600">Formulário</label>
              <Select value={localFilters.formTitle} onValueChange={(value) => handleSelectChange('formTitle', value)}>
                <SelectTrigger className="w-36 h-10 text-sm">
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>Todos</SelectItem>
                  {distinctValues.formTitles?.map(form => (
                    <SelectItem key={form} value={form}>{form}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Status (opcional) */}
          {showStatus && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-600">Status</label>
              <Select value={localFilters.status} onValueChange={(value) => handleSelectChange('status', value)}>
                <SelectTrigger className="w-36 h-10 text-sm">
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>Todos</SelectItem>
                  <SelectItem value="Aprovada">Aprovada</SelectItem>
                  <SelectItem value="Pendente">Pendente</SelectItem>
                  <SelectItem value="Reprovada">Reprovada</SelectItem>
                  <SelectItem value="Enviada">Enviada</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Botões de Ação */}
          <div className="flex items-end gap-2 ml-auto">
            <Button
              size="sm"
              onClick={handleApply}
              className="bg-slate-900 hover:bg-slate-800 text-white h-10"
            >
              Aplicar Filtros
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleReset}
              className="h-10"
            >
              <X className="w-4 h-4 mr-1" />
              Limpar Filtros
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
});

StandardFiltersPanel.displayName = 'StandardFiltersPanel';

export default StandardFiltersPanel;