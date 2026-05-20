import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Save, X } from 'lucide-react';
import { useToast } from "@/components/ui/use-toast";

export default function MatrixFormModal({ isOpen, onClose, matrixItem, onSave }) {
  const [item, setItem] = useState({ name: '', description: '', status: 'ativo', order: 0 });
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      if (matrixItem) {
        setItem({ ...matrixItem });
      } else {
        setItem({ name: '', description: '', status: 'ativo', order: 0 });
      }
    }
  }, [isOpen, matrixItem]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setItem(prev => ({ ...prev, [name]: name === 'order' ? parseInt(value) || 0 : value }));
  };

  const handleStatusChange = (checked) => {
    setItem(prev => ({ ...prev, status: checked ? 'ativo' : 'inativo' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!item.name.trim()) {
      toast({
        title: "Campo Obrigatório",
        description: "O nome da prioridade é obrigatório.",
        variant: "warning",
      });
      return;
    }

    setIsSaving(true);
    try {
      await onSave(item);
      toast({
        title: "Sucesso!",
        description: `Prioridade "${item.name}" ${matrixItem ? 'atualizada' : 'criada'} com sucesso.`,
        variant: "success",
      });
      onClose(true); // Pass true to indicate refresh
    } catch (error) {
      console.error("Erro ao salvar prioridade:", error);
      toast({
        title: "Erro ao Salvar",
        description: error.message || "Não foi possível salvar a prioridade.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg bg-white rounded-xl shadow-2xl">
        <DialogHeader className="px-6 py-5 border-b border-slate-200">
          <DialogTitle className="text-xl font-semibold text-slate-800">
            {matrixItem ? 'Editar' : 'Nova'} Prioridade
          </DialogTitle>
          <DialogDescription className="text-slate-500">
            {matrixItem ? 'Altere os detalhes da' : 'Crie uma nova categoria para a'} Matriz de Priorização.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit}>
          <div className="px-6 py-6 space-y-5">
            <div>
              <Label htmlFor="name" className="text-sm font-medium text-slate-700">Nome da Prioridade <span className="text-red-500">*</span></Label>
              <Input
                id="name"
                name="name"
                value={item.name}
                onChange={handleChange}
                placeholder="Ex: Diamante, Ouro"
                className="mt-1 bg-slate-50 border-slate-300 focus:border-purple-500 focus:ring-purple-500"
                required
              />
            </div>
            <div>
              <Label htmlFor="description" className="text-sm font-medium text-slate-700">Descrição</Label>
              <Textarea
                id="description"
                name="description"
                value={item.description}
                onChange={handleChange}
                placeholder="Descreva o critério desta prioridade (opcional)"
                className="mt-1 bg-slate-50 border-slate-300 focus:border-purple-500 focus:ring-purple-500 h-24 resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="order" className="text-sm font-medium text-slate-700">Ordem de Exibição</Label>
                <Input
                  id="order"
                  name="order"
                  type="number"
                  value={item.order}
                  onChange={handleChange}
                  placeholder="0"
                  className="mt-1 bg-slate-50 border-slate-300 focus:border-purple-500 focus:ring-purple-500"
                />
              </div>
              <div className="flex flex-col items-start space-y-2 pt-1">
                <Label htmlFor="status" className="text-sm font-medium text-slate-700">Status</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <Switch
                    id="status"
                    checked={item.status === 'ativo'}
                    onCheckedChange={handleStatusChange}
                  />
                  <span className={`text-sm font-medium ${item.status === 'ativo' ? 'text-green-600' : 'text-red-600'}`}>
                    {item.status === 'ativo' ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
              </div>
            </div>
          </div>
          
          <DialogFooter className="px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-xl">
            <DialogClose asChild>
              <Button variant="ghost" className="text-slate-700 hover:bg-slate-200">Cancelar</Button>
            </DialogClose>
            <Button 
              type="submit" 
              className="bg-purple-600 hover:bg-purple-700 text-white"
              disabled={isSaving}
            >
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              {matrixItem ? 'Salvar Alterações' : 'Criar Prioridade'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}