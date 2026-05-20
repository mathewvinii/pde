import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, AlertCircle, XCircle, MapPin } from 'lucide-react';
import SummaryCard from './SummaryCard';
import AIProactiveInsights from '../ai/AIProactiveInsights';
import BestPracticesCard from './BestPracticesCard';
import SellerRanking from './SellerRanking';
import RecentEvaluationsSummary from './RecentEvaluationsSummary';
import ClientCategoryAnalysis from './ClientCategoryAnalysis';
import ClientPerformance from './ClientPerformance';
import EvolutionChart from './EvolutionChart';
import ChannelPillarSummary from './ChannelPillarSummary';
import ScoreSummaryBySellerReseller from './ScoreSummaryBySellerReseller';
import AIPredictiveWidget from '../ai/AIPredictiveWidget';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import DashboardToolbar from './DashboardToolbar';
import StandardFiltersPanel from '../filters/StandardFiltersPanel';

const cardAnimation = { initial: { opacity: 1 }, animate: { opacity: 1 }, transition: { duration: 0 } };

const DashboardOverview = React.memo(function DashboardOverview({
  filteredGlobalEvaluations,
  allEvaluations,
  globalFilters,
  setGlobalFilters,
  applyGlobalFilters,
  resetGlobalFilters,
  distinctFilterValues,
  isLoading,
  isWidgetVisible,
  openModalWithEvaluationDetails,
  setIsCustomizerOpen,
  setIsChartBuilderOpen,
  loadInitialData,
  allTarefas,
  activeClientCategories,
}) {
  const COLORS_CATEGORIES = useMemo(() => ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#A28CFF', '#FF008E', '#8E44AD'], []);
  const COLORS_PILLARS = useMemo(() => ['#4CAF50', '#2196F3', '#FFC107', '#FF9800', '#9E9E9E'], []);

  const summaryCounts = useMemo(() => ({
    approved: filteredGlobalEvaluations.length,
    pending: allEvaluations.filter(e => e.status === 'Pendente').length,
    reproved: allEvaluations.filter(e => e.status === 'Reprovada').length,
  }), [filteredGlobalEvaluations, allEvaluations]);

  return (
    <>
      <div className="flex justify-between items-center mb-3">
        <span className="text-xs text-slate-400 font-medium uppercase tracking-wide">Visão Geral</span>
        <DashboardToolbar
          onCustomize={() => setIsCustomizerOpen(true)}
          onAddChart={() => setIsChartBuilderOpen(true)}
          onRefresh={loadInitialData}
          isRefreshing={isLoading}
          exportSelector="[data-dashboard-content]"
          exportFileName="dashboard_principal"
          exportTitle="Dashboard Principal - Avaliações"
        />
      </div>

      <div data-dashboard-content>
        <div className="mb-4">
          <StandardFiltersPanel
            filters={globalFilters}
            setFilters={setGlobalFilters}
            onApply={applyGlobalFilters}
            onReset={resetGlobalFilters}
            distinctValues={distinctFilterValues}
            showForm={false}
            showStatus={false}
          />
        </div>

        {isWidgetVisible('summary_cards') && (
          <motion.div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5" variants={{ animate: { transition: { staggerChildren: 0.02 } } }} initial="initial" animate="animate">
            <motion.div variants={cardAnimation}>
              <SummaryCard 
                title="Aprovadas" 
                subtitle="execuções aprovadas"
                value={isLoading ? <Skeleton className="h-8 w-16" /> : summaryCounts.approved} 
                icon={<CheckCircle className="h-5 w-5 text-green-600" />}
                iconBgColor="bg-green-100"
                onClick={() => openModalWithEvaluationDetails({title: 'Avaliações Aprovadas (Período)', evaluations: filteredGlobalEvaluations })}
              />
            </motion.div>
            <motion.div variants={cardAnimation}>
              <SummaryCard 
                title="Pendentes" 
                subtitle="aguardando aprovação"
                value={isLoading ? <Skeleton className="h-8 w-16" /> : summaryCounts.pending} 
                icon={<AlertCircle className="h-5 w-5 text-amber-600" />}
                iconBgColor="bg-amber-100"
                onClick={() => openModalWithEvaluationDetails({title: 'Avaliações Pendentes (Geral)', evaluations: allEvaluations.filter(e => e.status === 'Pendente')})}
              />
            </motion.div>
            <motion.div variants={cardAnimation}>
              <SummaryCard 
                title="Reprovadas" 
                subtitle="devem ser revisadas"
                value={isLoading ? <Skeleton className="h-8 w-16" /> : summaryCounts.reproved} 
                icon={<XCircle className="h-5 w-5 text-red-600" />}
                iconBgColor="bg-red-100"
                onClick={() => openModalWithEvaluationDetails({title: 'Avaliações Reprovadas (Geral)', evaluations: allEvaluations.filter(e => e.status === 'Reprovada')})}
              />
            </motion.div>
          </motion.div>
        )}

        {(isWidgetVisible('ai_proactive') || isWidgetVisible('best_practices')) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
            {isWidgetVisible('ai_proactive') && (
              <motion.div variants={cardAnimation}>
                <AIProactiveInsights evaluations={allEvaluations} tarefas={allTarefas} onInsightAction={() => {}} />
              </motion.div>
            )}
            {isWidgetVisible('best_practices') && (
              <motion.div variants={cardAnimation}><BestPracticesCard /></motion.div>
            )}
          </div>
        )}

        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {isWidgetVisible('seller_ranking') && (
              <motion.div variants={cardAnimation}><SellerRanking evaluations={filteredGlobalEvaluations} /></motion.div>
            )}
            {isWidgetVisible('recent_evaluations') && (
              <motion.div variants={cardAnimation}><RecentEvaluationsSummary evaluations={filteredGlobalEvaluations} /></motion.div>
            )}
            {isWidgetVisible('category_analysis') && (
              <motion.div variants={cardAnimation}>
                <ClientCategoryAnalysis evaluations={filteredGlobalEvaluations} clientCategories={activeClientCategories} colors={COLORS_CATEGORIES} />
              </motion.div>
            )}
          </div>

          {isWidgetVisible('client_performance') && (
            <motion.div variants={cardAnimation}><ClientPerformance allEvaluations={allEvaluations} filteredEvaluations={filteredGlobalEvaluations} /></motion.div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {isWidgetVisible('evolution_chart') && (
              <motion.div variants={cardAnimation}>
                {isLoading ? <Skeleton className="h-64 w-full rounded-2xl" /> : <EvolutionChart evaluations={filteredGlobalEvaluations} timeGroup="month" />}
              </motion.div>
            )}
            {isWidgetVisible('channel_pillar') && (
              <motion.div variants={cardAnimation}>
                {isLoading ? <Skeleton className="h-64 w-full rounded-2xl" /> : <ChannelPillarSummary evaluations={filteredGlobalEvaluations} colors={COLORS_PILLARS}/>}
              </motion.div>
            )}
          </div>

          {isWidgetVisible('score_summary') && (
            <motion.div variants={cardAnimation}><ScoreSummaryBySellerReseller evaluations={filteredGlobalEvaluations} /></motion.div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {isWidgetVisible('ai_predictive') && (
              <motion.div variants={cardAnimation}>
                <AIPredictiveWidget evaluations={allEvaluations} title="Previsão de Tendências (IA)" />
              </motion.div>
            )}
            {isWidgetVisible('map_placeholder') && (
              <motion.div variants={cardAnimation}>
                <Card className="bg-white rounded-2xl border border-slate-100 shadow-sm h-full">
                  <CardHeader className="py-3 px-4 border-b border-slate-50">
                    <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-slate-400" /> Mapa de Execução
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="h-48 flex flex-col items-center justify-center gap-2">
                    <MapPin className="w-10 h-10 text-slate-200"/>
                    <p className="text-slate-400 text-sm">Em breve</p>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </>
  );
});

DashboardOverview.displayName = 'DashboardOverview';

export default DashboardOverview;