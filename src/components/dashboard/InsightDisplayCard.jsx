import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Loader2, Lightbulb, TrendingUp, TrendingDown, ClipboardList, User, Calendar, Eye, LayoutList, Users } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';

const InsightSection = ({ icon, title, content, colorClass }) => (
  <div className="mt-4">
    <h3 className={`text-md font-semibold flex items-center gap-2 mb-2 ${colorClass}`}>
      {icon}
      {title}
    </h3>
    <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">{content}</p>
  </div>
);

const InsightDisplayCard = ({ insightReport, isLoading }) => {
  if (isLoading) {
    return (
      <Card className="min-h-[300px] flex flex-col items-center justify-center text-center p-6 bg-blue-50/50 border-blue-200 shadow-md">
        <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
        <CardTitle className="text-lg font-semibold text-blue-700">Gerando Insights com IA...</CardTitle>
        <CardDescription className="text-blue-600 mt-1">
          Estamos analisando os dados para você. Isso pode levar alguns segundos.
        </CardDescription>
      </Card>
    );
  }

  if (!insightReport) {
    return (
      <Card className="min-h-[300px] flex flex-col items-center justify-center text-center p-6 bg-slate-50 border-dashed">
        <Lightbulb className="w-12 h-12 text-slate-400 mb-4" />
        <CardTitle className="text-lg font-semibold text-slate-600">Nenhum Insight para Exibir</CardTitle>
        <CardDescription className="text-slate-500 mt-1">
          Selecione os filtros acima e clique em "Gerar Insights" para começar.
        </CardDescription>
      </Card>
    );
  }

  if (insightReport._outdated) {
    return (
      <Card className="min-h-[200px] flex flex-col items-center justify-center text-center p-6 bg-amber-50 border-amber-200">
        <Lightbulb className="w-10 h-10 text-amber-500 mb-3" />
        <CardTitle className="text-base font-semibold text-amber-700">Insight no formato antigo</CardTitle>
        <CardDescription className="text-amber-600 mt-1 text-sm">
          Este insight foi gerado antes da atualização do formato ONE PAGE para Avaliadores.<br />
          Clique em <strong>"Gerar Novo Insight (substituir)"</strong> acima para gerar o relatório atualizado.
        </CardDescription>
      </Card>
    );
  }

  const isAvaliadorReport = !!insightReport.evaluatorPerception;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="shadow-xl border-t-4 border-purple-500">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2 mb-1">
              {isAvaliadorReport && (
                <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">Relatório ONE PAGE — Avaliador</span>
              )}
            </div>
            <CardTitle className="text-xl font-bold text-slate-800">Relatório de Performance: {insightReport.analysisSubjectName}</CardTitle>
            <CardDescription className="text-sm text-slate-500">
              Análise para o formulário "{insightReport.formTitle}" referente ao período de {insightReport.period}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-2">
            {isAvaliadorReport ? (
              <>
                <div className="p-4 bg-blue-50/70 rounded-lg border border-blue-100">
                  <InsightSection
                    icon={<Eye size={20} />}
                    title="Percepção Geral do Avaliador"
                    content={insightReport.evaluatorPerception}
                    colorClass="text-blue-700"
                  />
                </div>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
                  <InsightSection
                    icon={<LayoutList size={20} />}
                    title="Resumo por Pilares / Temas do Formulário"
                    content={insightReport.pillarSummary}
                    colorClass="text-violet-700"
                  />
                </div>
                <div className="p-4 bg-emerald-50/70 rounded-lg border border-emerald-100">
                  <InsightSection
                    icon={<Users size={20} />}
                    title="Análise por Vendedor"
                    content={insightReport.vendorBreakdown}
                    colorClass="text-emerald-700"
                  />
                </div>
                <div className="p-4 bg-indigo-50/70 rounded-lg border border-indigo-100">
                  <InsightSection
                    icon={<ClipboardList size={20} />}
                    title="Plano de Ação — Próximas Visitas"
                    content={insightReport.actionPlan}
                    colorClass="text-indigo-700"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="space-y-4 p-4 bg-slate-50 rounded-lg">
                  <InsightSection icon={<TrendingUp size={20} />} title="Pontos Fortes e Destaques" content={insightReport.strengths} colorClass="text-green-600" />
                  <InsightSection icon={<TrendingDown size={20} />} title="Pontos a Melhorar" content={insightReport.weaknesses} colorClass="text-red-600" />
                </div>
                <div className="p-4 bg-yellow-50/70 rounded-lg">
                  <InsightSection icon={<Lightbulb size={20} />} title="Oportunidades de Melhoria" content={insightReport.opportunities} colorClass="text-yellow-700" />
                </div>
                <div className="p-4 bg-indigo-50/70 rounded-lg">
                  <InsightSection icon={<ClipboardList size={20} />} title="Plano de Ação Sugerido" content={insightReport.actionPlan} colorClass="text-indigo-700" />
                </div>
              </>
            )}
          </CardContent>
          <CardFooter className="bg-slate-100/70 text-xs text-slate-500 p-3 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <User size={14} />
              <span>Gerado por: {insightReport.generatedByUserName}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar size={14} />
              <span>Em: {format(parseISO(insightReport.generationDate), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</span>
            </div>
          </CardFooter>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
};

export default InsightDisplayCard;