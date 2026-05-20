import React from 'react';
import { Progress } from "@/components/ui/progress";
import { CheckCircle2 } from 'lucide-react';

const EvaluationProgress = ({ subpages, progressData, activeSection }) => {
  const getTotalProgress = () => {
    let totalWeight = 0;
    let totalScore = 0;

    Object.values(progressData).forEach(section => {
      section.criteria.forEach(criteria => {
        totalWeight += criteria.weight;
        if (criteria.completed) {
          totalScore += criteria.weight;
        }
      });
    });

    return totalWeight > 0 ? (totalScore / totalWeight) * 100 : 0;
  };

  const totalProgress = getTotalProgress();

  return (
    <div className="bg-white rounded-2xl border border-purple-100 shadow-md overflow-hidden mb-4">
      {/* Header com progresso total */}
      <div className="bg-purple-50 border-b border-purple-100 px-4 py-3">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-semibold text-purple-800">Progresso da avaliação</h3>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold text-purple-600">{totalProgress.toFixed(0)}%</span>
            {totalProgress === 100 && (
              <CheckCircle2 className="w-5 h-5 text-green-500" />
            )}
          </div>
        </div>
        <Progress 
          value={totalProgress} 
          className="h-2 mt-2 bg-purple-100 [&>*]:bg-purple-600" 
        />
      </div>

      {/* Grid de pilares */}
      <div className="p-3">
        <div className="grid grid-cols-4 gap-2">
          {subpages.map((section) => {
            const sectionData = progressData[section] || { progress: 0, criteria: [] };
            const completed = sectionData.criteria.filter(c => c.completed).length;
            const total = sectionData.criteria.length;
            const sectionProgress = total > 0 ? (completed / total) * 100 : 0;
            const isActive = activeSection === section;
            const isComplete = sectionProgress === 100;

            return (
              <div
                key={section}
                className={`rounded-xl p-2.5 text-center transition-all ${
                  isActive
                    ? 'bg-purple-100 border-2 border-purple-300'
                    : isComplete
                      ? 'bg-green-50 border border-green-200'
                      : 'bg-slate-50 border border-slate-100'
                }`}
              >
                <p className={`text-[9px] font-bold uppercase tracking-wide mb-1 ${
                  isActive 
                    ? 'text-purple-700' 
                    : isComplete
                      ? 'text-green-700'
                      : 'text-slate-500'
                }`}>
                  {section.slice(0, 3)}
                </p>
                <p className={`text-sm font-bold ${
                  isActive 
                    ? 'text-purple-700' 
                    : isComplete
                      ? 'text-green-600'
                      : 'text-slate-600'
                }`}>
                  {sectionProgress.toFixed(0)}%
                </p>
                <p className="text-[9px] text-slate-400 mt-0.5">
                  {completed}/{total}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default EvaluationProgress;