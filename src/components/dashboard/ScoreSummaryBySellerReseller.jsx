import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, Cell, CartesianGrid } from 'recharts'; // Adicionado CartesianGrid
import { Users, Building, BarChartBig } from 'lucide-react';
import { motion } from 'framer-motion';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";

const ScoreSummaryBySellerReseller = ({ evaluations }) => {
  const sellerSummary = React.useMemo(() => {
    const sellers = {};
    evaluations.filter(e => e.status === 'Aprovada').forEach(e => {
      if (!e.evaluatorName) return;
      if (!sellers[e.evaluatorName]) {
        sellers[e.evaluatorName] = { name: e.evaluatorName, totalScore: 0, count: 0 };
      }
      sellers[e.evaluatorName].totalScore += e.score || 0;
      sellers[e.evaluatorName].count += 1;
    });
    return Object.values(sellers)
      .map(s => ({
        name: s.name,
        averageScore: s.count > 0 ? parseFloat((s.totalScore / s.count).toFixed(1)) : 0,
        evaluationCount: s.count,
      }))
      .sort((a, b) => b.averageScore - a.averageScore)
      .slice(0, 7); // Top 7 for table
  }, [evaluations]);

  const resellerSummary = React.useMemo(() => {
    const resellers = {};
    evaluations.filter(e => e.status === 'Aprovada').forEach(e => {
      if (!e.resaleName) return;
      if (!resellers[e.resaleName]) {
        resellers[e.resaleName] = { name: e.resaleName, totalScoreSum: 0, count: 0 };
      }
      resellers[e.resaleName].totalScoreSum += e.score || 0; // Soma das pontuações
      resellers[e.resaleName].count += 1;
    });
    return Object.values(resellers)
      .map(r => ({
        name: r.name,
        totalScoreSum: r.totalScoreSum,
        averageScore: r.count > 0 ? parseFloat((r.totalScoreSum / r.count).toFixed(1)) : 0, // Média para tooltip
      }))
      .sort((a, b) => b.totalScoreSum - a.totalScoreSum)
      .slice(0, 7); // Top 7 for chart
  }, [evaluations]);
  
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
  };

  return (
    <motion.div className="grid grid-cols-1 lg:grid-cols-2 gap-4" variants={cardVariants} initial="hidden" animate="visible">
      <Card className="bg-white rounded-xl shadow-lg overflow-hidden">
        <CardHeader className="border-b border-slate-200 py-3 px-4">
          <CardTitle className="text-sm font-semibold text-slate-800 flex items-center">
            <Users className="w-5 h-5 mr-2 text-teal-500" /> Desempenho por Vendedor
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {sellerSummary.length === 0 && <p className="text-xs text-slate-500 p-4">Nenhum dado.</p>}
          {sellerSummary.length > 0 && (
            <ScrollArea className="h-[220px]">
              <Table>
                <TableHeader className="bg-slate-50 sticky top-0">
                  <TableRow>
                    <TableHead className="pl-3 text-xs">Vendedor</TableHead>
                    <TableHead className="text-center text-xs">Aval.</TableHead>
                    <TableHead className="text-right pr-3 text-xs">Média</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sellerSummary.map((seller, index) => (
                    <TableRow key={seller.name + index} className="hover:bg-slate-50/50">
                      <TableCell className="font-medium text-slate-700 pl-3 py-2 text-xs truncate max-w-[120px]">{seller.name}</TableCell>
                      <TableCell className="text-center text-slate-600 py-2 text-xs">{seller.evaluationCount}</TableCell>
                      <TableCell className="text-right font-semibold text-teal-600 pr-3 py-2 text-xs">{seller.averageScore}%</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <Card className="bg-white rounded-xl shadow-lg overflow-hidden">
        <CardHeader className="border-b border-slate-200 py-3 px-4">
          <CardTitle className="text-sm font-semibold text-slate-800 flex items-center">
            <Building className="w-5 h-5 mr-2 text-sky-500" /> Pontos por Revenda
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 h-[220px]">
          {resellerSummary.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={resellerSummary} margin={{ top: 5, right: 5, left: -25, bottom: 35 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="name" 
                  angle={-25} 
                  textAnchor="end" 
                  height={40} 
                  interval={0} 
                  tick={{ fontSize: 9 }}
                />
                <YAxis tick={{ fontSize: 9 }} />
                <Tooltip 
                  formatter={(value, name, props) => [`${value} pts`, "Total"]}
                  contentStyle={{ backgroundColor: 'white', borderRadius: '0.5rem', fontSize: 11 }}
                />
                <Bar dataKey="totalScoreSum" fill="#38bdf8" radius={[4, 4, 0, 0]} barSize={18}>
                  {resellerSummary.map((entry, index) => (
                    <Cell key={`cell-reseller-${index}`} fill={index % 2 === 0 ? '#0ea5e9' : '#38bdf8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-500 text-xs">
              Sem dados.
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default ScoreSummaryBySellerReseller;