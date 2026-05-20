import React, { useState, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Edit, Trash2, Copy, Settings, Plus, CheckCircle, XCircle, ArrowUpDown, Search, BarChart3 } from 'lucide-react';

const PILARES = ['PRESENÇA', 'POSICIONAMENTO', 'VISIBILIDADE', 'PREÇO'];

const pilarColor = {
  'PRESENÇA': 'bg-blue-100 text-blue-700',
  'POSICIONAMENTO': 'bg-orange-100 text-orange-700',
  'VISIBILIDADE': 'bg-purple-100 text-purple-700',
  'PREÇO': 'bg-green-100 text-green-700',
};

export default function FDSTabelaView({
  fdsRecords,
  canais,
  onEdit,
  onDelete,
  onDuplicate,
  onEditCriterios,
  onAdd,
}) {
  const [filterCanal, setFilterCanal] = useState('todos');
  const [filterEstado, setFilterEstado] = useState('todos');
  const [filterStatus, setFilterStatus] = useState('todos');
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState('canalNome');
  const [sortDir, setSortDir] = useState('asc');

  const estados = useMemo(() => {
    const uf = [...new Set(fdsRecords.map(f => f.estado).filter(Boolean))].sort();
    return uf;
  }, [fdsRecords]);

  const filtered = useMemo(() => {
    return fdsRecords
      .filter(f => {
        if (filterCanal !== 'todos' && f.canalId !== filterCanal) return false;
        if (filterEstado !== 'todos' && f.estado !== filterEstado) return false;
        if (filterStatus !== 'todos' && f.status !== filterStatus) return false;
        if (search) {
          const q = search.toLowerCase();
          return (
            f.canalNome?.toLowerCase().includes(q) ||
            f.estado?.toLowerCase().includes(q) ||
            f.descricaoGeral?.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const va = (a[sortField] || '').toString().toLowerCase();
        const vb = (b[sortField] || '').toString().toLowerCase();
        return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      });
  }, [fdsRecords, filterCanal, filterEstado, filterStatus, search, sortField, sortDir]);

  const toggleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const SortHeader = ({ field, label }) => (
    <button
      onClick={() => toggleSort(field)}
      className="flex items-center gap-1 font-semibold text-slate-700 hover:text-purple-600 transition-colors whitespace-nowrap"
    >
      {label}
      <ArrowUpDown className={`w-3.5 h-3.5 ${sortField === field ? 'text-purple-600' : 'text-slate-400'}`} />
    </button>
  );

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-md overflow-hidden">
      {/* Filtros */}
      <div className="p-4 border-b border-slate-100 bg-slate-50 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar..."
            className="pl-8 h-8 text-sm bg-white"
          />
        </div>

        <Select value={filterCanal} onValueChange={setFilterCanal}>
          <SelectTrigger className="h-8 text-sm w-[160px] bg-white">
            <SelectValue placeholder="Canal" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os canais</SelectItem>
            {canais.map(c => (
              <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterEstado} onValueChange={setFilterEstado}>
          <SelectTrigger className="h-8 text-sm w-[120px] bg-white">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os UF</SelectItem>
            {estados.map(uf => (
              <SelectItem key={uf} value={uf}>{uf}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="h-8 text-sm w-[120px] bg-white">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            <SelectItem value="ativo">Ativo</SelectItem>
            <SelectItem value="inativo">Inativo</SelectItem>
          </SelectContent>
        </Select>

        <span className="text-xs text-slate-500 ml-auto whitespace-nowrap">
          {filtered.length} {filtered.length === 1 ? 'programa' : 'programas'}
        </span>

        <Button size="sm" onClick={onAdd} className="bg-purple-600 hover:bg-purple-700 text-white h-8 text-xs whitespace-nowrap">
          <Plus className="w-3.5 h-3.5 mr-1" /> Nova FDS
        </Button>
      </div>

      {/* Tabela */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left px-4 py-3"><SortHeader field="canalNome" label="Canal" /></th>
              <th className="text-left px-3 py-3"><SortHeader field="estado" label="Estado" /></th>
              <th className="text-left px-3 py-3 max-w-[200px]"><SortHeader field="descricaoGeral" label="Descrição" /></th>
              <th className="text-center px-3 py-3 font-semibold text-slate-700 text-xs">PRESENÇA</th>
              <th className="text-center px-3 py-3 font-semibold text-slate-700 text-xs">POSICION.</th>
              <th className="text-center px-3 py-3 font-semibold text-slate-700 text-xs">VISIB.</th>
              <th className="text-center px-3 py-3 font-semibold text-slate-700 text-xs">PREÇO</th>
              <th className="text-center px-3 py-3"><SortHeader field="status" label="Status" /></th>
              <th className="text-right px-4 py-3 font-semibold text-slate-700 text-xs">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-10 text-slate-400 text-sm">
                  Nenhum programa FDS encontrado com os filtros atuais.
                </td>
              </tr>
            ) : filtered.map(fds => (
              <FDSTableRow
                key={fds.id}
                fds={fds}
                onEdit={onEdit}
                onDelete={onDelete}
                onDuplicate={onDuplicate}
                onEditCriterios={onEditCriterios}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FDSTableRow({ fds, onEdit, onDelete, onDuplicate, onEditCriterios }) {
  const pilares = fds.maxPontosPorPilar || {};

  return (
    <tr className="hover:bg-purple-50/40 transition-colors group">
      <td className="px-4 py-3 font-medium text-slate-800 whitespace-nowrap">
        {fds.canalNome || '—'}
      </td>
      <td className="px-3 py-3">
        <Badge className="bg-blue-100 text-blue-700 border-blue-200 text-xs font-semibold">
          {fds.estado || '—'}
        </Badge>
      </td>
      <td className="px-3 py-3 max-w-[200px]">
        <span className="text-slate-600 text-xs truncate block" title={fds.descricaoGeral}>
          {fds.descricaoGeral || '—'}
        </span>
      </td>
      {/* Pilares */}
      {['PRESENÇA', 'POSICIONAMENTO', 'VISIBILIDADE', 'PREÇO'].map(pilar => (
        <td key={pilar} className="px-3 py-3 text-center">
          <span className={`text-xs font-bold px-2 py-0.5 rounded ${pilares[pilar] > 0 ? pilarColor[pilar] : 'text-slate-300'}`}>
            {pilares[pilar] > 0 ? pilares[pilar] : '—'}
          </span>
        </td>
      ))}
      <td className="px-3 py-3 text-center">
        {fds.status === 'ativo'
          ? <span className="inline-flex items-center gap-1 text-green-600 text-xs font-medium"><CheckCircle className="w-3.5 h-3.5" /> Ativo</span>
          : <span className="inline-flex items-center gap-1 text-red-500 text-xs font-medium"><XCircle className="w-3.5 h-3.5" /> Inativo</span>
        }
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-1.5 opacity-70 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost" size="icon"
            className="h-7 w-7 text-slate-500 hover:text-purple-600 hover:bg-purple-50"
            onClick={() => onEditCriterios(fds)}
            title="Editar Critérios"
          >
            <Settings className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost" size="icon"
            className="h-7 w-7 text-slate-500 hover:text-blue-600 hover:bg-blue-50"
            onClick={() => onEdit(fds)}
            title="Editar FDS"
          >
            <Edit className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost" size="icon"
            className="h-7 w-7 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
            onClick={() => onDuplicate(fds)}
            title="Duplicar para outro estado"
          >
            <Copy className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost" size="icon"
            className="h-7 w-7 text-slate-500 hover:text-red-500 hover:bg-red-50"
            onClick={() => onDelete(fds)}
            title="Excluir"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </td>
    </tr>
  );
}