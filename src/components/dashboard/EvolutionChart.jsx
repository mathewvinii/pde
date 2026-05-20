import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, BarChart, Bar } from 'recharts';
import { format, startOfWeek, startOfMonth, parseISO, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const EvolutionChart = ({ evaluations, timeGroup = 'month' /* 'week' or 'month' */ }) => {
  const approvedEvaluations = evaluations.filter(e => e.status === 'Aprovada' && isValid(parseISO(e.evaluationDate)));

  const data = approvedEvaluations.reduce((acc, curr) => {
    const date = parseISO(curr.evaluationDate);
    let key;
    if (timeGroup === 'week') {
      key = format(startOfWeek(date, { locale: ptBR }), 'dd/MM/yyyy');
    } else { // month
      key = format(startOfMonth(date), 'MMM/yy', { locale: ptBR });
    }
    
    if (!acc[key]) {
      acc[key] = { name: key, Aprovadas: 0 };
    }
    acc[key].Aprovadas += 1;
    return acc;
  }, {});

  const chartData = Object.values(data).sort((a, b) => {
    // Basic sort for month/year or week
    const parseKey = (keyStr) => {
        if (timeGroup === 'week') {
            const [day, month, year] = keyStr.split('/');
            return new Date(year, month -1, day);
        }
        // For MMM/yy format - simplistic sort, might need better parsing for robust sorting
        const [monthStr, yearAbbr] = keyStr.split('/');
        const monthIndex = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'].indexOf(monthStr.toLowerCase());
        return new Date(`20${yearAbbr}`, monthIndex, 1);
    }
    return parseKey(a.name) - parseKey(b.name);
  });

  return (
    <Card className="bg-white rounded-lg shadow">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-700">Evolução de Avaliações Aprovadas (por {timeGroup === 'week' ? 'Semana' : 'Mês'})</CardTitle>
      </CardHeader>
      <CardContent className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip formatter={(value) => [value, "Aprovadas"]} />
            <Legend wrapperStyle={{ fontSize: "14px" }} />
            <Bar dataKey="Aprovadas" fill="#8884d8" barSize={30} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

export default EvolutionChart;