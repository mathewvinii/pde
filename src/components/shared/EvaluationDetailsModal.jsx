import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Store, MapPin, Calendar, User, Camera, CheckCircle2, XCircle, Building, Tag, Award, MessageSquare, AlertTriangle
} from 'lucide-react';
import { cn } from "@/lib/utils";
import ImagePreviewModal from './ImagePreviewModal';
import { CustomForm } from '@/entities/CustomForm';

export default function EvaluationDetailsModal({ isOpen, onClose, evaluation }) {
  const [selectedImage, setSelectedImage] = useState(null);
  const [activeTab, setActiveTab] = useState("info");
  const [formDetails, setFormDetails] = useState(null);
  const [formNotFound, setFormNotFound] = useState(false); // Estado para controlar se o formulário não foi encontrado

  useEffect(() => {
    // Resetar estados ao abrir/mudar a avaliação
    if (isOpen) {
      setActiveTab("info");
      setFormDetails(null);
      setFormNotFound(false); // Reset do estado de erro

      // Se for uma avaliação customizada, buscar os detalhes do formulário
      if (evaluation && evaluation.evaluationType === 'Custom' && evaluation.formId) {
        const fetchFormDetails = async () => {
          try {
            const form = await CustomForm.get(evaluation.formId);
            setFormDetails(form);
            setFormNotFound(false);
          } catch (error) {
            console.error("Erro ao buscar detalhes do formulário:", error);
            setFormNotFound(true); // Marcar que o formulário não foi encontrado
            setFormDetails(null);
          }
        };
        fetchFormDetails();
      }
    }
  }, [isOpen, evaluation]);

  if (!evaluation) return null;
  
  const isCustomEvaluation = evaluation.evaluationType === 'Custom';

  // Função para buscar o texto da pergunta, com fallback para o formulário
  const getQuestionText = (response) => {
    if (response.question_text) {
      return response.question_text;
    }
    if (formDetails?.questions) {
      const question = formDetails.questions.find(q => q.id === response.questionId);
      return question?.text || 'Pergunta não encontrada';
    }
    if (formNotFound) {
      return `Pergunta ID: ${response.questionId} (Formulário não encontrado)`;
    }
    return 'Carregando pergunta...';
  };

  const getStatusBadge = (status) => {
    const styles = {
      Aprovada: "bg-green-100 text-green-700 border-green-200",
      Reprovada: "bg-red-100 text-red-700 border-red-200",
      Pendente: "bg-yellow-100 text-yellow-700 border-yellow-200",
      Enviada: "bg-blue-100 text-blue-700 border-blue-200",
    };
    return styles[status] || "bg-slate-100 text-slate-700 border-slate-200";
  };

  const getPillarPerformance = () => {
    if (isCustomEvaluation || !evaluation.criteria_results) return [];
    const pillarScores = {};
    evaluation.criteria_results?.forEach(cr => {
      if (!pillarScores[cr.pillar]) {
        pillarScores[cr.pillar] = { total: 0, completed: 0, weight: 0, achievedWeight: 0 };
      }
      pillarScores[cr.pillar].total++;
      pillarScores[cr.pillar].weight += (cr.weight || 1);
      if (cr.is_completed) {
        pillarScores[cr.pillar].completed++;
        pillarScores[cr.pillar].achievedWeight += (cr.weight || 1);
      }
    });

    return Object.entries(pillarScores).map(([pillar, data]) => ({
      pillar,
      percentage: data.weight > 0 ? (data.achievedWeight / data.weight) * 100 : 0,
    })).sort((a, b) => a.percentage - b.percentage);
  };

  const pillarPerformance = getPillarPerformance();
  const allPhotos = evaluation.criteria_results?.filter(cr => cr.image_url).concat(evaluation.custom_form_responses?.filter(resp => resp.photoUrl) || []);

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl rounded-3xl shadow-2xl h-[90vh] max-h-[800px] flex flex-col p-0 overflow-hidden border-0">
          {/* Header gradiente */}
          <div className="bg-gradient-to-br from-[#5B21B6] via-[#6D28D9] to-[#4338CA] px-6 pt-6 pb-5 flex-shrink-0 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4 pointer-events-none" />
            <div className="relative z-10">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-white/15 rounded-2xl flex items-center justify-center border border-white/20 flex-shrink-0">
                  <Store className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-white font-extrabold text-base leading-tight truncate">{evaluation.clientName}</h2>
                  {isCustomEvaluation && <p className="text-white/55 text-xs mt-0.5">{evaluation.formTitle}</p>}
                </div>
                <Badge className={`flex-shrink-0 text-[10px] font-bold px-3 py-1 rounded-full border ${getStatusBadge(evaluation.status)}`}>{evaluation.status}</Badge>
              </div>
              {/* Meta pills */}
              <div className="flex flex-wrap gap-2 mt-4">
                <div className="flex items-center gap-1.5 bg-white/10 rounded-xl px-3 py-1.5 text-xs text-white/80">
                  <User className="w-3 h-3 text-white/60" /><span className="font-medium">{evaluation.evaluatorName || 'N/A'}</span>
                </div>
                {evaluation.channel && (
                  <div className="flex items-center gap-1.5 bg-white/10 rounded-xl px-3 py-1.5 text-xs text-white/80">
                    <Tag className="w-3 h-3 text-white/60" /><span className="font-medium">{evaluation.channel} · {evaluation.state}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5 bg-white/15 rounded-xl px-3 py-1.5 text-xs text-white font-bold">
                  <Award className="w-3 h-3 text-yellow-300" />
                  <span>{evaluation.score !== undefined ? `${evaluation.score}${isCustomEvaluation ? ' pts' : '%'}` : 'N/A'}</span>
                </div>
              </div>
              {evaluation.status === 'Reprovada' && evaluation.reprovalReason && (
                <div className="mt-3 flex items-start gap-2 bg-red-500/20 border border-red-300/30 rounded-xl px-3 py-2">
                  <AlertTriangle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
                  <p className="text-xs text-red-100"><span className="font-semibold">Motivo:</span> {evaluation.reprovalReason}</p>
                </div>
              )}
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex-1 flex flex-col min-h-0">
            <TabsList className={`grid w-full ${isCustomEvaluation ? 'grid-cols-2' : (allPhotos.length > 0 ? 'grid-cols-3' : 'grid-cols-2')} bg-slate-100 p-1 rounded-xl mx-5 mt-4 flex-shrink-0`}>
              <TabsTrigger value="info" className="rounded-lg text-xs font-semibold">Informações</TabsTrigger>
              {isCustomEvaluation ? (
                <TabsTrigger value="responses" className="rounded-lg text-xs font-semibold">Respostas</TabsTrigger>
              ) : (
                <TabsTrigger value="criteria" className="rounded-lg text-xs font-semibold">Critérios</TabsTrigger>
              )}
              {!isCustomEvaluation && allPhotos.length > 0 && (
                <TabsTrigger value="photos" className="rounded-lg text-xs font-semibold">Fotos</TabsTrigger>
              )}
            </TabsList>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
              <TabsContent value="info" className="space-y-4 mt-0">
                <Card>
                  <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 text-sm">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2"><Building className="h-4 w-4 text-slate-500" /><span className="text-slate-600">Revenda:</span><span className="font-medium">{evaluation.resaleName}</span></div>
                      <div className="flex items-center gap-2"><Tag className="h-4 w-4 text-slate-500" /><span className="text-slate-600">Canal:</span><span className="font-medium">{evaluation.channel}</span></div>
                      <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-slate-500" /><span className="text-slate-600">Estado:</span><span className="font-medium">{evaluation.state}</span></div>
                       <div className="flex items-center gap-2"><User className="h-4 w-4 text-slate-500" /><span className="text-slate-600">Vendedor:</span><span className="font-medium">{evaluation.salespersonName || 'N/A'}</span></div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-slate-500" /><span className="text-slate-600">Data:</span><span className="font-medium">{format(parseISO(evaluation.evaluationDate || evaluation.created_date), "PPP 'às' HH:mm", { locale: ptBR })}</span></div>
                      <div className="flex items-center gap-2"><User className="h-4 w-4 text-slate-500" /><span className="text-slate-600">Avaliador:</span><span className="font-medium">{evaluation.evaluatorName}</span></div>
                      {!isCustomEvaluation && <div className="flex items-center gap-2"><Award className="h-4 w-4 text-slate-500" /><span className="text-slate-600">Pontuação:</span><span className={cn("font-bold", evaluation.score >= 70 ? "text-green-600" : "text-red-600")}>{evaluation.score}%</span></div>}
                      {isCustomEvaluation && <div className="flex items-center gap-2"><Award className="h-4 w-4 text-slate-500" /><span className="text-slate-600">Pontuação:</span><span className="font-bold text-purple-600">{evaluation.score || 0} pts</span></div>}
                       <div className="flex items-start gap-2"><Badge className={getStatusBadge(evaluation.status)}>{evaluation.status}</Badge></div>
                    </div>

                  </CardContent>
                </Card>

                {!isCustomEvaluation && pillarPerformance.length > 0 && (
                   <Card>
                    <CardHeader><CardTitle className="text-lg">Desempenho por Pilar</CardTitle></CardHeader>
                    <CardContent className="space-y-4">{pillarPerformance.map((p) => (<div key={p.pillar} className="space-y-2"><div className="flex justify-between items-center"><span className="text-sm font-medium">{p.pillar}</span><span className={cn("text-sm font-bold",p.percentage >= 70 ? "text-green-600" : "text-red-600")}>{p.percentage.toFixed(1)}%</span></div><div className="h-2 bg-slate-100 rounded-full overflow-hidden"><div className={cn("h-full transition-all duration-500",p.percentage >= 70 ? "bg-green-500" : "bg-red-500")} style={{ width: `${p.percentage}%` }}/></div></div>))}</CardContent>
                  </Card>
                )}
              </TabsContent>

              {isCustomEvaluation ? (
                <TabsContent value="responses" className="space-y-4 mt-0">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <MessageSquare className="h-5 w-5 text-purple-600"/> 
                        Respostas do Formulário
                        {formNotFound && (
                          <span className="text-sm font-normal text-amber-600 bg-amber-100 px-2 py-1 rounded-md">
                            (Formulário original não encontrado)
                          </span>
                        )}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {evaluation.custom_form_responses?.length > 0 ? evaluation.custom_form_responses.map((resp, index) => (
                        <div key={resp.questionId || index} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <h4 className="text-sm font-semibold text-slate-700 mb-2">Pergunta:</h4>
                              <p className="text-sm text-slate-600">{getQuestionText(resp)}</p>
                            </div>
                            <div>
                              <h4 className="text-sm font-semibold text-slate-700 mb-2">Resposta:</h4>
                              <p className="text-sm text-slate-800 font-medium">{resp.answer || <span className="text-slate-400 italic">Não respondido</span>}</p>
                            </div>
                          </div>
                          {resp.photoUrl && (
                            <div className="mt-3 pt-3 border-t border-slate-200">
                              <h4 className="text-sm font-semibold text-slate-700 mb-2">Foto Anexada:</h4>
                              <img 
                                src={resp.photoUrl} 
                                alt="Foto da resposta" 
                                className="rounded-lg max-h-48 w-auto cursor-pointer shadow-md hover:shadow-xl transition-shadow border border-slate-200" 
                                onClick={() => setSelectedImage(resp.photoUrl)} 
                              />
                            </div>
                          )}
                        </div>
                      )) : <p className="text-slate-500 text-center py-8">Nenhuma resposta registrada.</p>}
                    </CardContent>
                  </Card>
                </TabsContent>
              ) : (
                <>
                  <TabsContent value="criteria" className="space-y-4 mt-0">
                    {["PRESENÇA", "POSICIONAMENTO", "VISIBILIDADE", "PREÇO"].map(pillar => {
                      const pillarCriteria = evaluation.criteria_results?.filter(cr => cr.pillar === pillar);
                      if (!pillarCriteria?.length) return null;
                      return (
                        <Card key={pillar}>
                          <CardHeader><CardTitle className="text-lg">{pillar}</CardTitle></CardHeader>
                          <CardContent className="space-y-3">{pillarCriteria.map((c, i) => (<div key={c.criteria_id || i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"><div className="flex items-center gap-3">{c.is_completed ? <CheckCircle2 className="h-5 w-5 text-green-500" /> : <XCircle className="h-5 w-5 text-red-500" />}<span className="text-sm">{c.criteria_title}</span></div>{c.image_url && (<Camera className="h-5 w-5 text-purple-500 cursor-pointer hover:text-purple-700" onClick={() => setSelectedImage(c.image_url)}/>)}</div>))}</CardContent>
                        </Card>
                      );
                    })}
                  </TabsContent>

                  <TabsContent value="photos" className="grid grid-cols-2 md:grid-cols-3 gap-4 p-1 mt-0">
                    {allPhotos.map((item, index) => (
                      <div key={index} className="relative group cursor-pointer rounded-lg overflow-hidden" onClick={() => setSelectedImage(item.image_url || item.photoUrl)}>
                        <img src={item.image_url || item.photoUrl} alt={item.criteria_title || item.question_text} className="w-full h-48 object-cover rounded-lg transition-transform group-hover:scale-105" />
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all flex items-end"><div className="p-2 text-white opacity-0 group-hover:opacity-100 transition-opacity"><p className="text-xs font-bold">{item.criteria_title || item.question_text}</p>{!isCustomEvaluation && <p className="text-xs">{item.pillar}</p>}</div></div>
                      </div>
                    ))}
                  </TabsContent>
                </>
              )}
            </div>
          </Tabs>
        </DialogContent>
      </Dialog>
      <ImagePreviewModal isOpen={!!selectedImage} onClose={() => setSelectedImage(null)} imageUrl={selectedImage}/>
    </>
  );
}