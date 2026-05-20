import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  Filter, 
  ChevronDown, 
  X, 
  Plus, 
  Trash2,
  Save,
  RotateCcw
} from 'lucide-react';

const OPERATORS = {
  equals: { label: 'Igual a', symbol: '=' },
  not_equals: { label: 'Diferente de', symbol: '≠' },
  greater_than: { label: 'Maior que', symbol: '>' },
  less_than: { label: 'Menor que', symbol: '<' },
  contains: { label: 'Contém', symbol: '∋' },
  between: { label: 'Entre', symbol: '↔' }
};

export default function AdvancedFilters({ 
  fields = [],
  onApply,
  onReset,
  savedFilters = [],
  onSaveFilter
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [conditions, setConditions] = useState([]);
  const [filterName, setFilterName] = useState('');

  const addCondition = () => {
    setConditions([
      ...conditions,
      { id: Date.now(), field: '', operator: 'equals', value: '', value2: '' }
    ]);
  };

  const updateCondition = (id, key, value) => {
    setConditions(conditions.map(c => 
      c.id === id ? { ...c, [key]: value } : c
    ));
  };

  const removeCondition = (id) => {
    setConditions(conditions.filter(c => c.id !== id));
  };

  const handleApply = () => {
    const validConditions = conditions.filter(c => c.field && c.value);
    onApply?.(validConditions);
  };

  const handleReset = () => {
    setConditions([]);
    onReset?.();
  };

  const handleSaveFilter = () => {
    if (!filterName.trim() || conditions.length === 0) return;
    onSaveFilter?.({
      name: filterName,
      conditions: conditions.filter(c => c.field && c.value)
    });
    setFilterName('');
  };

  const loadSavedFilter = (filter) => {
    setConditions(filter.conditions.map((c, i) => ({ ...c, id: Date.now() + i })));
  };

  const activeFiltersCount = conditions.filter(c => c.field && c.value).length;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="flex items-center gap-2 mb-4">
        <CollapsibleTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <Filter className="w-4 h-4" />
            Filtros Avançados
            {activeFiltersCount > 0 && (
              <Badge className="bg-purple-100 text-purple-700">{activeFiltersCount}</Badge>
            )}
            <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </Button>
        </CollapsibleTrigger>

        {savedFilters.length > 0 && (
          <Select onValueChange={(v) => {
            const filter = savedFilters.find(f => f.name === v);
            if (filter) loadSavedFilter(filter);
          }}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filtros salvos..." />
            </SelectTrigger>
            <SelectContent>
              {savedFilters.map((filter, i) => (
                <SelectItem key={i} value={filter.name}>{filter.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <CollapsibleContent>
        <Card className="mb-4">
          <CardContent className="p-4 space-y-4">
            {conditions.length === 0 ? (
              <div className="text-center py-6 text-slate-500">
                <Filter className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <p className="text-sm">Nenhum filtro configurado</p>
                <Button variant="outline" size="sm" onClick={addCondition} className="mt-2">
                  <Plus className="w-4 h-4 mr-1" />
                  Adicionar Condição
                </Button>
              </div>
            ) : (
              <>
                {conditions.map((condition, index) => {
                  const selectedField = fields.find(f => f.key === condition.field);
                  
                  return (
                    <div key={condition.id} className="flex items-end gap-2 flex-wrap">
                      {index > 0 && (
                        <Badge variant="outline" className="mb-2">E</Badge>
                      )}
                      
                      <div className="flex-1 min-w-[150px]">
                        <Label className="text-xs">Campo</Label>
                        <Select 
                          value={condition.field} 
                          onValueChange={(v) => updateCondition(condition.id, 'field', v)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione..." />
                          </SelectTrigger>
                          <SelectContent>
                            {fields.map(field => (
                              <SelectItem key={field.key} value={field.key}>{field.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="w-32">
                        <Label className="text-xs">Operador</Label>
                        <Select 
                          value={condition.operator} 
                          onValueChange={(v) => updateCondition(condition.id, 'operator', v)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(OPERATORS).map(([key, op]) => (
                              <SelectItem key={key} value={key}>
                                {op.symbol} {op.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="flex-1 min-w-[150px]">
                        <Label className="text-xs">Valor</Label>
                        {selectedField?.type === 'select' ? (
                          <Select 
                            value={condition.value} 
                            onValueChange={(v) => updateCondition(condition.id, 'value', v)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione..." />
                            </SelectTrigger>
                            <SelectContent>
                              {selectedField.options?.map(opt => (
                                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : selectedField?.type === 'date' ? (
                          <Input 
                            type="date"
                            value={condition.value}
                            onChange={(e) => updateCondition(condition.id, 'value', e.target.value)}
                          />
                        ) : (
                          <Input 
                            type={selectedField?.type === 'number' ? 'number' : 'text'}
                            value={condition.value}
                            onChange={(e) => updateCondition(condition.id, 'value', e.target.value)}
                            placeholder="Digite..."
                          />
                        )}
                      </div>

                      {condition.operator === 'between' && (
                        <div className="flex-1 min-w-[150px]">
                          <Label className="text-xs">Até</Label>
                          <Input 
                            type={selectedField?.type === 'date' ? 'date' : selectedField?.type === 'number' ? 'number' : 'text'}
                            value={condition.value2}
                            onChange={(e) => updateCondition(condition.id, 'value2', e.target.value)}
                            placeholder="Até..."
                          />
                        </div>
                      )}

                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => removeCondition(condition.id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  );
                })}

                <div className="flex items-center justify-between pt-4 border-t">
                  <Button variant="outline" size="sm" onClick={addCondition}>
                    <Plus className="w-4 h-4 mr-1" />
                    Adicionar Condição
                  </Button>

                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={handleReset}>
                      <RotateCcw className="w-4 h-4 mr-1" />
                      Limpar
                    </Button>
                    <Button size="sm" onClick={handleApply} className="bg-purple-600 hover:bg-purple-700">
                      Aplicar Filtros
                    </Button>
                  </div>
                </div>

                {onSaveFilter && (
                  <div className="flex items-center gap-2 pt-4 border-t">
                    <Input 
                      placeholder="Nome do filtro..."
                      value={filterName}
                      onChange={(e) => setFilterName(e.target.value)}
                      className="flex-1"
                    />
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={handleSaveFilter}
                      disabled={!filterName.trim() || conditions.length === 0}
                    >
                      <Save className="w-4 h-4 mr-1" />
                      Salvar Filtro
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </CollapsibleContent>
    </Collapsible>
  );
}