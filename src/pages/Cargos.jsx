import React, { useState, useEffect } from 'react';
import { Cargo } from '@/entities/Cargo';
import { User } from '@/entities/User';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { 
  Plus, 
  Search, 
  RefreshCcw, 
  Pencil, 
  Briefcase, 
  Users, 
  AlertTriangle, 
  Settings
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Skeleton } from "@/components/ui/skeleton";

// Componentes
import CargoFormModal from '../components/cargos/CargoFormModal';

export default function Cargos() {
  const [cargos, setCargos] = useState([]);
  const [filteredCargos, setFilteredCargos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [selectedCargo, setSelectedCargo] = useState(null);

  // Carregar dados iniciais
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [cargosData, usuariosData] = await Promise.all([
          Cargo.list(),
          User.list()
        ]);
        
        // Ordenar cargos por ordem e depois por nome
        const sortedCargos = [...cargosData].sort((a, b) => {
          if (a.ordem !== b.ordem) return (a.ordem || 0) - (b.ordem || 0);
          return a.nome.localeCompare(b.nome);
        });
        
        setCargos(sortedCargos);
        setFilteredCargos(sortedCargos);
        setUsuarios(usuariosData);
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
        setError("Não foi possível carregar os cargos. Por favor, tente novamente.");
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, []);

  // Atualizar lista filtrada quando mudar a busca
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredCargos(cargos);
      return;
    }
    
    const filtered = cargos.filter(cargo => 
      cargo.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (cargo.codigo && cargo.codigo.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (cargo.descricao && cargo.descricao.toLowerCase().includes(searchQuery.toLowerCase()))
    );
    
    setFilteredCargos(filtered);
  }, [searchQuery, cargos]);

  const handleStatusChange = async (cargo) => {
    const newStatus = cargo.status === 'ativo' ? 'inativo' : 'ativo';
    try {
      await Cargo.update(cargo.id, { status: newStatus });
      
      // Atualizar o estado local para refletir a mudança
      setCargos(prev => 
        prev.map(c => 
          c.id === cargo.id ? { ...c, status: newStatus } : c
        )
      );
    } catch (error) {
      console.error("Erro ao atualizar status:", error);
      setError("Não foi possível atualizar o status. Por favor, tente novamente.");
    }
  };

  const handleOpenFormModal = (cargo = null) => {
    setSelectedCargo(cargo);
    setIsFormModalOpen(true);
  };

  const handleCloseFormModal = (shouldRefresh = false) => {
    setIsFormModalOpen(false);
    
    if (shouldRefresh) {
      refreshData();
    }
  };

  const refreshData = async () => {
    setLoading(true);
    try {
      const [cargosData, usuariosData] = await Promise.all([
        Cargo.list(),
        User.list()
      ]);
      
      const sortedCargos = [...cargosData].sort((a, b) => {
        if (a.ordem !== b.ordem) return (a.ordem || 0) - (b.ordem || 0);
        return a.nome.localeCompare(b.nome);
      });
      
      setCargos(sortedCargos);
      setFilteredCargos(sortedCargos);
      setUsuarios(usuariosData);
    } catch (error) {
      console.error("Erro ao recarregar dados:", error);
    } finally {
      setLoading(false);
    }
  };

  // Contar usuários por cargo
  const getUsuariosCountByCargo = (cargoId) => {
    return usuarios.filter(usuario => usuario.cargo === cargoId || usuario.cargo === cargoId.nome).length;
  };

  // Animações para Material Design
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { 
        type: "spring", 
        stiffness: 300, 
        damping: 30
      }
    },
    exit: { 
      opacity: 0, 
      y: -20,
      transition: { 
        duration: 0.2
      }
    }
  };

  // Renderiza skeleton loaders durante carregamento
  if (loading && cargos.length === 0) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-10 w-40" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Skeleton key={i} className="h-48 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 min-h-screen" style={{ background: '#F5F7FA' }}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Cargos</h1>
          <p className="text-slate-600">Gerencie os cargos disponíveis no sistema</p>
        </div>
        <Button 
          onClick={() => handleOpenFormModal()}
          style={{ background: '#2563EB' }} className="text-white shadow-md flex items-center gap-2 hover:opacity-90"
        >
          <Plus size={18} />
          Novo Cargo
        </Button>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-grow">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
          <Input
            placeholder="Buscar cargos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-white"
          />
        </div>
        <Button 
          variant="outline" 
          onClick={refreshData}
          className="flex items-center gap-2"
        >
          <RefreshCcw size={16} />
          <span className="hidden sm:inline">Atualizar</span>
        </Button>
      </div>

      {error && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-md mb-6"
        >
          <div className="flex gap-2 items-center">
            <AlertTriangle size={18} />
            <span>{error}</span>
          </div>
        </motion.div>
      )}

      {filteredCargos.length === 0 && !loading ? (
        <Card className="bg-white shadow-md">
          <CardContent className="p-8 flex flex-col items-center justify-center text-center">
            <Briefcase className="h-16 w-16 text-gray-300 mb-4" />
            <h3 className="text-xl font-medium text-gray-700 mb-2">Nenhum Cargo Encontrado</h3>
            {searchQuery ? (
              <p className="text-gray-500 mb-6">Não foi encontrado nenhum cargo com os critérios de busca.</p>
            ) : (
              <p className="text-gray-500 mb-6">Crie seu primeiro cargo para começar a estruturar o sistema.</p>
            )}
            <Button 
              onClick={() => handleOpenFormModal()}
              style={{ background: '#2563EB' }} className="text-white hover:opacity-90"
            >
              <Plus size={18} className="mr-2" />
              Criar Cargo
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredCargos.map((cargo, index) => {
              const usuariosCount = getUsuariosCountByCargo(cargo.id);
              
              return (
                <motion.div
                  key={cargo.id}
                  custom={index}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  variants={cardVariants}
                  transition={{ delay: index * 0.05 }}
                  layout
                  className="h-full"
                >
                  <Card 
                    className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 h-full flex flex-col"
                  >
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start">
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-full" style={{ background: '#EFF6FF' }}>
                            <Briefcase size={20} style={{ color: '#2563EB' }} />
                          </div>
                          <div>
                            <CardTitle className="text-xl font-bold text-gray-800">{cargo.nome}</CardTitle>
                            {cargo.codigo && (
                              <CardDescription className="text-gray-500">
                                Código: {cargo.codigo}
                              </CardDescription>
                            )}
                          </div>
                        </div>
                        <Badge 
                          className={cargo.status === 'ativo' 
                            ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                            : 'bg-red-100 text-red-800 hover:bg-red-200'
                          }
                        >
                          {cargo.status === 'ativo' ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="flex-grow">
                      {cargo.descricao && (
                        <p className="text-gray-600 text-sm mt-2 mb-4 line-clamp-3">
                          {cargo.descricao}
                        </p>
                      )}
                      <div className="flex items-center gap-2 text-sm mt-2 font-medium" style={{ color: '#2563EB' }}>
                        <Users size={16} />
                        <span>{usuariosCount} {usuariosCount === 1 ? 'usuário vinculado' : 'usuários vinculados'}</span>
                      </div>
                    </CardContent>
                    
                    <CardFooter className="pt-2 flex justify-between items-center">
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <Switch
                          checked={cargo.status === 'ativo'}
                          onCheckedChange={() => handleStatusChange(cargo)}
                        />
                        <span>
                          {cargo.status === 'ativo' ? 'Ativo' : 'Inativo'}
                        </span>
                      </div>
                      
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleOpenFormModal(cargo)}
                        className="flex items-center gap-2"
                      >
                        <Pencil size={16} />
                        <span>Editar</span>
                      </Button>
                    </CardFooter>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <CargoFormModal
        isOpen={isFormModalOpen}
        onClose={handleCloseFormModal}
        cargo={selectedCargo}
      />
    </div>
  );
}