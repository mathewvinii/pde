import React, { useState, useEffect, useCallback } from 'react';
import { PrioritizationMatrix } from '@/entities/PrioritizationMatrix';
import { Button } from "@/components/ui/button";
import { Plus, AlertTriangle, Edit, Trash2, Settings, TrendingUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import MatrixFormModal from '../components/prioritization/MatrixFormModal';
import MatrixCard from '../components/prioritization/MatrixCard';
import DeleteConfirmationDialog from '../components/shared/DeleteConfirmationDialog'; // Reutilizar este componente
import { Client } from '@/entities/Client'; // Para verificar vínculos

export default function MatrizPriorizacaoPage() {
  const [matrixItems, setMatrixItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  
  const [itemToConfirmDelete, setItemToConfirmDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { toast } = useToast();

  const loadMatrixItems = useCallback(async (isInitialLoad = false) => {
    if (!isInitialLoad) setLoading(true);
    setError(null);
    try {
      const data = await PrioritizationMatrix.list();
      const sortedData = data.sort((a, b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name));
      setMatrixItems(sortedData);
    } catch (err) {
      console.error("Erro ao carregar itens da matriz:", err);
      setError("Falha ao carregar os dados da Matriz de Priorização. Tente novamente.");
      toast({ title: "Erro de Carregamento", description: err.message, variant: "destructive" });
    } finally {
      if (!isInitialLoad) setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const initialLoad = async () => {
      setLoading(true);
      await loadMatrixItems(true);
      setLoading(false);
    };
    initialLoad();
  }, [loadMatrixItems]);

  const handleOpenFormModal = (item = null) => {
    setEditingItem(item);
    setIsFormModalOpen(true);
  };

  const handleCloseFormModal = (shouldRefresh = false) => {
    setIsFormModalOpen(false);
    setEditingItem(null);
    if (shouldRefresh) {
      loadMatrixItems();
    }
  };

  const handleSaveItem = async (itemData) => {
    if (editingItem) {
      await PrioritizationMatrix.update(editingItem.id, itemData);
    } else {
      await PrioritizationMatrix.create(itemData);
    }
  };
  
  const handleDeleteClick = (item) => {
    setItemToConfirmDelete(item);
  };

  const confirmDeleteItem = async () => {
    if (!itemToConfirmDelete) return;
    setIsDeleting(true);
    try {
      // Verificar se a matriz de priorização está em uso por algum cliente
      const clientsUsingMatrix = await Client.filter({ prioritizationMatrix: itemToConfirmDelete.name });
      // Alternativamente, se você salvar o ID da matriz no cliente:
      // const clientsUsingMatrix = await Client.filter({ prioritizationMatrixId: itemToConfirmDelete.id });
      
      if (clientsUsingMatrix.length > 0) {
        toast({
          title: "Exclusão não permitida",
          description: `A prioridade "${itemToConfirmDelete.name}" está em uso por ${clientsUsingMatrix.length} PDV(s) e não pode ser excluída.`,
          variant: "warning",
          duration: 7000,
        });
        setIsDeleting(false);
        setItemToConfirmDelete(null);
        return;
      }

      await PrioritizationMatrix.delete(itemToConfirmDelete.id);
      toast({
        title: "Sucesso!",
        description: `Prioridade "${itemToConfirmDelete.name}" excluída.`,
        variant: "success"
      });
      loadMatrixItems();
    } catch (err) {
      console.error("Erro ao excluir prioridade:", err);
      toast({
        title: "Erro ao Excluir",
        description: err.message || "Não foi possível excluir a prioridade.",
        variant: "destructive"
      });
    } finally {
      setIsDeleting(false);
      setItemToConfirmDelete(null);
    }
  };

  const handleStatusChange = async (item) => {
    const newStatus = item.status === 'ativo' ? 'inativo' : 'ativo';
    try {
      await PrioritizationMatrix.update(item.id, { status: newStatus });
      setMatrixItems(prevItems => 
        prevItems.map(i => i.id === item.id ? { ...i, status: newStatus } : i)
      );
      toast({
        title: "Status Atualizado",
        description: `Status de "${item.name}" alterado para ${newStatus}.`,
        variant: "info",
      });
    } catch (error) {
      console.error("Erro ao atualizar status:", error);
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o status da prioridade.",
        variant: "destructive",
      });
    }
  };
  
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.05, type: "spring", stiffness: 100 },
    }),
    exit: { opacity: 0, y: -20, transition: { duration: 0.2 } },
  };

  if (loading && matrixItems.length === 0) {
    return (
      <div className="p-4 md:p-6 bg-slate-50 min-h-screen">
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-10 w-40" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-60 rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 min-h-screen" style={{ background: '#F5F7FA' }}>
      <header className="mb-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-800 flex items-center">
                <TrendingUp className="w-8 h-8 mr-3" style={{ color: '#2563EB' }}/>Matriz de Priorização
            </h1>
            <p className="text-slate-600 mt-1">Gerencie os níveis de prioridade para os Pontos de Venda.</p>
          </div>
          <Button 
            onClick={() => handleOpenFormModal()}
            style={{ background: '#2563EB' }} className="text-white shadow-lg transition-all duration-300 transform hover:-translate-y-0.5 flex items-center gap-2 py-3 px-6 rounded-lg hover:opacity-90"
          >
            <Plus size={20} />
            Nova Prioridade
          </Button>
        </div>
      </header>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-md shadow-md"
          role="alert"
        >
          <div className="flex items-center">
            <AlertTriangle className="h-6 w-6 mr-3" />
            <div>
              <p className="font-bold">Erro ao carregar dados</p>
              <p>{error}</p>
            </div>
          </div>
        </motion.div>
      )}

      {matrixItems.length === 0 && !loading ? (
         <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-12 bg-white rounded-xl shadow-md border border-slate-200"
          >
            <Settings className="mx-auto h-16 w-16 text-slate-400 mb-4" />
            <h3 className="text-xl font-semibold text-slate-700 mb-2">Nenhuma Prioridade Cadastrada</h3>
            <p className="text-slate-500">Comece cadastrando as categorias da sua Matriz de Priorização.</p>
         </motion.div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <AnimatePresence>
            {matrixItems.map((item, index) => (
              <MatrixCard
                key={item.id}
                item={item}
                onEdit={() => handleOpenFormModal(item)}
                onDelete={() => handleDeleteClick(item)}
                onStatusChange={() => handleStatusChange(item)}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      <MatrixFormModal
        isOpen={isFormModalOpen}
        onClose={handleCloseFormModal}
        matrixItem={editingItem}
        onSave={handleSaveItem}
      />
      
      {itemToConfirmDelete && (
        <DeleteConfirmationDialog
          isOpen={!!itemToConfirmDelete}
          onClose={() => setItemToConfirmDelete(null)}
          onConfirm={confirmDeleteItem}
          title={`Excluir Prioridade "${itemToConfirmDelete.name}"`}
          description="Tem certeza que deseja excluir esta prioridade? Verifique se ela não está em uso por Pontos de Venda."
          confirmButtonText="Excluir Permanentemente"
          confirmButtonVariant="destructive"
          isProcessing={isDeleting}
        />
      )}
    </div>
  );
}