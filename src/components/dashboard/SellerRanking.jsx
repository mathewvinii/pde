import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, Cell, CartesianGrid } from 'recharts';
import { Award, TrendingUp, UserCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useUserNicknames } from '@/components/hooks/useUserNicknames';

const SellerRanking = ({ evaluations }) => {
  const { getDisplayName } = useUserNicknames();

  const sellerData = useMemo(() => {
    if (!evaluations?.length) return [];
    
    const sellers = {};
    evaluations.forEach(e => {
      if (!e.evaluatorName || e.status !== 'Aprovada') return;

      // SEMPRE preferir nickname, busca na tabela de usuários se não tiver
      const displayName = getDisplayName(e.evaluatorName, e.evaluatorNickname);
      if (!sellers[displayName]) {
        sellers[displayName] = {
          name: displayName,
          totalScore: 0,
          count: 0,
          approvedCount: 0,
          resaleName: e.resaleName || "N/A",
        };
      }
      sellers[displayName].totalScore += e.score || 0;
      sellers[displayName].count += 1;
      sellers[displayName].approvedCount += 1;
    });

    return Object.values(sellers)
      .map(s => ({
        ...s,
        averageScore: s.count > 0 ? parseFloat((s.totalScore / s.count).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.averageScore - a.averageScore || b.approvedCount - a.approvedCount) // Ordenar por média, depois por aprovadas
      .slice(0, 10); // Top 10
  }, [evaluations]);

  const chartData = sellerData.slice(0, 5).map(s => ({ name: s.name.split(" ")[0], "Pontuação Média": s.averageScore }));

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
  };

  return (
    <motion.div variants={cardVariants} initial="hidden" animate="visible">
      <Card className="bg-white rounded-xl shadow-lg overflow-hidden">
        <CardHeader className="border-b border-slate-200 py-3 px-4">
          <CardTitle className="text-sm font-semibold text-slate-800 flex items-center">
            <Award className="w-5 h-5 mr-2 text-yellow-500" /> Ranking de Vendedores (Top 10)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
            <div className="p-3 border-b lg:border-b-0 lg:border-r border-slate-200">
              <h4 className="text-xs font-medium text-slate-600 mb-2">Melhores Pontuações</h4>
              {sellerData.length === 0 && <p className="text-xs text-slate-500">Nenhum dado.</p>}
              <ScrollArea className="h-[200px]">
                {sellerData.map((seller, index) => (
                  <div 
                    key={seller.name} 
                    className="flex items-center justify-between py-2 border-b border-slate-100 last:border-b-0"
                  >
                    <div className="flex items-center min-w-0">
                      <Avatar className="h-7 w-7 mr-2 flex-shrink-0">
                        <AvatarFallback className="bg-slate-200 text-slate-600 text-[10px]">
                          {seller.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-700 truncate">{seller.name}</p>
                        <p className="text-[10px] text-slate-500 truncate">{seller.resaleName}</p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 ml-2">
                      <p className="text-xs font-semibold text-purple-600">{seller.averageScore}%</p>
                      <p className="text-[10px] text-slate-500">{seller.approvedCount} aval.</p>
                    </div>
                  </div>
                ))}
              </ScrollArea>
            </div>
            <div className="p-3 h-[250px]">
              <h4 className="text-xs font-medium text-slate-600 mb-2 text-center">Top 5</h4>
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 20, left: 5, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false}/>
                    <XAxis type="number" domain={[0,100]} tick={{ fontSize: 9 }} />
                    <YAxis dataKey="name" type="category" tick={{ fontSize: 9 }} width={50} />
                    <Tooltip 
                      formatter={(value) => [`${value}%`, "Média"]}
                      contentStyle={{ backgroundColor: 'white', borderRadius: '0.5rem', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', fontSize: 11 }}
                    />
                    <Bar dataKey="Pontuação Média" radius={[0, 4, 4, 0]} barSize={16}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index === 0 ? '#7c3aed' : index === 1 ? '#a78bfa' : '#c4b5fd'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-slate-500 text-xs">
                  Sem dados.
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default SellerRanking;