import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import EvaluationDetailsView from './EvaluationDetailsView';
import AIPhotoAudit from './AIPhotoAudit';

export default function AvaliacaoDetalhesModal({ isOpen, onClose, evaluation, onApprove, onReprove }) {
  const [isApproving, setIsApproving] = useState(false);
  const [isReproving, setIsReproving] = useState(false);
  const [showReproveForm, setShowReproveForm] = useState(false);
  const [reprovalReason, setReprovalReason] = useState('');

  const handleApprove = async () => {
    setIsApproving(true);
    try {
      await onApprove(evaluation);
      onClose();
    } catch (error) {
      console.error('Erro ao aprovar avaliação:', error);
    } finally {
      setIsApproving(false);
    }
  };

  const handleReprove = async () => {
    if (!reprovalReason.trim()) {
      alert('Por favor, insira uma justificativa para a reprovação.');
      return;
    }

    setIsReproving(true);
    try {
      await onReprove(evaluation, reprovalReason);
      onClose();
    } catch (error) {
      console.error('Erro ao reprovar avaliação:', error);
    } finally {
      setIsReproving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl bg-white rounded-[12px]" style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }}>
        <DialogHeader className="pb-3 border-b border-slate-100">
          <DialogTitle className="text-[15px] font-semibold text-slate-800">
            Avaliação Pendente
          </DialogTitle>
        </DialogHeader>

        <div className="py-4 space-y-4 max-h-[70vh] overflow-y-auto">
          <EvaluationDetailsView evaluation={evaluation} />
          {(evaluation?.evaluationType === 'Trade' || evaluation?.evaluationType === 'Promotor') && (
            <AIPhotoAudit evaluation={evaluation} />
          )}
        </div>

        <DialogFooter className="flex justify-between items-center gap-3 pt-3 border-t border-slate-100">
          <AnimatePresence mode="wait">
            {showReproveForm ? (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="w-full"
              >
                <Textarea
                  placeholder="Descreva o motivo da reprovação..."
                  value={reprovalReason}
                  onChange={(e) => setReprovalReason(e.target.value)}
                  className="mb-4"
                  required
                />
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowReproveForm(false)}
                    disabled={isReproving}
                  >
                    Cancelar
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleReprove}
                    disabled={isReproving || !reprovalReason.trim()}
                  >
                    {isReproving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Reprovando...
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 mr-2" />
                        Confirmar Reprovação
                      </>
                    )}
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex w-full justify-end gap-2"
              >
                <Button
                  variant="outline"
                  className="text-red-600 border-red-200 hover:bg-red-50"
                  onClick={() => setShowReproveForm(true)}
                  disabled={isApproving}
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Reprovar
                </Button>
                <Button
                  className="text-white"
                  style={{ background: '#059669' }}
                  onClick={handleApprove}
                  disabled={isApproving}
                >
                  {isApproving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Aprovando...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Aprovar
                    </>
                  )}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}