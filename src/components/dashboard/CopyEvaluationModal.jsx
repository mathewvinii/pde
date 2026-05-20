import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from 'date-fns';
import { Loader2, Save, X, Copy, CheckCircle, AlertCircle, Calendar } from 'lucide-react';
import { Evaluation } from '@/entities/Evaluation';
import { User } from '@/entities/User';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';

const CopyEvaluationModal = ({ isOpen, onClose, evaluation, isBulkMode = false }) => {
  const [newEvaluation, setNewEvaluation] = useState(null);
  const [activeTab, setActiveTab] = useState("details");
  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [criteriaByPillar, setCriteriaByPillar] = useState({});
  
  const [bulkSettings, setBulkSettings] = useState({
    evaluatorUserId: '',
    observations: ''
  });
  
  const [individualDates, setIndividualDates] = useState({});
  const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0, errors: [] });
  
  const { toast } = useToast();

  const isBulk = isBulkMode && Array.isArray(evaluation);
  const evaluationCount = isBulk ? evaluation.length : 1;

  useEffect(() => {
    if (!isOpen) {
      setNewEvaluation(null);
      setCriteriaByPillar({});
      setActiveTab("details");
      setIsDataLoading(true);
      setBulkProgress({ current: 0, total: 0, errors: [] });
      setIndividualDates({});
      return;
    }

    if (!evaluation || (isBulk && evaluation.length === 0)) {
      setIsDataLoading(false);
      return;
    }
    
    setIsDataLoading(true);
    
    if (!isBulk) {
      const copy = { ...evaluation };
      delete copy.id;
      delete copy.audit_logs;
      delete copy.created_date;
      delete copy.updated_date;
      
      copy.evaluationDate = evaluation.evaluationDate || new Date().toISOString();
      copy.status = 'Enviada';

      setNewEvaluation(copy);
      
      if (evaluation.criteria_results && evaluation.criteria_results.length > 0) {
        const grouped = {};
        evaluation.criteria_results.forEach(cr => {
          const pillar = cr.pillar || 'Sem Pilar';
          if (!grouped[pillar]) grouped[pillar] = [];
          grouped[pillar].push({ ...cr });
        });
        setCriteriaByPillar(grouped);
      } else {
        setCriteriaByPillar({});
      }
    } else {
      setBulkSettings({
        evaluatorUserId: '',
        observations: ''
      });
      
      const dates = {};
      evaluation.forEach(ev => {
        dates[ev.id] = ev.evaluationDate || new Date().toISOString();
      });
      setIndividualDates(dates);
    }
    
    const loadUsers = async () => {
      try {
        const users = await User.list();
        setAvailableUsers(users);
      } catch (err) {
        console.error("Erro ao carregar usuários:", err);
      } finally {
        setIsDataLoading(false);
      }
    };
    
    loadUsers();
    
  }, [evaluation, isOpen, isBulk]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (isBulk) {
      setBulkSettings(prev => ({ ...prev, [name]: value }));
    } else {
      setNewEvaluation(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleUserChange = (userId) => {
    const selectedUser = availableUsers.find(u => u.id === userId);
    if (!selectedUser) return;

    if (isBulk) {
      setBulkSettings(prev => ({
        ...prev,
        evaluatorUserId: userId,
        evaluatorName: selectedUser.full_name,
        evaluatorRole: selectedUser.cargo || selectedUser.tipo_usuario
      }));
    } else {
      setNewEvaluation(prev => ({
        ...prev,
        evaluatorName: selectedUser.full_name,
        evaluatorRole: selectedUser.cargo || selectedUser.tipo_usuario
      }));
    }
  };

  const handleIndividualDateChange = (evalId, newDate) => {
    setIndividualDates(prev => ({
      ...prev,
      [evalId]: newDate
    }));
  };

  const handleCriteriaChange = (criteriaId, field, value) => {
    Object.keys(criteriaByPillar).forEach(pillarName => {
        const updatedCriteria = criteriaByPillar[pillarName].map(c => 
            (c.criteria_id || c.id) === criteriaId ? { ...c, [field]: value } : c
        );
        setCriteriaByPillar(prev => ({ ...prev, [pillarName]: updatedCriteria }));
    });
  };

  const handleCustomResponseChange = (questionId, field, value) => {
    setNewEvaluation(prev => ({
        ...prev,
        custom_form_responses: prev.custom_form_responses.map(resp =>
            resp.questionId === questionId ? { ...resp, [field]: value } : resp
        )
    }));
  };

  const createCopy = async () => {
    setIsLoading(true);
    
    try {
      if (!isBulk) {
        const evaluationToCreate = { ...newEvaluation };

        if (newEvaluation.evaluationType !== 'Custom') {
          const allCriteria = Object.values(criteriaByPillar).flat();
          evaluationToCreate.criteria_results = allCriteria;
        }
        
        await Evaluation.create(evaluationToCreate);
        
        toast({
          title: "Cópia da Avaliação Criada",
          description: "Uma nova avaliação foi gerada com sucesso.",
          variant: "success"
        });
        
        onClose(true);
      } else {
        setBulkProgress({ current: 0, total: evaluation.length, errors: [] });
        const errors = [];
        
        for (let i = 0; i < evaluation.length; i++) {
          const evalItem = evaluation[i];
          
          try {
            const copy = { ...evalItem };
            delete copy.id;
            delete copy.audit_logs;
            delete copy.created_date;
            delete copy.updated_date;
            
            copy.evaluationDate = individualDates[evalItem.id] || new Date().toISOString();
            copy.status = 'Enviada';
            
            if (bulkSettings.evaluatorUserId) {
              copy.evaluatorName = bulkSettings.evaluatorName;
              copy.evaluatorRole = bulkSettings.evaluatorRole;
            }
            
            if (bulkSettings.observations) {
              copy.observations = bulkSettings.observations;
            }
            
            await Evaluation.create(copy);
            setBulkProgress(prev => ({ ...prev, current: i + 1 }));
          } catch (err) {
            console.error(`Erro ao copiar avaliação ${evalItem.clientName}:`, err);
            errors.push({ client: evalItem.clientName, error: err.message });
            setBulkProgress(prev => ({ ...prev, current: i + 1, errors }));
          }
        }
        
        if (errors.length === 0) {
          toast({
            title: "Cópias Criadas com Sucesso",
            description: `${evaluation.length} avaliação(ões) foram copiadas.`,
            variant: "success"
          });
        } else {
          toast({
            title: "Cópias Concluídas com Erros",
            description: `${evaluation.length - errors.length} de ${evaluation.length} copiadas. ${errors.length} erro(s).`,
            variant: "warning"
          });
        }
        
        onClose(true);
      }
    } catch (err) {
      console.error("Erro ao criar cópia:", err);
      toast({
        title: "Erro ao Salvar",
        description: err.message || "Ocorreu um erro ao criar a cópia.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  if (isDataLoading || (!isBulk && !newEvaluation)) {
    return (
      <Dialog open={isOpen} onOpenChange={() => onClose(false)}>
        <DialogContent className="sm:max-w-3xl p-0">
          <DialogHeader className="p-6 pb-2 border-b">
            <DialogTitle className="text-xl font-semibold text-slate-800">Carregando dados...</DialogTitle>
          </DialogHeader>
          <div className="p-6 space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-10 w-1/3" />
          </div>
          <DialogFooter className="p-6 pt-4 border-t bg-slate-50">
            <Button variant="outline" disabled>Cancelar</Button>
            <Button disabled className="bg-indigo-600">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  // Renderização para modo em massa
  if (isBulk) {
    return (
      <Dialog open={isOpen} onOpenChange={() => onClose(false)}>
        <DialogContent 
          className="sm:max-w-4xl p-0"
          style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
        >
          <DialogHeader className="p-6 pb-4 border-b bg-gradient-to-r from-indigo-50 to-purple-50" style={{ flexShrink: 0 }}>
            <DialogTitle className="text-xl font-semibold text-slate-800 flex items-center gap-2">
              <Copy className="w-5 h-5 text-indigo-600" />
              Copiar Múltiplas Avaliações
            </DialogTitle>
            <p className="text-sm text-slate-600 mt-1">
              {evaluationCount} avaliação(ões) selecionada(s)
            </p>
          </DialogHeader>
          
          {/* Container com scroll */}
          <div 
            className="p-6 space-y-6"
            style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}
          >
            {/* Lista das avaliações */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
              <h3 className="font-medium text-sm text-slate-700 mb-3 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-indigo-600" />
                Avaliações que serão copiadas:
              </h3>
              <div className="space-y-3">
                {evaluation.map((ev, idx) => (
                  <div key={ev.id || idx} className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-700 text-sm truncate">{ev.clientName}</p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <Badge variant="outline" className="text-xs">{ev.formTitle || ev.evaluationType}</Badge>
                          {ev.salespersonName && (
                            <span className="text-xs text-slate-500">Vendedor: {ev.salespersonName}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor={`date-${ev.id}`} className="text-xs font-medium text-slate-600 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        Data e Hora da Cópia:
                      </Label>
                      <Input
                        id={`date-${ev.id}`}
                        type="datetime-local"
                        value={format(new Date(individualDates[ev.id] || new Date()), "yyyy-MM-dd'T'HH:mm")}
                        onChange={(e) => {
                          const newDate = new Date(e.target.value).toISOString();
                          handleIndividualDateChange(ev.id, newDate);
                        }}
                        className="mt-1 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Configurações globais */}
            <div className="space-y-4">
              <h3 className="font-medium text-sm text-slate-700 border-b pb-2">
                Configurações Globais (aplicadas a todas)
              </h3>
              
              <div>
                <Label htmlFor="bulk-evaluator" className="text-sm font-medium">Avaliador</Label>
                <Select onValueChange={handleUserChange} value={bulkSettings.evaluatorUserId}>
                  <SelectTrigger id="bulk-evaluator" className="mt-1">
                    <SelectValue placeholder="Manter avaliador original" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>Manter avaliador original</SelectItem>
                    {availableUsers.map(user => (
                      <SelectItem key={user.id} value={user.id}>{user.full_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-slate-500 mt-1">Deixe em branco para manter o avaliador original</p>
              </div>

              <div>
                <Label htmlFor="bulk-observations" className="text-sm font-medium">Observações</Label>
                <Textarea 
                  id="bulk-observations" 
                  name="observations" 
                  value={bulkSettings.observations} 
                  onChange={handleInputChange} 
                  placeholder="Adicione observações que serão aplicadas a todas as cópias..." 
                  className="mt-1 min-h-[80px]"
                />
              </div>
            </div>

            {/* Progresso */}
            {isLoading && bulkProgress.total > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  <span className="text-sm font-medium text-blue-900">
                    Copiando... {bulkProgress.current} de {bulkProgress.total}
                  </span>
                </div>
                <div className="w-full bg-blue-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${(bulkProgress.current / bulkProgress.total) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* Erros */}
            {bulkProgress.errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="text-sm font-medium text-red-900 mb-2 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Erros durante a cópia:
                </h4>
                <ul className="text-xs text-red-700 space-y-1">
                  {bulkProgress.errors.map((err, idx) => (
                    <li key={idx}>• {err.client}: {err.error}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <DialogFooter className="p-6 pt-4 border-t bg-slate-50" style={{ flexShrink: 0 }}>
            <Button variant="outline" onClick={() => onClose(false)} disabled={isLoading}>
              <X className="w-4 h-4 mr-2" /> Cancelar
            </Button>
            <Button onClick={createCopy} disabled={isLoading} className="bg-indigo-600 hover:bg-indigo-700 text-white">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> 
                  Copiando {bulkProgress.current}/{bulkProgress.total}...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" /> 
                  Criar {evaluationCount} Cópia(s)
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  // Renderização para modo individual
  return (
    <Dialog open={isOpen} onOpenChange={() => onClose(false)}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-6 pb-2 border-b">
          <DialogTitle className="text-xl font-semibold text-slate-800 flex items-center">
            <Copy className="w-5 h-5 mr-2 text-indigo-600" />
            Copiar Avaliação: {newEvaluation.clientName}
          </DialogTitle>
        </DialogHeader>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-grow overflow-hidden">
          <TabsList className="w-full justify-start bg-slate-100 p-1 rounded-none sticky top-0 z-10 px-6 border-b">
            <TabsTrigger value="details" className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md py-1.5 px-3 text-sm">Detalhes</TabsTrigger>
            {newEvaluation.evaluationType !== 'Custom' && Object.keys(criteriaByPillar).map((pillar) => (
              <TabsTrigger key={pillar} value={pillar} className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md py-1.5 px-3 text-sm">{pillar}</TabsTrigger>
            ))}
            {newEvaluation.evaluationType === 'Custom' && (
              <TabsTrigger value="form" className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md py-1.5 px-3 text-sm">Formulário</TabsTrigger>
            )}
          </TabsList>
        
          <ScrollArea className="flex-grow p-6">
            <TabsContent value="details" className="mt-0 outline-none ring-0">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="evaluatorName" className="text-sm">Avaliador</Label>
                  <Select onValueChange={handleUserChange} defaultValue={availableUsers.find(u => u.full_name === newEvaluation.evaluatorName)?.id}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Selecione um avaliador" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableUsers.map(user => (
                        <SelectItem key={user.id} value={user.id}>{user.full_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="evaluationDate" className="text-sm">Data e Hora da Avaliação</Label>
                  <Input 
                    id="evaluationDate" 
                    type="datetime-local" 
                    name="evaluationDate" 
                    value={format(new Date(newEvaluation.evaluationDate), "yyyy-MM-dd'T'HH:mm")} 
                    onChange={handleInputChange} 
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="observations" className="text-sm">Observações</Label>
                  <Textarea 
                    id="observations" 
                    name="observations" 
                    value={newEvaluation.observations || ''} 
                    onChange={handleInputChange} 
                    placeholder="Adicione ou edite observações..." 
                    className="mt-1 min-h-[100px]"
                  />
                </div>
              </div>
            </TabsContent>
            
            {newEvaluation.evaluationType !== 'Custom' && Object.entries(criteriaByPillar).map(([pillar, criteria]) => (
              <TabsContent key={pillar} value={pillar} className="mt-0 outline-none ring-0">
                <h3 className="text-md font-medium mb-3 text-slate-700">Critérios do Pilar: {pillar}</h3>
                <div className="space-y-5">
                  {criteria.map((criterion) => (
                    <div key={criterion.criteria_id} className="border border-slate-200 rounded-lg p-4 space-y-3 bg-white shadow-sm">
                      <div className="flex items-center gap-3">
                        <Checkbox 
                          id={`criterion-${criterion.criteria_id}`} 
                          checked={!!criterion.is_completed} 
                          onCheckedChange={(checked) => handleCriteriaChange(criterion.criteria_id, 'is_completed', !!checked)} 
                        />
                        <Label htmlFor={`criterion-${criterion.criteria_id}`} className="text-sm font-medium text-slate-700">
                          {criterion.criteria_title}
                        </Label>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            ))}

            {newEvaluation.evaluationType === 'Custom' && (
              <TabsContent value="form" className="mt-0 outline-none ring-0">
                <h3 className="text-md font-medium mb-3 text-slate-700">{newEvaluation.formTitle}</h3>
                <div className="space-y-4">
                  {newEvaluation.custom_form_responses?.map((response, index) => (
                    <div key={response.questionId || index}>
                      <Label htmlFor={`response-${response.questionId}`} className="text-sm font-medium text-slate-700">
                        {response.question_text}
                      </Label>
                      <Textarea 
                        id={`response-${response.questionId}`} 
                        value={response.answer} 
                        onChange={(e) => handleCustomResponseChange(response.questionId, 'answer', e.target.value)} 
                        className="mt-1"
                      />
                    </div>
                  ))}
                </div>
              </TabsContent>
            )}
          </ScrollArea>
        </Tabs>
        
        <DialogFooter className="p-6 pt-4 border-t bg-slate-50">
          <Button variant="outline" onClick={() => onClose(false)} disabled={isLoading}>
            <X className="w-4 h-4 mr-2" /> Cancelar
          </Button>
          <Button onClick={createCopy} disabled={isLoading} className="bg-indigo-600 hover:bg-indigo-700 text-white">
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando Cópia...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" /> Salvar Cópia
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CopyEvaluationModal;