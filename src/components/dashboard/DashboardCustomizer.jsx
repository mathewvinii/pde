import React, { useState, useEffect } from 'react';
import { User } from '@/entities/User';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { 
  Settings2, 
  GripVertical, 
  Eye, 
  EyeOff, 
  RotateCcw,
  Save,
  Loader2
} from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useToast } from '@/components/ui/use-toast';

export default function DashboardCustomizer({ 
  isOpen, 
  onClose, 
  dashboardId,
  availableWidgets,
  currentConfig,
  onSave 
}) {
  const [widgets, setWidgets] = useState([]);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && availableWidgets) {
      // Merge available widgets com config atual
      const configuredWidgets = availableWidgets.map(widget => {
        const savedConfig = currentConfig?.widgets?.find(w => w.id === widget.id);
        return {
          ...widget,
          visible: savedConfig?.visible ?? widget.defaultVisible ?? true,
          order: savedConfig?.order ?? widget.defaultOrder ?? 999
        };
      });
      
      // Ordenar por ordem
      configuredWidgets.sort((a, b) => a.order - b.order);
      setWidgets(configuredWidgets);
    }
  }, [isOpen, availableWidgets, currentConfig]);

  const handleDragEnd = (result) => {
    if (!result.destination) return;

    const items = Array.from(widgets);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    // Atualizar ordem
    const updatedItems = items.map((item, index) => ({
      ...item,
      order: index
    }));

    setWidgets(updatedItems);
  };

  const toggleWidgetVisibility = (widgetId) => {
    setWidgets(prev => prev.map(w => 
      w.id === widgetId ? { ...w, visible: !w.visible } : w
    ));
  };

  const resetToDefault = () => {
    const defaultWidgets = availableWidgets.map(widget => ({
      ...widget,
      visible: widget.defaultVisible ?? true,
      order: widget.defaultOrder ?? 999
    }));
    defaultWidgets.sort((a, b) => a.order - b.order);
    setWidgets(defaultWidgets);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const config = {
        dashboardId,
        widgets: widgets.map(w => ({
          id: w.id,
          visible: w.visible,
          order: w.order
        })),
        updatedAt: new Date().toISOString()
      };

      // Salvar nas preferências do usuário
      const user = await User.me();
      const dashboardPreferences = user.dashboardPreferences || {};
      dashboardPreferences[dashboardId] = config;
      
      await User.updateMe({ dashboardPreferences });
      
      onSave?.(config);
      toast({ title: 'Configuração salva', description: 'Seu dashboard foi personalizado.' });
      onClose();
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast({ title: 'Erro', description: 'Erro ao salvar configuração.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const visibleCount = widgets.filter(w => w.visible).length;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-purple-600" />
            Personalizar Dashboard
          </DialogTitle>
        </DialogHeader>

        <div className="flex items-center justify-between py-2 px-1">
          <Badge variant="outline">
            {visibleCount} de {widgets.length} visíveis
          </Badge>
          <Button variant="ghost" size="sm" onClick={resetToDefault}>
            <RotateCcw className="w-4 h-4 mr-1" />
            Restaurar Padrão
          </Button>
        </div>

        <ScrollArea className="h-[400px] pr-4">
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="widgets">
              {(provided) => (
                <div
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                  className="space-y-2"
                >
                  {widgets.map((widget, index) => (
                    <Draggable key={widget.id} draggableId={widget.id} index={index}>
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          className={`flex items-center gap-3 p-3 rounded-lg border ${
                            snapshot.isDragging 
                              ? 'bg-purple-50 border-purple-300 shadow-lg' 
                              : 'bg-white border-slate-200'
                          } ${!widget.visible ? 'opacity-50' : ''}`}
                        >
                          <div
                            {...provided.dragHandleProps}
                            className="cursor-grab active:cursor-grabbing"
                          >
                            <GripVertical className="w-5 h-5 text-slate-400" />
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm text-slate-800 truncate">
                              {widget.label}
                            </p>
                            {widget.description && (
                              <p className="text-xs text-slate-500 truncate">
                                {widget.description}
                              </p>
                            )}
                          </div>

                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => toggleWidgetVisibility(widget.id)}
                          >
                            {widget.visible ? (
                              <Eye className="w-4 h-4 text-green-600" />
                            ) : (
                              <EyeOff className="w-4 h-4 text-slate-400" />
                            )}
                          </Button>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        </ScrollArea>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="bg-purple-600 hover:bg-purple-700">
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}