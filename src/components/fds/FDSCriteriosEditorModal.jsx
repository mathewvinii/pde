import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Loader2, PlusCircle, Trash2, GripVertical, Save, X, Check, Camera, Link2, RefreshCw, DollarSign } from 'lucide-react';
import { Criteria } from '@/entities/Criteria';
import { useToast } from "@/components/ui/use-toast";
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

const PILARES = ["PRESENÇA", "POSICIONAMENTO", "VISIBILIDADE", "PREÇO"];

const PILAR_BG_COLORS = {
  "PRESENÇA": "bg-blue-100 text-blue-800",
  "POSICIONAMENTO": "bg-green-100 text-green-800",
  "VISIBILIDADE": "bg-amber-100 text-amber-800",
  "PREÇO": "bg-red-100 text-red-800"
};

const PILAR_ACCENT = {
  "PRESENÇA": "border-blue-400",
  "POSICIONAMENTO": "border-green-400",
  "VISIBILIDADE": "border-amber-400",
  "PREÇO": "border-red-400"
};

const retryOperation = async (operation, maxAttempts = 2, delay = 300) => {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (err) {
      if (attempt === maxAttempts) throw err;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
};

const EMPTY_FORM = { title: '', description: '', weight: 5, imageRequired: true };

export default function FDSCriteriosEditorModal({ isOpen, onClose, programa }) {
  const [currentTab, setCurrentTab] = useState(PILARES[0]);
  const [criteriosPorPilar, setCriteriosPorPilar] = useState({});
  const [criteriosLocais, setCriteriosLocais] = useState([]);
  const [isLoadingCriterios, setIsLoadingCriterios] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [novoForm, setNovoForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [editingForm, setEditingForm] = useState(EMPTY_FORM);
  const [precoInputs, setPrecoInputs] = useState({});
  const [showPrecoInputs, setShowPrecoInputs] = useState(false);

  const { toast } = useToast();

  const loadCriterios = useCallback(async () => {
    if (!programa?.id) { setCriteriosLocais([]); return; }
    setIsLoadingCriterios(true);
    try {
      const data = await Criteria.filter({ fotografiaSucessoId: programa.id });
      setCriteriosLocais(data || []);
    } catch (err) {
      toast({ title: "Erro ao carregar critérios", description: err.message, variant: "destructive" });
      setCriteriosLocais([]);
    } finally {
      setIsLoadingCriterios(false);
    }
  }, [programa, toast]);

  useEffect(() => {
    if (isOpen) {
      loadCriterios();
      setNovoForm(EMPTY_FORM);
      setEditingId(null);
      setCurrentTab(PILARES[0]);
    }
  }, [isOpen, loadCriterios]);

  useEffect(() => {
    const pilares = {};
    PILARES.forEach(pilar => {
      pilares[pilar] = (criteriosLocais || [])
        .filter(c => c.pillar === pilar)
        .sort((a, b) => (a.order || 0) - (b.order || 0));
    });
    setCriteriosPorPilar(pilares);
  }, [criteriosLocais]);

  const handleAddCriterio = async () => {
    if (!novoForm.title.trim()) { toast({ title: "Título obrigatório", variant: "destructive" }); return; }
    if (!novoForm.weight || novoForm.weight <= 0) { toast({ title: "Pontuação deve ser maior que zero", variant: "destructive" }); return; }
    setSubmitting(true);
    try {
      const created = await retryOperation(() => Criteria.create({
        ...novoForm,
        fotografiaSucessoId: programa.id,
        pillar: currentTab,
        order: (criteriosPorPilar[currentTab]?.length || 0),
      }));

      if (currentTab === 'PRESENÇA' && created?.id) {
        const precoCriterios = criteriosPorPilar['PREÇO'] || [];
        await retryOperation(() => Criteria.create({
          title: novoForm.title,
          description: novoForm.description,
          fotografiaSucessoId: programa.id,
          pillar: 'PREÇO',
          weight: 0,
          imageRequired: false,
          order: precoCriterios.length,
          linkedPresencaCriteriaId: created.id,
        }));
      }

      toast({ title: "Critério adicionado", variant: "success" });
      setNovoForm(EMPTY_FORM);
      await loadCriterios();
    } catch (err) {
      toast({ title: "Erro ao adicionar", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (criterio) => {
    setEditingId(criterio.id);
    setEditingForm({ title: criterio.title, description: criterio.description || '', weight: criterio.weight || 5, imageRequired: criterio.imageRequired !== false });
  };

  const handleSaveEdit = async (criterio) => {
    if (!editingForm.title.trim()) { toast({ title: "Título obrigatório", variant: "destructive" }); return; }
    setSubmitting(true);
    try {
      await retryOperation(() => Criteria.update(criterio.id, { ...criterio, ...editingForm }));
      toast({ title: "Critério atualizado", variant: "success" });
      setEditingId(null);
      await loadCriterios();
    } catch (err) {
      toast({ title: "Erro ao salvar", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (criterioId) => {
    if (!window.confirm("Excluir este critério?")) return;
    setSubmitting(true);
    try {
      await retryOperation(() => Criteria.delete(criterioId));
      const linkedPreco = criteriosLocais.find(c => c.pillar === 'PREÇO' && c.linkedPresencaCriteriaId === criterioId);
      if (linkedPreco) {
        await retryOperation(() => Criteria.delete(linkedPreco.id));
      }
      toast({ title: "Critério excluído", variant: "success" });
      await loadCriterios();
    } catch (err) {
      toast({ title: "Erro ao excluir", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSyncPresenca = async () => {
    const presencaList = criteriosPorPilar['PRESENÇA'] || [];
    const precoList = criteriosPorPilar['PREÇO'] || [];
    const alreadyLinkedIds = new Set(precoList.map(c => c.linkedPresencaCriteriaId).filter(Boolean));
    const toSync = presencaList.filter(c => !alreadyLinkedIds.has(c.id));
    if (toSync.length === 0) {
      toast({ title: 'Nada para sincronizar', description: 'Todos os critérios de PRESENÇA já estão no PREÇO.' });
      return;
    }
    
    // Mostrar modal para preencher preços
    const precoMap = {};
    toSync.forEach(c => { precoMap[c.id] = ''; });
    setPrecoInputs(precoMap);
    setShowPrecoInputs(true);
  };

  const handleConfirmSyncWithPrecos = async () => {
    const presencaList = criteriosPorPilar['PRESENÇA'] || [];
    const precoList = criteriosPorPilar['PREÇO'] || [];
    const alreadyLinkedIds = new Set(precoList.map(c => c.linkedPresencaCriteriaId).filter(Boolean));
    const toSync = presencaList.filter(c => !alreadyLinkedIds.has(c.id));
    
    setSubmitting(true);
    try {
      await Promise.all(toSync.map((c, i) => Criteria.create({
        title: c.title,
        description: c.description,
        fotografiaSucessoId: programa.id,
        pillar: 'PREÇO',
        weight: 0,
        imageRequired: false,
        order: precoList.length + i,
        linkedPresencaCriteriaId: c.id,
        price: precoInputs[c.id] ? parseFloat(precoInputs[c.id]) : null,
      })));
      toast({ title: `${toSync.length} critério(s) replicados para PREÇO`, variant: 'success' });
      setShowPrecoInputs(false);
      setPrecoInputs({});
      await loadCriterios();
    } catch (err) {
      toast({ title: 'Erro ao sincronizar', description: err.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const onDragEnd = async (result) => {
    const { destination, source } = result;
    if (!destination || destination.index === source.index) return;
    const pilar = source.droppableId;
    const reordered = Array.from(criteriosPorPilar[pilar] || []);
    const [moved] = reordered.splice(source.index, 1);
    reordered.splice(destination.index, 0, moved);
    setCriteriosPorPilar(prev => ({ ...prev, [pilar]: reordered.map((c, i) => ({ ...c, order: i })) }));
    setSubmitting(true);
    try {
      await Promise.all(reordered.map((c, i) => Criteria.update(c.id, { ...c, order: i })));
      await loadCriterios();
    } catch {
      toast({ title: "Erro ao reordenar", variant: "destructive" });
      await loadCriterios();
    } finally {
      setSubmitting(false);
    }
  };

  const totalCriterios = Object.values(criteriosPorPilar).reduce((s, a) => s + (a?.length || 0), 0);
  const totalPontos = Object.values(criteriosPorPilar).reduce((s, a) => s + (a || []).reduce((ss, c) => ss + (c.weight || 0), 0), 0);
  const maxPorPilar = programa?.maxPontosPorPilar || {};
  const getPilarPts = (pilar) => (criteriosPorPilar[pilar] || []).reduce((s, c) => s + (c.weight || 0), 0);
  const getPilarMax = (pilar) => maxPorPilar[pilar] || 0;

  if (!programa) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !submitting && !open && onClose(true)} modal>
      <DialogContent className="sm:max-w-5xl h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b flex-shrink-0">
          <DialogTitle className="text-lg">
            Critérios FDS: <span className="font-bold text-purple-700">{programa.canalNome} — {programa.estado}</span>
          </DialogTitle>
        </DialogHeader>

        <DragDropContext onDragEnd={onDragEnd}>
          <Tabs value={currentTab} onValueChange={(v) => { setCurrentTab(v); setEditingId(null); }} className="flex-1 flex flex-col min-h-0">
            <TabsList className="w-full justify-start bg-white border-b rounded-none px-4 h-auto py-0 flex-shrink-0 gap-1">
              {PILARES.map(pilar => {
                const arr = criteriosPorPilar[pilar] || [];
                const pts = arr.reduce((s, c) => s + (c.weight || 0), 0);
                const max = getPilarMax(pilar);
                const excede = max > 0 && pts > max;
                return (
                  <TabsTrigger
                    key={pilar}
                    value={pilar}
                    className="px-3 py-2.5 text-sm data-[state=active]:bg-slate-100 data-[state=active]:shadow-inner rounded-none border-b-2 border-transparent data-[state=active]:border-purple-600"
                  >
                    {pilar}
                    <Badge className={`ml-2 text-[10px] px-1.5 py-0 ${excede ? 'bg-red-100 text-red-700' : PILAR_BG_COLORS[pilar]}`}>
                      {arr.length} · {pts}{max > 0 ? `/${max}` : ''}pt
                      {excede && ' ⚠'}
                    </Badge>
                  </TabsTrigger>
                );
              })}
            </TabsList>

            <div className="flex-1 min-h-0 overflow-y-auto">
              {isLoadingCriterios ? (
                <div className="flex justify-center items-center h-40">
                  <Loader2 className="h-7 w-7 animate-spin text-purple-600" />
                  <span className="ml-2 text-slate-500">Carregando...</span>
                </div>
              ) : PILARES.map(pilar => (
                <TabsContent key={pilar} value={pilar} className="mt-0 p-4">
                  {pilar === 'PREÇO' && (
                    <div className="mb-3 flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
                      <Link2 className="w-4 h-4 shrink-0" />
                      <span className="flex-1">Os critérios marcados com <strong>PRESENÇA</strong> são replicados automaticamente.</span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-blue-400 text-blue-700 hover:bg-blue-100 h-7 px-2 text-xs shrink-0"
                        onClick={handleSyncPresenca}
                        disabled={submitting}
                      >
                        <RefreshCw className="w-3 h-3 mr-1" />
                        Sincronizar agora
                      </Button>
                    </div>
                  )}

                  <div className={`rounded-lg border-2 ${PILAR_ACCENT[pilar]} overflow-hidden bg-white shadow-sm`}>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b text-slate-600 text-xs uppercase tracking-wide">
                          <th className="w-8 px-2 py-2"></th>
                          <th className="text-left px-3 py-2">Título</th>
                          <th className="text-left px-3 py-2 w-48">Descrição</th>
                          <th className="text-center px-3 py-2 w-24">Pontos</th>
                          <th className="text-center px-3 py-2 w-24">
                            <Camera className="w-3.5 h-3.5 inline mr-1" />Foto
                          </th>
                          <th className="w-20 px-2 py-2"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {/* Linha de adição */}
                        <tr className="border-b bg-purple-50/60">
                          <td className="px-2 py-2 text-center">
                            <PlusCircle className="w-4 h-4 mx-auto text-purple-400" />
                          </td>
                          <td className="px-3 py-2">
                            <Input
                              placeholder="Título do critério *"
                              value={novoForm.title}
                              onChange={e => setNovoForm(p => ({ ...p, title: e.target.value }))}
                              className="h-8 text-sm"
                              onKeyDown={e => e.key === 'Enter' && handleAddCriterio()}
                            />
                          </td>
                          <td className="px-3 py-2">
                            <Input
                              placeholder="Descrição (opcional)"
                              value={novoForm.description}
                              onChange={e => setNovoForm(p => ({ ...p, description: e.target.value }))}
                              className="h-8 text-sm"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <Input
                              type="number" min="1" max="100"
                              value={novoForm.weight}
                              onChange={e => setNovoForm(p => ({ ...p, weight: parseInt(e.target.value) || 0 }))}
                              className="h-8 text-sm text-center w-20 mx-auto"
                            />
                          </td>
                          <td className="px-3 py-2 text-center">
                            <Switch
                              checked={novoForm.imageRequired}
                              onCheckedChange={v => setNovoForm(p => ({ ...p, imageRequired: v }))}
                              className="scale-90"
                            />
                          </td>
                          <td className="px-2 py-2 text-center">
                            <Button
                              size="sm"
                              className="bg-purple-600 hover:bg-purple-700 text-white h-8 px-3"
                              onClick={handleAddCriterio}
                              disabled={submitting || !novoForm.title.trim()}
                            >
                              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlusCircle className="w-3.5 h-3.5" />}
                              <span className="ml-1">Add</span>
                            </Button>
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    {/* Lista drag-and-drop separada da tabela de cabeçalho */}
                    <Droppable droppableId={pilar}>
                      {(provided) => (
                        <div ref={provided.innerRef} {...provided.droppableProps}>
                          {(criteriosPorPilar[pilar] || []).length === 0 ? (
                            <div className="text-center text-slate-400 py-8 text-sm border-t border-dashed">
                              Nenhum critério cadastrado para {pilar}. Use a linha acima para adicionar.
                            </div>
                          ) : (
                            <table className="w-full text-sm">
                              <tbody>
                                {(criteriosPorPilar[pilar] || []).map((criterio, index) => {
                                  const isEditing = editingId === criterio.id;
                                  return (
                                    <Draggable key={criterio.id} draggableId={criterio.id} index={index}>
                                      {(prov, snap) => (
                                        <tr
                                          ref={prov.innerRef}
                                          {...prov.draggableProps}
                                          className={`border-b last:border-0 transition-colors ${snap.isDragging ? 'bg-purple-50 shadow-lg' : isEditing ? 'bg-amber-50' : 'hover:bg-slate-50'}`}
                                        >
                                          <td className="w-8 px-2 py-2 text-center" {...prov.dragHandleProps}>
                                            <GripVertical className="w-4 h-4 text-slate-300 hover:text-slate-500 cursor-grab mx-auto" />
                                          </td>
                                          <td className="px-3 py-2">
                                            {isEditing ? (
                                              <Input
                                                value={editingForm.title}
                                                onChange={e => setEditingForm(p => ({ ...p, title: e.target.value }))}
                                                className="h-8 text-sm"
                                                autoFocus
                                              />
                                            ) : (
                                              <div className="flex items-center gap-1.5">
                                                <span className="font-medium text-slate-800">{criterio.title}</span>
                                                {criterio.linkedPresencaCriteriaId && (
                                                  <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-full font-medium">
                                                    <Link2 className="w-2.5 h-2.5" /> PRESENÇA
                                                  </span>
                                                )}
                                              </div>
                                            )}
                                          </td>
                                          <td className="px-3 py-2 w-48">
                                            {isEditing ? (
                                              <Input
                                                value={editingForm.description}
                                                onChange={e => setEditingForm(p => ({ ...p, description: e.target.value }))}
                                                className="h-8 text-sm"
                                                placeholder="Descrição"
                                              />
                                            ) : (
                                              <span className="text-slate-500 text-xs line-clamp-1">{criterio.description || '—'}</span>
                                            )}
                                          </td>
                                          <td className="px-3 py-2 text-center w-24">
                                            {isEditing ? (
                                              <Input
                                                type="number" min="1" max="100"
                                                value={editingForm.weight}
                                                onChange={e => setEditingForm(p => ({ ...p, weight: parseInt(e.target.value) || 0 }))}
                                                className="h-8 text-sm text-center w-20 mx-auto"
                                              />
                                            ) : (
                                              <Badge className="bg-purple-100 text-purple-800 font-mono">{criterio.weight}pt</Badge>
                                            )}
                                          </td>
                                          <td className="px-3 py-2 text-center w-24">
                                            {isEditing ? (
                                              <Switch
                                                checked={editingForm.imageRequired}
                                                onCheckedChange={v => setEditingForm(p => ({ ...p, imageRequired: v }))}
                                                className="scale-90"
                                              />
                                            ) : (
                                              criterio.imageRequired
                                                ? <Camera className="w-4 h-4 text-blue-500 mx-auto" />
                                                : <span className="text-slate-300 text-xs">—</span>
                                            )}
                                          </td>
                                          <td className="px-2 py-2 w-20">
                                            <div className="flex items-center gap-1 justify-center">
                                              {isEditing ? (
                                                <>
                                                  <button
                                                    className="p-1.5 rounded hover:bg-green-100 text-green-600 disabled:opacity-50"
                                                    onClick={() => handleSaveEdit(criterio)}
                                                    disabled={submitting}
                                                    title="Salvar"
                                                  >
                                                    {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                                  </button>
                                                  <button
                                                    className="p-1.5 rounded hover:bg-slate-100 text-slate-500"
                                                    onClick={() => setEditingId(null)}
                                                    title="Cancelar"
                                                  >
                                                    <X className="w-3.5 h-3.5" />
                                                  </button>
                                                </>
                                              ) : (
                                                <>
                                                  <button
                                                    className="p-1.5 rounded hover:bg-purple-100 text-slate-400 hover:text-purple-600 disabled:opacity-30"
                                                    onClick={() => handleStartEdit(criterio)}
                                                    disabled={submitting || isLoadingCriterios}
                                                    title="Editar"
                                                  >
                                                    <Save className="w-3.5 h-3.5" />
                                                  </button>
                                                  <button
                                                    className="p-1.5 rounded hover:bg-red-100 text-slate-400 hover:text-red-600 disabled:opacity-30"
                                                    onClick={() => handleDelete(criterio.id)}
                                                    disabled={submitting || isLoadingCriterios}
                                                    title="Excluir"
                                                  >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                  </button>
                                                </>
                                              )}
                                            </div>
                                          </td>
                                        </tr>
                                      )}
                                    </Draggable>
                                  );
                                })}
                                {provided.placeholder}
                              </tbody>
                            </table>
                          )}
                          {provided.placeholder}
                        </div>
                      )}
                    </Droppable>
                  </div>
                </TabsContent>
              ))}
            </div>
          </Tabs>
        </DragDropContext>

        <DialogFooter className="px-6 py-3 border-t bg-slate-50 flex-shrink-0">
           <div className="w-full flex justify-between items-center">
             <div className="text-sm text-slate-600 flex gap-4 flex-wrap">
               <span>Critérios: <strong className="text-slate-800">{totalCriterios}</strong></span>
               <span>Pontos totais: <strong className="text-purple-700">{totalPontos}pt</strong></span>
               {PILARES.map(pilar => {
                 const pts = getPilarPts(pilar);
                 const max = getPilarMax(pilar);
                 if (max <= 0) return null;
                 const excede = pts > max;
                 return (
                   <span key={pilar} className={`text-xs ${excede ? 'text-red-600 font-semibold' : 'text-slate-500'}`}>
                     {pilar}: {pts}/{max}pt{excede ? ' ⚠' : ''}
                   </span>
                 );
               })}
             </div>
             <Button
               className="bg-slate-700 hover:bg-slate-800 text-white"
               onClick={() => onClose(true)}
               disabled={submitting || isLoadingCriterios}
             >
               Concluído
             </Button>
           </div>
         </DialogFooter>

         {/* Modal para preencher preços */}
         <Dialog open={showPrecoInputs} onOpenChange={setShowPrecoInputs}>
           <DialogContent className="sm:max-w-md">
             <DialogHeader>
               <DialogTitle className="flex items-center gap-2">
                 <DollarSign className="w-5 h-5" />
                 Preencher Preços dos Critérios
               </DialogTitle>
             </DialogHeader>
             <div className="space-y-3 max-h-[300px] overflow-y-auto">
               {Object.entries(precoInputs).map(([criterioId, preco]) => {
                 const criterio = (criteriosPorPilar['PRESENÇA'] || []).find(c => c.id === criterioId);
                 return criterio ? (
                   <div key={criterioId} className="space-y-1">
                     <Label className="text-sm text-slate-700">{criterio.title}</Label>
                     <Input
                       type="number"
                       step="0.01"
                       placeholder="R$ 0,00"
                       value={preco}
                       onChange={(e) => setPrecoInputs(prev => ({ ...prev, [criterioId]: e.target.value }))}
                       className="h-9"
                     />
                   </div>
                 ) : null;
               })}
             </div>
             <DialogFooter className="gap-2 flex justify-end">
               <Button
                 variant="outline"
                 onClick={() => { setShowPrecoInputs(false); setPrecoInputs({}); }}
               >
                 Cancelar
               </Button>
               <Button
                 className="bg-purple-600 hover:bg-purple-700"
                 onClick={handleConfirmSyncWithPrecos}
                 disabled={submitting}
               >
                 {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                 Sincronizar
               </Button>
             </DialogFooter>
           </DialogContent>
         </Dialog>
        </DialogContent>
        </Dialog>
        );
        }