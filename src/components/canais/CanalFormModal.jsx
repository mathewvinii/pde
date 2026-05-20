import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea"; // Adicionado Textarea
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Loader2, Save, AlertTriangle } from 'lucide-react';
import { Canal } from '@/entities/Canal';
import { useToast } from "@/components/ui/use-toast";
import { motion } from 'framer-motion';

export default function CanalFormModal({ isOpen, onClose, canal: initialCanal, onSaveSuccess }) {
  const [canal, setCanal] = useState({ nome: '', description: '', status: 'ativo' }); // Adicionado description
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const { toast } = useToast();
  const isEditing = !!initialCanal;

  useEffect(() => {
    if (isOpen) {
      if (initialCanal) {
        setCanal({ 
            nome: initialCanal.nome || '', 
            description: initialCanal.description || '', // Adicionado description
            status: initialCanal.status || 'ativo' 
        });
      } else {
        setCanal({ nome: '', description: '', status: 'ativo' }); // Adicionado description
      }
      setError(null); // Limpa erros ao abrir
    }
  }, [isOpen, initialCanal]);

  const handleChange = (field, value) => {
    setCanal(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canal.nome.trim()) {
      setError("O nome do canal é obrigatório.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (isEditing) {
        await Canal.update(initialCanal.id, canal);
      } else {
        await Canal.create(canal);
      }
      toast({
        title: "Sucesso!",
        description: `Canal ${isEditing ? 'atualizado' : 'criado'} com sucesso.`,
        variant: "success",
      });
      onSaveSuccess(); // Chama a função de callback para recarregar os dados
      onClose(); // Fecha o modal
    } catch (err) {
      console.error("Erro ao salvar canal:", err);
      const errorMessage = err.message || "Ocorreu um erro desconhecido.";
      setError(`Erro ao salvar: ${errorMessage}`);
      toast({
        title: "Erro ao Salvar",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => !submitting && onClose()}>
      <DialogContent className="sm:max-w-md bg-white rounded-xl shadow-2xl p-0">
        <DialogHeader className="p-6 border-b border-slate-200">
          <DialogTitle className="text-2xl font-bold text-slate-800">
            {isEditing ? 'Editar Canal' : 'Novo Canal Padrão'}
          </DialogTitle>
          <DialogDescription className="text-slate-500">
            {isEditing ? 'Atualize os detalhes do canal.' : 'Crie um novo canal para agrupar Programas FDS.'}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-5">
            {error && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-red-100 border-l-4 border-red-500 text-red-700 p-3 rounded-md shadow-sm" role="alert">
                <div className="flex items-center">
                  <AlertTriangle className="h-5 w-5 mr-2 flex-shrink-0" />
                  <span className="text-sm">{error}</span>
                </div>
              </motion.div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="nomeCanal" className="text-sm font-medium text-slate-700">Nome do Canal <span className="text-red-500">*</span></Label>
              <Input
                id="nomeCanal"
                value={canal.nome}
                onChange={(e) => handleChange('nome', e.target.value)}
                placeholder="Ex: Bar A/B"
                className="bg-slate-50 border-slate-300 focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="descricaoCanal" className="text-sm font-medium text-slate-700">Descrição do Canal (Opcional)</Label>
              <Textarea
                id="descricaoCanal"
                value={canal.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Descreva brevemente o canal..."
                className="bg-slate-50 border-slate-300 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 resize-none h-20"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <Label htmlFor="statusCanal" className="text-sm font-medium text-slate-700">Status</Label>
              <div className="flex items-center space-x-2">
                <Switch
                  id="statusCanal"
                  checked={canal.status === 'ativo'}
                  onCheckedChange={(checked) => handleChange('status', checked ? 'ativo' : 'inativo')}
                />
                <Label htmlFor="statusCanal" className={`text-sm font-medium ${canal.status === 'ativo' ? 'text-green-600' : 'text-slate-500'}`}>
                  {canal.status === 'ativo' ? 'Ativo' : 'Inativo'}
                </Label>
              </div>
            </div>
          </div>
          
          <DialogFooter className="p-6 border-t border-slate-200 bg-slate-50/70 flex justify-end space-x-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onClose()}
              disabled={submitting}
              className="text-slate-700 hover:bg-slate-200 px-4 py-2 rounded-lg"
            >
              Cancelar
            </Button>
            <Button 
              type="submit"
              disabled={submitting}
              className="bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-2 px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 ease-in-out"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {isEditing ? 'Salvar Alterações' : 'Criar Canal'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}