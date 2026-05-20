import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, AlertTriangle } from 'lucide-react';

const CompleteEvaluationModal = ({ 
  isOpen, 
  onOpenChange, 
  onConfirm, 
  progressData, 
  incompleteItems,
  isSubmitting 
}) => {
  const canComplete = incompleteItems.length === 0;
  
  // Calcular pontuação total
  const getTotalScore = () => {
    let totalWeight = 0;
    let totalWeightCompleted = 0;

    Object.values(progressData).forEach(section => {
      section.criteria.forEach(criteria => {
        totalWeight += criteria.weight;
        if (criteria.completed) {
          totalWeightCompleted += criteria.weight;
        }
      });
    });

    return totalWeight > 0 ? (totalWeightCompleted / totalWeight) * 100 : 0;
  };

  const totalScore = getTotalScore();

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {canComplete ? (
              <>
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>Finalizar Avaliação</span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-5 w-5 text-yellow-500" />
                <span>Avaliação Incompleta</span>
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {canComplete 
              ? "Revise a pontuação final antes de confirmar a avaliação." 
              : "Existem critérios obrigatórios que ainda não foram preenchidos."}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {canComplete ? (
            <div>
              <div className="mb-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-medium text-slate-600">Pontuação final</h3>
                  <span className="text-lg font-bold text-purple-600">{totalScore.toFixed(1)}%</span>
                </div>
                <Progress value={totalScore} className="h-2 [&>*]:bg-purple-600 mt-2" />
              </div>
              
              <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                <div className="flex items-center gap-2 text-green-700">
                  <CheckCircle className="h-5 w-5" />
                  <p className="text-sm">Todos os critérios obrigatórios foram preenchidos.</p>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200 mb-4">
                <p className="text-sm text-yellow-700 mb-2">
                  Os seguintes critérios precisam ser preenchidos:
                </p>
                <ul className="list-disc list-inside text-xs text-yellow-700 space-y-1">
                  {incompleteItems.map((item, index) => (
                    <li key={index}>{item.title} ({item.pillar})</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="sm:justify-between">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Voltar e Revisar
          </Button>
          <Button 
            className="bg-green-600 hover:bg-green-700" 
            onClick={onConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Enviando..." : "Finalizar Avaliação"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CompleteEvaluationModal;