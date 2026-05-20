import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Revenda } from '@/entities/Revenda';
import { User } from '@/entities/User'; // Para verificar o tipo de usuário e desvincular
import { Evaluation } from '@/entities/Evaluation'; // Para verificar avaliações vinculadas
import { Client } from '@/entities/Client'; // Para verificar clientes vinculados
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, MapPin, Activity, AlertTriangle, Briefcase, Building, ChevronDown, ChevronRight, Trash2 } from 'lucide-react'; // Adicionado Chevron e Trash2
import { motion, AnimatePresence } from 'framer-motion';
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";

import RevendaFormModal from '../components/revendas/RevendaFormModal';
import RevendaCard from '../components/revendas/RevendaCard';
import DeleteConfirmationDialog from '../components/shared/DeleteConfirmationDialog'; // Importar o diálogo

const ESTADOS_BRASILEIROS_ORDENADOS = [ // Para manter uma ordem consistente
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

export default function RevendasPage() {
  const [allRevendas, setAllRevendas] = useState([]);
  const [filteredAndGroupedRevendas, setFilteredAndGroupedRevendas] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [selectedRevendaForEdit, setSelectedRevendaForEdit] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [expandedStates, setExpandedStates] = useState({}); // Para controlar expansão por UF

  const [revendaToConfirmDelete, setRevendaToConfirmDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { toast } = useToast();

  const loadCurrentUser = async () => {
    try {
      const user = await User.me();
      setCurrentUser(user);
    } catch (err) {
      console.error("Erro ao carregar usuário:", err);
      // Tratar erro de carregamento de usuário se necessário
    }
  };

  const loadRevendas = useCallback(async (isInitialLoad = false) => {
    if (!isInitialLoad) setLoading(true);
    setError(null);
    try {
      const data = await Revenda.list();
      const sortedData = data.sort((a, b) => (a.state || "").localeCompare(b.state || "") || (a.name || "").localeCompare(b.name || ""));
      setAllRevendas(sortedData);
    } catch (err) {
      console.error("Erro ao carregar revendas:", err);
      setError("Falha ao carregar as revendas. Tente novamente.");
      toast({ title: "Erro", description: "Não foi possível carregar as revendas.", variant: "destructive" });
    } finally {
      if (!isInitialLoad) setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadCurrentUser();
    const initialLoad = async () => {
        setLoading(true);
        await loadRevendas(true);
        setLoading(false);
    }
    initialLoad();
  }, [loadRevendas]);

  // Agrupar e filtrar revendas quando `allRevendas` ou `searchQuery` mudam
  useEffect(() => {
    const grouped = {};
    const lowercasedQuery = searchQuery.toLowerCase();

    // Primeiro, agrupar todas as revendas por estado
    ESTADOS_BRASILEIROS_ORDENADOS.forEach(uf => {
      const revendasDoEstado = allRevendas.filter(rev => rev.state === uf);
      if (revendasDoEstado.length > 0) {
        grouped[uf] = revendasDoEstado;
      }
    });
    // Adicionar "Sem Estado Definido" se houver
    const revendasSemEstado = allRevendas.filter(rev => !rev.state || !ESTADOS_BRASILEIROS_ORDENADOS.includes(rev.state));
    if (revendasSemEstado.length > 0) {
      grouped["Sem Estado Definido"] = revendasSemEstado;
    }

    if (!searchQuery.trim()) {
      setFilteredAndGroupedRevendas(grouped);
      // Manter expansão atual ou fechar todos se a busca for limpa
      // setExpandedStates({}); // Ou lógica para manter expansão
      return;
    }

    const filteredGrouped = {};
    let hasResults = false;
    for (const uf in grouped) {
      const filtered = grouped[uf].filter(
        (revenda) =>
          revenda.name.toLowerCase().includes(lowercasedQuery) ||
          (revenda.code && revenda.code.toLowerCase().includes(lowercasedQuery))
      );
      if (filtered.length > 0) {
        filteredGrouped[uf] = filtered;
        // Expandir estados que têm resultados da busca
        setExpandedStates(prev => ({ ...prev, [uf]: true }));
        hasResults = true;
      } else {
         // Recolher estados que não têm resultados da busca
        setExpandedStates(prev => ({ ...prev, [uf]: false }));
      }
    }
    setFilteredAndGroupedRevendas(filteredGrouped);

  }, [searchQuery, allRevendas]);


  const handleOpenFormModal = (revenda = null) => {
    setSelectedRevendaForEdit(revenda);
    setIsFormModalOpen(true);
  };

  const handleCloseFormModal = (shouldRefresh = false) => {
    setIsFormModalOpen(false);
    setSelectedRevendaForEdit(null);
    if (shouldRefresh) {
      loadRevendas();
    }
  };

  const toggleStateExpanded = (uf) => {
    setExpandedStates(prev => ({
      ...prev,
      [uf]: !prev[uf]
    }));
  };
  
  const handleDeleteRevendaClick = (revenda) => {
    setRevendaToConfirmDelete(revenda);
  };

  const confirmDeleteRevenda = async () => {
    if (!revendaToConfirmDelete) return;
    setIsDeleting(true);
    try {
      // 1. Verificar avaliações vinculadas
      const evaluations = await Evaluation.filter({ resaleName: revendaToConfirmDelete.name }); // Idealmente seria por revendaId
      if (evaluations.length > 0) {
        toast({
          title: "Exclusão não permitida",
          description: "Esta revenda possui avaliações históricas e não pode ser excluída. Considere inativá-la.",
          variant: "warning",
          duration: 7000,
        });
        setIsDeleting(false);
        setRevendaToConfirmDelete(null);
        return;
      }

      // 2. Verificar clientes vinculados
      const clients = await Client.filter({ revendaId: revendaToConfirmDelete.id });
      if (clients.length > 0) {
         toast({
          title: "Exclusão não permitida",
          description: "Esta revenda possui Pontos de Venda (clientes) vinculados. Remova ou reatribua os PDVs antes de excluir.",
          variant: "warning",
          duration: 7000,
        });
        setIsDeleting(false);
        setRevendaToConfirmDelete(null);
        return;
      }

      // 3. Verificar usuários vinculados
      const users = await User.filter({ revendaId: revendaToConfirmDelete.id });
      if (users.length > 0) {
        toast({
          title: "Exclusão não permitida",
          description: "Existem usuários vinculados a esta revenda. Desvincule os usuários antes de excluir.",
          variant: "warning",
          duration: 7000,
        });
        setIsDeleting(false);
        setRevendaToConfirmDelete(null);
        return;
        // Alternativamente, desvincular usuários (mais complexo e potencialmente arriscado via frontend em massa):
        // const userUpdatePromises = users.map(user => User.update(user.id, { revendaId: null, resaleName: null, resaleCode: null }));
        // await Promise.all(userUpdatePromises);
      }

      // 4. Excluir a revenda
      await Revenda.delete(revendaToConfirmDelete.id);
      toast({
        title: "Sucesso!",
        description: `A revenda "${revendaToConfirmDelete.name}" foi excluída.`,
        variant: "success"
      });
      loadRevendas(); // Recarregar a lista
    } catch (err) {
      console.error("Erro ao excluir revenda:", err);
      toast({
        title: "Erro ao Excluir",
        description: err.message || "Não foi possível excluir a revenda.",
        variant: "destructive"
      });
    } finally {
      setIsDeleting(false);
      setRevendaToConfirmDelete(null);
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.03, type: "spring", stiffness: 100 },
    }),
    exit: { opacity: 0, y: -20, transition: { duration: 0.2 } },
  };

  const isAdmin = currentUser?.tipo_usuario === 'Administrador';

  if (loading && allRevendas.length === 0) { // Loading inicial
    return (
      <div className="p-4 md:p-6 bg-slate-50 min-h-screen">
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
          <Skeleton className="h-10 w-full md:w-1/3" />
          <Skeleton className="h-10 w-full md:w-48" />
        </div>
        <div className="mb-6">
          <Skeleton className="h-10 w-full md:w-1/2" />
        </div>
        <div className="space-y-6">
          {[1, 2].map(i => <Skeleton key={i} className="h-40 rounded-xl" />)}
        </div>
      </div>
    );
  }
  
  return (
    <div className="p-4 md:p-6 min-h-screen" style={{ background: '#F5F7FA' }}>
      <header className="mb-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">Gestão de Revendas</h1>
            <p className="text-slate-600">Controle e configure as revendas e suas operações por estado.</p>
          </div>
          {isAdmin && (
            <Button 
              onClick={() => handleOpenFormModal()}
              style={{ background: '#2563EB' }} className="text-white shadow-lg transition-all duration-300 transform hover:-translate-y-0.5 flex items-center gap-2 py-3 px-6 rounded-lg hover:opacity-90"
            >
              <Plus size={20} />
              Nova Revenda
            </Button>
          )}
        </div>
      </header>

      <div className="mb-6 p-4 bg-white rounded-xl shadow-md border border-slate-200">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
          <Input
            type="text"
            placeholder="Buscar por nome ou código da revenda..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 w-full text-base py-3 border-slate-300 rounded-lg bg-slate-50 focus:border-[#2563EB] focus:ring-[#2563EB]"
          />
        </div>
      </div>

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

      {Object.keys(filteredAndGroupedRevendas).length === 0 && !loading && (
         <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-10 bg-white rounded-xl shadow-md border border-slate-200"
          >
            <Building className="mx-auto h-16 w-16 text-slate-400 mb-4" />
            <h3 className="text-xl font-semibold text-slate-700 mb-2">Nenhuma Revenda Encontrada</h3>
            <p className="text-slate-500">
              {searchQuery ? "Nenhuma revenda corresponde à sua busca." : (isAdmin ? "Cadastre a primeira revenda para começar." : "Não há revendas cadastradas.")}
            </p>
         </motion.div>
      )}
      
      <div className="space-y-6">
        {Object.entries(filteredAndGroupedRevendas).map(([uf, revendasDoEstado]) => (
          <motion.div 
            key={uf}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden"
          >
            <button
              onClick={() => toggleStateExpanded(uf)}
              className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors focus:outline-none focus:bg-slate-100"
              aria-expanded={!!expandedStates[uf]}
              aria-controls={`revendas-${uf}`}
            >
              <div className="flex items-center gap-3">
                <MapPin className="w-6 h-6" style={{ color: '#2563EB' }} />
                <h2 className="text-lg font-semibold text-slate-700">
                  {uf} <span className="text-sm font-normal text-slate-500">({revendasDoEstado.length} revenda{revendasDoEstado.length === 1 ? '' : 's'})</span>
                </h2>
              </div>
              {expandedStates[uf] ? <ChevronDown className="w-5 h-5 text-slate-500" /> : <ChevronRight className="w-5 h-5 text-slate-500" />}
            </button>
            <AnimatePresence>
            {expandedStates[uf] && (
              <motion.div
                id={`revendas-${uf}`}
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 bg-slate-50/50 border-t border-slate-200">
                    {revendasDoEstado.map((revenda, index) => (
                      <motion.div
                        key={revenda.id}
                        custom={index}
                        variants={cardVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        layout
                      >
                        <RevendaCard 
                          revenda={revenda} 
                          onEdit={() => handleOpenFormModal(revenda)}
                          onDelete={isAdmin ? () => handleDeleteRevendaClick(revenda) : undefined} // Passar onDelete apenas se for admin
                          isAdmin={isAdmin}
                        />
                      </motion.div>
                    ))}
                </div>
              </motion.div>
            )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {isFormModalOpen && (
          <RevendaFormModal
            isOpen={isFormModalOpen}
            onClose={handleCloseFormModal}
            revenda={selectedRevendaForEdit}
          />
        )}
      </AnimatePresence>

      {revendaToConfirmDelete && (
        <DeleteConfirmationDialog
          isOpen={!!revendaToConfirmDelete}
          onClose={() => setRevendaToConfirmDelete(null)}
          onConfirm={confirmDeleteRevenda}
          title={`Excluir Revenda "${revendaToConfirmDelete.name}"`}
          description="Tem certeza que deseja excluir esta revenda permanentemente? Esta ação não pode ser desfeita e pode afetar usuários e dados vinculados se não forem tratados."
          confirmButtonText="Excluir Permanentemente"
          confirmButtonVariant="destructive"
          isProcessing={isDeleting}
        />
      )}
    </div>
  );
}