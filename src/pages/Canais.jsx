import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Canal } from '@/entities/Canal';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Search, Edit, Trash2, Settings, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CanalFormModal from '../components/canais/CanalFormModal';
import { useToast } from "@/components/ui/use-toast";
import DeleteConfirmationDialog from '../components/shared/DeleteConfirmationDialog';
import Pagination from '../components/shared/Pagination';
import LoadingOverlay from '../components/shared/LoadingOverlay';

const PAGE_SIZE = 12;

export default function CanaisPage() {
  const [canais, setCanais] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingCanal, setEditingCanal] = useState(null);

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [canalToDelete, setCanalToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { toast } = useToast();

  const loadCanais = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const canaisData = await Canal.list('-created_date'); // Ordenar por data de criação
      setCanais(canaisData);
    } catch (err) {
      console.error("Erro ao carregar canais:", err);
      setError("Falha ao carregar os canais. Tente novamente.");
      toast({ title: "Erro de Carregamento", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadCanais();
  }, [loadCanais]);

  const handleOpenFormModal = (canal = null) => {
    setEditingCanal(canal);
    setShowFormModal(true);
  };

  const handleCloseFormModal = () => {
    setShowFormModal(false);
    setEditingCanal(null);
  };

  const handleSaveSuccess = () => {
    loadCanais(); // Recarrega a lista de canais após salvar
  };

  const handleDeleteClick = (canal) => {
    setCanalToDelete(canal);
    setShowDeleteDialog(true);
  };

  const confirmDeleteCanal = async () => {
    if (!canalToDelete) return;
    setDeleting(true);
    try {
      await Canal.delete(canalToDelete.id);
      toast({ title: "Sucesso!", description: "Canal excluído com sucesso.", variant: "success" });
      loadCanais();
    } catch (err) {
      console.error("Erro ao excluir canal:", err);
      toast({ title: "Erro ao Excluir", description: "Não foi possível excluir o canal. Verifique se ele não está em uso.", variant: "destructive" });
    } finally {
      setDeleting(false);
      setShowDeleteDialog(false);
      setCanalToDelete(null);
    }
  };
  
  const filteredCanais = useMemo(() => canais.filter(canal =>
    canal.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (canal.description && canal.description.toLowerCase().includes(searchTerm.toLowerCase()))
  ), [canais, searchTerm]);

  const totalPages = Math.ceil(filteredCanais.length / PAGE_SIZE);
  const paginatedCanais = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredCanais.slice(start, start + PAGE_SIZE);
  }, [filteredCanais, currentPage]);

  // Reset page when search changes
  useEffect(() => { setCurrentPage(1); }, [searchTerm]);

  const cardVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.98 },
    visible: (i) => ({
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { delay: i * 0.05, duration: 0.3, ease: "easeOut" },
    }),
    exit: { opacity: 0, y: -10, scale: 0.98, transition: { duration: 0.2 } },
  };



  return (
    <div className="p-4 md:p-6 min-h-screen" style={{ background: '#F5F7FA' }}>
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center">
            <Settings className="w-8 h-8 mr-3" style={{ color: '#2563EB' }} /> Canais Padrão
          </h1>
          <p className="text-slate-600 mt-1">Gerencie os canais que serão utilizados nos programas de Fotografia de Sucesso.</p>
        </div>
        <Button 
          onClick={() => handleOpenFormModal()}
          style={{ background: '#2563EB' }} className="text-white flex items-center gap-2 shadow-md hover:shadow-lg transition-all duration-200 ease-in-out transform hover:scale-105 focus:ring-2 focus:ring-opacity-50 py-2.5 px-5 rounded-lg hover:opacity-90"
          aria-label="Criar Novo Canal"
        >
          <Plus className="w-5 h-5" /> Novo Canal
        </Button>
      </header>

      {error && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6 bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-md shadow-md" role="alert">
          <div className="flex items-center">
            <AlertTriangle className="h-5 w-5 mr-2" />
            <span className="font-semibold">Erro:</span> <span className="ml-1">{error}</span>
          </div>
        </motion.div>
      )}

      <div className="mb-6 relative">
        <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
        <Input
          className="pl-10 bg-white border-slate-300 shadow-sm rounded-lg py-2.5 focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
          placeholder="Buscar por nome ou descrição do canal..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      
      {loading ? (
        <LoadingOverlay message="Carregando canais..." />
      ) : filteredCanais.length > 0 ? (
        <div>
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <AnimatePresence>
              {paginatedCanais.map((canal, index) => (
                <motion.div key={canal.id} custom={index} variants={cardVariants} initial="hidden" animate="visible" exit="exit" layoutId={canal.id}>
                  <Card className="flex flex-col h-full bg-white shadow-lg rounded-xl overflow-hidden border border-slate-200 hover:border-[#2563EB]/30 hover:shadow-xl transition-all duration-200 transform hover:-translate-y-1">
                    <CardHeader className="p-5 border-b border-slate-100 bg-slate-50/70">
                      <div className="flex justify-between items-center">
                        <CardTitle className="text-md font-semibold text-slate-800 truncate" title={canal.nome}>
                          {canal.nome}
                        </CardTitle>
                        <Badge className={`${canal.status === 'ativo' ? 'bg-green-100 text-green-700 border-green-300' : 'bg-slate-100 text-slate-600 border-slate-300'} text-xs px-2 py-0.5 rounded-full flex items-center gap-1`}>
                          {canal.status === 'ativo' ? <CheckCircle className="w-3 h-3"/> : <XCircle className="w-3 h-3"/>}
                          {canal.status === 'ativo' ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-5 flex-grow">
                      <CardDescription className="text-sm text-slate-500 line-clamp-3" title={canal.description || "Sem descrição"}>
                        {canal.description || <span className="italic">Sem descrição informada.</span>}
                      </CardDescription>
                    </CardContent>
                    <CardFooter className="p-3 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteClick(canal)}
                        className="text-red-500 hover:bg-red-100 hover:text-red-600 px-2.5 py-1.5 rounded-md"
                        aria-label={`Excluir canal ${canal.nome}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenFormModal(canal)}
                        style={{ color: '#2563EB', borderColor: '#BFDBFE' }} className="hover:bg-blue-50 px-2.5 py-1.5 rounded-md shadow-sm hover:opacity-80"
                        aria-label={`Editar canal ${canal.nome}`}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    </CardFooter>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={filteredCanais.length}
            pageSize={PAGE_SIZE}
            itemLabel="canais"
          />
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl shadow-xl border border-slate-200">
          <Settings className="mx-auto h-16 w-16 text-slate-400 mb-4" />
          <h3 className="text-xl font-semibold text-slate-700 mb-2">Nenhum Canal Encontrado</h3>
          <p className="text-slate-500 mb-6 max-w-md mx-auto">
            {searchTerm 
              ? "Nenhum canal corresponde à sua busca. Tente um termo diferente." 
              : "Você ainda não cadastrou nenhum canal padrão. Clique abaixo para começar."}
          </p>
          <Button onClick={() => handleOpenFormModal()} className="bg-purple-600 hover:bg-purple-700 text-white py-2.5 px-5 rounded-lg">
            <Plus className="w-5 h-5 mr-2" /> Criar Novo Canal
          </Button>
        </div>
      )}

      <CanalFormModal
        isOpen={showFormModal}
        onClose={handleCloseFormModal}
        canal={editingCanal}
        onSaveSuccess={handleSaveSuccess}
      />

      <DeleteConfirmationDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={confirmDeleteCanal}
        title="Excluir Canal"
        description={`Tem certeza que deseja excluir o canal "${canalToDelete?.nome}"? Esta ação não pode ser desfeita e pode afetar programas FDS vinculados.`}
        isLoading={deleting}
      />
    </div>
  );
}