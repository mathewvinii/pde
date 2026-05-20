import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { List, CheckCircle, Clock, User, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const RecentEvaluationsSummary = ({ evaluations }) => {
  // Pegar as 5 últimas avaliações aprovadas (já vêm ordenadas por data da query)
  const recentEvals = evaluations.filter(e => e.status === 'Aprovada').slice(0, 5);

  const getPillarWeakness = (criteriaResults) => {
    if (!criteriaResults || criteriaResults.length === 0) return "N/A";
    const pillarScores = {};
    criteriaResults.forEach(cr => {
      if (!pillarScores[cr.pillar]) {
        pillarScores[cr.pillar] = { totalWeight: 0, achievedWeight: 0 };
      }
      pillarScores[cr.pillar].totalWeight += (cr.weight || 0);
      if (cr.is_completed) {
        pillarScores[cr.pillar].achievedWeight += (cr.weight || 0);
      }
    });
    
    let weakestPillar = "N/A";
    let minScore = 101; // Maior que o máximo possível

    for (const pillar in pillarScores) {
      const score = pillarScores[pillar].totalWeight > 0 ? 
                    (pillarScores[pillar].achievedWeight / pillarScores[pillar].totalWeight) * 100 : 100;
      if (score < minScore) {
        minScore = score;
        weakestPillar = pillar;
      }
    }
    return weakestPillar !== "N/A" && minScore < 100 ? weakestPillar : "Nenhum (100%)";
  };
  
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
  };

  const listItemVariants = (index) => ({
    hidden: { opacity: 0, x: -10 },
    visible: { opacity: 1, x: 0, transition: { delay: index * 0.1 } }
  });

  return (
    <motion.div variants={cardVariants} initial="hidden" animate="visible">
    <Card className="bg-white rounded-xl shadow-lg overflow-hidden">
      <CardHeader className="border-b border-slate-200 py-3 px-4">
        <CardTitle className="text-sm font-semibold text-slate-800 flex items-center">
          <List className="w-5 h-5 mr-2 text-indigo-500" /> Últimas Avaliações (Top 5)
        </CardTitle>
      </CardHeader>
      <CardContent className="p-3">
        {recentEvals.length === 0 && <p className="text-xs text-slate-500 py-2">Nenhuma avaliação recente.</p>}
        <ScrollArea className="h-[200px]">
          {recentEvals.map((ev, index) => (
            <div 
              key={ev.id} 
              className="flex items-center justify-between py-2 border-b border-slate-100 last:border-b-0"
            >
              <div className="flex items-center min-w-0 flex-1">
                <Avatar className="h-7 w-7 mr-2 flex-shrink-0">
                    <AvatarFallback className={`text-[10px] ${ev.score >= 70 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                        {ev.score}%
                    </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-700 truncate">{ev.clientName}</p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {ev.evaluatorName}
                  </p>
                </div>
              </div>
              <div className="text-right flex-shrink-0 ml-2">
                 <p className="text-[10px] text-slate-500">
                    {format(parseISO(ev.evaluationDate), 'dd/MM HH:mm', { locale: ptBR })}
                 </p>
                 <Badge variant="outline" className="text-[10px] text-orange-600 border-orange-300 bg-orange-50 px-1">
                    {getPillarWeakness(ev.criteria_results)}
                 </Badge>
              </div>
            </div>
          ))}
        </ScrollArea>
      </CardContent>
    </Card>
    </motion.div>
  );
};

export default RecentEvaluationsSummary;