import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertTriangle, CheckCircle, Clock, User, MapPin, Tag, FileText, Award, Eye, Edit3, Trash2, Copy, Briefcase } from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import CriarTarefaFromEvaluation from '@/components/tarefas/CriarTarefaFromEvaluation';
import { useUserNicknames } from '@/components/hooks/useUserNicknames';

const EvaluationHistoryCard = ({ 
  evaluation, 
  onOpenDetails, 
  onEdit, 
  onDelete, 
  onCopy, 
  showAdminControls = false,
  isSelected = false,
  onSelect
}) => {
  const { getDisplayName } = useUserNicknames();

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
    <Card className={`hover:shadow-lg transition-all bg-white border-2 ${isSelected ? 'border-indigo-400 bg-indigo-50/30' : 'border-slate-200'}`}>
      <CardContent className="p-4">
        <div className="flex gap-3">
          {/* Checkbox de Seleção */}
          <div className="flex items-start pt-1">
            <Checkbox
              checked={isSelected}
              onCheckedChange={() => onSelect(evaluation.id)}
              className="data-[state=checked]:bg-indigo-600 data-[state=checked]:border-indigo-600"
            />
          </div>

          {/* Conteúdo do Card */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              {/* Informações principais */}
              <div className="flex-1">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-bold text-slate-900 text-base">{evaluation.clientName}</h3>
                  {getStatusBadge()}
                </div>
                
                <div className="flex flex-wrap gap-2 mb-3 text-xs">
                  <div className="flex items-center gap-1 text-slate-600">
                    <MapPin className="w-3 h-3" />
                    {evaluation.channel} - {evaluation.state}
                  </div>
                  {evaluation.clientType && (
                    <div className="flex items-center gap-1 text-slate-600">
                      <Tag className="w-3 h-3" />
                      {evaluation.clientType}
                    </div>
                  )}
                  <div className="flex items-center gap-1 text-slate-600">
                    <User className="w-3 h-3" />
                    {getDisplayName(evaluation.evaluatorName, evaluation.evaluatorNickname)}
                  </div>
                  {evaluation.salespersonName && (
                    <div className="flex items-center gap-1 text-slate-600">
                      <Briefcase className="w-3 h-3" />
                      {evaluation.salespersonName}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 items-center">
                  {evaluation.score !== undefined && evaluation.score !== null && (
                    <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                      <Award className="w-3 h-3 mr-1" />
                      {evaluation.score}{evaluation.evaluationType === 'Custom' ? ' pts' : '%'}
                    </Badge>
                  )}
                  {presencaScore !== null && (
                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Presença: {presencaScore}
                    </Badge>
                  )}
                  {evaluation.evaluationType === 'Custom' && evaluation.formTitle && (
                    <Badge variant="outline" className="text-xs">
                      <FileText className="w-3 h-3 mr-1" />
                      {evaluation.formTitle}
                    </Badge>
                  )}
                  <span className="text-xs text-slate-500">
                    {isValid(parseISO(evaluation.evaluationDate)) ? 
                      format(parseISO(evaluation.evaluationDate), 'dd/MM/yy HH:mm', { locale: ptBR }) : 
                      'Data inválida'
                    }
                  </span>
                </div>
              </div>

              {/* Botões de ação */}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={onOpenDetails} className="text-slate-600 hover:text-slate-800">
                  <Eye className="w-3.5 h-3.5 mr-1.5" /> Ver Detalhes
                </Button>
                <CriarTarefaFromEvaluation evaluation={evaluation} variant="icon" />
                {showAdminControls && (
                  <>
                    <Button variant="outline" size="sm" onClick={() => onCopy(evaluation)} className="text-slate-600 hover:text-slate-800">
                      <Copy className="w-3.5 h-3.5 mr-1.5" /> Copiar
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => onEdit(evaluation)} className="text-slate-600 hover:text-slate-800">
                      <Edit3 className="w-3.5 h-3.5 mr-1.5" /> Editar
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => onDelete(evaluation)} className="text-red-600 hover:text-red-800">
                      <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Excluir
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default EvaluationHistoryCard;