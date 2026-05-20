import React, { useState, useRef, useEffect } from 'react';
import { Search, RefreshCw, ChevronDown, X, Check } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const diasPtBr = {
  segunda: 'Segunda', terca: 'Terça', quarta: 'Quarta',
  quinta: 'Quinta', sexta: 'Sexta', sabado: 'Sábado', domingo: 'Domingo'
};

function MultiSelectDropdown({ label, options, selected, onChange, width = 'w-[140px]' }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    const handleClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const filtered = options.filter(o => o.toLowerCase().includes(search.toLowerCase()));
  const count = selected.length;

  const toggle = (val) => {
    if (selected.includes(val)) onChange(selected.filter(v => v !== val));
    else onChange([...selected, val]);
  };

  const displayLabel = count === 0 ? label : count === 1 ? selected[0] : `${label} (${count})`;

  return (
    <div className={`relative ${width}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className={`flex items-center justify-between w-full h-9 px-3 text-sm rounded-md border bg-white transition-colors hover:bg-slate-50 ${count > 0 ? 'border-purple-400 text-purple-700 font-medium' : 'border-slate-200 text-slate-600'}`}
      >
        <span className="truncate">{displayLabel}</span>
        <div className="flex items-center gap-1 ml-1 flex-shrink-0">
          {count > 0 && (
            <span
              className="text-purple-500 hover:text-red-500"
              onMouseDown={e => { e.stopPropagation(); onChange([]); }}
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 z-[9999] bg-white border border-slate-200 rounded-lg shadow-xl min-w-[180px] max-w-[260px]">
          {options.length > 5 && (
            <div className="p-2 border-b">
              <input
                autoFocus
                className="w-full text-sm px-2 py-1 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-purple-400"
                placeholder="Buscar..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          )}
          <div className="max-h-[220px] overflow-y-auto py-1">
            {filtered.length === 0 && (
              <p className="text-xs text-slate-400 px-3 py-2">Nenhum resultado</p>
            )}
            {filtered.map(opt => {
              const isChecked = selected.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggle(opt)}
                  className="flex items-center gap-2 w-full px-3 py-1.5 text-sm hover:bg-slate-50 text-left"
                >
                  <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-colors ${isChecked ? 'bg-purple-600 border-purple-600' : 'border-slate-300'}`}>
                    {isChecked && <Check className="w-2.5 h-2.5 text-white" />}
                  </div>
                  <span className="truncate text-slate-700">{opt}</span>
                </button>
              );
            })}
          </div>
          {count > 0 && (
            <div className="px-3 py-2 border-t">
              <button className="text-xs text-slate-400 hover:text-red-500 transition-colors" onClick={() => onChange([])}>
                Limpar seleção
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function MapFilters({ filters, onChange, filterOptions, onClear }) {
  const setMulti = (key) => (val) => onChange({ ...filters, [key]: val });

  return (
    <div className="bg-white border-b px-4 py-3 flex-shrink-0">
      <div className="flex flex-wrap items-center gap-2">
        {/* Busca */}
        <div className="relative flex-1 min-w-[200px] max-w-[280px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar cliente..."
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            className="pl-9 h-9"
          />
        </div>

        <MultiSelectDropdown
          label="Estado"
          options={filterOptions.states}
          selected={filters.states}
          onChange={setMulti('states')}
          width="w-[110px]"
        />

        <MultiSelectDropdown
          label="Revenda"
          options={filterOptions.resales}
          selected={filters.resales}
          onChange={setMulti('resales')}
          width="w-[140px]"
        />

        <MultiSelectDropdown
          label="Canal"
          options={filterOptions.channels}
          selected={filters.channels}
          onChange={setMulti('channels')}
          width="w-[120px]"
        />

        <MultiSelectDropdown
          label="Priorização"
          options={filterOptions.priorities}
          selected={filters.priorities}
          onChange={setMulti('priorities')}
          width="w-[130px]"
        />

        <MultiSelectDropdown
          label="Vendedor"
          options={filterOptions.vendedores}
          selected={filters.vendedores}
          onChange={setMulti('vendedores')}
          width="w-[140px]"
        />

        <MultiSelectDropdown
          label="Dia Visita"
          options={filterOptions.dias}
          selected={filters.diasVisita}
          onChange={setMulti('diasVisita')}
          width="w-[120px]"
        />

        <Button variant="ghost" size="sm" onClick={onClear} className="h-9">
          <RefreshCw className="w-4 h-4 mr-1" />
          Limpar
        </Button>
      </div>
    </div>
  );
}