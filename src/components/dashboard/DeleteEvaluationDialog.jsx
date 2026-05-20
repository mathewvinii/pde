import React, { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { Evaluation } from '@/entities/Evaluation';
import { User } from '@/entities/User';
import { useToast } from '@/components/ui/use-toast';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const DeleteEvaluationDialog = ({ isOpen, onClose, evaluation }) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    if (!evaluation || !evaluation.id) return;
    
    setIsDeleting(true);
    try {
      // Registrar informações de auditoria antes da exclusão
      const user = await User.me();
      
      // Idealmente, registrar esta ação em um log de auditoria separado
      console.log("Audit Log: Evaluation deleted", {
        evaluation_id: evaluation.id,
        client_name: evaluation.clientName,
        deleted_by: user.full_name,
        deleted_by_id: user.id,
        deleted_at: new Date().toISOString()
      });
      
      // Excluir a avaliação
      await Evaluation.delete(evaluation.id);
      
      toast({
        title: "Avaliação excluída",
        description: "A avaliação foi excluída permanentemente",
        variant: "success"
      });
      
      // Fechar o diálogo e atualizar a lista
      onClose(true);
    } catch (err) {
      console.error("Erro ao excluir avaliação:", err);
      toast({
        title: "Erro ao excluir",
        description: err.message || "Ocorreu um erro ao excluir a avaliação",
        variant: "destructive"
      });
    } finally {
      setIsDeleting(false);
    }
  };

  if (!evaluation) return null;

  return (
    <AlertDialog open={isOpen} onOpenChange={() => onClose(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center text-red-600">
            <AlertTriangle className="w-5 h-5 mr-2" />
            Excluir Avaliação
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-3">
            <p className="text-slate-600">
              Tem certeza que deseja excluir permanentemente esta avaliação?
            </p>
            
            <div className="bg-slate-50 p-4 rounded-md border border-slate-200 mt-2">
              <p className="font-medium mb-1">{evaluation.clientName}</p>
              <div className="text-xs text-slate-500 space-y-1">
                <p>Data: {format(new Date(evaluation.evaluationDate), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</p>
                <p>Status: {evaluation.status}</p>
                <p>Avaliador: {evaluation.evaluatorName}</p>
              </div>
            </div>
            
            <p className="text-amber-600 font-medium text-sm mt-4">
              Esta ação não pode ser desfeita.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
          <Button
            onClick={handleDelete}
            disabled={isDeleting}
            variant="destructive"
            className="bg-red-600 hover:bg-red-700"
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Excluindo...
              </>
            ) : (
              <>
                <Trash2 className="mr-2 h-4 w-4" />
                Excluir Permanentemente
              </>
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DeleteEvaluationDialog;