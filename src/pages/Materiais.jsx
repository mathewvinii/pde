import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MaterialMerch } from '@/entities/MaterialMerch';
import { EstoqueMovimentacao } from '@/entities/EstoqueMovimentacao';
import { EstoqueRevenda } from '@/entities/EstoqueRevenda';
import { Revenda } from '@/entities/Revenda';
import { User } from '@/entities/User';
import { UploadFile } from '@/integrations/Core';
import { Package, Plus, Search, Filter, Eye, Upload, Warehouse, TrendingUp, TrendingDown, Edit, Trash2, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import ImportModal from '../components/materiais/ImportModal';
import AIDescriptionGenerator from '../components/ai/AIDescriptionGenerator';
import AIContentAssistant from '../components/ai/AIContentAssistant';

export default function Materiais() {
  const [materiais, setMateriais] = useState([]);
  const [filteredMateriais, setFilteredMateriais] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false); 
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false); // Novo estado
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [canCreateMaterial, setCanCreateMaterial] = useState(false);
  const [userRevendas, setUserRevendas] = useState([]);

  const [newMaterial, setNewMaterial] = useState({
    codigo_material: '',
    descricao_material: '',
    tipo_material: 'Material Leve',
    imagem_material: '',
  });

  const [initialStock, setInitialStock] = useState({
    revendaId: '',
    quantity: 0
  });

  useEffect(() => {
    loadData();
    loadUserRevendas();
  }, []);

  useEffect(() => {
    const filtered = materiais.filter(material => {
      const matchesSearch = (material.codigo_material || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (material.descricao_material || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filterType === 'all' || material.tipo_material === filterType;
      return matchesSearch && matchesType;
    });
    setFilteredMateriais(filtered);
  }, [materiais, searchTerm, filterType]);

  const loadUserRevendas = async () => {
    try {
        const user = await User.me();
        if (user.revendaIds && Array.isArray(user.revendaIds) && user.revendaIds.length > 0) {
            // Filtrar apenas IDs que são strings válidas e não vazias
            const validRevendaIds = user.revendaIds.filter(id => typeof id === 'string' && id.trim() !== '');

            if (validRevendaIds.length > 0) {
              const revendasPromises = validRevendaIds.map(id => {
                try {
                  return Revenda.get(id);
                } catch (e) {
                  console.warn(`Não foi possível carregar a revenda com ID: ${id}`, e);
                  return null; // Retorna nulo se falhar, para não quebrar o Promise.all
                }
              });
              const revendasData = await Promise.all(revendasPromises);
              setUserRevendas(revendasData.filter(Boolean)); // Filtra os nulos
            }
        } else if (user.revendaId && typeof user.revendaId === 'string' && user.revendaId.trim() !== '') {
            try {
              const revendaData = await Revenda.get(user.revendaId);
              setUserRevendas([revendaData].filter(Boolean));
            } catch (e) {
              console.error(`Erro ao carregar a revenda principal com ID: ${user.revendaId}`, e);
            }
        }
    } catch(e) {
        console.error("Erro ao carregar revendas do usuário", e);
    }
  }

  const loadData = async () => {
    try {
      setLoading(true);
      const [materiaisData, userData] = await Promise.all([
        MaterialMerch.list('-created_date'),
        User.me()
      ]);
      
      setMateriais(materiaisData);
      setCurrentUser(userData);
      setIsAdmin(userData?.tipo_usuario === "Administrador");
      
      const canCreate = userData?.tipo_usuario === "Administrador" || 
                       userData?.tipo_usuario === "Trade" ||
                       userData?.tipo_usuario === "Trade Marketing" ||
                       userData?.permissoes?.Materiais?.editar === true;
      setCanCreateMaterial(canCreate);
      
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
    }
  };
  
  const handleImageUpload = async (file, target) => {
    if (!file) return;
    
    try {
      const result = await UploadFile({ file });
      if (target === 'new') {
        setNewMaterial(prev => ({ ...prev, imagem_material: result.file_url }));
      } else if (target === 'edit') {
        setEditingMaterial(prev => ({ ...prev, imagem_material: result.file_url }));
      }
    } catch (error) {
      console.error("Erro no upload da imagem:", error);
    }
  };

  const resetNewMaterialForm = () => {
      setNewMaterial({
        codigo_material: '',
        descricao_material: '',
        tipo_material: 'Material Leve',
        imagem_material: '',
      });
      setInitialStock({ revendaId: '', quantity: 0 });
  }

  const handleCreateMaterial = async () => {
    if (!newMaterial.codigo_material.trim() || !newMaterial.descricao_material.trim()) {
      alert('Código e descrição são obrigatórios.');
      return;
    }

    try {
      setLoading(true);
      
      // 1. Criar o material globalmente
      const materialData = {
        codigo_material: newMaterial.codigo_material.trim(),
        descricao_material: newMaterial.descricao_material.trim(),
        tipo_material: newMaterial.tipo_material,
        imagem_material: newMaterial.imagem_material || null,
      };
      const createdMaterial = await MaterialMerch.create(materialData);
      
      // 2. Se um estoque inicial foi definido para uma revenda, criar o registro de saldo e a movimentação
      if (initialStock.revendaId && initialStock.revendaId !== 'none' && initialStock.quantity > 0) {
        // 2a. Criar o registro de saldo de estoque
        await EstoqueRevenda.create({
          material_id: createdMaterial.id,
          revenda_id: initialStock.revendaId,
          estoque_atual: initialStock.quantity
        });
        
        // 2b. Criar a primeira movimentação (para histórico)
        await EstoqueMovimentacao.create({
          material_id: createdMaterial.id,
          data_movimentacao: new Date().toISOString(),
          tipo_movimentacao: 'Saldo Inicial', // Changed as per outline
          quantidade: initialStock.quantity,
          usuario_id: currentUser.id,
          usuario_nome: currentUser.full_name,
          revenda_id: initialStock.revendaId,
          observacoes: `Saldo inicial cadastrado no material: ${createdMaterial.codigo_material}` // Modified as per outline
        });
      }
      
      resetNewMaterialForm();
      setIsModalOpen(false);
      await loadData();
      alert('Material cadastrado com sucesso!');
    } catch (error) {
      console.error("Erro ao criar material:", error);
      alert('Erro ao cadastrar material. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditMaterial = (material) => {
    setEditingMaterial(material);
    setIsEditModalOpen(true);
  };

  const handleUpdateMaterial = async () => {
    try {
      if (!editingMaterial) return;
      // Atualiza apenas os dados do material, sem mexer no estoque
      const { id, created_date, updated_date, created_by, ...updateData } = editingMaterial;
      await MaterialMerch.update(id, updateData);

      setIsEditModalOpen(false);
      setEditingMaterial(null);
      loadData();
    } catch (error) {
      console.error("Erro ao atualizar material:", error);
    }
  };

  const handleDeleteMaterial = async (material) => {
    if (window.confirm(`Tem certeza que deseja excluir o material "${material.descricao_material}"? Esta ação é irreversível e removerá o material de todos os estoques.`)) {
      try {
        await MaterialMerch.delete(material.id);
        // Opcional: Adicionar lógica para remover/arquivar registros de estoque associados se necessário
        loadData();
      } catch (error) {
        console.error("Erro ao excluir material:", error);
      }
    }
  };

  const openDetailModal = async (material) => {
    try {
      setSelectedMaterial(material);
      // Detalhes agora não mostram movimentações, pois não há contexto de revenda aqui.
      // Isso pode ser ajustado se a tela de detalhes for movida para um contexto com revenda.
      setMovimentacoes([]);
      setIsDetailModalOpen(true);
    } catch (error) {
      console.error("Erro ao carregar detalhes:", error);
    }
  };

  const getTipoColor = (tipo) => {
    switch (tipo) {
      case 'Material Leve': return 'bg-green-100 text-green-700';
      case 'Semi Durável': return 'bg-amber-100 text-amber-700';
      case 'Material Pesado': return 'bg-red-100 text-red-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  if (loading) {
    return (
      <div className="bg-slate-50 min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-slate-200 h-64 rounded-lg animate-pulse"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: '#F5F7FA' }} className="min-h-screen">
      {/* Header gradiente */}
      <div className="px-6 pt-6 pb-8 relative overflow-hidden" style={{ background: '#ffffff', borderBottom: '1px solid #E5E7EB' }}>
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4 pointer-events-none" />
        <div className="relative z-10 max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center border border-slate-200" style={{ background: '#EFF6FF' }}>
                <Package className="w-5 h-5" style={{ color: '#2563EB' }} />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-extrabold text-slate-800 leading-tight">Materiais</h1>
              <p className="text-slate-500 text-xs mt-0.5">Catálogo global de materiais de merchandising</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setIsImportModalOpen(true)} className="border border-slate-200 rounded-xl text-xs h-9 gap-1.5 text-slate-700 hover:bg-slate-50">
              <Upload className="w-3.5 h-3.5" /> Importar
            </Button>
            {canCreateMaterial && (
              <Button onClick={() => setIsModalOpen(true)} style={{ background: '#2563EB', color: '#ffffff' }} className="rounded-xl text-xs h-9 font-bold gap-1.5 hover:opacity-90">
                <Plus className="w-3.5 h-3.5" /> Novo Material
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm mb-6 p-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Buscar por código ou descrição..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-slate-200 rounded-xl"
              />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-full md:w-48 border-slate-200 rounded-xl">
                <Filter className="w-4 h-4 mr-2 text-slate-400" />
                <SelectValue placeholder="Todos os tipos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                <SelectItem value="Material Leve">Material Leve</SelectItem>
                <SelectItem value="Semi Durável">Semi Durável</SelectItem>
                <SelectItem value="Material Pesado">Material Pesado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Grid de Materiais */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredMateriais.map((material, index) => {
            return (
              <motion.div
                key={material.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index * 0.05, 0.3) }}
              >
                <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer h-full border-slate-100 bg-white overflow-hidden rounded-2xl">
                  <div 
                    className="p-0 h-full flex flex-col"
                  >
                    {/* Imagem */}
                    <div className="h-40 bg-slate-100 relative overflow-hidden">
                      {material.imagem_material ? (
                        <img 
                          src={material.imagem_material} 
                          alt={material.descricao_material}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-slate-100">
                          <Package className="w-16 h-16 text-slate-300" />
                        </div>
                      )}
                      
                      {/* Badge do Tipo */}
                      <div className="absolute top-3 left-3">
                        <Badge className={getTipoColor(material.tipo_material)}>
                          {material.tipo_material}
                        </Badge>
                      </div>

                      {/* Botões de Ação - Admin ou usuários com permissão de edição */}
                      {(isAdmin || canCreateMaterial) && (
                        <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            size="sm"
                            variant="secondary"
                            className="h-8 w-8 p-0 bg-white hover:bg-slate-100"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditMaterial(material);
                            }}
                          >
                            <Edit className="w-4 h-4 text-slate-600" />
                          </Button>
                          {isAdmin && (
                            <Button
                              size="sm"
                              variant="destructive"
                              className="h-8 w-8 p-0 bg-red-100 hover:bg-red-200"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteMaterial(material);
                              }}
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>

                    <CardContent 
                      className="p-4 flex-1 flex flex-col justify-between"
                      onClick={() => openDetailModal(material)}
                    >
                      <div>
                        {/* Código */}
                        <div className="text-xs font-mono text-slate-500 mb-2">
                          {material.codigo_material}
                        </div>
                        
                        {/* Descrição */}
                        <h3 className="font-semibold text-slate-900 text-sm mb-1 line-clamp-3">
                          {material.descricao_material}
                        </h3>
                      </div>
                    </CardContent>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {filteredMateriais.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-100">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: '#EFF6FF' }}>
                <Package className="w-8 h-8" style={{ color: '#93C5FD' }} />
            </div>
            <h3 className="text-base font-semibold text-slate-700 mb-1">
              {searchTerm || filterType !== 'all' ? 'Nenhum material encontrado' : 'Nenhum material cadastrado'}
            </h3>
            <p className="text-slate-400 text-sm">
              {searchTerm || filterType !== 'all' ? 'Tente ajustar os filtros de busca' : 'Comece cadastrando um novo material'}
            </p>
          </div>
        )}

        {/* Modal Novo Material */}
        <Dialog open={isModalOpen} onOpenChange={(isOpen) => { setIsModalOpen(isOpen); if (!isOpen) resetNewMaterialForm(); }}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center text-slate-900">
                <Plus className="w-5 h-5 mr-2" style={{ color: '#2563EB' }} />
                Novo Material
              </DialogTitle>
            </DialogHeader>
            
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="codigo">Código do Material</Label>
                  <Input
                    id="codigo"
                    value={newMaterial.codigo_material}
                    onChange={(e) => setNewMaterial(prev => ({ ...prev, codigo_material: e.target.value }))}
                    placeholder="Ex: MAT001"
                  />
                </div>
                <div>
                  <Label htmlFor="tipo">Tipo do Material</Label>
                  <Select 
                    value={newMaterial.tipo_material} 
                    onValueChange={(value) => setNewMaterial(prev => ({ ...prev, tipo_material: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Material Leve">Material Leve</SelectItem>
                      <SelectItem value="Semi Durável">Semi Durável</SelectItem>
                      <SelectItem value="Material Pesado">Material Pesado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label htmlFor="descricao">Descrição</Label>
                  <AIContentAssistant
                    context={`${newMaterial.codigo_material} - ${newMaterial.tipo_material}`}
                    contextType="material"
                    onApplyContent={(content) => setNewMaterial(prev => ({ ...prev, descricao_material: content }))}
                    triggerVariant="icon"
                  />
                </div>
                <Textarea
                  id="descricao"
                  value={newMaterial.descricao_material}
                  onChange={(e) => setNewMaterial(prev => ({ ...prev, descricao_material: e.target.value }))}
                  placeholder="Descrição detalhada do material"
                  rows={3}
                />
                {newMaterial.codigo_material && (
                  <AIDescriptionGenerator
                    title={newMaterial.codigo_material}
                    category={newMaterial.tipo_material}
                    type="material"
                    onGenerated={(text) => setNewMaterial(prev => ({ ...prev, descricao_material: text }))}
                  />
                )}
              </div>

              <div>
                <Label htmlFor="imagem_new">Imagem do Material</Label>
                <div className="flex items-center gap-4">
                  <Input
                    id="imagem_new"
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e.target.files[0], 'new')}
                    className="flex-1"
                  />
                </div>
                {newMaterial.imagem_material && (
                  <div className="mt-2">
                    <img 
                      src={newMaterial.imagem_material} 
                      alt="Preview" 
                      className="w-20 h-20 object-cover rounded border"
                    />
                  </div>
                )}
              </div>
              
              <div className="border-t pt-4 mt-2 space-y-4">
                 <h4 className="text-sm font-medium text-gray-600">Estoque Inicial (Opcional)</h4>
                 <div className="grid grid-cols-2 gap-4">
                    <div>
                        <Label htmlFor="revendaEstoque">Adicionar à Revenda</Label>
                        <Select
                            value={initialStock.revendaId}
                            onValueChange={(value) => setInitialStock(prev => ({...prev, revendaId: value}))}
                        >
                            <SelectTrigger id="revendaEstoque">
                                <SelectValue placeholder="Selecione a revenda" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">Nenhuma</SelectItem>
                                {userRevendas.map(revenda => (
                                    <SelectItem key={revenda.id} value={revenda.id}>{revenda.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                     <div>
                        <Label htmlFor="estoque">Quantidade Inicial</Label>
                        <Input
                          id="estoque"
                          type="number"
                          value={initialStock.quantity}
                          onChange={(e) => setInitialStock(prev => ({ ...prev, quantity: parseInt(e.target.value) || 0 }))}
                          min="0"
                          disabled={!initialStock.revendaId || initialStock.revendaId === 'none'}
                        />
                    </div>
                 </div>
              </div>

            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsModalOpen(false)} className="border-slate-200">
                Cancelar
              </Button>
              <Button onClick={handleCreateMaterial} style={{ background: '#2563EB' }} className="text-white hover:opacity-90">
                Salvar Material
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal Editar Material */}
        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center text-slate-900">
                <Edit className="w-5 h-5 mr-2 text-slate-600" />
                Editar Material
              </DialogTitle>
            </DialogHeader>
            
            {editingMaterial && (
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="codigo_edit">Código do Material</Label>
                      <Input
                        id="codigo_edit"
                        value={editingMaterial.codigo_material}
                        onChange={(e) => setEditingMaterial(prev => ({ ...prev, codigo_material: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="tipo_edit">Tipo do Material</Label>
                      <Select 
                        value={editingMaterial.tipo_material} 
                        onValueChange={(value) => setEditingMaterial(prev => ({ ...prev, tipo_material: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Material Leve">Material Leve</SelectItem>
                          <SelectItem value="Semi Durável">Semi Durável</SelectItem>
                          <SelectItem value="Material Pesado">Material Pesado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <Label htmlFor="descricao_edit">Descrição</Label>
                      <AIContentAssistant
                        context={`${editingMaterial.codigo_material} - ${editingMaterial.tipo_material}: ${editingMaterial.descricao_material}`}
                        contextType="material"
                        onApplyContent={(content) => setEditingMaterial(prev => ({ ...prev, descricao_material: content }))}
                        triggerVariant="icon"
                      />
                    </div>
                    <Textarea
                      id="descricao_edit"
                      value={editingMaterial.descricao_material}
                      onChange={(e) => setEditingMaterial(prev => ({ ...prev, descricao_material: e.target.value }))}
                      rows={3}
                    />
                  </div>

                  <div>
                    <Label htmlFor="imagem_edit">Imagem do Material</Label>
                    <div className="flex items-center gap-4">
                      <Input
                        id="imagem_edit"
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e.target.files[0], 'edit')}
                        className="flex-1"
                      />
                    </div>
                    {editingMaterial.imagem_material && (
                      <div className="mt-2">
                        <img 
                          src={editingMaterial.imagem_material} 
                          alt="Preview" 
                          className="w-20 h-20 object-cover rounded border"
                        />
                      </div>
                    )}
                  </div>
                </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsEditModalOpen(false)} className="border-slate-200">
                Cancelar
              </Button>
              <Button onClick={handleUpdateMaterial} className="bg-slate-700 hover:bg-slate-800 text-white">
                Atualizar Material
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal Detalhes do Material */}
        <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle className="flex items-center text-slate-900">
                <Eye className="w-5 h-5 mr-2" style={{ color: '#2563EB' }} />
                Detalhes do Material
              </DialogTitle>
            </DialogHeader>

            {selectedMaterial && (
              <div className="grid gap-6 py-4">
                <div>
                    {selectedMaterial.imagem_material ? (
                      <img 
                        src={selectedMaterial.imagem_material} 
                        alt={selectedMaterial.descricao_material}
                        className="w-full h-48 object-cover rounded-lg border border-slate-200"
                      />
                    ) : (
                      <div className="w-full h-48 bg-slate-100 rounded-lg border border-slate-200 flex items-center justify-center">
                        <Package className="w-16 h-16 text-slate-300" />
                      </div>
                    )}
                </div>

                <div className="space-y-4">
                    <div>
                        <h3 className="font-semibold text-slate-900 text-xl">
                        {selectedMaterial.descricao_material}
                        </h3>
                        <p className="font-mono text-sm text-slate-500 mt-1">
                        {selectedMaterial.codigo_material}
                        </p>
                    </div>

                    <Badge className={getTipoColor(selectedMaterial.tipo_material)}>
                        {selectedMaterial.tipo_material}
                    </Badge>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Modal de Importação */}
        <ImportModal
          isOpen={isImportModalOpen}
          onOpenChange={setIsImportModalOpen}
          onSuccess={loadData}
          userRevendas={userRevendas}
          currentUser={currentUser}
        />
      </div>{/* end max-w-7xl */}
    </div>
  );
}