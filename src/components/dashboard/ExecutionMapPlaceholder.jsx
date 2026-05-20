import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, AlertTriangle } from 'lucide-react';

const ExecutionMapPlaceholder = ({ evaluations }) => {
  // Simula pontos no mapa com base nas avaliações aprovadas do mês vigente
  const currentMonthEvaluations = evaluations.filter(e => {
    const evalDate = new Date(e.evaluationDate);
    const today = new Date();
    return e.status === 'Aprovada' && 
           evalDate.getMonth() === today.getMonth() && 
           evalDate.getFullYear() === today.getFullYear() &&
           e.clientLatitude && e.clientLongitude;
  });

  const getPinColor = (status) => {
    if (status === 'Aprovada') return 'text-green-500';
    if (status === 'Pendente') return 'text-yellow-500';
    if (status === 'Reprovada') return 'text-red-500';
    return 'text-gray-500';
  }

  return (
    <Card className="bg-white rounded-lg shadow">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-700">Mapa de Execução (Mês Vigente - Aprovadas)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="bg-gray-200 h-80 rounded-md flex flex-col items-center justify-center relative overflow-hidden">
          {currentMonthEvaluations.length > 0 ? (
            // Super simplified "map" visualization
            <div className="w-full h-full p-4 grid grid-cols-5 gap-2 relative">
              {currentMonthEvaluations.slice(0, 25).map((ev, index) => (
                <div 
                  key={ev.id || index} 
                  className="flex flex-col items-center justify-center tooltip"
                  title={`${ev.clientName}\nLat: ${ev.clientLatitude?.toFixed(2)}, Lon: ${ev.clientLongitude?.toFixed(2)}`}
                >
                  <MapPin className={`w-6 h-6 ${getPinColor(ev.status)}`} />
                  <span className="text-xs text-gray-600 truncate w-full text-center">{ev.clientName}</span>
                </div>
              ))}
            </div>
          ) : (
             <p className="text-gray-500">Nenhum cliente com avaliação aprovada este mês para exibir no mapa.</p>
          )}
          <div className="absolute bottom-2 right-2 bg-white p-2 rounded shadow text-xs text-gray-600 flex items-center">
             <AlertTriangle className="w-4 h-4 mr-1 text-orange-400" /> Visualização de mapa simplificada.
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-2 text-center">
          Nota: Esta é uma representação visual simplificada. Uma integração de mapa real (ex: Google Maps, Leaflet) seria necessária para funcionalidade completa.
        </p>
      </CardContent>
    </Card>
  );
};

export default ExecutionMapPlaceholder;