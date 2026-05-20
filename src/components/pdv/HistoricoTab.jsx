import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { History, Filter, RotateCcw, Download, Loader2, Package } from 'lucide-react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import VirtualizedTable from '@/components/ui/VirtualizedTable';
import MobileFilters from '@/components/ui/MobileFilters';
import PrioritizationBadge from '@/components/shared/PrioritizationBadge';

const TIPO_COLOR = {
  'Entrada':       'bg-green-100 text-green-800 border border-green-200',
  'Saída':         'bg-red-100 text-red-800 border border-red-200',
  'Ajuste':        'bg-yellow-100 text-yellow-800 border border-yellow-200',
  'Saldo Inicial': 'bg-blue-100 text-blue-800 border border-blue-200',
};
const getTipoColor = (tipo) => TIPO_COLOR[tipo] || 'bg-gray-100 text-gray-700 border border-gray-200';

function FilterFields({ filters, setFilters, revendas, canais }) {
  const set = (key, value) => setFilters(p => ({ ...p, [key]: value }));
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      <div>
        <Label className="text-sm font-medium text-slate-700 mb-2 block">Nome Fantasia</Label>
        <Input placeholder="Nome do PDV..." value={filters.nome} onChange={e => set('nome', e.target.value)} className="h-9" />
      </div>
      <div>
        <Label className="text-sm font-medium text-slate-700 mb-2 block">Código ERP</Label>
        <Input placeholder="Código ERP..." value={filters.erp} onChange={e => set('erp', e.target.value)} className="h-9" />
      </div>
      <div>
        <Label className="text-sm font-medium text-slate-700 mb-2 block">Revenda</Label>
        <Select value={filters.revenda} onValueChange={v => set('revenda', v)}>
          <SelectTrigger className="h-9"><SelectValue placeholder="Todas" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as Revendas</SelectItem>
            {revendas.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label className="text-sm font-medium text-slate-700 mb-2 block">Canal</Label>
        <Select value={filters.canal} onValueChange={v => set('canal', v)}>
          <SelectTrigger className="h-9"><SelectValue placeholder="Todos" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os Canais</SelectItem>
            {canais.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label className="text-sm font-medium text-slate-700 mb-2 block">Vendedor</Label>
        <Input placeholder="Nome do vendedor..." value={filters.vendedor} onChange={e => set('vendedor', e.target.value)} className="h-9" />
      </div>
      <div>
        <Label className="text-sm font-medium text-slate-700 mb-2 block">Data Inicial</Label>
        <Input type="date" value={filters.startDate} onChange={e => set('startDate', e.target.value)} className="h-9" />
      </div>
      <div>
        <Label className="text-sm font-medium text-slate-700 mb-2 block">Data Final</Label>
        <Input type="date" value={filters.endDate} onChange={e => set('endDate', e.target.value)} className="h-9" />
      </div>
      <div>
        <Label className="text-sm font-medium text-slate-700 mb-2 block">Tipo Movimentação</Label>
        <Select value={filters.tipoMovimentacao} onValueChange={v => set('tipoMovimentacao', v)}>
          <SelectTrigger className="h-9"><SelectValue placeholder="Todos" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os Tipos</SelectItem>
            <SelectItem value="Entrada">Entrada</SelectItem>
            <SelectItem value="Saída">Saída</SelectItem>
            <SelectItem value="Ajuste">Ajuste</SelectItem>
            <SelectItem value="Saldo Inicial">Saldo Inicial</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

const MOBILE_PAGE_SIZE = 30;

export default function HistoricoTab({
  filteredHistorico,
  loadingHistorico,
  loadingHistoricoMore,
  historicoMovimentacoes,
  filters,
  setFilters,
  onReset,
  revendas,
  sentinelRef,
  historicoTableRef,
  onDownload,
}) {
  const [mobileVisible, setMobileVisible] = useState(MOBILE_PAGE_SIZE);
  const activeCount = Object.values(filters).filter(v => v && v !== 'all' && v !== '').length;

  // Reset mobile pagination when filters change
  useEffect(() => { setMobileVisible(MOBILE_PAGE_SIZE); }, [filteredHistorico]);

  // Distinct canais from loaded data
  const canais = [...new Set(historicoMovimentacoes.map(h => h.clienteInfo?.channel).filter(Boolean))];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      {/* Mobile Filters */}
      <div className="block md:hidden mb-6">
        <MobileFilters activeFiltersCount={activeCount} title="Filtros do Histórico">
          <div className="p-4 space-y-4">
            <FilterFields filters={filters} setFilters={setFilters} revendas={revendas} canais={canais} />
            <Button onClick={onReset} variant="outline" className="w-full">
              <RotateCcw className="w-4 h-4 mr-2" /> Limpar Filtros
            </Button>
          </div>
        </MobileFilters>
      </div>

      {/* Desktop Filters */}
      <Card className="mb-6 hidden md:block bg-white/70 backdrop-blur-sm shadow-xl rounded-2xl border-purple-200/50">
        <CardHeader>
          <CardTitle className="flex items-center text-lg text-slate-800">
            <Filter className="w-5 h-5 mr-3 text-purple-600" /> Filtros do Histórico
          </CardTitle>
        </CardHeader>
        <CardContent>
          <FilterFields filters={filters} setFilters={setFilters} revendas={revendas} canais={canais} />
          <div className="flex gap-2 mt-4">
            <Button onClick={onReset} variant="outline" size="sm">
              <RotateCcw className="w-4 h-4 mr-2" /> Limpar Filtros
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabela */}
      <Card className="bg-white shadow-xl rounded-2xl overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between bg-gradient-to-br from-purple-50 to-indigo-50 border-b p-4">
          <CardTitle className="flex items-center text-lg text-slate-800">
            <History className="w-5 h-5 mr-3 text-purple-700" />
            Histórico de Movimentações ({filteredHistorico.length} registros)
          </CardTitle>
          <Button onClick={onDownload} variant="outline" size="sm" className="bg-white/50 hover:bg-white/80 border-purple-200">
            <Download className="w-4 h-4 mr-2" /> Baixar PNG
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {loadingHistorico ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto" />
              <p className="text-slate-500 mt-2">Carregando histórico...</p>
            </div>
          ) : (
            <>
              {/* Desktop: Tabela Virtualizada */}
              <div ref={historicoTableRef} className="hidden md:block">
                <VirtualizedTable
                  rows={filteredHistorico}
                  rowHeight={52}
                  containerHeight={520}
                  emptyMessage="Nenhuma movimentação encontrada"
                  header={
                    <thead className="bg-purple-50/60 sticky top-0 z-10">
                      <tr>
                        <th className="text-left text-xs font-semibold text-purple-900 px-3 py-2 w-24">Data/Hora</th>
                        <th className="text-left text-xs font-semibold text-purple-900 px-3 py-2 w-36">Nome Fantasia</th>
                        <th className="text-left text-xs font-semibold text-purple-900 px-3 py-2 w-24">Cód. ERP</th>
                        <th className="text-left text-xs font-semibold text-purple-900 px-3 py-2 w-28">Canal</th>
                        <th className="text-left text-xs font-semibold text-purple-900 px-3 py-2 w-32">Vendedor</th>
                        <th className="text-left text-xs font-semibold text-purple-900 px-3 py-2 w-24">Prior.</th>
                        <th className="text-left text-xs font-semibold text-purple-900 px-3 py-2 w-36">Material</th>
                        <th className="text-left text-xs font-semibold text-purple-900 px-3 py-2 w-24">Tipo</th>
                        <th className="text-center text-xs font-semibold text-purple-900 px-3 py-2 w-16">Qtd</th>
                        <th className="text-left text-xs font-semibold text-purple-900 px-3 py-2 w-36">Observação</th>
                      </tr>
                    </thead>
                  }
                  renderRow={(mov) => (
                    <tr key={mov.id} className="hover:bg-purple-50/60 transition-colors border-b border-slate-100">
                      <td className="px-3 py-1.5 w-24">
                        <div className="font-mono text-xs whitespace-nowrap">{format(new Date(mov.data_movimentacao), 'dd/MM/yy', { locale: ptBR })}</div>
                        <div className="text-[10px] text-slate-500">{format(new Date(mov.data_movimentacao), 'HH:mm', { locale: ptBR })}</div>
                      </td>
                      <td className="px-3 py-1.5 w-36 text-sm font-medium text-slate-800 truncate max-w-36">{mov.clienteInfo?.fantasyName || 'N/A'}</td>
                      <td className="px-3 py-1.5 w-24 font-mono text-xs text-slate-600">{mov.clienteInfo?.codeERP || 'N/A'}</td>
                      <td className="px-3 py-1.5 w-28 text-xs text-slate-600 truncate">{mov.clienteInfo?.channel || 'N/A'}</td>
                      <td className="px-3 py-1.5 w-32 text-xs text-slate-600 truncate">{mov.clienteInfo?.salespersonName || 'N/A'}</td>
                      <td className="px-3 py-1.5 w-24">
                        <PrioritizationBadge category={mov.clienteInfo?.prioritizationMatrix} size="sm" variant="pill" />
                      </td>
                      <td className="px-3 py-1.5 w-36">
                        <div className="text-xs font-medium text-slate-800 truncate">{mov.materialInfo?.codigo_material || 'N/A'}</div>
                        <div className="text-[10px] text-slate-500 truncate">{mov.materialInfo?.descricao_material || 'N/A'}</div>
                      </td>
                      <td className="px-3 py-1.5 w-24">
                        <Badge className={`${getTipoColor(mov.tipo_movimentacao)} text-xs px-1.5 py-0.5`}>{mov.tipo_movimentacao}</Badge>
                      </td>
                      <td className="px-3 py-1.5 w-16 text-center">
                        <span className={`font-semibold text-sm ${mov.tipo_movimentacao === 'Entrada' ? 'text-green-600' : mov.tipo_movimentacao === 'Saída' ? 'text-red-600' : 'text-yellow-600'}`}>
                          {mov.tipo_movimentacao === 'Entrada' ? '+' : mov.tipo_movimentacao === 'Saída' ? '-' : '='}{mov.quantidade}
                        </span>
                      </td>
                      <td className="px-3 py-1.5 w-36 text-xs text-slate-500 truncate">{mov.observacoes || '-'}</td>
                    </tr>
                  )}
                />
                <div ref={sentinelRef} className="h-1" />
                {loadingHistoricoMore && (
                  <div className="flex items-center justify-center py-4 gap-2 text-slate-500 text-sm">
                    <Loader2 className="w-4 h-4 animate-spin" /> Carregando mais...
                  </div>
                )}
              </div>

              {/* Mobile: Cards com paginação simples para não renderizar tudo de uma vez */}
              <div className="block md:hidden space-y-4 p-4 bg-slate-50/50">
                {filteredHistorico.slice(0, mobileVisible).map((mov) => (
                  <Card key={mov.id} className="bg-white rounded-xl shadow-lg border">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <h4 className="font-semibold text-slate-900">{mov.clienteInfo?.fantasyName || 'N/A'}</h4>
                          <p className="text-sm text-slate-600 font-mono">{mov.clienteInfo?.codeERP || 'N/A'}</p>
                        </div>
                        <Badge className={`${getTipoColor(mov.tipo_movimentacao)} font-medium`}>{mov.tipo_movimentacao}</Badge>
                      </div>
                      <div className="space-y-2 text-sm border-t pt-3 mt-3">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Data/Hora:</span>
                          <span className="font-mono text-slate-700">{format(new Date(mov.data_movimentacao), 'dd/MM/yy HH:mm', { locale: ptBR })}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Canal:</span>
                          <span className="text-slate-700">{mov.clienteInfo?.channel || 'N/A'}</span>
                        </div>
                        {mov.clienteInfo?.salespersonName && (
                          <div className="flex justify-between">
                            <span className="text-slate-500">Vendedor:</span>
                            <span className="text-slate-700">{mov.clienteInfo.salespersonName}</span>
                          </div>
                        )}
                        <div className="flex justify-between items-start pt-2 border-t mt-2">
                          <span className="text-slate-500 font-medium">Material:</span>
                          <div className="text-right">
                            <div className="font-semibold text-slate-800">{mov.materialInfo?.codigo_material || 'N/A'}</div>
                            <div className="text-xs text-slate-500">{mov.materialInfo?.descricao_material || 'N/A'}</div>
                          </div>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500 font-medium">Quantidade:</span>
                          <span className={`font-bold text-lg ${mov.tipo_movimentacao === 'Entrada' ? 'text-green-600' : mov.tipo_movimentacao === 'Saída' ? 'text-red-600' : 'text-yellow-600'}`}>
                            {mov.tipo_movimentacao === 'Entrada' ? '+' : mov.tipo_movimentacao === 'Saída' ? '-' : '='}{mov.quantidade}
                          </span>
                        </div>
                        {mov.observacoes && (
                          <div className="flex flex-col pt-2 border-t mt-2">
                            <span className="text-slate-500 font-medium mb-1">Observação:</span>
                            <p className="text-slate-700">{mov.observacoes}</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {mobileVisible < filteredHistorico.length && (
                  <button
                    onClick={() => setMobileVisible(v => v + MOBILE_PAGE_SIZE)}
                    className="w-full py-3 text-sm font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 rounded-xl border border-purple-200 transition-colors"
                  >
                    Ver mais ({filteredHistorico.length - mobileVisible} restantes)
                  </button>
                )}
              </div>

              {filteredHistorico.length === 0 && !loadingHistorico && (
                <div className="text-center py-16">
                  <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-slate-600">Nenhuma movimentação encontrada</h3>
                  <p className="text-slate-500 mt-2">Tente ajustar os filtros.</p>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}