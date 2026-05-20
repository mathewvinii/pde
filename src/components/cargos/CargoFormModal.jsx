import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Cargo } from '@/entities/Cargo';
import { User } from '@/entities/User';
import { Loader2, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const CargoFormModal = ({ isOpen, onClose, cargo }) => {
  const isEditing = !!cargo;
  const [formData, setFormData] = useState({
    nome: '',
    descricao: '',
    codigo: '',
    status: 'ativo',
    ordem: 0
  });
  const [usersWithCargo, setUsersWithCargo] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isEditing && cargo) {
      setFormData({
        nome: cargo.nome || '',
        descricao: cargo.descricao || '',
        codigo: cargo.codigo || '',
        status: cargo.status || 'ativo',
        ordem: cargo.ordem || 0
      });
      
      // Se estiver editando, buscar usuários vinculados ao cargo
      const fetchUsersWithCargo = async () => {
        try {
          const users = await User.list();
          const filtered = users.filter(user => user.cargo === cargo.id || user.cargo === cargo.nome);
          setUsersWithCargo(filtered);
        } catch (err) {
          console.error("Erro ao buscar usuários do cargo:", err);
        }
      };
      
      fetchUsersWithCargo();
    } else {
      setFormData({
        nome: '',
        descricao: '',
        codigo: '',
        status: 'ativo',
        ordem: 0
      });
      setUsersWithCargo([]);
    }
  }, [isEditing, cargo]);

  const handleInputChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    if (!formData.nome.trim()) {
      setError('O nome do cargo é obrigatório.');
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
        await Cargo.update(cargo.id, formData);
        
        // Se houver usuários vinculados, atualizar o nome do cargo neles
        if (usersWithCargo.length > 0 && formData.nome !== cargo.nome) {
          // Idealmente, isso seria feito em uma transação no backend
          // Como estamos trabalhando sem transações, fazemos sequencialmente
          for (const user of usersWithCargo) {
            await User.update(user.id, { cargo: formData.nome });
          }
        }
      } else {
        await Cargo.create(formData);
      }
      onClose(true); // Fechar com flag para atualizar a lista
    } catch (err) {
      console.error("Erro ao salvar cargo:", err);
      setError('Ocorreu um erro ao salvar. Por favor, tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => !submitting && onClose(false)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">{isEditing ? 'Editar Cargo' : 'Novo Cargo'}</DialogTitle>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-50 text-red-700 p-3 rounded-md text-sm flex items-start gap-2"
            >
              <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </motion.div>
          )}
          
          <div className="grid gap-2">
            <Label htmlFor="nome">Nome do Cargo *</Label>
            <Input
              id="nome"
              value={formData.nome}
              onChange={e => handleInputChange('nome', e.target.value)}
              placeholder="Ex: Promotor de Vendas, Supervisor Regional..."
              disabled={submitting}
              className="bg-white"
            />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="codigo">Código Interno</Label>
            <Input
              id="codigo"
              value={formData.codigo}
              onChange={e => handleInputChange('codigo', e.target.value)}
              placeholder="Ex: PROM-001, SUP-REG-001..."
              disabled={submitting}
              className="bg-white"
            />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="descricao">Descrição</Label>
            <Textarea
              id="descricao"
              value={formData.descricao}
              onChange={e => handleInputChange('descricao', e.target.value)}
              placeholder="Descreva as responsabilidades deste cargo..."
              rows={3}
              disabled={submitting}
              className="bg-white resize-y"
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
                className="bg-white"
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
          
          {isEditing && usersWithCargo.length > 0 && (
            <div className="mt-2 pt-2 border-t">
              <p className="text-sm text-amber-600 flex items-center gap-1.5">
                <AlertCircle size={16} />
                <span>
                  Este cargo possui {usersWithCargo.length} {usersWithCargo.length === 1 ? 'usuário vinculado' : 'usuários vinculados'}.
                  Alterações no nome serão refletidas para estes usuários.
                </span>
              </p>
            </div>
          )}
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
            {isEditing ? 'Salvar Alterações' : 'Criar Cargo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CargoFormModal;