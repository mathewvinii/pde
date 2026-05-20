
import React, { useState, useEffect, useCallback } from 'react'; // Adicionado useCallback
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card"; // Removido CardHeader, CardTitle, CardFooter não usados
import { Loader2, PlusCircle, Trash2, GripVertical, AlertTriangle, Save, Pencil } from 'lucide-react'; // Adicionado AlertTriangle, Save, Pencil
import { motion, AnimatePresence } from 'framer-motion';
import { Criterio } from '@/entities/Criterio';
import { useToast } from "@/components/ui/use-toast"; // Importar useToast
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // Adicionado import do Alert

// Importação de arrasta e solta
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

const PILARES = ["PRESENÇA", "POSICIONAMENTO", "VISIBILIDADE", "PREÇO"];
const PILAR_COLORS = {
  "PRESENÇA": "border-blue-500",
  "POSICIONAMENTO": "border-purple-500",
  "VISIBILIDADE": "border-amber-500",
  "PREÇO": "border-green-500"
};
const PILAR_BG_COLORS = {
  "PRESENÇA": "bg-blue-50",
  "POSICIONAMENTO": "bg-purple-50",
  "VISIBILIDADE": "bg-amber-50",
  "PREÇO": "bg-green-50"
};


export default function FDSEditorModal({ isOpen, onClose, canal, criterios: initialCriterios = [] }) {
  const [currentTab, setCurrentTab] = useState(PILARES[0]);
  const [criteriosPorPilar, setCriteriosPorPilar] = useState({});
  const [novoCriterio, setNovoCriterio] = useState({
    nome: '',
    descricao: '',
    pontuacao: 1, // Default to 1 to avoid zero
    obrigatorio: false
  });
  const [pontosUsadosPorPilar, setPontosUsadosPorPilar] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [editingCriterioId, setEditingCriterioId] = useState(null);
  const { toast } = useToast(); // Hook para toasts

  const resetNovoCriterioForm = useCallback(() => {
    setNovoCriterio({
      nome: '',
      descricao: '',
      pontuacao: 1,
      obrigatorio: false
    });
    setEditingCriterioId(null);
    setError(null);
  }, []);

  // Configurar os critérios por pilar
  useEffect(() => {
    if (!canal) return;
    
    const grouped = PILARES.reduce((acc, pilar) => {
      acc[pilar] = initialCriterios
        .filter(c => c.pilar === pilar)
        .sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
      return acc;
    }, {});
    
    const pontosUsados = {};
    PILARES.forEach(pilar => {
      pontosUsados[pilar] = grouped[pilar]
        ? grouped[pilar].reduce((sum, c) => sum + (Number(c.pontuacao) || 0), 0)
        : 0;
    });
    
    setCriteriosPorPilar(grouped);
    setPontosUsadosPorPilar(pontosUsados);
    resetNovoCriterioForm();
  }, [canal, initialCriterios, resetNovoCriterioForm]);

  const handleInputChange = (name, value) => {
    if (name === 'pontuacao') {
      const numberValue = parseInt(value, 10);
      value = isNaN(numberValue) || numberValue < 0 ? 0 : numberValue;
    }
    
    setNovoCriterio(prev => ({ ...prev, [name]: value }));
  };

  const handleAddOrUpdateCriterio = async () => {
    if (!novoCriterio.nome.trim()) {
      setError('O nome do critério é obrigatório.');
      return;
    }
    
    if (novoCriterio.pontuacao <= 0) {
      setError('A pontuação deve ser maior que zero.');
      return;
    }
    
    setError(null);
    setSubmitting(true);
    
    try {
      const criterioData = {
        ...novoCriterio,
        pilar: currentTab,
        canalId: canal.id,
        ordem: editingCriterioId ? criteriosPorPilar[currentTab].find(c=>c.id === editingCriterioId).ordem : (criteriosPorPilar[currentTab]?.length || 0)
      };
      
      if (editingCriterioId) {
        await Criterio.update(editingCriterioId, criterioData);
        toast({ title: "Sucesso", description: "Critério atualizado com sucesso!", variant: "success" });
      } else {
        await Criterio.create(criterioData);
        toast({ title: "Sucesso", description: "Critério adicionado com sucesso!", variant: "success" });
      }
      
      onClose(true); // Fecha e pede para atualizar dados
    } catch (err) {
      console.error("Erro ao salvar critério:", err);
      setError('Ocorreu um erro ao salvar o critério.');
      toast({ title: "Erro", description: "Falha ao salvar critério.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditCriterio = (criterio) => {
    setNovoCriterio({
      nome: criterio.nome,
      descricao: criterio.descricao || '',
      pontuacao: criterio.pontuacao,
      obrigatorio: criterio.obrigatorio || false
    });
    setEditingCriterioId(criterio.id);
    setError(null);
  };

  const handleDeleteCriterio = async (id) => {
    if (!confirm('Tem certeza que deseja excluir este critério?')) {
      return;
    }
    
    setSubmitting(true);
    try {
      await Criterio.delete(id);
      toast({ title: "Sucesso", description: "Critério excluído com sucesso!", variant: "success" });
      onClose(true); // Fecha e pede para atualizar dados
    } catch (err) {
      console.error("Erro ao excluir critério:", err);
      setError('Ocorreu um erro ao excluir o critério.');
      toast({ title: "Erro", description: "Falha ao excluir critério.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const onDragEnd = async (result) => {
    const { source, destination, draggableId } = result;

    if (!destination || source.droppableId !== destination.droppableId) {
      return;
    }

    const pilar = source.droppableId;
    const items = Array.from(criteriosPorPilar[pilar]);
    const [reorderedItem] = items.splice(source.index, 1);
    items.splice(destination.index, 0, reorderedItem);

    setCriteriosPorPilar(prev => ({ ...prev, [pilar]: items }));

    // Atualizar ordem no backend
    setSubmitting(true);
    try {
      const updates = items.map((item, index) => 
        Criterio.update(item.id, { ...item, ordem: index })
      );
      await Promise.all(updates);
      toast({ title: "Sucesso", description: "Ordem dos critérios atualizada.", variant: "success" });
    } catch (err) {
      console.error("Erro ao reordenar critérios:", err);
      setError('Falha ao reordenar critérios.');
      toast({ title: "Erro", description: "Falha ao reordenar critérios.", variant: "destructive" });
      // Reverter a mudança visual em caso de erro pode ser complexo, idealmente recarregar.
      onClose(true); 
    } finally {
      setSubmitting(false);
    }
  };

  const cardAnimation = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 }
  };

  if (!canal) return null;

  return (
    <Dialog open={isOpen} onOpenChange={() => !submitting && onClose(false)} modal>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-6 border-b">
          <DialogTitle className="text-xl">Editar FDS para: <span className="font-bold text-purple-700">{canal.nome} ({canal.estado})</span></DialogTitle>
        </DialogHeader>
        
        <Tabs value={currentTab} onValueChange={setCurrentTab} className="flex-grow flex flex-col overflow-hidden">
          <TabsList className="mx-6 mt-4 grid w-auto grid-cols-2 md:grid-cols-4 gap-2">
            {PILARES.map(pilar => (
              <TabsTrigger key={pilar} value={pilar} className="data-[state=active]:bg-purple-600 data-[state=active]:text-white">
                {pilar} 
                <Badge variant="secondary" className="ml-2">
                  {pontosUsadosPorPilar[pilar] || 0} pts
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>

          <ScrollArea className="flex-grow px-6 pb-6">
            {PILARES.map(pilar => (
              <TabsContent key={pilar} value={pilar} className="mt-0">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
                  
                  {/* Formulário de Novo/Editar Critério */}
                  <Card className={`my-4 shadow-md border-l-4 ${PILAR_COLORS[pilar]}`}>
                    <CardContent className="p-4 space-y-3">
                      <h3 className="text-md font-semibold text-gray-700 mb-2">
                        {editingCriterioId ? 'Editar Critério' : `Adicionar Critério em ${pilar}`}
                      </h3>
                      {error && (
                        <Alert variant="destructive" className="mb-3">
                          <AlertTriangle className="h-4 w-4" />
                          <AlertTitle>Erro</AlertTitle>
                          <AlertDescription>{error}</AlertDescription>
                        </Alert>
                      )}
                      <Input
                        placeholder="Nome do Critério"
                        value={novoCriterio.nome}
                        onChange={e => handleInputChange('nome', e.target.value)}
                        className="text-sm"
                      />
                      <Textarea
                        placeholder="Descrição (opcional)"
                        value={novoCriterio.descricao}
                        onChange={e => handleInputChange('descricao', e.target.value)}
                        className="text-sm h-20"
                      />
                      <div className="grid grid-cols-2 gap-4 items-center">
                        <div>
                          <Label htmlFor={`pontuacao-${pilar}`} className="text-xs">Pontuação</Label>
                          <Input
                            id={`pontuacao-${pilar}`}
                            type="number"
                            min="1"
                            value={novoCriterio.pontuacao}
                            onChange={e => handleInputChange('pontuacao', e.target.value)}
                            className="text-sm"
                          />
                        </div>
                        <div className="flex items-center space-x-2 pt-5">
                          <Switch
                            id={`obrigatorio-${pilar}`}
                            checked={novoCriterio.obrigatorio}
                            onCheckedChange={checked => handleInputChange('obrigatorio', checked)}
                          />
                          <Label htmlFor={`obrigatorio-${pilar}`} className="text-xs">Obrigatório</Label>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 mt-2">
                        {editingCriterioId && (
                           <Button variant="ghost" size="sm" onClick={resetNovoCriterioForm} disabled={submitting}>
                             Cancelar Edição
                           </Button>
                        )}
                        <Button 
                          size="sm" 
                          onClick={handleAddOrUpdateCriterio} 
                          disabled={submitting}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : (editingCriterioId ? <Save className="h-4 w-4 mr-1"/> : <PlusCircle className="h-4 w-4 mr-1"/>) }
                          {editingCriterioId ? 'Salvar Edição' : 'Adicionar Critério'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Lista de Critérios */}
                  <DragDropContext onDragEnd={onDragEnd}>
                    <Droppable droppableId={pilar}>
                      {(provided) => (
                        <div
                          {...provided.droppableProps}
                          ref={provided.innerRef}
                          className="space-y-2"
                        >
                          {criteriosPorPilar[pilar] && criteriosPorPilar[pilar].length > 0 ? (
                            criteriosPorPilar[pilar].map((criterio, index) => (
                              <Draggable key={criterio.id} draggableId={criterio.id} index={index}>
                                {(providedDraggable, snapshot) => (
                                  <motion.div
                                    ref={providedDraggable.innerRef}
                                    {...providedDraggable.draggableProps}
                                    
                                    className={`p-3 rounded-md shadow-sm border ${snapshot.isDragging ? 'bg-slate-100 shadow-lg' : 'bg-white' } ${PILAR_BG_COLORS[pilar]}`}
                                    variants={cardAnimation}
                                    initial="initial"
                                    animate="animate"
                                    exit="exit"
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center">
                                        <button {...providedDraggable.dragHandleProps} className="p-1 mr-2 text-gray-400 hover:text-gray-600 cursor-grab">
                                           <GripVertical size={16} />
                                        </button>
                                        <div>
                                          <p className="font-medium text-sm text-gray-800">{criterio.nome}</p>
                                          {criterio.descricao && <p className="text-xs text-gray-500">{criterio.descricao}</p>}
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <Badge variant="secondary" className="text-xs">{criterio.pontuacao} pts</Badge>
                                        {criterio.obrigatorio && <Badge className="bg-orange-100 text-orange-700 text-xs">Obrigatório</Badge>}
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-blue-600 hover:bg-blue-50" onClick={() => handleEditCriterio(criterio)}>
                                          <Pencil size={14} />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-600 hover:bg-red-50" onClick={() => handleDeleteCriterio(criterio.id)}>
                                          <Trash2 size={14} />
                                        </Button>
                                      </div>
                                    </div>
                                  </motion.div>
                                )}
                              </Draggable>
                            ))
                          ) : (
                            <div className="text-center py-6 text-gray-500 text-sm">
                              Nenhum critério cadastrado para este pilar.
                            </div>
                          )}
                          {provided.placeholder}
                        </div>
                      )}
                    </Droppable>
                  </DragDropContext>
                </motion.div>
              </TabsContent>
            ))}
          </ScrollArea>
        </Tabs>
        
        <DialogFooter className="p-6 border-t">
          <Button
            variant="outline"
            onClick={() => onClose(false)} // Só fecha, não força refresh a menos que uma ação tenha ocorrido
            disabled={submitting}
            className="border-gray-300 text-gray-700"
          >
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
