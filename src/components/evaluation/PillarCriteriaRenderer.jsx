import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import CriteriaItem from './CriteriaItem';
import { ClipboardList } from 'lucide-react';

const PillarCriteriaRenderer = React.memo(({
  pillar,
  sortedCriteria,
  evaluationData,
  onToggle,
  onImageUpload,
  uploadingImage,
  onMarketPriceChange,
}) => {
  const pillarCriteria = useMemo(() => {
    return sortedCriteria.filter(c => c.pillar === pillar);
  }, [sortedCriteria, pillar]);

  const completedCount = useMemo(() => {
    return pillarCriteria.filter(c => 
      evaluationData.criteria_results.find(r => r.criteria_id === c.id)?.is_completed
    ).length;
  }, [pillarCriteria, evaluationData.criteria_results]);

  return (
    <motion.div
      key={pillar}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
    >
      {/* Header do pilar */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-purple-100 rounded-xl flex items-center justify-center">
            <ClipboardList className="w-4 h-4 text-purple-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">{pillar}</h3>
            <p className="text-xs text-slate-500">
              {completedCount} de {pillarCriteria.length} critérios
            </p>
          </div>
        </div>
        <span className="text-xs font-semibold text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full">
          {pillarCriteria.length > 0 
            ? Math.round((completedCount / pillarCriteria.length) * 100) 
            : 0}%
        </span>
      </div>

      {pillarCriteria.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center">
          <p className="text-slate-500 text-sm">Nenhum critério cadastrado para este pilar.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pillarCriteria.map((criteria) => {
            const presencaValue = criteria.linkedPresencaCriteriaId
              ? evaluationData.criteria_results.find(res => res.criteria_id === criteria.linkedPresencaCriteriaId)
              : null;

            const criteriaValue = evaluationData.criteria_results.find(res => res.criteria_id === criteria.id);

            return (
              <CriteriaItem
                key={criteria.id}
                criteria={criteria}
                value={criteriaValue}
                onToggle={onToggle}
                onImageUpload={onImageUpload}
                isUploading={uploadingImage === criteria.id}
                onMarketPriceChange={onMarketPriceChange}
                presencaValue={presencaValue}
              />
            );
          })}
        </div>
      )}
    </motion.div>
  );
}, (prevProps, nextProps) => {
  if (prevProps.pillar !== nextProps.pillar) return false;
  if (prevProps.uploadingImage !== nextProps.uploadingImage) return false;
  const prevCriteria = prevProps.sortedCriteria.filter(c => c.pillar === prevProps.pillar);
  const nextCriteria = nextProps.sortedCriteria.filter(c => c.pillar === nextProps.pillar);
  if (prevCriteria.length !== nextCriteria.length) return false;
  const prevResults = prevProps.evaluationData.criteria_results.filter(
    r => prevCriteria.some(c => c.id === r.criteria_id)
  );
  const nextResults = nextProps.evaluationData.criteria_results.filter(
    r => nextCriteria.some(c => c.id === r.criteria_id)
  );
  return JSON.stringify(prevResults) === JSON.stringify(nextResults);
});

PillarCriteriaRenderer.displayName = 'PillarCriteriaRenderer';

export default PillarCriteriaRenderer;