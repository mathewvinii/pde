import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { TipoUsuario } from '@/entities/TipoUsuario';
import { Loader2, AlertTriangle } from 'lucide-react';

const ConfirmDeleteModal = ({ isOpen, onClose, tipoUsuario }) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);

  if (!tipoUsuario) return null;

  const handleDelete = async () => {
    setError(null);
    setDeleting(true);
    
    try {
      await TipoUsuario.delete(tipoUsuario.id);
      onClose(true); // Fechar com flag para atualizar a lista
    } catch (err) {
      console.error("Erro ao excluir tipo de usuário:", err);
      setError('Ocorreu um erro ao excluir. Este tipo pode estar em uso por usuários do sistema.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => !deleting && onClose(false)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl text-red-600 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" /> Excluir Tipo de Usuário
          </DialogTitle>
          <DialogDescription>
            Esta ação não pode ser desfeita.
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          <p className="mb-4">
            Você tem certeza que deseja excluir o tipo de usuário <strong>"{tipoUsuario.nome}"</strong>?
          </p>
          
          {error && (
            <div className="bg-red-50 text-red-700 p-3 rounded-md text-sm mt-4">
              {error}
            </div>
          )}
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onClose(false)} disabled={deleting}>
            Cancelar
          </Button>
          <Button 
            onClick={handleDelete} 
            variant="destructive"
            disabled={deleting}
          >
            {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Excluir Permanentemente
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ConfirmDeleteModal;