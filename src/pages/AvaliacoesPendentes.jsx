import React, { useState, useEffect } from 'react';
import { Evaluation } from '@/entities/Evaluation';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { AlertCircle, RotateCcw, Eye, Info, CheckSquare, ClipboardList, UserCheck } from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';

import AvaliacaoDetalhesModal from '../components/pendentes/AvaliacaoDetalhesModal'; // Novo componente
import { Skeleton } from '@/components/ui/skeleton'; // Para loading state

export default function AvaliacoesPendentes() {
  const [evaluations, setEvaluations] = useState([]);
  const [filteredEvaluations, setFilteredEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    state: '',
    resaleName: '',
    channel: '',
    clientType: '',
    evaluatorName: '',
  });

  const [distinctValues, setDistinctValues] = useState({
    states: [],
    resales: [],
    channels: [],
    clientTypes: [],
    evaluatorNames: []
  });

  const [selectedEvaluation, setSelectedEvaluation] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [evaluationTypeFilter, setEvaluationTypeFilter] = useState('Trade');

  const loadPendingEvaluations = async () => {
    setLoading(true);
    try {
      // Busca todas de uma vez — filtro por tipo é feito em memória via useEffect reativo
      const data = await Evaluation.filter({ status: 'Pendente' }, '-evaluationDate');
      const validEvaluations = data.filter(evaluation => evaluation.clientName && evaluation.clientId);
      setEvaluations(validEvaluations);
    } catch (error) {
      console.error("Erro ao carregar avaliações pendentes:", error);
      setError("Falha ao carregar avaliações pendentes. Por favor, tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPendingEvaluations();
  // Carregar apenas no mount — filtro por tipo é reativo via useEffect de filtros
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const extractDistinctValues = (data) => {
    const states = [...new Set(data.map(item => item.state).filter(Boolean))].sort();
    const resales = [...new Set(data.map(item => item.resaleName).filter(Boolean))].sort();
    const channels = [...new Set(data.map(item => item.channel).filter(Boolean))].sort();
    const clientTypes = [...new Set(data.map(item => item.clientType).filter(Boolean))].sort();
    const evaluatorNames = [...new Set(data.map(item => item.evaluatorName).filter(Boolean))].sort();
    setDistinctValues({ states, resales, channels, clientTypes, evaluatorNames });
  };

  const handleFilterChange = (name, value) => {
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  // Filtros reativos — aplicados automaticamente + filtro por tipo de avaliação
  useEffect(() => {
    let temp = evaluations.filter(e =>
      e.evaluationType === evaluationTypeFilter || (!e.evaluationType && evaluationTypeFilter === 'Trade')
    );
    if (filters.startDate) {
      const startDate = parseISO(filters.startDate);
      temp = temp.filter(e => isValid(parseISO(e.evaluationDate)) && parseISO(e.evaluationDate) >= startDate);
    }
    if (filters.endDate) {
      const endDate = parseISO(filters.endDate);
      temp = temp.filter(e => isValid(parseISO(e.evaluationDate)) && parseISO(e.evaluationDate) <= endDate);
    }
    if (filters.state) temp = temp.filter(e => e.state === filters.state);
    if (filters.resaleName) temp = temp.filter(e => e.resaleName === filters.resaleName);
    if (filters.channel) temp = temp.filter(e => e.channel === filters.channel);
    if (filters.clientType) temp = temp.filter(e => e.clientType === filters.clientType);
    if (filters.evaluatorName) temp = temp.filter(e => e.evaluatorName === filters.evaluatorName);
    setFilteredEvaluations(temp);
    extractDistinctValues(temp);
  }, [filters, evaluations, evaluationTypeFilter]);

  const resetFilters = () => {
    setFilters({ startDate: '', endDate: '', state: '', resaleName: '', channel: '', clientType: '', evaluatorName: '' });
  };

  const handleApprove = async (evaluation) => {
    try {
      await Evaluation.update(evaluation.id, { status: 'Aprovada', reprovalReason: null });
      // Atualização otimista — remove da lista local sem refetch completo
      setEvaluations(prev => prev.filter(e => e.id !== evaluation.id));
    } catch (error) {
      console.error("Erro ao aprovar avaliação:", error);
      loadPendingEvaluations(); // fallback: recarrega em caso de erro
    }
  };

  const handleReprove = async (evaluation, justification) => {
    try {
      await Evaluation.update(evaluation.id, { status: 'Reprovada', reprovalReason: justification });
      // Atualização otimista — remove da lista local sem refetch completo
      setEvaluations(prev => prev.filter(e => e.id !== evaluation.id));
    } catch (error) {
      console.error("Erro ao reprovar avaliação:", error);
      loadPendingEvaluations(); // fallback: recarrega em caso de erro
    }
  };

  const openDetailsModal = (evaluation) => {
    setSelectedEvaluation(evaluation);
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen" style={{ background: '#F5F7FA' }}>
      {/* Header padronizado */}
      <div className="px-4 md:px-6 pt-5 pb-6" style={{ background: '#ffffff', borderBottom: '1px solid #E5E7EB' }}>
        <div className="max-w-7xl mx-auto flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl flex items-center justify-center flex-shrink-0 border border-slate-200" style={{ background: '#EFF6FF' }}>
            <AlertCircle className="w-4.5 h-4.5" style={{ color: '#2563EB' }} />
          </div>
          <div>
            <h1 className="text-lg md:text-2xl font-extrabold text-slate-800 leading-tight">Avaliações Pendentes</h1>
            <p className="text-slate-500 text-xs mt-0.5">Revise avaliações que aguardam aprovação</p>
          </div>
        </div>
      </div>

      <div className="p-4 md:p-6 max-w-7xl mx-auto">

      {/* Tabs de tipo */}
      <div className="flex mb-5 overflow-x-auto pb-1">
        <div className="bg-white border border-slate-200 p-1 rounded-full inline-flex gap-0.5 shadow-sm min-w-max">
          {[
            { value: 'Trade', label: 'Execução Trade', Icon: CheckSquare },
            { value: 'Promotor', label: 'Avaliação Promotor', Icon: UserCheck },
            { value: 'Custom', label: 'Formulários', Icon: ClipboardList },
          ].map(({ value, label, Icon }) => (
            <button
              key={value}
              onClick={() => setEvaluationTypeFilter(value)}
              style={evaluationTypeFilter === value ? { background: '#2563EB', color: '#ffffff' } : {}}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs md:text-sm font-medium rounded-full transition-all whitespace-nowrap ${
                 evaluationTypeFilter === value
                   ? 'shadow-sm'
                   : 'text-slate-500 hover:text-slate-700'
               }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <Card className="mb-5 shadow-sm rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <Input type="date" value={filters.startDate} onChange={e => handleFilterChange('startDate', e.target.value)} className="h-9 rounded-xl bg-slate-50 border-slate-200 text-sm" placeholder="Data inicial" />
            <Input type="date" value={filters.endDate} onChange={e => handleFilterChange('endDate', e.target.value)} className="h-9 rounded-xl bg-slate-50 border-slate-200 text-sm" placeholder="Data final" />
            <Select value={filters.state} onValueChange={value => handleFilterChange('state', value)}>
              <SelectTrigger className="h-9 rounded-xl bg-slate-50 border-slate-200 text-sm"><SelectValue placeholder="Estado (UF)" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Todos os estados</SelectItem>
                {distinctValues.states?.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filters.resaleName} onValueChange={value => handleFilterChange('resaleName', value)}>
              <SelectTrigger className="h-9 rounded-xl bg-slate-50 border-slate-200 text-sm"><SelectValue placeholder="Revenda" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Todas as revendas</SelectItem>
                {distinctValues.resales?.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filters.channel} onValueChange={value => handleFilterChange('channel', value)}>
              <SelectTrigger className="h-9 rounded-xl bg-slate-50 border-slate-200 text-sm"><SelectValue placeholder="Canal" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Todos os canais</SelectItem>
                {distinctValues.channels?.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filters.evaluatorName} onValueChange={value => handleFilterChange('evaluatorName', value)}>
              <SelectTrigger className="h-9 rounded-xl bg-slate-50 border-slate-200 text-sm"><SelectValue placeholder="Avaliador" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Todos os avaliadores</SelectItem>
                {distinctValues.evaluatorNames?.map(en => <SelectItem key={en} value={en}>{en}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {Object.values(filters).some(Boolean) && (
            <div className="flex justify-end mt-3 pt-3 border-t border-slate-100">
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-slate-500 hover:text-red-600 gap-1.5 rounded-xl text-xs h-7">
                <RotateCcw className="w-3 h-3" /> Limpar filtros
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contagem reativa de resultados */}
      {!loading && (
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm text-slate-500">
            <span className="font-semibold text-slate-700">{filteredEvaluations.length}</span> avaliação{filteredEvaluations.length !== 1 ? 'ões' : ''} pendente{filteredEvaluations.length !== 1 ? 's' : ''}
          </p>
          {Object.values(filters).some(Boolean) && (
            <span className="text-xs font-medium px-2.5 py-1 rounded-full" style={{ color: '#2563EB', background: '#EFF6FF' }}>Filtros ativos</span>
          )}
        </div>
      )}

      <div className="space-y-4">
        {loading ? (
           Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} className="shadow-sm rounded-2xl overflow-hidden bg-white border-slate-200">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3 mb-2.5">
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-2/3 rounded-lg" />
                    <Skeleton className="h-3 w-1/3 rounded-lg" />
                  </div>
                  <Skeleton className="h-7 w-12 rounded-lg flex-shrink-0" />
                </div>
                <div className="flex gap-3">
                  {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-3 w-16 rounded-lg" />)}
                </div>
              </CardContent>
            </Card>
           ))
        ) : filteredEvaluations.length === 0 ? (
          <Card className="shadow-sm rounded-2xl border-slate-200 bg-white">
            <CardContent className="p-10 text-center">
              <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Info className="h-6 w-6 text-slate-400" />
              </div>
              <h3 className="text-base font-semibold text-slate-700 mb-1">Nenhuma Avaliação Pendente</h3>
              <p className="text-sm text-slate-500">Não há avaliações pendentes com os filtros selecionados.</p>
            </CardContent>
          </Card>
        ) : (
          filteredEvaluations.map(evaluation => (
            <Card key={evaluation.id} className="shadow-sm rounded-2xl overflow-hidden hover:shadow-md transition-shadow duration-200 bg-white border-slate-200 cursor-pointer" onClick={() => openDetailsModal(evaluation)}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-slate-800 truncate">{evaluation.clientName}</h3>
                      <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded-full text-[10px] font-semibold flex-shrink-0">⏳ Pendente</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{evaluation.resaleName}</p>
                  </div>
                  <div className={`flex-shrink-0 text-xl font-extrabold ${evaluation.score >= 70 ? 'text-green-600' : evaluation.score >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                    {evaluation.score ?? '—'}%
                  </div>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>{evaluation.evaluationDate ? format(parseISO(evaluation.evaluationDate), 'dd/MM/yyyy') : 'N/A'}</span>
                  {evaluation.channel && <span>· {evaluation.channel}</span>}
                  {evaluation.state && <span>· {evaluation.state}</span>}
                  {evaluation.evaluatorName && <span>· {evaluation.evaluatorName}</span>}
                </div>
                <div className="mt-3 flex justify-end">
                  <span className="text-xs font-semibold flex items-center gap-1" style={{ color: '#2563EB' }}>
                          <Eye className="w-3 h-3" /> Toque para revisar
                  </span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {selectedEvaluation && (
        <AvaliacaoDetalhesModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          evaluation={selectedEvaluation}
          onApprove={handleApprove}
          onReprove={handleReprove}
        />
      )}
      </div>
    </div>
  );
}