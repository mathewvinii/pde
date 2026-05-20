import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

// Componente memoizado para performance
const ClientPerformance = React.memo(({ allEvaluations, filteredEvaluations }) => {
  const performanceData = useMemo(() => {
    // Agrupar por cliente e pegar a avaliação mais recente
    const clientsMap = new Map();
    
    filteredEvaluations.forEach(evaluation => {
      const clientKey = evaluation.clientId;
      const existing = clientsMap.get(clientKey);
      
      if (!existing || new Date(evaluation.evaluationDate) > new Date(existing.evaluationDate)) {
        clientsMap.set(clientKey, evaluation);
      }
    });
    
    const clients = Array.from(clientsMap.values());
    
    // Categorizar clientes por performance
    const excellent = clients.filter(c => c.score >= 90);
    const good = clients.filter(c => c.score >= 70 && c.score < 90);
    const needsImprovement = clients.filter(c => c.score >= 50 && c.score < 70);
    const critical = clients.filter(c => c.score < 50);
    
    return {
      excellent,
      good,
      needsImprovement,
      critical,
      totalClients: clients.length
    };
  }, [filteredEvaluations]);

  if (performanceData.totalClients === 0) {
    return (
      <Card className="bg-white rounded-lg shadow">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-700 flex items-center">
            <Users className="w-5 h-5 mr-2" />
            Performance dos Clientes
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <p className="text-gray-500">Nenhuma avaliação encontrada</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white rounded-lg shadow-lg">
      <CardHeader className="py-3 px-4">
        <CardTitle className="text-sm font-semibold text-gray-700 flex items-center">
          <Users className="w-4 h-4 mr-2" />
          Performance dos Clientes ({performanceData.totalClients})
        </CardTitle>
      </CardHeader>
      <CardContent className="p-3">
        <div className="grid grid-cols-4 gap-2">
          <div className="text-center p-2 bg-green-50 rounded-lg">
            <CheckCircle className="w-5 h-5 mx-auto text-green-600 mb-1" />
            <div className="text-lg font-bold text-green-700">{performanceData.excellent.length}</div>
            <span className="text-[10px] text-green-600">90%+ Excelente</span>
          </div>
          
          <div className="text-center p-2 bg-blue-50 rounded-lg">
            <CheckCircle className="w-5 h-5 mx-auto text-blue-600 mb-1" />
            <div className="text-lg font-bold text-blue-700">{performanceData.good.length}</div>
            <span className="text-[10px] text-blue-600">70-89% Bom</span>
          </div>
          
          <div className="text-center p-2 bg-yellow-50 rounded-lg">
            <Clock className="w-5 h-5 mx-auto text-yellow-600 mb-1" />
            <div className="text-lg font-bold text-yellow-700">{performanceData.needsImprovement.length}</div>
            <span className="text-[10px] text-yellow-600">50-69% Atenção</span>
          </div>
          
          <div className="text-center p-2 bg-red-50 rounded-lg">
            <AlertTriangle className="w-5 h-5 mx-auto text-red-600 mb-1" />
            <div className="text-lg font-bold text-red-700">{performanceData.critical.length}</div>
            <span className="text-[10px] text-red-600">&lt;50% Crítico</span>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-3 mt-4">
          <div>
            <h4 className="text-xs font-semibold text-green-700 mb-2">Top 5 Clientes</h4>
            <div className="space-y-1">
              {[...performanceData.excellent, ...performanceData.good]
                .sort((a, b) => b.score - a.score)
                .slice(0, 5)
                .map((client) => (
                  <div key={client.clientId} className="flex justify-between items-center p-1.5 bg-green-50 rounded text-xs">
                    <div className="min-w-0 flex-1">
                      <span className="font-medium block truncate">{client.clientName}</span>
                      <span className="text-[10px] text-gray-500">{client.channel}</span>
                    </div>
                    <Badge className="bg-green-100 text-green-700 text-[10px] ml-1">{client.score}%</Badge>
                  </div>
                ))}
            </div>
          </div>
          
          <div>
            <h4 className="text-xs font-semibold text-red-700 mb-2">Precisam Atenção</h4>
            <div className="space-y-1">
              {[...performanceData.critical, ...performanceData.needsImprovement]
                .sort((a, b) => a.score - b.score)
                .slice(0, 5)
                .map((client) => (
                  <div key={client.clientId} className="flex justify-between items-center p-1.5 bg-red-50 rounded text-xs">
                    <div className="min-w-0 flex-1">
                      <span className="font-medium block truncate">{client.clientName}</span>
                      <span className="text-[10px] text-gray-500">{client.channel}</span>
                    </div>
                    <Badge className="bg-red-100 text-red-700 text-[10px] ml-1">{client.score}%</Badge>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

export default ClientPerformance;