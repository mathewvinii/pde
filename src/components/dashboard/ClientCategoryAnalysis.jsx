import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts';
import { Star, Users, Percent } from 'lucide-react';
import { motion } from 'framer-motion';

const ClientCategoryAnalysis = ({ evaluations, clientCategories, colors }) => {
  const categoryData = React.useMemo(() => {
    // Simulação: Se 'clientType' for a categoria. Ajuste conforme necessário.
    const categories = clientCategories || ['DIAMANTE', 'OURO', 'PRATA', 'BRONZE', 'INOX'];
    const data = categories.map(categoryName => {
      const categoryEvals = evaluations.filter(e => e.clientType === categoryName && e.status === 'Aprovada');
      const totalClients = categoryEvals.length;
      const totalScore = categoryEvals.reduce((sum, e) => sum + (e.score || 0), 0);
      // Simulação de execução correta: número de critérios concluídos.
      // Isso exigiria acesso aos criteria_results. Por ora, simular com base no score.
      const correctExecutionCount = categoryEvals.filter(e => e.score >= 80).length; 

      return {
        name: categoryName,
        clientCount: totalClients,
        averageScore: totalClients > 0 ? parseFloat((totalScore / totalClients).toFixed(1)) : 0,
        executionPercentage: totalClients > 0 ? parseFloat(((correctExecutionCount / totalClients) * 100).toFixed(1)) : 0,
      };
    }).filter(cat => cat.clientCount > 0); // Mostrar apenas categorias com clientes

    return data;
  }, [evaluations, clientCategories]);
  
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
  };

  return (
    <motion.div variants={cardVariants} initial="hidden" animate="visible">
    <Card className="bg-white rounded-xl shadow-lg overflow-hidden h-full">
      <CardHeader className="border-b border-slate-200 py-3 px-4">
        <CardTitle className="text-sm font-semibold text-slate-800 flex items-center">
          <Star className="w-5 h-5 mr-2 text-blue-500" /> Análise por Categoria
        </CardTitle>
      </CardHeader>
      <CardContent className="p-3">
        {categoryData.length === 0 && <p className="text-xs text-slate-500">Nenhum dado.</p>}
        {categoryData.length > 0 && (
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={60}
                  fill="#8884d8"
                  dataKey="clientCount"
                  nameKey="name"
                  label={({ name, percent }) => `${name.substring(0,3)} ${(percent * 100).toFixed(0)}%`}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, name) => [value, name]} contentStyle={{ fontSize: 11 }}/>
                <Legend iconType="circle" wrapperStyle={{fontSize: "10px"}}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
    </motion.div>
  );
};

export default ClientCategoryAnalysis;