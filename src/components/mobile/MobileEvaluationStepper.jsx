import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Check, Store, ChevronDown, ChevronUp, Building, Tag, MapPin, User, Calendar, Save, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import CriteriaItem from '@/components/evaluation/CriteriaItem';

const PILLARS = ["PRESENÇA", "POSICIONAMENTO", "VISIBILIDADE", "PREÇO"];

export default function MobileEvaluationStepper({
  sortedCriteria,
  evaluationData,
  onToggle,
  onImageUpload,
  uploadingImage,
  selectedClient,
  fotografiaSucesso,
  onBack,
  onFinalize,
  isSubmitting,
}) {
  const [currentPillarIdx, setCurrentPillarIdx] = useState(0);
  const [showClientInfo, setShowClientInfo] = useState(false);

  const totalSteps = PILLARS.length;
  const currentPillar = PILLARS[currentPillarIdx];
  const progress = ((currentPillarIdx + 1) / totalSteps) * 100;

  const pillarCriteria = sortedCriteria.filter(c => c.pillar === currentPillar);

  const getPillarProgress = (pillar) => {
    const criteria = sortedCriteria.filter(c => c.pillar === pillar);
    if (!criteria.length) return 100;
    const completed = criteria.filter(c =>
      evaluationData.criteria_results.find(r => r.criteria_id === c.id)?.is_completed
    ).length;
    return Math.round((completed / criteria.length) * 100);
  };

  const isPillarDone = (pillar) => getPillarProgress(pillar) === 100;

  const goNext = () => { if (currentPillarIdx < totalSteps - 1) setCurrentPillarIdx(p => p + 1); };
  const goPrev = () => { if (currentPillarIdx > 0) setCurrentPillarIdx(p => p - 1); };

  const isLastStep = currentPillarIdx === totalSteps - 1;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Header fixo */}
      <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b shadow-sm px-4 py-3">
        <div className="flex items-center justify-between mb-2">
          <button
            onClick={onBack}
            className="flex items-center gap-1 text-purple-600 font-medium text-sm"
          >
            <ChevronLeft className="w-5 h-5" />
            Voltar
          </button>
          <span className="text-sm text-slate-500 font-medium">
            {currentPillarIdx + 1} de {totalSteps}
          </span>
        </div>

        <Progress value={progress} className="h-2 mb-1" />
        <p className="text-xs text-slate-500 truncate">
          {fotografiaSucesso?.canalNome || 'Avaliação'} • {selectedClient?.fantasyName}
        </p>

        {/* Botão info PDV */}
        <button
          onClick={() => setShowClientInfo(!showClientInfo)}
          className="w-full mt-2 flex items-center justify-between px-3 py-2 bg-purple-50 rounded-lg text-purple-700 text-xs font-medium"
        >
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4" />
            <span>Informações do PDV</span>
          </div>
          {showClientInfo ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        <AnimatePresence>
          {showClientInfo && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-2 p-3 bg-gradient-to-br from-purple-50 to-indigo-50 rounded-lg border border-purple-100 grid grid-cols-2 gap-2 text-xs">
                {[
                  { icon: Building, label: 'Razão Social', value: selectedClient?.companyName },
                  { icon: Store, label: 'Fantasia', value: selectedClient?.fantasyName },
                  { icon: Tag, label: 'Canal', value: selectedClient?.channel },
                  { icon: MapPin, label: 'Cidade', value: selectedClient?.city ? `${selectedClient.city} - ${selectedClient.state}` : null },
                  { icon: User, label: 'Vendedor', value: selectedClient?.salespersonName },
                  { icon: Calendar, label: 'Frequência', value: selectedClient?.frequenciaVisita },
                ].map(({ icon: Icon, label, value }) => value ? (
                  <div key={label} className="flex items-start gap-1.5">
                    <Icon className="w-3 h-3 text-purple-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-slate-500 font-medium">{label}</p>
                      <p className="text-slate-800">{value}</p>
                    </div>
                  </div>
                ) : null)}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Dots de navegação */}
      <div className="flex justify-center gap-2 py-3 px-4">
        {PILLARS.map((pillar, idx) => {
          const done = isPillarDone(pillar);
          const active = idx === currentPillarIdx;
          return (
            <button
              key={pillar}
              onClick={() => setCurrentPillarIdx(idx)}
              className={`h-3 rounded-full transition-all touch-manipulation cursor-pointer ${active ? 'w-8 bg-purple-600' : done ? 'w-6 bg-green-400' : 'w-6 bg-slate-200'}`}
            />
          );
        })}
      </div>

      {/* Conteúdo do pilar atual */}
      <div className="flex-1 px-4 pb-28">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPillar}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {/* Título do pilar */}
            <div className="mb-3 py-2">
              <h2 className="text-base font-bold text-slate-800">{currentPillar}</h2>
              <p className="text-xs text-slate-500">{pillarCriteria.length} critério(s) • {getPillarProgress(currentPillar)}% concluído</p>
            </div>

            {pillarCriteria.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center shadow-sm">
                <p className="text-slate-500 text-sm">Nenhum critério cadastrado para este pilar.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {pillarCriteria.map(criteria => (
                  <CriteriaItem
                    key={criteria.id}
                    criteria={criteria}
                    value={evaluationData.criteria_results.find(r => r.criteria_id === criteria.id)}
                    onToggle={onToggle}
                    onImageUpload={onImageUpload}
                    isUploading={uploadingImage === criteria.id}
                  />
                ))}
              </div>
            )}

            {/* Indicador de salvamento */}
            <div className="flex items-center gap-1.5 text-xs text-green-600 mt-4 px-1">
              <Save className="w-3 h-3 shrink-0" />
              <span>Progresso salvo automaticamente</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer fixo */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-t shadow-lg px-4 py-3 z-40">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={goPrev}
            disabled={currentPillarIdx === 0}
            className="flex-1 py-3 rounded-xl"
          >
            <ChevronLeft className="w-5 h-5 mr-1" />
            Anterior
          </Button>

          {isLastStep ? (
            <Button
              onClick={onFinalize}
              disabled={isSubmitting}
              className="flex-1 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white"
            >
              <CheckCircle className="w-5 h-5 mr-1" />
              {isSubmitting ? 'Enviando...' : 'Finalizar'}
            </Button>
          ) : (
            <Button
              onClick={goNext}
              className="flex-1 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white"
            >
              Próximo
              <ChevronRight className="w-5 h-5 ml-1" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}