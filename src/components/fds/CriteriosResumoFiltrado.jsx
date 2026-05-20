import React, { useState } from 'react';
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Camera, Check, X, Pencil, Loader2, Search, Filter } from 'lucide-react';
import { Criteria } from '@/entities/Criteria';
import { useToast } from '@/components/ui/use-toast';
import CriterioFotoAuditoria from './CriterioFotoAuditoria';

const PILARES = ["PRESENÇA", "POSICIONAMENTO", "VISIBILIDADE", "PREÇO"];

const PILAR_BG = {
  "PRESENÇA": "bg-blue-100 text-blue-800",
  "POSICIONAMENTO": "bg-green-100 text-green-800",
  "VISIBILIDADE": "bg-amber-100 text-amber-800",
  "PREÇO": "bg-red-100 text-red-800",
};

export default function CriteriosResumoFiltrado({ criterios, onReload }) {
  const [filtroPilar, setFiltroPilar] = useState('todos');
  const [filtroFoto, setFiltroFoto] = useState('todos');
  const [filtroTexto, setFiltroTexto] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingForm, setEditingForm] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  const criteriosFiltrados = criterios.filter(c => {
    if (filtroPilar !== 'todos' && c.pillar !== filtroPilar) return false;
    if (filtroFoto === 'sim' && !c.imageRequired) return false;
    if (filtroFoto === 'nao' && c.imageRequired) return false;
    if (filtroFoto === 'comFoto' && !c.auditImageUrl) return false;
    if (filtroTexto && !c.title.toLowerCase().includes(filtroTexto.toLowerCase())) return false;
    return true;
  });

  const handleStartEdit = (c) => {
    setEditingId(c.id);
    setEditingForm({ title: c.title, description: c.description || '', weight: c.weight, imageRequired: c.imageRequired !== false });
  };

  const handleSaveEdit = async (c) => {
    if (!editingForm.title.trim()) { toast({ title: 'Título obrigatório', variant: 'destructive' }); return; }
    setSubmitting(true);
    try {
      await Criteria.update(c.id, { ...c, ...editingForm });
      toast({ title: 'Critério atualizado', variant: 'success' });
      setEditingId(null);
      onReload();
    } catch (err) {
      toast({ title: 'Erro ao salvar', description: err.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const countAtivos = {
    total: criterios.length,
    comFoto: criterios.filter(c => c.imageRequired).length,
    comAuditoria: criterios.filter(c => c.auditImageUrl).length,
  };

  return (
    <div className="space-y-3">
      {/* Estatísticas rápidas */}
      <div className="flex flex-wrap gap-2 text-xs text-slate-500">
        <span className="bg-slate-100 px-2 py-1 rounded-full">{countAtivos.total} critérios</span>
        <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full">{countAtivos.comFoto} exigem foto</span>
        <span className="bg-green-50 text-green-700 px-2 py-1 rounded-full">{countAtivos.comAuditoria} com foto de auditoria</span>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[160px]">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Buscar critério..."
            value={filtroTexto}
            onChange={e => setFiltroTexto(e.target.value)}
            className="h-8 pl-8 text-sm"
          />
        </div>
        <Select value={filtroPilar} onValueChange={setFiltroPilar}>
          <SelectTrigger className="h-8 w-[150px] text-sm">
            <SelectValue placeholder="Pilar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os pilares</SelectItem>
            {PILARES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filtroFoto} onValueChange={setFiltroFoto}>
          <SelectTrigger className="h-8 w-[155px] text-sm">
            <SelectValue placeholder="Foto" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todas as fotos</SelectItem>
            <SelectItem value="sim">Exige foto</SelectItem>
            <SelectItem value="nao">Não exige foto</SelectItem>
            <SelectItem value="comFoto">Com auditoria</SelectItem>
          </SelectContent>
        </Select>
        {(filtroPilar !== 'todos' || filtroFoto !== 'todos' || filtroTexto) && (
          <Button variant="ghost" size="sm" className="h-8 text-xs text-slate-500" onClick={() => { setFiltroPilar('todos'); setFiltroFoto('todos'); setFiltroTexto(''); }}>
            <X className="w-3 h-3 mr-1" /> Limpar
          </Button>
        )}
      </div>

      {/* Lista de critérios */}
      <div className="border rounded-lg overflow-hidden bg-white">
        {criteriosFiltrados.length === 0 ? (
          <div className="text-center text-slate-400 py-8 text-sm">
            <Filter className="w-5 h-5 mx-auto mb-2 opacity-40" />
            Nenhum critério encontrado com os filtros selecionados.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-500 text-xs uppercase tracking-wide">
                <th className="text-left px-3 py-2">Critério</th>
                <th className="text-center px-2 py-2 w-32">Pilar</th>
                <th className="text-center px-2 py-2 w-20">Pontos</th>
                <th className="text-center px-2 py-2 w-16">
                  <Camera className="w-3.5 h-3.5 inline" />
                </th>
                <th className="text-center px-2 py-2 w-16">Audit.</th>
                <th className="w-16 px-2 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {criteriosFiltrados.map((c, i) => {
                const isEditing = editingId === c.id;
                return (
                  <tr key={c.id} className={`border-b last:border-0 ${isEditing ? 'bg-amber-50' : i % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'} hover:bg-purple-50/30 transition-colors`}>
                    {/* Título / Descrição */}
                    <td className="px-3 py-2">
                      {isEditing ? (
                        <div className="space-y-1">
                          <Input value={editingForm.title} onChange={e => setEditingForm(p => ({ ...p, title: e.target.value }))} className="h-7 text-sm" autoFocus />
                          <Input value={editingForm.description} onChange={e => setEditingForm(p => ({ ...p, description: e.target.value }))} placeholder="Descrição" className="h-7 text-xs" />
                        </div>
                      ) : (
                        <div>
                          <span className="font-medium text-slate-800">{c.title}</span>
                          {c.description && <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{c.description}</p>}
                        </div>
                      )}
                    </td>
                    {/* Pilar */}
                    <td className="px-2 py-2 text-center">
                      <Badge className={`text-[10px] px-1.5 py-0 ${PILAR_BG[c.pillar]}`}>{c.pillar}</Badge>
                    </td>
                    {/* Pontos */}
                    <td className="px-2 py-2 text-center">
                      {isEditing ? (
                        <Input
                          type="number" min="1" max="100"
                          value={editingForm.weight}
                          onChange={e => setEditingForm(p => ({ ...p, weight: parseInt(e.target.value) || 0 }))}
                          className="h-7 text-xs text-center w-16 mx-auto"
                        />
                      ) : (
                        <span className="font-mono text-purple-700 font-semibold text-xs">{c.weight}pt</span>
                      )}
                    </td>
                    {/* Foto obrigatória */}
                    <td className="px-2 py-2 text-center">
                      {isEditing ? (
                        <Switch checked={editingForm.imageRequired} onCheckedChange={v => setEditingForm(p => ({ ...p, imageRequired: v }))} className="scale-75" />
                      ) : (
                        c.imageRequired
                          ? <Camera className="w-3.5 h-3.5 text-blue-500 mx-auto" />
                          : <span className="text-slate-300 text-xs">—</span>
                      )}
                    </td>
                    {/* Foto de auditoria */}
                    <td className="px-2 py-2 text-center">
                      {c.imageRequired && (
                        <div className="flex justify-center">
                          <CriterioFotoAuditoria criterio={c} onUpdated={onReload} />
                        </div>
                      )}
                    </td>
                    {/* Ações */}
                    <td className="px-2 py-2">
                      <div className="flex items-center justify-center gap-1">
                        {isEditing ? (
                          <>
                            <button className="p-1 rounded hover:bg-green-100 text-green-600 disabled:opacity-50" onClick={() => handleSaveEdit(c)} disabled={submitting} title="Salvar">
                              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                            </button>
                            <button className="p-1 rounded hover:bg-slate-100 text-slate-500" onClick={() => setEditingId(null)} title="Cancelar">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button className="p-1 rounded hover:bg-purple-100 text-slate-400 hover:text-purple-600" onClick={() => handleStartEdit(c)} title="Editar">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <p className="text-xs text-slate-400 text-right">
        {criteriosFiltrados.length} de {criterios.length} critérios exibidos
      </p>
    </div>
  );
}