import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar, CheckCircle, TrendingUp, MapPin, ChevronRight, Target, Award } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function DashboardPromotor() {
  const [user, setUser] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [agendas, setAgendas] = useState([]);
  const [loading, setLoading] = useState(true);

  const today = format(new Date(), "yyyy-MM-dd");
  const currentMonth = format(new Date(), "yyyy-MM");

  useEffect(() => {
    const load = async () => {
      try {
        const me = await base44.auth.me();
        setUser(me);
        const [evals, ags] = await Promise.all([
          base44.entities.Evaluation.filter({ evaluatorName: me.full_name }),
          base44.entities.Agenda.filter({ promoterId: me.id }),
        ]);
        setEvaluations(evals);
        setAgendas(ags);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const todayAgendas = agendas.filter(a => a.scheduledDate === today);
  const monthEvals = evaluations.filter(e => e.evaluationDate?.startsWith(currentMonth));
  const completedToday = todayAgendas.filter(a => a.status === "Concluído").length;
  const avgScore = monthEvals.length > 0
    ? Math.round(monthEvals.reduce((s, e) => s + (e.score || 0), 0) / monthEvals.length)
    : 0;

  // Chart: last 4 months avg score
  const chartData = Array.from({ length: 4 }, (_, i) => {
    const d = subMonths(new Date(), 3 - i);
    const key = format(d, "yyyy-MM");
    const evs = evaluations.filter(e => e.evaluationDate?.startsWith(key));
    return {
      month: format(d, "MMM", { locale: ptBR }),
      score: evs.length > 0 ? Math.round(evs.reduce((s, e) => s + (e.score || 0), 0) / evs.length) : 0,
    };
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin" style={{ borderColor: '#2563EB', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Bom dia";
    if (h < 18) return "Boa tarde";
    return "Boa noite";
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Hero */}
      <div className="px-4 pt-8 pb-6 text-white" style={{ background: '#2563EB' }}>
         <p className="text-white/70 text-sm">{greeting()},</p>
         <h1 className="text-xl font-bold mt-1">{user?.full_name?.split(" ")[0] || "Promotor"}</h1>
         <p className="text-white/60 text-xs mt-1">{format(new Date(), "EEEE, dd 'de' MMMM", { locale: ptBR })}</p>
       </div>

      <div className="px-4 -mt-4 space-y-4">
        {/* KPIs 2x2 */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Visitas hoje", value: todayAgendas.length, sub: `${completedToday} concluídas`, icon: Calendar, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "Avaliações no mês", value: monthEvals.length, sub: "este mês", icon: CheckCircle, color: "text-green-600", bg: "bg-green-50" },
            { label: "Score médio", value: `${avgScore}%`, sub: "este mês", icon: Target, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "Total avaliações", value: evaluations.length, sub: "histórico", icon: Award, color: "text-amber-600", bg: "bg-amber-50" },
          ].map(kpi => (
            <div key={kpi.label} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
              <div className={`w-8 h-8 ${kpi.bg} rounded-xl flex items-center justify-center mb-2`}>
                <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
              <p className="text-xl font-bold text-slate-800">{kpi.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{kpi.label}</p>
              <p className="text-[10px] text-slate-400">{kpi.sub}</p>
            </div>
          ))}
        </div>

        {/* Today's clients */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-700 text-sm">Clientes de hoje</h2>
            <Link to="/AgendaDeAvaliacao" className="text-xs font-medium flex items-center gap-1" style={{ color: '#2563EB' }}>
              Ver agenda <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          {todayAgendas.length === 0 ? (
            <p className="text-xs text-slate-400 py-2">Nenhuma visita agendada para hoje</p>
          ) : (
            <div className="space-y-2">
              {todayAgendas.slice(0, 4).map(a => (
                <div key={a.id} className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${a.status === "Concluído" ? "bg-green-500" : a.status === "Em Andamento" ? "bg-yellow-500" : "bg-slate-300"}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-slate-700 truncate">{a.clientName}</p>
                    {a.clientAddress && <p className="text-[10px] text-slate-400 truncate">{a.clientAddress}</p>}
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full flex-shrink-0 ${a.status === "Concluído" ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          )}
          <Link to="/AgendaDeAvaliacao">
            <button className="w-full mt-3 text-white rounded-xl py-2 text-sm font-medium transition-colors hover:opacity-90" style={{ background: '#2563EB' }}>
              Iniciar Roteiro
            </button>
          </Link>
        </div>

        {/* Score Chart */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4" style={{ color: '#2563EB' }} />
            <h2 className="font-semibold text-slate-700 text-sm">Score médio por mês</h2>
          </div>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} domain={[0, 100]} />
              <Tooltip formatter={(v) => [`${v}%`, "Score"]} />
              <Bar dataKey="score" fill="#2563EB" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}