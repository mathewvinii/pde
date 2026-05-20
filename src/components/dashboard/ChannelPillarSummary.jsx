import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Award, TrendingUp, TrendingDown } from 'lucide-react';
import { Progress } from "@/components/ui/progress";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { motion } from 'framer-motion';

const ChannelPillarSummary = ({ evaluations, colors }) => {
  const approvedEvaluations = evaluations.filter(e => e.status === 'Aprovada');

  const pillarPerformance = React.useMemo(() => {
    const pillarData = {};
    approvedEvaluations.forEach(ev => {
      ev.criteria_results?.forEach(cr => {
        if (!cr.pillar) return;
        if (!pillarData[cr.pillar]) {
          pillarData[cr.pillar] = {
            name: cr.pillar,
            totalWeight: 0,
            achievedWeight: 0,
            evaluationCount: 0, // Contar avaliações que incluem este pilar
          };
        }
        // Só contar uma vez por avaliação que tenha este pilar
        // (esta lógica pode precisar de ajuste se uma avaliação puder ter múltiplos critérios do mesmo pilar e quisermos somar todos)
        // Para simplificar, vamos assumir que cada pilar tem um score implícito pela média dos seus critérios.
        // O ideal seria que a `Evaluation` tivesse um `pillarScores` ou algo assim.
        // Por ora, vamos usar o `score` da avaliação como proxy ou calcular uma média.
      });
    });

    // Calcular Média de Pontuação por Pilar (simulado, idealmente viria de dados mais granulares)
    const pillarScores = {};
    approvedEvaluations.forEach(ev => {
      ev.criteria_results?.forEach(cr => {
        if (!cr.pillar) return;
        if (!pillarScores[cr.pillar]) {
          pillarScores[cr.pillar] = { totalScore: 0, count: 0 };
        }
        pillarScores[cr.pillar].totalScore += (ev.score || 0); // Usando score geral da avaliação
        pillarScores[cr.pillar].count += 1;
      });
    });
    
    return Object.entries(pillarScores)
      .map(([pillar, data]) => ({
        name: pillar,
        averageScore: data.count > 0 ? parseFloat((data.totalScore / data.count).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.averageScore - a.averageScore);
      
  }, [approvedEvaluations]);


  const rankedChannels = React.useMemo(() => {
    const channelScores = {};
    approvedEvaluations.forEach(ev => {
      if (!ev.channel) return;
      if (!channelScores[ev.channel]) {
        channelScores[ev.channel] = { totalScore: 0, count: 0 };
      }
      channelScores[ev.channel].totalScore += (ev.score || 0);
      channelScores[ev.channel].count += 1;
    });

    return Object.entries(channelScores)
      .map(([channel, data]) => ({
        name: channel,
        averageScore: data.count > 0 ? parseFloat((data.totalScore / data.count).toFixed(1)) : 0,
        evaluationCount: data.count
      }))
      .sort((a, b) => b.averageScore - a.averageScore)
      .slice(0, 5); // Top 5
  }, [approvedEvaluations]);
  
  const chartColors = colors || ['#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#00C49F'];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
      >
      <Card className="bg-white rounded-xl shadow-xl h-full transform hover:scale-[1.01] transition-transform duration-300">
        <CardHeader className="border-b border-slate-200 bg-slate-50/50">
          <CardTitle className="text-lg font-semibold text-slate-800 flex items-center">
            <Award className="w-5 h-5 mr-2 text-amber-500" /> Ranking de Canais (Top 5 por Média de Pontuação)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 md:p-6">
          {rankedChannels.length > 0 ? rankedChannels.map((channel, index) => (
            <div key={channel.name} className="mb-3 last:mb-0">
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm font-medium text-slate-700 truncate max-w-[60%]">{index+1}. {channel.name}</span>
                <span className="text-sm font-semibold" style={{color: chartColors[index % chartColors.length]}}>{channel.averageScore}%</span>
              </div>
              <Progress value={channel.averageScore} className="h-2.5 rounded-full" indicatorClassName="rounded-full" style={{'--indicator-color': chartColors[index % chartColors.length]}}/>
              <p className="text-xs text-slate-500 text-right mt-0.5">{channel.evaluationCount} avaliações</p>
            </div>
          )) : <p className="text-slate-500 text-sm text-center py-4">Sem dados suficientes para o ranking de canais.</p>}
        </CardContent>
      </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
      <Card className="bg-white rounded-xl shadow-xl h-full transform hover:scale-[1.01] transition-transform duration-300">
        <CardHeader className="border-b border-slate-200 bg-slate-50/50">
          <CardTitle className="text-lg font-semibold text-slate-800">Média de Pontuação por Pilar</CardTitle>
        </CardHeader>
        <CardContent className="p-4 md:p-6 h-[300px] md:h-auto">
          {pillarPerformance.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pillarPerformance} layout="vertical" margin={{ top: 5, right: 25, left: 10, bottom: 5 }}>
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} stroke="#64748b" />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#475569' }} width={100} stroke="#64748b"/>
                <Tooltip
                    formatter={(value) => [`${value}%`, "Média"]}
                    cursor={{ fill: 'rgba(238, 242, 255, 0.7)' }}
                    contentStyle={{ backgroundColor: 'white', borderRadius: '0.5rem', borderColor: '#e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}}
                    labelStyle={{ fontWeight: 'bold', color: '#334155' }}
                />
                <Bar dataKey="averageScore" name="Pontuação Média" barSize={20} radius={[0, 4, 4, 0]}>
                  {pillarPerformance.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={chartColors[index % chartColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-slate-500 text-sm text-center py-4">Sem dados suficientes para análise de pilares.</p>}
        </CardContent>
      </Card>
      </motion.div>
    </div>
  );
};

export default ChannelPillarSummary;