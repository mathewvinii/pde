import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { AlertTriangle, CheckCircle, Clock, User, MapPin, Tag, FileText, Award, Edit3, Trash2, Copy, Check, X, Image as ImageIcon, Briefcase } from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion } from 'framer-motion';

const EvaluationHistoryCardExpanded = ({ 
  evaluation, 
  onEdit, 
  onDelete, 
  onCopy, 
  showAdminControls = false,
  isSelected = false,
  onSelect
}) => {
  const getStatusBadge = () => {
    switch (evaluation.status) {
      case 'Aprovada':
        return <Badge className="bg-green-100 text-green-700 border-green-300"><CheckCircle className="w-3 h-3 mr-1" />Aprovada</Badge>;
      case 'Pendente':
        return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-300"><Clock className="w-3 h-3 mr-1" />Pendente</Badge>;
      case 'Reprovada':
        return <Badge className="bg-red-100 text-red-700 border-red-300"><AlertTriangle className="w-3 h-3 mr-1" />Reprovada</Badge>;
      case 'Enviada':
        return <Badge className="bg-blue-100 text-blue-700 border-blue-300"><FileText className="w-3 h-3 mr-1" />Enviada</Badge>;
      default:
        return <Badge variant="outline">{evaluation.status}</Badge>;
    }
  };

  const renderCriteriaResults = () => {
    if (!evaluation.criteria_results || evaluation.criteria_results.length === 0) return null;

    const groupedByPillar = evaluation.criteria_results.reduce((acc, criterion) => {
      const pillar = criterion.pillar || 'Outros';
      if (!acc[pillar]) acc[pillar] = [];
      acc[pillar].push(criterion);
      return acc;
    }, {});

    return (
      <div className="space-y-4">
        <h4 className="font-semibold text-slate-700 text-sm flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-indigo-600" />
          Critérios Avaliados
        </h4>
        {Object.entries(groupedByPillar).map(([pillar, criteria]) => (
          <div key={pillar} className="bg-slate-50 rounded-lg p-4 border border-slate-200">
            <h5 className="font-medium text-indigo-700 mb-3 text-sm">{pillar}</h5>
            <div className="space-y-2">
              {criteria.map((criterion, idx) => (
                <div key={idx} className="flex items-start gap-3 p-2 bg-white rounded border border-slate-100">
                  <div className="mt-0.5">
                    {criterion.is_completed ? 
                      <Check className="w-4 h-4 text-green-600" /> : 
                      <X className="w-4 h-4 text-red-500" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {criterion.criteria_title || criterion.question_text}
                    </p>
                    {criterion.image_url && (
                      <a 
                        href={criterion.image_url} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="text-indigo-600 hover:text-indigo-800 text-xs flex items-center gap-1 mt-1"
                      >
                        <ImageIcon className="w-3 h-3" /> Ver Foto
                      </a>
                    )}
                  </div>
                  {criterion.weight && (
                    <Badge variant="outline" className="text-xs shrink-0">
                      Peso: {criterion.weight}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderCustomFormResponses = () => {
    if (!evaluation.custom_form_responses || evaluation.custom_form_responses.length === 0) return null;

    return (
      <div className="space-y-4">
        <h4 className="font-semibold text-slate-700 text-sm flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-600" />
          Respostas do Formulário: {evaluation.formTitle}
        </h4>
        <div className="space-y-3">
          {evaluation.custom_form_responses.map((response, idx) => (
            <div key={idx} className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="font-medium text-slate-700 text-sm mb-2">
                {response.question_text}
              </p>
              <p className="text-slate-600 text-sm bg-white p-3 rounded border border-slate-100 whitespace-pre-wrap">
                {response.answer || <span className="text-slate-400 italic">Não respondido</span>}
              </p>
              
              {/* Respostas condicionais */}
              {response.conditionalResponses && response.conditionalResponses.length > 0 && (
                <div className="mt-3 pl-3 border-l-2 border-indigo-200 space-y-2">
                  <p className="text-xs text-slate-500 font-medium">Informações Adicionais:</p>
                  {response.conditionalResponses.map((condResp, condIdx) => (
                    <div key={condIdx} className="text-xs bg-white p-2 rounded border border-slate-100">
                      <span className="font-medium text-slate-700">{condResp.optionText}:</span>{' '}
                      <span className="text-slate-600">{condResp.value || 'Não preenchido'}</span>
                    </div>
                  ))}
                </div>
              )}
              
              {response.photoUrl && (
                <a 
                  href={response.photoUrl} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-indigo-600 hover:text-indigo-800 text-xs flex items-center gap-1 mt-2"
                >
                  <ImageIcon className="w-3 h-3" /> Ver Foto Anexada
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Encontrar pontuação do Pilar Presença
  let presencaScore = null;
  if (evaluation.custom_form_responses) {
    if (evaluation.formTitle === "Rota Estratégica Trade - Execução (4P`s FDS)") {
      const presencaResponse = evaluation.custom_form_responses.find(
        resp => resp.question_text === "- Presença: Quantos SKU's obrigatórios referente ao canal, preencha com a pontuação atingida pela FDS (Pilar Presença)"
      );
      if (presencaResponse && presencaResponse.answer) {
        presencaScore = presencaResponse.answer;
      }
    }
    
    if (evaluation.formTitle === "Rotas Comerciais") {
      const presencaResponse = evaluation.custom_form_responses.find(
        resp => resp.question_text === "P de Presença, pontuação da FDS (Pilar Presença)"
      );
      if (presencaResponse && presencaResponse.answer) {
        presencaScore = presencaResponse.answer;
      }
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mb-4"
    >
      <Card className={`overflow-visible shadow-lg hover:shadow-xl transition-all bg-white border-2 ${isSelected ? 'border-indigo-400 ring-2 ring-indigo-200' : 'border-slate-200'}`}>
        <CardHeader className={`bg-gradient-to-r border-b border-slate-200 pb-4 ${isSelected ? 'from-indigo-100 to-purple-100' : 'from-indigo-50 to-purple-50'}`}>
          <div className="flex gap-3">
            {/* Checkbox de Seleção */}
            <div className="flex items-start pt-1">
              <Checkbox
                checked={isSelected}
                onCheckedChange={() => onSelect(evaluation.id)}
                className="data-[state=checked]:bg-indigo-600 data-[state=checked]:border-indigo-600"
              />
            </div>

            {/* Conteúdo do Header */}
            <div className="flex-1">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="flex-1">
                  <CardTitle className="text-lg font-bold text-indigo-900 mb-2">
                    {evaluation.clientName}
                  </CardTitle>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-1 text-slate-600 bg-white px-2 py-1 rounded-md border border-slate-200">
                      <MapPin className="w-3 h-3" />
                      {evaluation.channel} - {evaluation.state}
                    </div>
                    {evaluation.clientType && (
                      <div className="flex items-center gap-1 text-slate-600 bg-white px-2 py-1 rounded-md border border-slate-200">
                        <Tag className="w-3 h-3" />
                        {evaluation.clientType}
                      </div>
                    )}
                    <div className="flex items-center gap-1 text-slate-600 bg-white px-2 py-1 rounded-md border border-slate-200">
                      <User className="w-3 h-3" />
                      {evaluation.evaluatorNickname || evaluation.evaluatorName}
                    </div>
                    {evaluation.salespersonName && (
                      <div className="flex items-center gap-1 text-slate-600 bg-white px-2 py-1 rounded-md border border-slate-200">
                        <Briefcase className="w-3 h-3" />
                        Vendedor: {evaluation.salespersonName}
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex flex-col items-end gap-2">
                  {getStatusBadge()}
                  <p className="text-xs text-slate-500">
                    {isValid(parseISO(evaluation.evaluationDate)) ? 
                      format(parseISO(evaluation.evaluationDate), 'dd/MM/yy HH:mm', { locale: ptBR }) : 
                      'Data inválida'
                    }
                  </p>
                </div>
              </div>

              {/* Scores e Badges */}
              <div className="flex flex-wrap gap-2 mt-3">
                {evaluation.score !== undefined && evaluation.score !== null && (
                  <Badge className="bg-purple-100 text-purple-700 border-purple-200 px-3 py-1">
                    <Award className="w-3 h-3 mr-1" />
                    {evaluation.score}{evaluation.evaluationType === 'Custom' ? ' pts' : '%'}
                  </Badge>
                )}
                {presencaScore !== null && (
                  <Badge className="bg-green-100 text-green-700 border-green-200 px-3 py-1">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Presença: {presencaScore}
                  </Badge>
                )}
                {evaluation.evaluationType === 'Custom' && evaluation.formTitle && (
                  <Badge variant="outline" className="bg-slate-50 px-3 py-1">
                    <FileText className="w-3 h-3 mr-1" />
                    {evaluation.formTitle}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5">
          {/* Renderizar critérios (Trade/Promotor) ou respostas (Formulário Customizado) - SEM SCROLL */}
          <div>
            {evaluation.evaluationType !== 'Custom' && renderCriteriaResults()}
            {evaluation.evaluationType === 'Custom' && renderCustomFormResponses()}
          </div>

          {/* Observações */}
          {evaluation.observations && (
            <>
              <Separator className="my-4" />
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-xs font-medium text-blue-900 mb-1">Observações:</p>
                <p className="text-xs text-blue-700 whitespace-pre-wrap">{evaluation.observations}</p>
              </div>
            </>
          )}

          {/* Motivo de Reprovação */}
          {evaluation.reprovalReason && (
            <>
              <Separator className="my-4" />
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-xs font-medium text-red-900 mb-1 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  Motivo da Reprovação:
                </p>
                <p className="text-xs text-red-700 whitespace-pre-wrap">{evaluation.reprovalReason}</p>
              </div>
            </>
          )}

          {/* Botões de Ação para Admin */}
          {showAdminControls && (
            <>
              <Separator className="my-4" />
              <div className="flex flex-wrap gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => onCopy(evaluation)} 
                  className="text-slate-600 hover:text-slate-800 hover:bg-slate-50"
                >
                  <Copy className="w-3.5 h-3.5 mr-1.5" /> Copiar
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => onEdit(evaluation)} 
                  className="text-slate-600 hover:text-slate-800 hover:bg-slate-50"
                >
                  <Edit3 className="w-3.5 h-3.5 mr-1.5" /> Editar
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => onDelete(evaluation)} 
                  className="text-red-600 hover:text-red-800 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Excluir
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default EvaluationHistoryCardExpanded;