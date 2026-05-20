import React from 'react';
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
import { Button } from "@/components/ui/button"; // Import Button
import { Loader2, AlertTriangle } from 'lucide-react';

export default function DeleteConfirmationDialog({ 
    isOpen, 
    onClose, 
    onConfirm, 
    title, 
    description, 
    isLoading = false 
}) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent className="bg-white rounded-xl shadow-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center text-xl font-semibold text-slate-800">
            <AlertTriangle className="w-6 h-6 mr-3 text-red-500" />
            {title || "Confirmar Exclusão"}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-slate-600 pt-2">
            {description || "Esta ação não pode ser desfeita. Tem certeza que deseja continuar?"}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="pt-5">
          <AlertDialogCancel asChild>
            <Button variant="outline" onClick={onClose} disabled={isLoading} className="hover:bg-slate-100">
                Cancelar
            </Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button 
              onClick={onConfirm} 
              disabled={isLoading} 
              className="bg-red-600 hover:bg-red-700 text-white min-w-[100px]"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Excluir"}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}