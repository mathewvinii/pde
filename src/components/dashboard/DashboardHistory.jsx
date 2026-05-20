import React, { useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { CheckSquare, List as ListIcon, LayoutGrid, Copy as CopyIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationNext, PaginationLink, PaginationEllipsis } from '@/components/ui/pagination';
import EvaluationHistoryCard from './EvaluationHistoryCard';
import EvaluationHistoryCardExpanded from './EvaluationHistoryCardExpanded';
import EvaluationHistoryFilters from './EvaluationHistoryFilters';
import StandardFiltersPanel from '../filters/StandardFiltersPanel';
import VirtualizedListWrapper from '../ui/VirtualizedListWrapper';

const DashboardHistory = React.memo(function DashboardHistory({
  filteredHistoryEvaluations,
  historyFilters,
  setHistoryFilters,
  applyHistoryFilters,
  resetHistoryFilters,
  distinctFilterValues,
  isLoading,
  historyCurrentPage,
  setHistoryCurrentPage,
  historyItemsPerPage,
  historyViewMode,
  setHistoryViewMode,
  selectedEvaluations,
  setSelectedEvaluations,
  usersMap,
  isAdminUser,
  hasFullData,
  openModalWithEvaluationDetails,
  handleEditEvaluation,
  handleDeleteEvaluation,
  handleCopyEvaluation,
  handleBulkCopy,
}) {
  const paginatedHistoryEvaluations = useMemo(() => {
    const startIndex = (historyCurrentPage - 1) * historyItemsPerPage;
    return filteredHistoryEvaluations.slice(startIndex, startIndex + historyItemsPerPage);
  }, [filteredHistoryEvaluations, historyCurrentPage, historyItemsPerPage]);

  const totalHistoryPages = Math.ceil(filteredHistoryEvaluations.length / historyItemsPerPage);

  const handleHistoryPageChange = useCallback((page) => {
    if (page >= 1 && page <= totalHistoryPages) {
      setHistoryCurrentPage(page);
    }
  }, [totalHistoryPages, setHistoryCurrentPage]);

  const handleSelectEvaluation = useCallback((evaluationId) => {
    setSelectedEvaluations(prev => {
      if (prev.includes(evaluationId)) {
        return prev.filter(id => id !== evaluationId);
      } else {
        return [...prev, evaluationId];
      }
    });
  }, [setSelectedEvaluations]);

  const handleSelectAll = useCallback(() => {
    if (selectedEvaluations.length === paginatedHistoryEvaluations.length) {
      setSelectedEvaluations([]);
    } else {
      setSelectedEvaluations(paginatedHistoryEvaluations.map(e => e.id));
    }
  }, [selectedEvaluations.length, paginatedHistoryEvaluations, setSelectedEvaluations]);

  const handleClearSelection = useCallback(() => {
    setSelectedEvaluations([]);
  }, [setSelectedEvaluations]);

  return (
    <>
      {!hasFullData && (
        <div className="mb-3 flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-700">
          <span>📅 Exibindo histórico do <strong>mês corrente</strong>. Altere o filtro de data para carregar todos os registros.</span>
        </div>
      )}
      
      <div className="mb-4">
        <StandardFiltersPanel
          filters={historyFilters}
          setFilters={setHistoryFilters}
          onApply={applyHistoryFilters}
          onReset={resetHistoryFilters}
          distinctValues={distinctFilterValues}
          showForm={true}
          showStatus={true}
        />
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
        {selectedEvaluations.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 rounded-lg px-4 py-2"
          >
            <CheckSquare className="w-4 h-4 text-indigo-600" />
            <span className="text-sm font-medium text-indigo-900">
              {selectedEvaluations.length} selecionada(s)
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={handleBulkCopy}
              className="ml-2 bg-white hover:bg-indigo-50 text-indigo-700 border-indigo-300"
            >
              <CopyIcon className="w-3.5 h-3.5 mr-1.5" />
              Copiar Selecionadas
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleClearSelection}
              className="text-slate-600 hover:text-slate-900"
            >
              Limpar
            </Button>
          </motion.div>
        )}

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm ml-auto">
          <button
            onClick={() => setHistoryViewMode('list')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
              historyViewMode === 'list' 
                ? 'bg-indigo-100 text-indigo-700 shadow-sm' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ListIcon className="w-4 h-4" />
            Lista
          </button>
          <button
            onClick={() => setHistoryViewMode('cards')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
              historyViewMode === 'cards' 
                ? 'bg-indigo-100 text-indigo-700 shadow-sm' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            Cards
          </button>
        </div>
      </div>

      {paginatedHistoryEvaluations.length > 0 && (
        <div className="mb-3 flex justify-start">
          <Button
            size="sm"
            variant="outline"
            onClick={handleSelectAll}
            className="text-slate-600 hover:text-slate-900"
          >
            <CheckSquare className="w-3.5 h-3.5 mr-1.5" />
            {selectedEvaluations.length === paginatedHistoryEvaluations.length 
              ? 'Desmarcar Todas' 
              : 'Selecionar Todas'}
          </Button>
        </div>
      )}

      {isLoading && paginatedHistoryEvaluations.length === 0 ? (
         <div className="space-y-4">
           {[1,2,3].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl"/>)}
         </div>
       ) : paginatedHistoryEvaluations.length > 0 ? (
         <>
           {historyViewMode === 'list' ? (
             <VirtualizedListWrapper
               items={paginatedHistoryEvaluations}
               itemHeight={140}
               height={600}
               noVirtualThreshold={30}
               renderItem={(evaluation) => (
                 <EvaluationHistoryCard 
                   evaluation={evaluation}
                   usersMap={usersMap}
                   isSelected={selectedEvaluations.includes(evaluation.id)}
                   onSelect={handleSelectEvaluation}
                   onOpenDetails={() => openModalWithEvaluationDetails({ title: `Detalhes da Avaliação: ${evaluation.clientName}`, evaluations: [evaluation], singleView: true })}
                   onEdit={handleEditEvaluation}
                   onDelete={handleDeleteEvaluation}
                   onCopy={handleCopyEvaluation}
                   showAdminControls={isAdminUser}
                 />
               )}
             />
           ) : (
             <VirtualizedListWrapper
               items={paginatedHistoryEvaluations}
               itemHeight={180}
               height={600}
               noVirtualThreshold={30}
               renderItem={(evaluation) => (
                 <EvaluationHistoryCardExpanded
                   evaluation={evaluation}
                   usersMap={usersMap}
                   isSelected={selectedEvaluations.includes(evaluation.id)}
                   onSelect={handleSelectEvaluation}
                   onEdit={handleEditEvaluation}
                   onDelete={handleDeleteEvaluation}
                   onCopy={handleCopyEvaluation}
                   showAdminControls={isAdminUser}
                 />
               )}
             />
           )}

                     {totalHistoryPages > 1 && (
            <Card className="mt-6">
              <CardContent className="p-4 flex justify-center">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handleHistoryPageChange(historyCurrentPage - 1); }} disabled={historyCurrentPage === 1} />
                    </PaginationItem>
                    
                    {Array.from({ length: totalHistoryPages }, (_, i) => i + 1).map((page, index) => {
                      if (page === 1 || page === 2 || page === totalHistoryPages || page === totalHistoryPages - 1 || 
                          (page >= historyCurrentPage - 1 && page <= historyCurrentPage + 1)) {
                        return (
                          <PaginationItem key={page}>
                            <PaginationLink href="#" onClick={(e) => { e.preventDefault(); handleHistoryPageChange(page); }} isActive={historyCurrentPage === page}>
                              {page}
                            </PaginationLink>
                          </PaginationItem>
                        );
                      } else if (
                        (page === historyCurrentPage - 2 && historyCurrentPage > 3) || 
                        (page === historyCurrentPage + 2 && historyCurrentPage < totalHistoryPages - 2) ||
                        (totalHistoryPages > 5 && page === 3 && historyCurrentPage > 4) ||
                        (totalHistoryPages > 5 && page === totalHistoryPages - 2 && historyCurrentPage < totalHistoryPages - 3)
                      ) {
                        if (page === historyCurrentPage - 2 && (historyCurrentPage - 2) > 2) {
                          return <PaginationItem key={`ellipsis-start-${index}`}><PaginationEllipsis /></PaginationItem>;
                        }
                        if (page === historyCurrentPage + 2 && (historyCurrentPage + 2) < (totalHistoryPages - 1)) {
                          return <PaginationItem key={`ellipsis-end-${index}`}><PaginationEllipsis /></PaginationItem>;
                        }
                      }
                      return null;
                    })}

                    <PaginationItem>
                      <PaginationNext href="#" onClick={(e) => { e.preventDefault(); handleHistoryPageChange(historyCurrentPage + 1); }} disabled={historyCurrentPage === totalHistoryPages} />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </CardContent>
            </Card>
          )}
          </>
          ) : (
        <Card className="mt-6">
          <CardContent className="py-12 flex flex-col items-center justify-center text-center">
            <ListIcon className="w-16 h-16 text-slate-300 mb-4" />
            <h3 className="text-xl font-semibold text-slate-600">Nenhuma Avaliação Encontrada</h3>
            <p className="text-slate-500 mt-2">Ajuste os filtros ou aguarde novas avaliações serem registradas.</p>
          </CardContent>
        </Card>
      )}
    </>
  );
});

DashboardHistory.displayName = 'DashboardHistory';

export default DashboardHistory;