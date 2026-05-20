import React, { useState, useEffect, useCallback } from 'react';
import { CustomForm } from '@/entities/CustomForm';
import { Revenda } from '@/entities/Revenda';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit, Trash2, FileText, AlertTriangle, Settings, Search, MapPinIcon, ArrowUpDown } from 'lucide-react';
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/ui/use-toast";
import FormBuilderModal from '../components/forms/FormBuilderModal';
import FormOrderModal from '../components/forms/FormOrderModal';
import DeleteConfirmationDialog from '../components/shared/DeleteConfirmationDialog';
import { Input } from '@/components/ui/input';
import { User } from '@/entities/User'; // Added for audit logging
import { AuditLog } from '@/entities/AuditLog'; // Added for audit logging

export default function GestorDeFormulariosPage() {
  const [forms, setForms] = useState([]);
  const [allRevendas, setAllRevendas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingForm, setEditingForm] = useState(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [formToDelete, setFormToDelete] = useState(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const { toast } = useToast();

  const loadFormsAndRevendas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [formsData, revendasData] = await Promise.all([
        CustomForm.list('-lastUpdate'),
        Revenda.list()
      ]);
      setForms(formsData);
      setAllRevendas(revendasData);
    } catch (err) {
      console.error("Erro ao carregar dados:", err);
      setError("Falha ao carregar os formulários. Tente novamente mais tarde.");
      toast({ title: "Erro de Carregamento", description: err.message || "Não foi possível carregar os dados.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadFormsAndRevendas();
  }, [loadFormsAndRevendas]);
  
  const handleSaveSuccess = () => {
    // Apenas recarrega os dados da página. O modal cuidará da API e do toast.
    loadFormsAndRevendas();
  };


  const handleOpenModal = (formToEdit = null) => {
    setEditingForm(formToEdit);
    setShowFormModal(true);
  };

  const handleCloseModal = () => {
    setShowFormModal(false);
    setEditingForm(null);
  };

  const handleDeleteRequest = (form) => {
    setFormToDelete(form);
    setShowDeleteDialog(true);
  };

  const confirmDelete = async () => {
    if (!formToDelete) return;

    setLoading(true); // Indicate loading state for the deletion process
    let currentUser;
    try {
        currentUser = await User.me();
    } catch(e) {
        console.error("Erro ao obter usuário atual para auditoria:", e);
        toast({ title: 'Erro de Autenticação', description: 'Não foi possível identificar o usuário atual para registrar a ação de exclusão.', variant: 'destructive' });
        setLoading(false);
        setShowDeleteDialog(false);
        setFormToDelete(null);
        return;
    }

    try {
      // Log the deletion action for audit purposes
      await AuditLog.create({
        userId: currentUser.id,
        userName: currentUser.full_name,
        action: 'DELETE_FORM',
        entityName: 'CustomForm',
        entityId: formToDelete.id,
        details: { formData: formToDelete }, // Log the full form data being deleted
        timestamp: new Date().toISOString()
      });

      await CustomForm.delete(formToDelete.id);
      toast({ title: "Sucesso", description: "Formulário excluído com sucesso!", variant: "success" });
      loadFormsAndRevendas(); // Recarrega a lista após exclusão
    } catch (err) {
      console.error("Erro ao excluir formulário:", err);
      toast({ title: "Erro", description: err.message || "Não foi possível excluir o formulário. Tente novamente.", variant: "destructive" });
    } finally {
      setLoading(false); // Reset loading state
      setShowDeleteDialog(false);
      setFormToDelete(null);
    }
  };

  const getRevendaNamesDisplay = (resaleIds) => {
    if (!resaleIds || resaleIds.length === 0) return "Todas as Revendas";
    if (loading) return "Carregando revendas..."; // Evita erro se allRevendas não estiver pronto

    const names = resaleIds.map(id => {
      const revenda = allRevendas.find(r => r.id === id);
      return revenda ? revenda.name : id;
    }).join(', ');
    
    return names.length > 50 ? names.substring(0, 47) + '...' : names; // Trunca se muito longo
  };
  
  const filteredForms = forms
    .filter(form => {
      const searchLower = searchTerm.toLowerCase();
      return (
        form.title.toLowerCase().includes(searchLower) ||
        (form.state && form.state.toLowerCase().includes(searchLower)) ||
        (form.description && form.description.toLowerCase().includes(searchLower)) ||
        getRevendaNamesDisplay(form.resaleIds).toLowerCase().includes(searchLower)
      );
    })
    .sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999));

  if (loading && forms.length === 0) {
    return (
      <div className="p-4 md:p-6 bg-slate-50 min-h-screen">
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <Skeleton className="h-12 w-2/5 rounded-md" />
          <Skeleton className="h-10 w-40 rounded-md" />
        </div>
        <Skeleton className="h-10 w-full mb-6 rounded-md" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-72 rounded-xl shadow-lg" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 min-h-screen" style={{ background: '#F5F7FA' }}>
      {/* Cabeçalho da Página */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center">
            <FileText className="w-8 h-8 mr-3" style={{ color: '#2563EB' }} /> Gestor de Formulários
          </h1>
          <p className="text-slate-600 mt-1">Crie e gerencie formulários personalizados para suas avaliações.</p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setShowOrderModal(true)}
            variant="outline"
            className="flex items-center gap-2 text-sm"
          >
            <ArrowUpDown className="w-4 h-4" /> Ordenar
          </Button>
          <Button
            onClick={() => handleOpenModal()}
            style={{ background: '#2563EB' }} className="text-white flex items-center gap-2 shadow-md hover:shadow-lg transition-colors duration-150 py-2.5 px-5 rounded-lg text-sm hover:opacity-90"
          >
            <Plus className="w-5 h-5" /> Novo Formulário
          </Button>
        </div>
      </header>

      {/* Alerta de Erro */}
      {error && (
        <motion.div 
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="mb-6 bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-md shadow-sm" role="alert"
        >
            <div className="flex items-center">
                <AlertTriangle className="h-5 w-5 mr-2 text-red-600" />
                <span className="font-medium">{error}</span>
            </div>
        </motion.div>
      )}

      {/* Barra de Busca */}
      <div className="mb-6">
        <div className="relative">
            <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
            <Input 
                type="text"
                placeholder="Buscar formulários por nome, UF, revenda ou descrição..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 pr-4 py-3 border-slate-300 rounded-lg shadow-sm bg-white text-base focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
            />
        </div>
      </div>

      {/* Listagem de Formulários */}
      <AnimatePresence>
        {!loading && filteredForms.length === 0 && (
             <motion.div 
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                className="text-center py-16 bg-white rounded-xl shadow-lg border border-slate-200"
            >
              <FileText className="mx-auto h-16 w-16 text-slate-300 mb-4" />
              <h3 className="text-xl font-semibold text-slate-700 mb-2">
                {searchTerm ? "Nenhum formulário encontrado" : "Nenhum formulário cadastrado"}
              </h3>
              <p className="text-slate-500 text-sm">
                {searchTerm ? "Tente um termo de busca diferente ou " : "Comece criando um novo formulário. "}
                {!searchTerm && 
                    <Button variant="link" style={{ color: '#2563EB' }} className="p-0 h-auto text-sm" onClick={() => handleOpenModal()}>
                        Clique aqui para adicionar
                    </Button>
                }
              </p>
            </motion.div>
        )}
        {filteredForms.length > 0 && (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ staggerChildren: 0.07 }}
          >
            {filteredForms.map(form => (
              <motion.div
                key={form.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: "spring", stiffness: 200, damping: 25 }}
                className="h-full"
              >
                <Card className="bg-white shadow-lg rounded-xl overflow-hidden h-full flex flex-col hover:shadow-2xl transition-shadow duration-300 border border-slate-200/80">
                  <CardHeader className="pb-3 pt-5 px-5 bg-slate-50/80 border-b border-slate-100">
                    <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {form.ordem != null && (
                            <span className="flex-shrink-0 w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center" style={{ background: '#EFF6FF', color: '#2563EB' }}>
                              {form.ordem}
                            </span>
                          )}
                          <CardTitle className="text-base sm:text-lg font-semibold leading-tight line-clamp-2" style={{ color: '#2563EB' }}>
                            {form.title}
                          </CardTitle>
                        </div>
                        <Badge
                            variant="outline"
                            className={`text-xs font-medium px-2.5 py-1 rounded-full whitespace-nowrap flex-shrink-0
                            ${form.status === 'ativo' ? 'bg-green-100 text-green-700 border-green-300' : 'bg-slate-100 text-slate-600 border-slate-300'}`}
                        >
                            {form.status === 'ativo' ? 'Ativo' : 'Inativo'}
                        </Badge>
                        </div>

                    {form.description && <CardDescription className="text-xs text-slate-500 pt-1 line-clamp-2">{form.description}</CardDescription>}
                  </CardHeader>
                  <CardContent className="p-5 space-y-3 text-sm text-slate-600 flex-grow">
                    <div className="flex items-center text-xs">
                        <MapPinIcon size={14} className="mr-2 text-slate-400 flex-shrink-0"/>
                        <strong className="mr-1">UF:</strong> <span className="line-clamp-1">{form.state || 'N/A'}</span>
                    </div>
                    <div className="flex items-start text-xs">
                        <Settings size={14} className="mr-2 mt-0.5 text-slate-400 flex-shrink-0"/>
                        <strong className="mr-1 whitespace-nowrap">Revendas:</strong> <span className="line-clamp-2">{getRevendaNamesDisplay(form.resaleIds)}</span>
                    </div>
                    <div className="flex items-center text-xs">
                        <FileText size={14} className="mr-2 text-slate-400 flex-shrink-0"/>
                        <strong className="mr-1">Perguntas:</strong> <span>{form.questions?.length || 0}</span>
                    </div>
                  </CardContent>
                  <CardFooter className="p-3 border-t border-slate-100 bg-slate-50/50 flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenModal(form)}
                      className="flex-1 text-sm text-slate-700 border-slate-300 hover:bg-slate-200 hover:border-slate-400 flex items-center gap-1.5 shadow-sm"
                    >
                      <Edit size={14} /> Editar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteRequest(form)}
                      className="flex-1 text-sm text-red-600 hover:bg-red-100 hover:text-red-700 flex items-center gap-1.5"
                    >
                      <Trash2 size={14} /> Excluir
                    </Button>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal de Criação/Edição */}
      {showFormModal && (
        <FormBuilderModal
          isOpen={showFormModal}
          onClose={handleCloseModal}
          form={editingForm}
          onSuccess={handleSaveSuccess}
        />
      )}

      {/* Modal de Ordenação */}
      {showOrderModal && (
        <FormOrderModal
          isOpen={showOrderModal}
          onClose={() => setShowOrderModal(false)}
          forms={forms}
          onSuccess={loadFormsAndRevendas}
        />
      )}

      {/* Modal de Confirmação de Exclusão */}
      {showDeleteDialog && formToDelete && (
        <DeleteConfirmationDialog
          isOpen={showDeleteDialog}
          onClose={() => setShowDeleteDialog(false)}
          onConfirm={confirmDelete}
          title={`Excluir Formulário: "${formToDelete.title}"`}
          description="Tem certeza que deseja excluir este formulário? Todas as perguntas e respostas associadas (se houver) serão perdidas. Esta ação não poderá ser desfeita."
        />
      )}
    </div>
  );
}