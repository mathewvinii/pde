import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import { Client } from '@/entities/Client';
import { User } from '@/entities/User';
import { AuditLog } from '@/entities/AuditLog';
import { useToast } from '@/components/ui/use-toast';

export default function DeleteClientsModal({ isOpen, onClose, clientsToDelete }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmationText, setConfirmationText] = useState('');
  const [deletionProgress, setDeletionProgress] = useState({ current: 0, total: 0 });
  const { toast } = useToast();
  
  // Garantir que clientsToDelete seja sempre um array válido
  const clientsArray = React.useMemo(() => {
    if (!clientsToDelete) return [];
    if (Array.isArray(clientsToDelete)) return clientsToDelete;
    return [clientsToDelete];
  }, [clientsToDelete]);
  
  const clientCount = clientsArray.length;
  const isSingleDelete = clientCount === 1;
  
  // Proteção para evitar erro se não houver cliente válido
  const firstClient = clientsArray[0];
  const CONFIRMATION_WORD = isSingleDelete && firstClient?.fantasyName 
    ? firstClient.fantasyName.toUpperCase() 
    : 'EXCLUIR';
  
  const title = isSingleDelete ? 'Confirmar Exclusão' : 'Confirmar Exclusão em Massa';
  const description = isSingleDelete && firstClient
    ? `Você está prestes a excluir o cliente ${firstClient.fantasyName}.`
    : "Esta é uma ação irreversível e perigosa.";

  useEffect(() => {
    // Reset state when modal opens or closes
    if (!isOpen) {
      setIsDeleting(false);
      setConfirmationText('');
      setDeletionProgress({ current: 0, total: 0 });
    }
  }, [isOpen]);

  // Função para tentar exclusão com retry
  const deleteClientWithRetry = async (client, maxRetries = 3) => {
    let lastError;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`Tentativa ${attempt}/${maxRetries} para excluir cliente:`, client.fantasyName, `(ID: ${client.id})`);
        
        // Verificar se o cliente ainda existe antes de tentar excluir
        try {
          await Client.get(client.id);
        } catch (getError) {
          if (getError.message?.includes('not found') || getError.message?.includes('Object not found')) {
            console.log(`Cliente ${client.fantasyName} já foi excluído anteriormente`);
            return { success: true, message: 'Cliente já havia sido excluído' };
          }
        }
        
        await Client.delete(client.id);
        console.log(`Cliente ${client.fantasyName} excluído com sucesso na tentativa ${attempt}`);
        return { success: true };
        
      } catch (error) {
        lastError = error;
        console.error(`Tentativa ${attempt}/${maxRetries} falhou para ${client.fantasyName}:`, error);
        
        // Se for erro de rede e ainda temos tentativas, aguardar um pouco antes de tentar novamente
        if (attempt < maxRetries && (error.message?.includes('Network Error') || error.message?.includes('fetch'))) {
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt)); // Backoff exponencial
          continue;
        }
        
        // Se não for um erro de rede ou esgotamos as tentativas, sair do loop
        break;
      }
    }
    
    return { 
      success: false, 
      error: lastError?.message || 'Erro desconhecido',
      fullError: lastError
    };
  };

  const handleDelete = async () => {
    if (clientCount === 0) {
      toast({
        title: 'Erro',
        description: 'Nenhum cliente válido selecionado para exclusão.',
        variant: 'destructive',
      });
      return;
    }

    if (confirmationText.toUpperCase() !== CONFIRMATION_WORD) {
      toast({
        title: 'Confirmação incorreta',
        description: `Você deve digitar "${CONFIRMATION_WORD}" para confirmar.`,
        variant: 'destructive',
      });
      return;
    }

    setIsDeleting(true);
    setDeletionProgress({ current: 0, total: clientCount });
    
    let currentUser;
    
    try {
      currentUser = await User.me();
    } catch(e) {
      toast({ 
        title: 'Erro de Autenticação', 
        description: 'Não foi possível identificar o usuário atual para registrar a auditoria.', 
        variant: 'destructive' 
      });
      setIsDeleting(false);
      return;
    }

    let successCount = 0;
    let errorCount = 0;
    const errors = [];
    const auditPromises = [];

    console.log(`Iniciando exclusão de ${clientCount} cliente(s)`);

    // Processar exclusões uma por uma para melhor controle de erro
    for (let i = 0; i < clientsArray.length; i++) {
      const client = clientsArray[i];
      setDeletionProgress({ current: i + 1, total: clientCount });
      
      try {
        if (!client || !client.id) {
          throw new Error(`Cliente inválido: ${JSON.stringify(client)}`);
        }

        // Tentar excluir o cliente com retry
        const deleteResult = await deleteClientWithRetry(client);
        
        if (deleteResult.success) {
          successCount++;
          
          // Registrar auditoria de forma assíncrona para não bloquear o processo
          auditPromises.push(
            AuditLog.create({
              userId: currentUser.id,
              userName: currentUser.full_name,
              action: 'DELETE_CLIENT',
              entityName: 'Client',
              entityId: client.id,
              details: { 
                clientData: { 
                  fantasyName: client.fantasyName, 
                  companyName: client.companyName,
                  codeERP: client.codeERP,
                  channel: client.channel,
                  state: client.state,
                  city: client.city
                } 
              },
              timestamp: new Date().toISOString()
            }).catch(auditError => {
              console.error('Erro ao registrar auditoria:', auditError);
              // Não falhar o processo principal por erro de auditoria
            })
          );
        } else {
          errorCount++;
          errors.push(`${client.fantasyName}: ${deleteResult.error}`);
        }

      } catch (error) {
        console.error(`Erro geral ao processar cliente ${client?.fantasyName || client?.id}:`, error);
        errorCount++;
        errors.push(`${client?.fantasyName || client?.id}: ${error.message || 'Erro desconhecido'}`);
      }
    }

    // Aguardar todas as auditorias serem registradas
    if (auditPromises.length > 0) {
      await Promise.allSettled(auditPromises);
    }

    console.log(`Exclusão finalizada: ${successCount} sucessos, ${errorCount} erros`);

    if (successCount > 0) {
      toast({
        title: 'Exclusão concluída',
        description: `${successCount} cliente(s) excluído(s) com sucesso${errorCount > 0 ? `, ${errorCount} falharam.` : '.'}`,
        variant: successCount === clientCount ? 'default' : 'warning',
      });
      onClose(true); // Recarregar dados
    } else {
      toast({
        title: 'Erro na exclusão',
        description: `Não foi possível excluir nenhum cliente. Verifique sua conexão e tente novamente.`,
        variant: 'destructive',
      });
      
      // Mostrar detalhes dos erros no console para debug
      console.error('Erros detalhados:', errors);
    }

    setIsDeleting(false);
    setDeletionProgress({ current: 0, total: 0 });
  };

  // Não renderizar se não houver dados válidos
  if (!isOpen || clientCount === 0) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={() => !isDeleting && onClose(false)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center text-red-600">
            <AlertTriangle className="w-6 h-6 mr-2" />
            {title}
          </DialogTitle>
          <DialogDescription>
            {description}
          </DialogDescription>
        </DialogHeader>
        
        <Alert variant="destructive" className="bg-red-50 border-red-200">
          <AlertTriangle className="h-4 w-4 !text-red-500" />
          <AlertTitle className="text-red-700">Atenção!</AlertTitle>
          <AlertDescription className="text-red-600">
            {isSingleDelete && firstClient
              ? `A exclusão do cliente ${firstClient.fantasyName} é permanente e todos os dados associados podem ser perdidos.`
              : `Você está prestes a excluir permanentemente ${clientCount} ponto(s) de venda. Todos os dados associados a eles podem ser perdidos.`
            }
          </AlertDescription>
        </Alert>

        <div className="space-y-2 mt-4">
          <Label htmlFor="confirmation" className="font-semibold text-slate-700">
            Para confirmar, digite <strong>{CONFIRMATION_WORD}</strong> no campo abaixo:
          </Label>
          <Input
            id="confirmation"
            value={confirmationText}
            onChange={(e) => setConfirmationText(e.target.value)}
            placeholder={CONFIRMATION_WORD}
            className="border-red-300 focus:border-red-500 focus:ring-red-500"
            autoComplete="off"
            disabled={isDeleting}
          />
        </div>

        {isDeleting && deletionProgress.total > 1 && (
          <div className="mt-4">
            <div className="text-sm text-slate-600 mb-2">
              Excluindo cliente {deletionProgress.current} de {deletionProgress.total}
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-red-600 h-2 rounded-full transition-all duration-300" 
                style={{ width: `${(deletionProgress.current / deletionProgress.total) * 100}%` }}
              />
            </div>
          </div>
        )}

        <DialogFooter className="mt-6">
          <Button 
            variant="outline" 
            onClick={() => onClose(false)} 
            disabled={isDeleting}
          >
            Cancelar
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting || confirmationText.toUpperCase() !== CONFIRMATION_WORD}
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
                Excluir {isSingleDelete ? 'Cliente' : `${clientCount} PDV(s)`}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}