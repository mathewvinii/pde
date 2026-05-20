import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Eye, Package, MapPin, User, Store, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const TIPO_COLOR = {
  'Entrada':       'bg-green-100 text-green-800 border border-green-200',
  'Saída':         'bg-red-100 text-red-800 border border-red-200',
  'Ajuste':        'bg-yellow-100 text-yellow-800 border border-yellow-200',
  'Saldo Inicial': 'bg-blue-100 text-blue-800 border border-blue-200',
};
const getTipoColor = (tipo) => TIPO_COLOR[tipo] || 'bg-gray-100 text-gray-700 border border-gray-200';

export default function PDVDetailModal({ isOpen, onClose, pdv, materiais }) {
  const [filters, setFilters] = useState({ startDate: '', endDate: '', tipo_movimentacao: 'all' });

  // Mapa para lookups O(1) em vez de .find() O(n) por linha
  const materiaisMap = useMemo(() => new Map(materiais.map(m => [m.id, m])), [materiais]);

  const filtered = useMemo(() => {
    if (!pdv) return [];
    let list = [...pdv.movimentacoes].sort((a, b) =>
      new Date(b.data_movimentacao) - new Date(a.data_movimentacao)
    );
    if (filters.startDate)
      list = list.filter(m => new Date(m.data_movimentacao) >= new Date(filters.startDate));
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      list = list.filter(m => new Date(m.data_movimentacao) <= end);
    }
    if (filters.tipo_movimentacao !== 'all')
      list = list.filter(m => m.tipo_movimentacao === filters.tipo_movimentacao);
    return list;
  }, [pdv, filters]);

  if (!pdv) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[92vh] flex flex-col rounded-3xl border-0 p-0 overflow-hidden shadow-2xl">
        {/* Header gradiente */}
        <div className="bg-gradient-to-br from-[#5B21B6] via-[#6D28D9] to-[#4338CA] px-6 pt-6 pb-5 flex-shrink-0 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4 pointer-events-none" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-white/15 rounded-2xl flex items-center justify-center border border-white/20">
                <Store className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-white font-extrabold text-base leading-tight">{pdv.cliente.fantasyName}</h2>
                <p className="text-white/55 text-xs font-mono mt-0.5">{pdv.cliente.codeERP}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="flex items-center gap-1.5 bg-white/10 rounded-xl px-3 py-1.5 text-xs text-white/80">
                <MapPin className="w-3 h-3 text-white/60" /><span>{pdv.cliente.channel} · {pdv.cliente.state}</span>
              </div>
              {pdv.cliente.salespersonName && (
                <div className="flex items-center gap-1.5 bg-white/10 rounded-xl px-3 py-1.5 text-xs text-white/80">
                  <User className="w-3 h-3 text-white/60" /><span>{pdv.cliente.salespersonName}</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 bg-white/15 rounded-xl px-3 py-1.5 text-xs text-white font-bold">
                <Package className="w-3 h-3 text-green-300" /><span>{pdv.totalMovimentacoes} movimentações</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="p-5 space-y-4">
          {/* Filtros */}
          <div className="bg-slate-50 rounded-2xl border border-slate-100 p-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Filtros</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs text-slate-600 mb-1 block">Data Inicial</Label>
                <Input type="date" value={filters.startDate} className="rounded-xl border-slate-200 h-9 text-sm"
                  onChange={e => setFilters(p => ({ ...p, startDate: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs text-slate-600 mb-1 block">Data Final</Label>
                <Input type="date" value={filters.endDate} className="rounded-xl border-slate-200 h-9 text-sm"
                  onChange={e => setFilters(p => ({ ...p, endDate: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs text-slate-600 mb-1 block">Tipo</Label>
                <Select value={filters.tipo_movimentacao}
                  onValueChange={v => setFilters(p => ({ ...p, tipo_movimentacao: v }))}>
                  <SelectTrigger className="rounded-xl border-slate-200 h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="Entrada">Entrada</SelectItem>
                    <SelectItem value="Saída">Saída</SelectItem>
                    <SelectItem value="Ajuste">Ajuste</SelectItem>
                    <SelectItem value="Saldo Inicial">Saldo Inicial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Histórico */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-50 flex items-center gap-2">
              <Package className="w-4 h-4 text-purple-500" />
              <p className="text-sm font-semibold text-slate-700">Histórico de Movimentações ({filtered.length})</p>
            </div>
            <div className="p-0">
              {/* Desktop */}
              <div className="max-h-96 overflow-auto hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                      <TableHead>Data/Hora</TableHead>
                      <TableHead>Material</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Quantidade</TableHead>
                      <TableHead>Usuário</TableHead>
                      <TableHead>Observações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map(mov => {
                     const material = materiaisMap.get(mov.material_id);
                     return (
                       <TableRow key={mov.id} className="hover:bg-purple-50/20">
                          <TableCell className="font-mono text-sm">
                            {format(new Date(mov.data_movimentacao), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                          </TableCell>
                          <TableCell>
                            <div className="font-medium text-sm">{material?.codigo_material}</div>
                            <div className="text-xs text-gray-500 truncate max-w-32">{material?.descricao_material}</div>
                          </TableCell>
                          <TableCell>
                            <Badge className={getTipoColor(mov.tipo_movimentacao)}>{mov.tipo_movimentacao}</Badge>
                          </TableCell>
                          <TableCell>
                            <span className={`font-semibold ${mov.tipo_movimentacao === 'Entrada' ? 'text-green-600' : mov.tipo_movimentacao === 'Saída' ? 'text-red-600' : 'text-yellow-600'}`}>
                              {mov.tipo_movimentacao === 'Entrada' ? '+' : mov.tipo_movimentacao === 'Saída' ? '-' : '='}{mov.quantidade}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm">{mov.usuario_nome}</TableCell>
                          <TableCell className="text-sm max-w-48 truncate">{mov.observacoes || '-'}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile */}
              <div className="block md:hidden space-y-3 p-4 max-h-96 overflow-y-auto custom-scrollbar">
                {filtered.map(mov => {
                  const material = materiaisMap.get(mov.material_id);
                  return (
                    <Card key={mov.id} className="shadow-sm">
                      <CardContent className="p-3">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex-1">
                            <h4 className="font-semibold text-sm">{material?.codigo_material}</h4>
                            <p className="text-xs text-gray-500">{material?.descricao_material}</p>
                          </div>
                          <Badge className={getTipoColor(mov.tipo_movimentacao)}>{mov.tipo_movimentacao}</Badge>
                        </div>
                        <div className="space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="text-gray-500">Data/Hora:</span>
                            <span className="font-mono">{format(new Date(mov.data_movimentacao), 'dd/MM/yy HH:mm', { locale: ptBR })}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Quantidade:</span>
                            <span className={`font-semibold ${mov.tipo_movimentacao === 'Entrada' ? 'text-green-600' : mov.tipo_movimentacao === 'Saída' ? 'text-red-600' : 'text-yellow-600'}`}>
                              {mov.tipo_movimentacao === 'Entrada' ? '+' : mov.tipo_movimentacao === 'Saída' ? '-' : '='}{mov.quantidade}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Usuário:</span>
                            <span>{mov.usuario_nome}</span>
                          </div>
                          {mov.observacoes && (
                            <div className="flex justify-between">
                              <span className="text-gray-500">Obs:</span>
                              <span className="max-w-32">{mov.observacoes}</span>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {filtered.length === 0 && (
                <div className="text-center py-10">
                  <Package className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                  <p className="text-slate-400 text-sm">Nenhuma movimentação encontrada</p>
                </div>
              )}
            </div>
          </div>
          </div>{/* end p-5 space-y-4 */}
        </div>{/* end flex-1 overflow */}
      </DialogContent>
    </Dialog>
  );
}