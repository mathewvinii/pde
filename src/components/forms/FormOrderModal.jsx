import React, { useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { GripVertical, Save, Loader2 } from 'lucide-react';
import { CustomForm } from '@/entities/CustomForm';
import { useToast } from '@/components/ui/use-toast';

export default function FormOrderModal({ isOpen, onClose, forms, onSuccess }) {
  const [orderedForms, setOrderedForms] = useState(
    [...forms].sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999))
  );
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const items = Array.from(orderedForms);
    const [reordered] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reordered);
    setOrderedForms(items);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await Promise.all(
        orderedForms.map((form, index) =>
          CustomForm.update(form.id, { ordem: index + 1 })
        )
      );
      toast({ title: 'Sucesso', description: 'Ordem dos formulários atualizada!', variant: 'success' });
      onSuccess();
      onClose();
    } catch (err) {
      toast({ title: 'Erro', description: 'Não foi possível salvar a ordem.', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-purple-700">
            <GripVertical className="w-5 h-5" />
            Ordenar Formulários
          </DialogTitle>
          <p className="text-sm text-slate-500">Arraste os formulários para definir a ordem de exibição em Rotas Diversas.</p>
        </DialogHeader>

        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="forms-order">
            {(provided) => (
              <div
                {...provided.droppableProps}
                ref={provided.innerRef}
                className="space-y-2 max-h-[60vh] overflow-y-auto pr-1"
              >
                {orderedForms.map((form, index) => (
                  <Draggable key={form.id} draggableId={form.id} index={index}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        className={`flex items-center gap-3 p-3 rounded-xl border bg-white transition-shadow ${
                          snapshot.isDragging ? 'shadow-lg border-purple-300 bg-purple-50' : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div
                          {...provided.dragHandleProps}
                          className="text-slate-400 hover:text-purple-600 cursor-grab active:cursor-grabbing"
                        >
                          <GripVertical className="w-5 h-5" />
                        </div>
                        <div className="w-7 h-7 rounded-full bg-purple-100 text-purple-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                          {index + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-slate-800 truncate">{form.title}</p>
                          {form.state && (
                            <p className="text-xs text-slate-500">{form.state}</p>
                          )}
                        </div>
                        <Badge
                          variant="outline"
                          className={`text-xs flex-shrink-0 ${
                            form.status === 'ativo'
                              ? 'bg-green-50 text-green-700 border-green-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          {form.status === 'ativo' ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={isSaving}>Cancelar</Button>
          <Button onClick={handleSave} disabled={isSaving} className="bg-purple-600 hover:bg-purple-700">
            {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Salvar Ordem
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}