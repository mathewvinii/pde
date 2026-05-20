
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Edit, Info, Trash2, Users, Phone, ShieldCheck, ShieldOff, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/components/ui/use-toast';
import { Revenda } from '@/entities/Revenda'; // Assuming this path is correct based on context
import { User } from '@/entities/User';       // Assuming this path is correct based on context
import { AuditLog } from '@/entities/AuditLog'; // Assuming this path is correct based on context

export default function RevendaCard({ revenda, onEdit, onDeleteSuccess, currentUser }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    setIsDeleting(true);

    let user;
    try {
        user = await User.me();
    } catch(e) {
        toast({ title: 'Erro de Autenticação', description: 'Não foi possível identificar o usuário atual.', variant: 'destructive' });
        setIsDeleting(false);
        setConfirmOpen(false);
        return;
    }

    try {
      // Log antes de deletar
      await AuditLog.create({
        userId: user.id,
        userName: user.full_name,
        action: 'DELETE_REVENDA',
        entityName: 'Revenda',
        entityId: revenda.id,
        details: { revendaData: revenda },
        timestamp: new Date().toISOString()
      });
      
      await Revenda.delete(revenda.id);
      
      toast({
        title: "Revenda excluída",
        description: `A revenda "${revenda.name}" foi excluída com sucesso.`,
        variant: "success",
      });
      onDeleteSuccess();
    } catch (error) {
      console.error("Erro ao excluir revenda:", error);
      toast({
        title: "Erro ao excluir",
        description: error.message || "Ocorreu um erro ao excluir a revenda.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
      setConfirmOpen(false);
    }
  };

  const isAdmin = currentUser?.tipo_usuario === 'Administrador';

  const cardHoverAnimation = {
    rest: { scale: 1, boxShadow: "0px 4px 10px rgba(0,0,0,0.05)" },
    hover: { scale: 1.03, boxShadow: "0px 8px 20px rgba(0,0,0,0.1)", y: -3 }
  };

  return (
    <motion.div initial="rest" whileHover="hover" animate="rest" variants={cardHoverAnimation} className="h-full">
      <Card className="bg-white shadow-lg rounded-xl overflow-hidden border border-slate-200/80 hover:shadow-xl transition-all duration-300 flex flex-col h-full hover:border-purple-300">
        <CardHeader className="flex flex-row items-start justify-between bg-slate-50 p-4 border-b">
          <div>
            <CardTitle className="text-lg font-semibold text-slate-800 leading-tight">{revenda.name}</CardTitle>
            <CardDescription className="text-xs text-slate-500 mt-0.5">
              Código: {revenda.code || 'N/A'}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-4 space-y-2 text-sm flex-grow">
          <div className="flex items-center justify-between text-slate-600">
            <span className="font-medium">Estado:</span>
            <span>{revenda.state}</span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span className="font-medium">Status:</span>
            <Badge
              className={revenda.status === 'ativa'
                ? 'bg-green-100 text-green-700 border-green-200'
                : 'bg-gray-100 text-gray-700 border-gray-200'
              }
            >
              {revenda.status === 'ativa' ? 'Ativa' : 'Inativa'}
            </Badge>
          </div>
          {revenda.financialStatus && (
             <div className="flex items-center justify-between text-slate-600">
                <span className="font-medium">Status Financeiro:</span>
                <Badge
                  className={
                    revenda.financialStatus === 'Em dia' ? 'bg-green-100 text-green-700 border-green-200' :
                    revenda.financialStatus === 'Pendente' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                    'bg-red-100 text-red-700 border-red-200'
                  }
                >
                    {revenda.financialStatus}
                </Badge>
             </div>
          )}
          <div className="flex items-center justify-between text-slate-600 border-t pt-2 mt-2">
              <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-slate-500"/>
                  <span className="font-medium">Validação GPS:</span>
              </div>
              <div>
                  {revenda.gpsRequired ? (
                      <Badge className="bg-blue-100 text-blue-700 border-blue-200">
                          Obrigatório ({revenda.gpsToleranceRadius || 100}m)
                      </Badge>
                  ) : (
                      <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-200">
                          Não Obrigatório
                      </Badge>
                  )}
              </div>
          </div>
          {revenda.observations && (
            <div className="flex items-start text-slate-600 text-xs pt-2 border-t border-slate-100 mt-2.5">
              <Info size={14} className="mr-1.5 mt-0.5 text-amber-500 flex-shrink-0" />
              <p className="italic line-clamp-2">{revenda.observations}</p>
            </div>
          )}
        </CardContent>
        <CardFooter className="bg-slate-50/70 p-2 flex justify-end gap-1">
          <Button 
            variant="flat"
            onClick={onEdit} 
            className="bg-purple-100 text-purple-700 hover:bg-purple-200 transition-colors flex items-center justify-center gap-1 py-1 px-2 rounded-md text-xs font-medium shadow-sm hover:shadow-md h-8"
          >
            <Edit size={14} /> Editar
          </Button>
          {isAdmin && (
            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
              <AlertDialogTrigger asChild>
                <Button
                  variant="flat"
                  className="bg-red-100 text-red-700 hover:bg-red-200 transition-colors flex items-center justify-center gap-1 py-1 px-2 rounded-md text-xs font-medium shadow-sm hover:shadow-md h-8"
                  disabled={isDeleting}
                >
                  {isDeleting ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Trash2 size={14} />} 
                  {isDeleting ? 'Excluindo...' : 'Excluir'}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta ação não pode ser desfeita. Isso excluirá permanentemente a revenda &quot;{revenda.name}&quot; e removerá todos os dados associados.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} disabled={isDeleting}>
                    {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Continuar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </CardFooter>
      </Card>
    </motion.div>
  );
}
