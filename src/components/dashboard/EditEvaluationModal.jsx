
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { format, parseISO, isValid } from 'date-fns';
import { AlertTriangle, Calendar, Save, X, Upload, Image, Loader2 } from 'lucide-react';
import { UploadFile } from '@/integrations/Core';
import { Evaluation } from '@/entities/Evaluation';
import { CustomForm } from '@/entities/CustomForm'; // Adicionar import do CustomForm
import { User } from '@/entities/User';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';

const EditEvaluationModal = ({ isOpen, onClose, evaluation }) => {
  const [updatedEvaluation, setUpdatedEvaluation] = useState(null);
  const [activeTab, setActiveTab] = useState("details");
  const [isLoading, setIsLoading] = useState(false); // Para o submit do formulário
  const [isDataLoading, setIsDataLoading] = useState(true); // Para o carregamento inicial dos dados
  const [criteriaByPillar, setCriteriaByPillar] = useState({});
  const [availableUsers, setAvailableUsers] = useState([]); // Lista de usuários disponíveis
  const [auditLog, setAuditLog] = useState({
    user_id: "",
    user_name: "",
    change_date: new Date().toISOString(),
    changes_made: []
  });
  const { toast } = useToast();

  useEffect(() => {
    if (!isOpen) {
      // Resetar estados ao fechar para evitar mostrar dados antigos rapidamente
      setUpdatedEvaluation(null);
      setCriteriaByPillar({});
      setActiveTab("details");
      setIsDataLoading(true);
      setAvailableUsers([]); // Reset available users too
      setAuditLog(prev => ({ // Reset audit log too
        ...prev,
        user_id: "",
        user_name: "",
        change_date: new Date().toISOString(),
        changes_made: []
      }));
      return;
    }

    if (!evaluation) {
        setIsDataLoading(false);
        return;
    }
    
    setIsDataLoading(true);
    
    const loadDataAndSyncForm = async () => {
      try {
        const [currentUser, allUsers] = await Promise.all([
          User.me(),
          User.list() // Carregar todos os usuários para o seletor de avaliador
        ]);
        
        setAuditLog(prev => ({
          ...prev,
          user_id: currentUser.id,
          user_name: currentUser.full_name,
          changes_made: [] // Resetar changes_made ao carregar nova avaliação
        }));
        
        setAvailableUsers(allUsers);
        
        let finalEvaluationData = { ...evaluation };

        // Sincronizar com a versão mais recente do formulário, se for um formulário customizado
        if (evaluation.evaluationType === 'Custom' && evaluation.formId) {
          try {
            const latestForm = await CustomForm.get(evaluation.formId);
            const latestQuestions = latestForm.questions || [];
            const existingResponses = evaluation.custom_form_responses || [];
            
            const responseMap = existingResponses.reduce((map, resp) => {
              if(resp.questionId) map[resp.questionId] = resp;
              return map;
            }, {});

            const syncedResponses = latestQuestions.map(question => {
              // Se a resposta já existe, usa-a, mas atualiza o texto da pergunta para o mais recente.
              if (responseMap[question.id]) {
                return { ...responseMap[question.id], question_text: question.text };
              }
              // Se a resposta não existe (campo novo), cria um placeholder para ela.
              return {
                questionId: question.id,
                question_text: question.text,
                answer: '',
                photoUrl: null,
                conditionalResponses: [] // assuming structure for new responses
              };
            });
            
            finalEvaluationData.custom_form_responses = syncedResponses;
            finalEvaluationData.formTitle = latestForm.title; // Atualiza o título do formulário também

          } catch (formError) {
            console.error("Erro ao carregar a estrutura do formulário mais recente:", formError);
            toast({
              title: "Erro de Formulário",
              description: "Não foi possível carregar a estrutura mais recente do formulário. Alguns campos podem estar faltando.",
              variant: "destructive"
            });
            // Continua com os dados antigos da avaliação em caso de erro
          }
        }

        setUpdatedEvaluation(finalEvaluationData);
        
        // Agrupar critérios por pilar (para avaliações de Trade/Promotor)
        if (finalEvaluationData.criteria_results && finalEvaluationData.criteria_results.length > 0) {
          const grouped = {};
          finalEvaluationData.criteria_results.forEach(cr => {
            if (!cr.pillar) return;
            
            if (!grouped[cr.pillar]) {
              grouped[cr.pillar] = [];
            }
            grouped[cr.pillar].push({...cr});
          });
          setCriteriaByPillar(grouped);
        } else {
          setCriteriaByPillar({});
        }

      } catch (err) {
        console.error("Erro ao carregar dados para edição:", err);
        toast({ title: "Erro ao Carregar", description: "Não foi possível carregar todos os dados da avaliação.", variant: "destructive" });
      } finally {
        setIsDataLoading(false);
      }
    };
    
    loadDataAndSyncForm();
    
  }, [evaluation, isOpen, toast]); // Adicionado 'toast' como dependência

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    const oldValue = updatedEvaluation[name];
    if (oldValue !== value) {
      setAuditLog(prev => ({
        ...prev,
        changes_made: [
          ...prev.changes_made.filter(c => c.field !== name),
          { field: name, old_value: oldValue, new_value: value }
        ]
      }));
    }
    
    setUpdatedEvaluation(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleEvaluatorChange = (userId) => {
    const selectedUser = availableUsers.find(u => u.id === userId);
    if (selectedUser) {
      const oldEvaluatorName = updatedEvaluation.evaluatorName;
      const oldEvaluatorRole = updatedEvaluation.evaluatorRole;
      
      if (oldEvaluatorName !== selectedUser.full_name || oldEvaluatorRole !== (selectedUser.cargo || selectedUser.tipo_usuario)) {
        setAuditLog(prev => ({
          ...prev,
          changes_made: [
            ...prev.changes_made.filter(c => c.field !== 'evaluatorName' && c.field !== 'evaluatorRole'),
            { field: 'evaluatorName', old_value: oldEvaluatorName, new_value: selectedUser.full_name },
            { field: 'evaluatorRole', old_value: oldEvaluatorRole, new_value: selectedUser.cargo || selectedUser.tipo_usuario }
          ]
        }));
      }
      
      setUpdatedEvaluation(prev => ({
        ...prev,
        evaluatorName: selectedUser.full_name,
        evaluatorRole: selectedUser.cargo || selectedUser.tipo_usuario
      }));
    }
  };

  const handleCriteriaChange = (criteriaId, field, value) => {
    let criterion = null;
    let pillarName = null;
    
    Object.keys(criteriaByPillar).forEach(p => {
      const found = criteriaByPillar[p].find(c => c.criteria_id === criteriaId);
      if (found) {
        criterion = found;
        pillarName = p;
      }
    });
    
    if (!criterion || !pillarName) return;
    
    const oldValue = criterion[field];
    if (oldValue !== value) {
      setAuditLog(prev => ({
        ...prev,
        changes_made: [
          ...prev.changes_made.filter(c => !(c.criteria_id === criteriaId && c.field === field)),
          { criteria_id: criteriaId, criteria_title: criterion.criteria_title, field, old_value: oldValue, new_value: value }
        ]
      }));
    }
    
    const updatedPillarCriteria = criteriaByPillar[pillarName].map(c => 
      c.criteria_id === criteriaId ? { ...c, [field]: value } : c
    );
    
    setCriteriaByPillar(prev => ({
      ...prev,
      [pillarName]: updatedPillarCriteria
    }));
  };

  const handleImageUpload = async (criteriaId, file) => {
    if (!file) return;
    
    // Simular estado de loading no input/botão se necessário, embora não seja feito aqui explicitamente
    
    try {
      const result = await UploadFile({ file });
      const imageUrl = result.file_url;
      
      handleCriteriaChange(criteriaId, 'image_url', imageUrl);
      
      toast({
        title: "Upload concluído",
        description: "A imagem foi carregada com sucesso.",
        variant: "success"
      });
    } catch (err) {
      console.error("Erro ao fazer upload da imagem:", err);
      toast({
        title: "Erro de Upload",
        description: "Não foi possível carregar a imagem. Tente novamente.",
        variant: "destructive"
      });
    } finally {
      // Resetar texto do botão/loading state do input se houver
    }
  };

  const handleCustomResponseChange = (responseIndex, field, value) => {
    const oldValue = updatedEvaluation.custom_form_responses?.[responseIndex]?.[field];
    if (oldValue !== value) {
      setAuditLog(prev => ({
        ...prev,
        changes_made: [
          ...prev.changes_made.filter(c => !(c.response_index === responseIndex && c.field === field)),
          { response_index: responseIndex, field, old_value: oldValue, new_value: value, question_text: updatedEvaluation.custom_form_responses[responseIndex]?.question_text }
        ]
      }));
    }
    
    setUpdatedEvaluation(prev => ({
      ...prev,
      custom_form_responses: prev.custom_form_responses?.map((resp, idx) => 
        idx === responseIndex ? { ...resp, [field]: value } : resp
      ) || []
    }));
  };

  const saveChanges = async () => {
    setIsLoading(true);
    
    try {
      const allCriteria = [];
      Object.keys(criteriaByPillar).forEach(pillar => {
        criteriaByPillar[pillar].forEach(criterion => {
          allCriteria.push(criterion);
        });
      });
      
      const evaluationToUpdate = {
        ...updatedEvaluation,
        criteria_results: allCriteria,
        audit_logs: [
          ...(updatedEvaluation.audit_logs || []),
          auditLog
        ]
      };
      
      await Evaluation.update(evaluation.id, evaluationToUpdate);
      
      toast({
        title: "Avaliação atualizada",
        description: "As alterações foram salvas com sucesso.",
        variant: "success"
      });
      
      onClose(true);
    } catch (err) {
      console.error("Erro ao salvar alterações:", err);
      toast({
        title: "Erro ao salvar",
        description: err.message || "Ocorreu um erro ao salvar as alterações.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  if (isDataLoading || !updatedEvaluation) {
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
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Salvando...
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={() => onClose(false)}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-6 pb-2 border-b">
          <DialogTitle className="text-xl font-semibold text-slate-800">
            Editar Avaliação: {updatedEvaluation.clientName}
          </DialogTitle>
        </DialogHeader>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-grow overflow-hidden">
          <TabsList className="w-full justify-start bg-slate-100 p-1 rounded-none sticky top-0 z-10 px-6 border-b">
            <TabsTrigger value="details" className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md py-1.5 px-3 text-sm">
              Detalhes
            </TabsTrigger>
            {updatedEvaluation.evaluationType !== 'Custom' && Object.keys(criteriaByPillar).map((pillar) => (
              <TabsTrigger key={pillar} value={pillar} className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md py-1.5 px-3 text-sm">
                {pillar}
              </TabsTrigger>
            ))}
            {updatedEvaluation.evaluationType === 'Custom' && (
              <TabsTrigger value="form" className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md py-1.5 px-3 text-sm">
                Formulário
              </TabsTrigger>
            )}
          </TabsList>
        
          <ScrollArea className="flex-grow p-6">
            <TabsContent value="details" className="mt-0 outline-none ring-0">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="evaluator" className="text-sm font-medium">Avaliador</Label>
                  <Select 
                    value={availableUsers.find(u => u.full_name === updatedEvaluation.evaluatorName)?.id || ''} 
                    onValueChange={handleEvaluatorChange}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Selecione um avaliador" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableUsers.map(user => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.full_name} - {user.cargo || user.tipo_usuario}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="evaluationDate" className="text-sm font-medium">Data e Hora da Avaliação</Label>
                  <Input
                    id="evaluationDate"
                    type="datetime-local"
                    name="evaluationDate"
                    value={updatedEvaluation.evaluationDate && isValid(parseISO(updatedEvaluation.evaluationDate)) ? format(parseISO(updatedEvaluation.evaluationDate), "yyyy-MM-dd'T'HH:mm") : ''}
                    onChange={handleInputChange}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="clientName" className="text-sm font-medium">Nome do Cliente</Label>
                  <Input
                    id="clientName"
                    name="clientName"
                    value={updatedEvaluation.clientName || ''}
                    onChange={handleInputChange}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="status" className="text-sm font-medium">Status da Avaliação</Label>
                  <Select 
                    value={updatedEvaluation.status || ''} 
                    onValueChange={(value) => handleInputChange({ target: { name: 'status', value } })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Enviada">Enviada</SelectItem>
                      <SelectItem value="Pendente">Pendente</SelectItem>
                      <SelectItem value="Aprovada">Aprovada</SelectItem>
                      <SelectItem value="Reprovada">Reprovada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="observations" className="text-sm font-medium">Observações</Label>
                  <Textarea
                    id="observations"
                    name="observations"
                    value={updatedEvaluation.observations || ''}
                    onChange={handleInputChange}
                    placeholder="Adicione ou edite observações..."
                    className="mt-1 min-h-[100px]"
                  />
                </div>
                
                {updatedEvaluation.status === 'Reprovada' && (
                  <div>
                    <Label htmlFor="reprovalReason" className="text-sm font-medium">Motivo da Reprovação</Label>
                    <Textarea
                      id="reprovalReason"
                      name="reprovalReason"
                      value={updatedEvaluation.reprovalReason || ''}
                      onChange={handleInputChange}
                      placeholder="Informe o motivo da reprovação..."
                      className="mt-1"
                    />
                  </div>
                )}
              </div>
            </TabsContent>
            
            {updatedEvaluation.evaluationType !== 'Custom' && Object.entries(criteriaByPillar).map(([pillar, criteria]) => (
              <TabsContent key={pillar} value={pillar} className="mt-0 outline-none ring-0">
                <h3 className="text-md font-medium mb-3 text-slate-700">Critérios do Pilar: {pillar}</h3>
                <div className="space-y-5">
                  {criteria.map((criterion) => (
                    <div key={criterion.criteria_id} className="border border-slate-200 rounded-lg p-4 space-y-3 bg-white shadow-sm">
                      <div className="flex items-start justify-between">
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
                        <div className="text-xs text-slate-500">
                          Peso: {criterion.weight || 1}
                        </div>
                      </div>
                      
                      {criterion.image_url && (
                        <div className="mt-2">
                          <Label className="text-xs text-slate-600 mb-1 block">Imagem Atual</Label>
                          <div className="relative w-full h-40 bg-slate-100 rounded-md overflow-hidden border">
                            <img
                              src={criterion.image_url}
                              alt={`Imagem de ${criterion.criteria_title}`}
                              className="w-full h-full object-contain"
                            />
                          </div>
                        </div>
                      )}
                      
                      <div className="mt-2">
                        <Label htmlFor={`image-${criterion.criteria_id}`} className="text-xs text-slate-600 mb-1 block">
                          {criterion.image_url ? 'Substituir Imagem' : 'Adicionar Imagem'}
                        </Label>
                        <Input
                            id={`image-${criterion.criteria_id}`}
                            type="file"
                            accept="image/*"
                            className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                            onChange={(e) => handleImageUpload(criterion.criteria_id, e.target.files[0])}
                          />
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            ))}

            {updatedEvaluation.evaluationType === 'Custom' && (
              <TabsContent value="form" className="mt-0 outline-none ring-0">
                <h3 className="text-md font-medium mb-3 text-slate-700">{updatedEvaluation.formTitle}</h3>
                <div className="space-y-4">
                  {updatedEvaluation.custom_form_responses?.map((response, index) => (
                    <div key={response.questionId || index} className="border border-slate-200 rounded-lg p-4 bg-white shadow-sm">
                      <Label htmlFor={`response-${response.questionId}`} className="text-sm font-medium text-slate-700 mb-2 block">
                        {response.question_text}
                      </Label>
                      <Textarea
                        id={`response-${response.questionId}`}
                        value={response.answer || ''}
                        onChange={(e) => handleCustomResponseChange(index, 'answer', e.target.value)}
                        placeholder="Digite a resposta..."
                        className="mt-1 min-h-[80px]"
                      />
                      {response.photoUrl && (
                        <div className="mt-2">
                          <Label className="text-xs text-slate-600 mb-1 block">Foto Atual</Label>
                          <a href={response.photoUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-500 hover:text-indigo-700 text-sm flex items-center">
                            <Image className="w-4 h-4 mr-1" /> Ver Foto
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </TabsContent>
            )}
            
            {auditLog.changes_made.length > 0 && (
              <div className="mt-6 border-t border-slate-200 pt-4">
                <div className="flex items-center text-amber-700 mb-2">
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  <p className="text-sm font-medium">Alterações a serem registradas:</p>
                </div>
                <ScrollArea className="max-h-24">
                <ul className="text-xs text-slate-600 space-y-1 pl-6 list-disc">
                  {auditLog.changes_made.map((change, index) => (
                    <li key={index}>
                      {change.criteria_id 
                        ? `Critério "${change.criteria_title}": ${change.field === 'is_completed' 
                            ? `marcado como ${change.new_value ? 'completo' : 'incompleto'}`
                            : `${change.field} alterado de "${String(change.old_value).substring(0,20)}${String(change.old_value).length > 20 ? '...' : ''}" para "${String(change.new_value).substring(0,20)}${String(change.new_value).length > 20 ? '...' : ''}"`}`
                        : change.response_index !== undefined
                        ? `Resposta "${change.question_text}": ${change.field} alterado de "${String(change.old_value).substring(0,20)}${String(change.old_value).length > 20 ? '...' : ''}" para "${String(change.new_value).substring(0,20)}${String(change.new_value).length > 20 ? '...' : ''}"`
                        : `Campo ${change.field} alterado de "${String(change.old_value).substring(0,20)}${String(change.old_value).length > 20 ? '...' : ''}" para "${String(change.new_value).substring(0,20)}${String(change.new_value).length > 20 ? '...' : ''}"`}
                    </li>
                  ))}
                </ul>
                </ScrollArea>
              </div>
            )}
          </ScrollArea>
        </Tabs>
        
        <DialogFooter className="p-6 pt-4 border-t bg-slate-50">
          <Button
            variant="outline"
            onClick={() => onClose(false)}
            disabled={isLoading}
          >
            <X className="w-4 h-4 mr-2" /> Cancelar
          </Button>
          <Button
            onClick={saveChanges}
            disabled={isLoading || auditLog.changes_made.length === 0}
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            {isLoading ? 
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...</> : 
              <><Save className="w-4 h-4 mr-2" /> Salvar Alterações</>
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditEvaluationModal;
