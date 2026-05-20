import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { format, isToday, isTomorrow, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { MapPin, CheckCircle, Clock, AlertCircle, ChevronRight, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import PromoterGPSValidation from "@/components/promoter/PromoterGPSValidation";
import PromoterActivitiesModal from "@/components/promoter/PromoterActivitiesModal";

const statusConfig = {
  "Agendado": { color: "bg-blue-100 text-blue-700", icon: Clock },
  "Em Andamento": { color: "bg-yellow-100 text-yellow-700", icon: AlertCircle },
  "Concluído": { color: "bg-green-100 text-green-700", icon: CheckCircle },
  "Cancelado": { color: "bg-red-100 text-red-700", icon: AlertCircle },
};

export default function AgendaDeAvaliacao() {
  const [agendas, setAgendas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [gpsItem, setGpsItem] = useState(null);
  const [gpsToleranceRadius, setGpsToleranceRadius] = useState(100);
  const [activitiesItem, setActivitiesItem] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      try {
        const me = await base44.auth.me();
        setUser(me);
        const data = await base44.entities.Agenda.filter({ promoterId: me.id });
        setAgendas(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleGpsItemClick = async (item) => {
    setGpsItem(item);
    try {
      const client = await base44.entities.Client.get(item.clientId);
      if (client?.revendaId) {
        const revenda = await base44.entities.Revenda.get(client.revendaId);
        setGpsToleranceRadius(revenda?.gpsToleranceRadius || 100);
      }
    } catch (e) {
      console.error(e);
      setGpsToleranceRadius(100);
    }
  };

  const getDays = () => {
    const days = [];
    const today = new Date();
    for (let i = -1; i <= 5; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      days.push(format(d, "yyyy-MM-dd"));
    }
    return days;
  };

  const filtered = agendas.filter(a => a.scheduledDate === selectedDate);

  const handleGPSValidated = (isValid) => {
    if (isValid && gpsItem) {
      navigate(`/AvaliacaoPromotor?clientId=${gpsItem.clientId}&agendaId=${gpsItem.id}`);
      setGpsItem(null);
    }
  };

  const handleEvaluationComplete = (item) => {
    setActivitiesItem(item);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-4 pt-6 pb-4">
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="w-5 h-5 text-purple-600" />
          <h1 className="text-lg font-bold text-slate-800">Agenda de Avaliação</h1>
        </div>

        {/* Day Selector */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {getDays().map(day => {
            const d = parseISO(day);
            const isSelected = day === selectedDate;
            const label = isToday(d) ? "Hoje" : isTomorrow(d) ? "Amanhã" : format(d, "EEE", { locale: ptBR });
            const count = agendas.filter(a => a.scheduledDate === day).length;
            return (
              <button
                key={day}
                onClick={() => setSelectedDate(day)}
                className={`flex-shrink-0 flex flex-col items-center px-3 py-2 rounded-2xl text-xs font-medium transition-all ${
                  isSelected
                    ? "bg-purple-600 text-white shadow-md"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <span className="capitalize">{label}</span>
                <span className="text-[10px] mt-0.5 opacity-70">{format(d, "dd/MM")}</span>
                {count > 0 && (
                  <span className={`mt-1 w-4 h-4 rounded-full text-[9px] flex items-center justify-center font-bold ${
                    isSelected ? "bg-white/30 text-white" : "bg-purple-100 text-purple-700"
                  }`}>{count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* List */}
      <div className="px-4 py-4 space-y-3">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <Calendar className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Nenhuma visita agendada para este dia</p>
          </div>
        ) : (
          filtered.map(item => {
            const StatusIcon = statusConfig[item.status]?.icon || Clock;
            return (
              <div key={item.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 truncate">{item.clientName || "Cliente"}</p>
                    {item.clientAddress && (
                      <div className="flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                        <p className="text-xs text-slate-500 truncate">{item.clientAddress}</p>
                      </div>
                    )}
                  </div>
                  <Badge className={`text-xs flex-shrink-0 ${statusConfig[item.status]?.color || "bg-slate-100 text-slate-600"}`}>
                    <StatusIcon className="w-3 h-3 mr-1" />
                    {item.status}
                  </Badge>
                </div>

                {item.status !== "Concluído" && item.status !== "Cancelado" && (
                  <>
                    <Button
                       className="w-full mt-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl h-9 text-sm"
                       onClick={() => handleGpsItemClick(item)}
                     >
                       Iniciar Avaliação
                       <ChevronRight className="w-4 h-4 ml-1" />
                     </Button>

                    {gpsItem?.id === item.id && (
                       <div className="mt-3">
                         <PromoterGPSValidation
                           client={{ id: item.clientId, fantasyName: item.clientName, latitude: item.clientLatitude, longitude: item.clientLongitude }}
                           revenda={{ 
                             gpsRequired: item.clientGpsRequired !== false, 
                             gpsToleranceRadius: gpsToleranceRadius
                           }}
                           onValidated={handleGPSValidated}
                         />
                        <button
                          onClick={() => setGpsItem(null)}
                          className="w-full mt-2 text-xs text-slate-400 hover:text-slate-600 py-1"
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </>
                )}

                {item.status === "Concluído" && !item.activitiesDone && (
                  <Button
                    variant="outline"
                    className="w-full mt-3 rounded-xl h-9 text-sm border-purple-200 text-purple-700"
                    onClick={() => handleEvaluationComplete(item)}
                  >
                    Ver Atividades do Promotor
                  </Button>
                )}
              </div>
            );
          })
        )}
      </div>



      {/* Activities Modal */}
      {activitiesItem && (
        <PromoterActivitiesModal
          client={{ id: activitiesItem.clientId, fantasyName: activitiesItem.clientName, revendaId: user?.revendaIds?.[0], state: user?.state }}
          evaluationId={activitiesItem.evaluationId}
          onClose={() => setActivitiesItem(null)}
        />
      )}
    </div>
  );
}