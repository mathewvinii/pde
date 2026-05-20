import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { format, parseISO, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Search, Route, CheckCircle2, XCircle, MapPin, User, CalendarDays, BarChart2, Eye, Pencil, Trash2 } from 'lucide-react';
import StandardFiltersPanel from '../filters/StandardFiltersPanel';

export default function TradeRoutesTab({ evaluations, isLoading, onOpenDetails, onEdit, onDelete, showAdminControls }) {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    resaleName: '',
    evaluatorName: '',
    salespersonName: '',
    channel: '',
  });

  const distinctValues = useMemo(() => ({
    resales: [...new Set(evaluations.map(e => e.resaleName).filter(Boolean))].sort(),
    evaluatorNames: [...new Set(evaluations.map(e => e.evaluatorName).filter(Boolean))].sort(),
    salespersonNames: [...new Set(evaluations.map(e => e.salespersonName).filter(Boolean))].sort(),
    channels: [...new Set(evaluations.map(e => e.channel).filter(Boolean))].sort(),
  }), [evaluations]);

  const applyFilters = () => {};
  const resetFilters = () => setFilters({
    startDate: '',
    endDate: '',
    resaleName: '',
    evaluatorName: '',
    salespersonName: '',
    channel: '',
  });

  const filtered = useMemo(() => {
    let result = evaluations;

    if (search) {
      result = result.filter(e =>
        e.clientName?.toLowerCase().includes(search.toLowerCase()) ||
        e.evaluatorName?.toLowerCase().includes(search.toLowerCase()) ||
        e.resaleName?.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (filters.startDate) {
      const startDate = parseISO(filters.startDate);
      result = result.filter(e => parseISO(e.evaluationDate) >= startDate);
    }

    if (filters.endDate) {
      const endDate = parseISO(filters.endDate);
      result = result.filter(e => parseISO(e.evaluationDate) <= endDate);
    }

    if (filters.resaleName) result = result.filter(e => e.resaleName === filters.resaleName);
    if (filters.evaluatorName) result = result.filter(e => e.evaluatorName === filters.evaluatorName);
    if (filters.salespersonName) result = result.filter(e => e.salespersonName === filters.salespersonName);
    if (filters.channel) result = result.filter(e => e.channel === filters.channel);

    return result;
  }, [evaluations, search, filters]);

  // Stats
  const avgScore = filtered.length > 0 ? Math.round(filtered.reduce((s, e) => s + (e.score || 0), 0) / filtered.length) : 0;
  const approvedCount = filtered.filter(e => (e.score || 0) >= 70).length;

  if (isLoading && evaluations.length === 0) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total de Rotas', value: filtered.length, icon: Route, color: 'text-orange-600', bg: 'bg-orange-50 border-orange-100' },
          { label: 'Score Médio', value: `${avgScore}%`, icon: BarChart2, color: 'text-blue-600', bg: 'bg-blue-50 border-blue-100' },
          { label: 'Aprovadas (≥70%)', value: approvedCount, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50 border-green-100' },
          { label: 'Reprovadas (<70%)', value: filtered.length - approvedCount, icon: XCircle, color: 'text-red-600', bg: 'bg-red-50 border-red-100' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <Card key={label} className={`border ${bg}`}>
            <CardContent className="p-3 flex items-center gap-3">
              <Icon className={`w-5 h-5 ${color} shrink-0`} />
              <div>
                <p className="text-xs text-slate-500">{label}</p>
                <p className={`text-xl font-bold ${color}`}>{value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filtros Padrão */}
       <StandardFiltersPanel
         filters={filters}
         setFilters={setFilters}
         onApply={applyFilters}
         onReset={resetFilters}
         distinctValues={distinctValues}
         showForm={false}
         showStatus={false}
       />

       {/* Busca rápida */}
       <div className="relative">
         <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
         <Input
           value={search}
           onChange={e => setSearch(e.target.value)}
           placeholder="Buscar por cliente, avaliador, revenda..."
           className="pl-9 bg-white text-sm"
         />
       </div>

      {/* List */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 flex flex-col items-center justify-center text-center">
            <Route className="w-14 h-14 text-slate-200 mb-4" />
            <h3 className="text-lg font-semibold text-slate-600">Nenhuma rota encontrada</h3>
            <p className="text-slate-400 text-sm mt-1">Avaliações aprovadas do tipo Trade aparecerão aqui.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map(evaluation => {
            const score = evaluation.score || 0;
            const isApproved = score >= 70;
            const dateStr = evaluation.evaluationDate && isValid(parseISO(evaluation.evaluationDate))
              ? format(parseISO(evaluation.evaluationDate), "dd 'de' MMM yyyy", { locale: ptBR })
              : 'Data não informada';

            // Group criteria by pillar for mini summary
            const pillarSummary = {};
            (evaluation.criteria_results || []).forEach(cr => {
              if (!pillarSummary[cr.pillar]) pillarSummary[cr.pillar] = { total: 0, completed: 0 };
              pillarSummary[cr.pillar].total++;
              if (cr.is_completed) pillarSummary[cr.pillar].completed++;
            });

            return (
              <Card key={evaluation.id} className="border border-slate-200 bg-white hover:shadow-md transition-shadow overflow-hidden">
                <CardContent className="p-0">
                  {/* Top stripe */}
                  <div className={`h-1 w-full ${isApproved ? 'bg-green-500' : 'bg-red-400'}`} />
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-semibold text-slate-800 truncate">{evaluation.clientName}</h3>
                          <Badge variant="outline" className="text-xs shrink-0">{evaluation.channel}</Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-500">
                          <span className="flex items-center gap-1"><User className="w-3 h-3" />{evaluation.evaluatorName}</span>
                          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{evaluation.state} — {evaluation.resaleName}</span>
                          <span className="flex items-center gap-1"><CalendarDays className="w-3 h-3" />{dateStr}</span>
                        </div>

                        {/* Pillar mini bars */}
                        {Object.keys(pillarSummary).length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            {Object.entries(pillarSummary).map(([pillar, data]) => {
                              const pct = data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0;
                              return (
                                <div key={pillar} className="flex items-center gap-1.5 bg-slate-50 rounded-lg px-2 py-1">
                                  <span className="text-xs text-slate-500 font-medium">{pillar.charAt(0)}</span>
                                  <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full ${pct >= 70 ? 'bg-green-500' : pct >= 40 ? 'bg-amber-400' : 'bg-red-400'}`}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <span className="text-xs text-slate-400">{pct}%</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Score + actions */}
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <div className={`text-2xl font-bold ${isApproved ? 'text-green-600' : 'text-red-500'}`}>
                          {score}%
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0 text-slate-400 hover:text-slate-700"
                            onClick={() => onOpenDetails({ title: `Detalhes: ${evaluation.clientName}`, evaluations: [evaluation], singleView: true })}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          {showAdminControls && (
                            <>
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-slate-400 hover:text-blue-600" onClick={() => onEdit(evaluation)}>
                                <Pencil className="w-3.5 h-3.5" />
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-slate-400 hover:text-red-600" onClick={() => onDelete(evaluation)}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}