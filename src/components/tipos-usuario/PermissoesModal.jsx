import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Shield, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { TipoUsuario } from '@/entities/TipoUsuario';
import PermissionsMatrix from '@/components/admin/PermissionsMatrix';
import auditService from '@/components/admin/AuditService';

const PermissoesModal = ({ isOpen, onClose, tipoUsuario, paginasDoSistema }) => {
  const [permissoes, setPermissoes] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (tipoUsuario) {
      setPermissoes(tipoUsuario.permissoes || {});
    }
  }, [tipoUsuario]);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const oldPermissions = tipoUsuario.permissoes || {};
      await TipoUsuario.update(tipoUsuario.id, { permissoes });
      
      // Registrar auditoria
      await auditService.log({
        action: 'PERMISSION_CHANGE',
        entityName: 'TipoUsuario',
        entityId: tipoUsuario.id,
        entityTitle: tipoUsuario.nome,
        module: 'Administração',
        details: { oldPermissions, newPermissions: permissoes },
        severity: 'critical'
      });
      
      toast({
        title: "Sucesso!",
        description: `Permissões para ${tipoUsuario.nome} atualizadas.`,
        variant: 'success'
      });
      onClose(true); 
    } catch (error) {
      console.error("Erro ao salvar permissões:", error);
      toast({
        title: "Erro",
        description: "Não foi possível salvar as permissões.",
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!tipoUsuario) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isSubmitting && onClose()}>
      <DialogContent className="max-w-3xl w-[95vw] max-h-[90vh] flex flex-col p-0 gap-0">
        <DialogHeader className="p-6 pb-4 border-b flex-shrink-0">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Shield className="w-6 h-6 text-purple-600" />
            Permissões: {tipoUsuario?.nome}
          </DialogTitle>
          <DialogDescription className="text-base">
            Configure as permissões granulares para este tipo de usuário.
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex-1 overflow-hidden p-6">
          <PermissionsMatrix
            permissions={permissoes}
            onChange={setPermissoes}
          />
        </div>
        
        <DialogFooter className="p-6 pt-4 border-t flex-shrink-0 bg-slate-50">
          <Button variant="outline" onClick={() => onClose(false)} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} className="bg-purple-600 hover:bg-purple-700" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar Permissões
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PermissoesModal;