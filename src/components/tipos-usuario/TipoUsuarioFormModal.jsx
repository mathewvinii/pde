import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { TipoUsuario } from '@/entities/TipoUsuario';
import { Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

const TipoUsuarioFormModal = ({ isOpen, onClose, tipoUsuario }) => {
  const isEditing = !!tipoUsuario;
  const [formData, setFormData] = useState({
    nome: '',
    descricao: '',
    status: 'ativo',
    ordem: 0
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isEditing && tipoUsuario) {
      setFormData({
        nome: tipoUsuario.nome || '',
        descricao: tipoUsuario.descricao || '',
        status: tipoUsuario.status || 'ativo',
        ordem: tipoUsuario.ordem || 0
      });
    } else {
      setFormData({
        nome: '',
        descricao: '',
        status: 'ativo',
        ordem: 0
      });
    }
  }, [isEditing, tipoUsuario]);

  const handleInputChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    if (!formData.nome.trim()) {
      setError('O nome do tipo de usuário é obrigatório.');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    
    setError(null);
    setSubmitting(true);
    
    try {
      if (isEditing) {
        await TipoUsuario.update(tipoUsuario.id, formData);
      } else {
        await TipoUsuario.create(formData);
      }
      onClose(true); // Fechar com flag para atualizar a lista
    } catch (err) {
      console.error("Erro ao salvar tipo de usuário:", err);
      setError('Ocorreu um erro ao salvar. Por favor, tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => !submitting && onClose(false)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar Tipo de Usuário' : 'Novo Tipo de Usuário'}</DialogTitle>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-50 text-red-700 p-3 rounded-md text-sm"
            >
              {error}
            </motion.div>
          )}
          
          <div className="grid gap-2">
            <Label htmlFor="nome">Nome do Tipo de Usuário *</Label>
            <Input
              id="nome"
              value={formData.nome}
              onChange={e => handleInputChange('nome', e.target.value)}
              placeholder="Ex: Promotor, Supervisor, Gerente..."
              disabled={submitting}
            />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="descricao">Descrição</Label>
            <Textarea
              id="descricao"
              value={formData.descricao}
              onChange={e => handleInputChange('descricao', e.target.value)}
              placeholder="Descreva as responsabilidades deste tipo de usuário..."
              rows={3}
              disabled={submitting}
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="ordem">Ordem de Exibição</Label>
              <Input
                id="ordem"
                type="number"
                min="0"
                value={formData.ordem}
                onChange={e => handleInputChange('ordem', parseInt(e.target.value) || 0)}
                disabled={submitting}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <div className="flex items-center space-x-2 pt-2">
                <Switch
                  id="status"
                  checked={formData.status === 'ativo'}
                  onCheckedChange={checked => handleInputChange('status', checked ? 'ativo' : 'inativo')}
                  disabled={submitting}
                />
                <Label htmlFor="status" className="cursor-pointer">
                  {formData.status === 'ativo' ? 'Ativo' : 'Inativo'}
                </Label>
              </div>
            </div>
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onClose(false)} disabled={submitting}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit} 
            className="bg-purple-600 hover:bg-purple-700 text-white"
            disabled={submitting}
          >
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditing ? 'Salvar Alterações' : 'Criar Tipo de Usuário'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TipoUsuarioFormModal;