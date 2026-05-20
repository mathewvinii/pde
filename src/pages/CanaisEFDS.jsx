import React, { useState, useEffect, useMemo } from 'react';
import { Canal } from '@/entities/Canal';
import { Criterio } from '@/entities/Criterio';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Plus, Search, Edit3, FileUp, FileDown, Store, Filter, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { motion, AnimatePresence } from 'framer-motion';
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";

import CanalFormModal from '../components/canais/CanalFormModal';
import FDSEditorModal from '../components/canais/FDSEditorModal'; // Corrigindo, assumindo que o nome do arquivo é FDSEditorModal.jsx
import ImportExportModal from '../components/canais/ImportExportModal';

const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

export default function CanaisEFDS() {
  const [canais, setCanais] = useState([]);
  const [criterios, setCriterios] = useState([]);
  const [filteredCanais, setFilteredCanais] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Estado para filtros
  const [filtros, setFiltros] = useState({
    nome: '',
    estado: '',
  });
  
  // Estado para modais
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isFDSModalOpen, setIsFDSModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedCanal, setSelectedCanal] = useState(null);
  const [canalToDelete, setCanalToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const { toast } = useToast();

  // Carregar dados
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [canaisData, criteriosData] = await Promise.all([
          Canal.list(),
          Criterio.list()
        ]);
        
        setCanais(canaisData);
        setFilteredCanais(canaisData);
        setCriterios(criteriosData);
      } catch (err) {
        console.error("Erro ao carregar dados:", err);
        setError("Falha ao carregar os dados. Tente novamente.");
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, []);

  // Critérios por canal (memoizado)
  const criteriosPorCanal = useMemo(() => {
    const map = {};
    
    canais.forEach(canal => {
      const criteriosDoCanal = criterios.filter(c => c.canalId === canal.id);
      map[canal.id] = criteriosDoCanal;
    });
    
    return map;
  }, [canais, criterios]);

  // Aplicar filtros
  useEffect(() => {
    if (!filtros.nome && !filtros.estado) {
      setFilteredCanais(canais);
      return;
    }
    
    let filtered = [...canais];
    
    if (filtros.nome) {
      const nomeLower = filtros.nome.toLowerCase();
      filtered = filtered.filter(canal => 
        canal.nome.toLowerCase().includes(nomeLower)
      );
    }
    
    if (filtros.estado) {
      filtered = filtered.filter(canal => 
        canal.estado === filtros.estado
      );
    }
    
    setFilteredCanais(filtered);
  }, [filtros, canais]);

  const handleOpenFormModal = (canal = null) => {
    setSelectedCanal(canal);
    setIsFormModalOpen(true);
  };

  const handleOpenFDSModal = (canal) => {
    setSelectedCanal(canal);
    setIsFDSModalOpen(true);
  };

  const handleOpenImportModal = () => {
    setIsImportModalOpen(true);
  };

  const handleCloseFormModal = (shouldRefresh = false) => {
    setIsFormModalOpen(false);
    setSelectedCanal(null);
    if (shouldRefresh) refreshData();
  };

  const handleCloseFDSModal = (shouldRefresh = false) => {
    setIsFDSModalOpen(false);
    setSelectedCanal(null);
    if (shouldRefresh) refreshData();
  };

  const handleCloseImportModal = (shouldRefresh = false) => {
    setIsImportModalOpen(false);
    if (shouldRefresh) refreshData();
  };

  const refreshData = async () => {
    setLoading(true);
    try {
      const [canaisData, criteriosData] = await Promise.all([
        Canal.list(),
        Criterio.list()
      ]);
      
      setCanais(canaisData);
      setCriterios(criteriosData);
      
      // Reaplicar filtros
      if (!filtros.nome && !filtros.estado) {
        setFilteredCanais(canaisData);
      } else {
        let filtered = [...canaisData];
        
        if (filtros.nome) {
          const nomeLower = filtros.nome.toLowerCase();
          filtered = filtered.filter(canal => 
            canal.nome.toLowerCase().includes(nomeLower)
          );
        }
        
        if (filtros.estado) {
          filtered = filtered.filter(canal => 
            canal.estado === filtros.estado
          );
        }
        
        setFilteredCanais(filtered);
      }
      
      toast({
        title: "Dados atualizados",
        description: "Os dados foram atualizados com sucesso.",
        variant: "success"
      });
    } catch (err) {
      console.error("Erro ao recarregar dados:", err);
      toast({
        title: "Erro",
        description: "Não foi possível atualizar os dados.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFDS = async () => {
    if (!canalToDelete) return;
    setIsDeleting(true);
    try {
      // Excluir todos os critérios do canal
      const criteriosDoCanal = criteriosPorCanal[canalToDelete.id] || [];
      await Promise.all(criteriosDoCanal.map(c => Criterio.delete(c.id)));
      // Excluir o canal
      await Canal.delete(canalToDelete.id);
      toast({ title: "FDS excluída", description: `"${canalToDelete.nome}" e seus critérios foram removidos.` });
      setCanalToDelete(null);
      refreshData();
    } catch (err) {
      console.error("Erro ao excluir FDS:", err);
      toast({ title: "Erro", description: "Não foi possível excluir a FDS.", variant: "destructive" });
    } finally {
      setIsDeleting(false);
    }
  };

  const exportarModeloCSV = () => {
    // Implementação de exportação seria feita aqui
    toast({
      title: "Exportação iniciada",
      description: "O modelo CSV será baixado em instantes.",
      variant: "info"
    });
  };

  if (loading && canais.length === 0) {
    return (
      <div className="p-4 md:p-6 min-h-screen" style={{ background: '#F5F7FA' }}>
        <div className="flex justify-between items-center mb-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="mb-6 flex flex-wrap gap-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-10 w-48" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((_, i) => (
            <Skeleton key={i} className="h-52 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      {/* Cabeçalho e Botões de Ação */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Canais e FDS (Fotografia de Sucesso)</h1>
          <p className="text-gray-600">Gerencie canais de venda e critérios de avaliação</p>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <Button 
            style={{ background: '#2563EB' }} className="text-white shadow-md transition-all hover:opacity-90"
            onClick={() => handleOpenFormModal()}
          >
            <Plus className="mr-2 h-4 w-4" />
            Novo Canal
          </Button>
          
          <Button 
            variant="outline"
            className="bg-white hover:bg-gray-100 border border-gray-200 text-gray-700 shadow-sm"
            onClick={handleOpenImportModal}
          >
            <FileUp className="mr-2 h-4 w-4" />
            Importar FDS
          </Button>
          
          <Button 
            variant="outline"
            className="bg-white hover:bg-gray-100 border border-gray-200 text-gray-700 shadow-sm"
            onClick={exportarModeloCSV}
          >
            <FileDown className="mr-2 h-4 w-4" />
            Exportar Modelo
          </Button>
        </div>
      </div>
      
      {/* Filtros */}
      <div className="bg-white p-4 rounded-lg shadow-sm mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
              <Input
                className="pl-10 bg-gray-50 border-gray-200"
                placeholder="Buscar por nome do canal..."
                value={filtros.nome}
                onChange={(e) => setFiltros(prev => ({ ...prev, nome: e.target.value }))}
              />
            </div>
          </div>
          
          <div className="w-full md:w-64">
            <Select
              value={filtros.estado}
              onValueChange={(value) => setFiltros(prev => ({ ...prev, estado: value }))}
            >
              <SelectTrigger className="bg-gray-50 border-gray-200">
                <SelectValue placeholder="Filtrar por Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Todos os Estados</SelectItem>
                {UFS.map(uf => (
                  <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <Button
            variant="ghost"
            className="text-gray-600 hover:text-gray-900"
            onClick={() => setFiltros({ nome: '', estado: '' })}
            disabled={!filtros.nome && !filtros.estado}
          >
            Limpar filtros
          </Button>
        </div>
      </div>
      
      {/* Mensagem de Erro */}
      {error && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-50 border border-red-200 p-4 rounded-lg mb-6"
        >
          <div className="flex items-center">
            <AlertTriangle className="h-5 w-5 text-red-600 mr-2" />
            <span className="text-red-700">{error}</span>
          </div>
        </motion.div>
      )}
      
      {/* Lista de Canais */}
      {filteredCanais.length === 0 && !loading ? ( // Adicionado !loading para evitar exibir quando estiver carregando
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-white rounded-lg shadow-md p-8 text-center"
        >
          <Store className="h-16 w-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-700 mb-2">Nenhum canal encontrado</h3>
          <p className="text-gray-500 mb-6">
            {filtros.nome || filtros.estado 
              ? "Tente ajustar os filtros para encontrar o que procura." 
              : "Comece criando um novo canal para configurar os critérios de avaliação."}
          </p>
          <Button 
            style={{ background: '#2563EB' }} className="text-white hover:opacity-90"
            onClick={() => handleOpenFormModal()}
          >
            <Plus className="mr-2 h-4 w-4" />
            Criar Primeiro Canal
          </Button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredCanais.map((canal, index) => {
              const criterioDoCanalAtual = criteriosPorCanal[canal.id] || [];
              
              return (
                <motion.div
                  key={canal.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ 
                    opacity: 1, 
                    y: 0,
                    transition: { delay: index * 0.05 }
                  }}
                  exit={{ opacity: 0, y: -10 }}
                  layout
                  className="flex" // Changed to flex to ensure card takes full height if needed
                >
                  <Card className="w-full bg-white shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden border-0 flex flex-col"> {/* Added flex flex-col */}
                    <CardHeader className="bg-slate-50 pb-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-gray-800">{canal.nome}</CardTitle>
                          <CardDescription className="text-gray-600 mt-1 flex items-center">
                            Estado: {canal.estado}
                          </CardDescription>
                        </div>
                        <Badge className={canal.status === 'ativo' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                          {canal.status === 'ativo' ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-4 flex-grow"> {/* Added flex-grow */}
                      <div className="flex justify-between items-center mb-4">
                        <span className="text-sm font-medium text-gray-600">Critérios cadastrados:</span>
                        <Badge variant="outline" className="font-medium" style={{ color: '#2563EB', background: '#EFF6FF' }}>
                          {criterioDoCanalAtual.length}
                        </Badge>
                      </div>
                      
                      <div className="space-y-2">
                        {/* Indicadores de pilares */}
                        {['PRESENÇA', 'POSICIONAMENTO', 'VISIBILIDADE', 'PREÇO'].map(pilar => {
                          const criteriosDoPilar = criterioDoCanalAtual.filter(c => c.pilar === pilar);
                          const total = criteriosDoPilar.reduce((sum, c) => sum + (c.pontuacao || 0), 0);
                          
                          return (
                            <div key={pilar} className="flex items-center justify-between">
                              <div className="flex items-center">
                                <div className={`w-2 h-8 rounded-full ${
                                  pilar === 'PRESENÇA' ? 'bg-blue-500' :
                                  pilar === 'POSICIONAMENTO' ? 'bg-purple-500' :
                                  pilar === 'VISIBILIDADE' ? 'bg-amber-500' :
                                  'bg-green-500'
                                } mr-2`}></div>
                                <span className="text-sm text-gray-700">{pilar}</span>
                              </div>
                              <span className="text-xs font-medium">
                                {criteriosDoPilar.length} itens • {total} pts
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                    <CardFooter className="pt-2 pb-4 border-t mt-auto"> {/* Added mt-auto */}
                      <div className="w-full flex justify-between items-center">
                       <div className="flex gap-1">
                         <Button
                           variant="ghost" 
                           size="sm"
                           className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                           onClick={() => handleOpenFormModal(canal)}
                         >
                           Editar Canal
                         </Button>
                         <Button
                           variant="ghost"
                           size="sm"
                           className="text-red-500 hover:text-red-700 hover:bg-red-50"
                           onClick={() => setCanalToDelete(canal)}
                         >
                           <Trash2 className="h-4 w-4" />
                         </Button>
                       </div>
                       <Button 
                         style={{ background: '#2563EB' }} className="text-white shadow-sm hover:opacity-90"
                         onClick={() => handleOpenFDSModal(canal)}
                       >
                         <Edit3 className="mr-2 h-4 w-4" />
                         Editar FDS
                       </Button>
                      </div>
                    </CardFooter>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
      
      {/* Modais */}
      <CanalFormModal 
        isOpen={isFormModalOpen}
        onClose={handleCloseFormModal}
        canal={selectedCanal}
      />
      
      <FDSEditorModal
        isOpen={isFDSModalOpen}
        onClose={handleCloseFDSModal}
        canal={selectedCanal}
        criterios={selectedCanal ? criteriosPorCanal[selectedCanal.id] || [] : []}
      />
      
      <ImportExportModal
        isOpen={isImportModalOpen}
        onClose={handleCloseImportModal}
        canais={canais}
      />

      <AlertDialog open={!!canalToDelete} onOpenChange={(open) => !open && setCanalToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir FDS "{canalToDelete?.nome}"?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação irá excluir permanentemente o canal e todos os seus critérios ({criteriosPorCanal[canalToDelete?.id]?.length || 0} critérios). Essa ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={handleDeleteFDS}
              disabled={isDeleting}
            >
              {isDeleting ? "Excluindo..." : "Sim, excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}