import { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Eye, FileText, User, ShoppingCart, Calendar, MapPin, Award, Clock, CheckCircle, MessageCircle } from 'lucide-react';
import FeedbackAIChat from '@/components/dashboard/FeedbackAIChat';
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from 'framer-motion';
import { useUserNicknames } from '@/components/hooks/useUserNicknames';


const EvaluationTable = ({ evaluations, onViewDetails, isCustomFormResponseList = false }) => {
  const [chatEvaluation, setChatEvaluation] = useState(null);
  const { getDisplayName } = useUserNicknames();
  
  const getStatusBadge = (status) => {
    switch (status) {
      case 'Aprovada': return 'bg-green-100 text-green-700 border-green-300';
      case 'Pendente': return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case 'Reprovada': return 'bg-red-100 text-red-700 border-red-300';
      case 'Enviada': return 'bg-blue-100 text-blue-700 border-blue-300';
      default: return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  if (!evaluations || evaluations.length === 0) {
    return (
      <div className="text-center py-14 bg-white rounded-2xl border border-slate-100 shadow-sm mt-4">
        <div className="w-14 h-14 bg-purple-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
          <FileText className="w-7 h-7 text-purple-300" />
        </div>
        <h3 className="text-sm font-semibold text-slate-700">Nenhuma resposta encontrada</h3>
        <p className="mt-1 text-xs text-slate-400">Tente ajustar os filtros ou aguarde por novas respostas.</p>
      </div>
    );
  }

  // DESKTOP VIEW - Cards inspirados no Dashboard
  const DesktopView = () => (
    <div className="hidden md:block mt-6">
      <h3 className="text-lg font-semibold text-slate-700 mb-4">Histórico de Avaliações</h3>
      <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
        {evaluations.map((item, index) => {
          // Lógica para encontrar a pontuação do Pilar Presença
          let presencaScore = null;
          if (item.formTitle === "Rota Estratégica Trade - Execução (4P`s FDS)" && item.custom_form_responses) {
            const presencaResponse = item.custom_form_responses.find(
              resp => resp.question_text === "- Presença: Quantos SKU's obrigatórios referente ao canal, preencha com a pontuação atingida pela FDS (Pilar Presença)"
            );
            if (presencaResponse && presencaResponse.answer) {
              presencaScore = presencaResponse.answer;
            }
          }

          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
            >
              <Card className="overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-200 bg-white border border-slate-200 rounded-xl">
                <CardContent className="p-5">
                  <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 lg:gap-4">
                    <div className="flex-grow min-w-0">
                      <h3 className="text-lg font-semibold text-indigo-700 truncate mb-2">{item.formTitle || item.clientName}</h3>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 items-center">
                        <span className="flex items-center">
                          <MapPin className="w-3 h-3 mr-1" /> 
                          {item.clientName || 'Cliente não informado'}
                        </span>
                        <span className="flex items-center">
                           <User className="w-3 h-3 mr-1" />
                           {getDisplayName(item.evaluatorName, item.evaluatorNickname)}
                        </span>
                        {item.score !== undefined && item.score !== null && (
                          <span className="flex items-center text-purple-600 font-medium">
                            <Award className="w-3 h-3 mr-1" />
                            {item.score} pts
                          </span>
                        )}
                        {presencaScore !== null && (
                          <span className="flex items-center text-green-700 font-medium border-l border-slate-200 pl-3 ml-3">
                            <CheckCircle className="w-3 h-3 mr-1.5" />
                            Pilar Presença: <b className="ml-1">{presencaScore}</b>
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex-shrink-0 text-left lg:text-right">
                      <Badge className={`${getStatusBadge(item.status)} mb-2`}>
                        {isCustomFormResponseList ? 'Enviada' : item.status}
                      </Badge>
                      <p className="text-xs text-slate-500 flex items-center lg:justify-end">
                        <Clock className="w-3 h-3 mr-1" />
                        {item.evaluationDate ? format(parseISO(item.evaluationDate), 'dd/MM/yy HH:mm', { locale: ptBR }) : 'N/A'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                    {item.formTitle && (
                      <p className="text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded-md flex items-center">
                        <FileText className="w-3 h-3 mr-1.5 text-slate-500" />
                        Formulário: <span className="font-medium ml-1">{item.formTitle}</span>
                      </p>
                    )}
                    <div className="flex items-center gap-2 ml-auto">
                      {isCustomFormResponseList && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setChatEvaluation(item)}
                          className="text-violet-600 hover:text-violet-800 hover:bg-violet-50 h-auto py-1.5 px-3 text-xs gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Perguntar à IA
                        </Button>
                      )}
                       <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => onViewDetails(item)} 
                        className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 h-auto py-1.5 px-3 text-xs"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1.5" /> Ver Detalhes
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );

  // MOBILE VIEW
  const MobileView = () => (
    <div className="md:hidden space-y-3 mt-4">
      {evaluations.map(item => {
        let presencaScore = null;
        if (item.formTitle === "Rota Estratégica Trade - Execução (4P`s FDS)" && item.custom_form_responses) {
          const presencaResponse = item.custom_form_responses.find(
            resp => resp.question_text === "- Presença: Quantos SKU's obrigatórios referente ao canal, preencha com a pontuação atingida pela FDS (Pilar Presença)"
          );
          if (presencaResponse?.answer) presencaScore = presencaResponse.answer;
        }

        const statusLabel = isCustomFormResponseList ? 'Enviada' : item.status;
        const statusClass = getStatusBadge(statusLabel);

        return (
          <div key={item.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-purple-500 to-indigo-500" />
            <div className="p-4">
              {/* Título + badge */}
              <div className="flex items-start justify-between gap-2 mb-3">
                <p className="font-bold text-sm text-slate-800 flex-1 leading-snug">{item.formTitle || item.clientName}</p>
                <span className={`flex-shrink-0 text-[9px] font-bold px-2 py-0.5 rounded-full border ${statusClass}`}>
                  {statusLabel}
                </span>
              </div>

              {/* Dados */}
              <div className="space-y-1.5 text-xs text-slate-500 mb-3">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span className="truncate">{item.clientName || 'N/A'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span className="truncate">{getDisplayName(item.evaluatorName, item.evaluatorNickname) || 'N/A'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span>{item.evaluationDate ? format(parseISO(item.evaluationDate), 'dd/MM/yy HH:mm', { locale: ptBR }) : 'N/A'}</span>
                </div>
                {presencaScore !== null && (
                  <div className="flex items-center gap-2 pt-1.5 border-t border-slate-100 mt-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-green-500 shrink-0" />
                    <span className="text-green-700 font-medium">Presença: <b>{presencaScore}</b></span>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-50">
                <div>
                  <p className="text-[10px] text-slate-400">Score</p>
                  <p className="font-extrabold text-base text-purple-700 leading-tight">
                    {item.score !== undefined && item.score !== null ? `${item.score} pts` : '—'}
                  </p>
                </div>
                <div className="flex gap-2">
                  {isCustomFormResponseList && (
                    <Button variant="outline" size="sm" onClick={() => setChatEvaluation(item)}
                      className="rounded-xl text-violet-600 border-violet-200 hover:bg-violet-50 gap-1 text-xs px-2.5 h-8">
                      <MessageCircle className="w-3.5 h-3.5" /> IA
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => onViewDetails(item)}
                    className="rounded-xl text-purple-600 border-purple-200 hover:bg-purple-50 gap-1 text-xs px-2.5 h-8">
                    <Eye className="w-3.5 h-3.5" /> Detalhes
                  </Button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      <MobileView />
      <DesktopView />
      <FeedbackAIChat
        isOpen={!!chatEvaluation}
        onClose={() => setChatEvaluation(null)}
        evaluation={chatEvaluation}
      />
    </>
  );
};

export default EvaluationTable;