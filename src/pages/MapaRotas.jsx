import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Map, 
  Route, 
  Filter, 
  Search,
  RefreshCw,
  MapPin,
  Users,
  Store,
  Loader2,
  Calendar,
  Clock,
  Settings,
  BarChart3,
  Download
} from 'lucide-react';
import { Client } from '@/entities/Client';
import { Revenda } from '@/entities/Revenda';
import { Evaluation } from '@/entities/Evaluation';
import { User } from '@/entities/User';
import { JornadaVendedor } from '@/entities/JornadaVendedor';
import ClientsMap from '../components/maps/ClientsMap.jsx';
import RouteOptimizer from '../components/maps/RouteOptimizer';
import RouteScheduler from '../components/maps/RouteScheduler';
import JornadaVendedorModal from '../components/maps/JornadaVendedorModal';
import MapaAgregados from '../components/maps/MapaAgregados';
import { toast } from 'sonner';
import MapFilters from '../components/maps/MapFilters';

// ── Haversine helper ──────────────────────────────────────────────────────────
function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const diasPtBr = {
  segunda: 'Segunda', terca: 'Terça', quarta: 'Quarta',
  quinta: 'Quinta', sexta: 'Sexta', sabado: 'Sábado', domingo: 'Domingo'
};

const diaColors = {
  segunda: '#ef4444', terca: '#f59e0b', quarta: '#10b981',
  quinta: '#3b82f6', sexta: '#8b5cf6', sabado: '#ec4899', domingo: '#06b6d4'
};

// ── Nearest-neighbor sequencer ───────────────────────────────────────────────
function sortByProximity(points) {
  if (points.length < 2) return points;
  const remaining = [...points];
  const sorted = [remaining.splice(0, 1)[0]];
  while (remaining.length > 0) {
    const last = sorted[sorted.length - 1];
    let nearIdx = 0;
    let nearDist = Infinity;
    remaining.forEach((p, i) => {
      const d = haversineKm(last[0], last[1], p[0], p[1]);
      if (d < nearDist) { nearDist = d; nearIdx = i; }
    });
    sorted.push(remaining.splice(nearIdx, 1)[0]);
  }
  return sorted;
}

// ── Exportar Excel ────────────────────────────────────────────────────────────
function exportToExcel(summary) {
  const DIAS_LABEL = {
    segunda: 'Segunda', terca: 'Terça', quarta: 'Quarta',
    quinta: 'Quinta', sexta: 'Sexta', sabado: 'Sábado', domingo: 'Domingo'
  };

  const header = ['Vendedor', 'Dia da Semana', 'Qtd. Clientes', 'KM Partida → 1º Cliente', 'KM Último Cliente → Retorno', 'Deslocamento Total (km)', 'Tipo Cálculo'];

  const rows = summary.map(item => [
    item.vendedor,
    DIAS_LABEL[item.dia] || item.dia,
    item.count,
    item.kmPartida ?? '-',
    item.kmRetorno ?? '-',
    item.km,
    item.real ? 'Rodovias (Google)' : 'Estimado (linha reta)'
  ]);

  // Montar CSV (UTF-8 BOM para Excel abrir corretamente)
  const csvLines = [header, ...rows].map(row =>
    row.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(';')
  );
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `deslocamento_diario_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Calcular distância via OSRM (gratuito, sem chave) ────────────────────────
async function fetchSegmentDistance(pts) {
  if (pts.length < 2) return null;
  // OSRM aceita até ~100 pontos; fazemos chunks de 50 com overlap
  const CHUNK_SIZE = 50;
  let totalMeters = 0;
  let i = 0;
  while (i < pts.length - 1) {
    const chunk = pts.slice(i, Math.min(i + CHUNK_SIZE, pts.length));
    const coords = chunk.map(p => `${p[1]},${p[0]}`).join(';');
    try {
      const res = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${coords}?overview=false`
      );
      if (!res.ok) return null;
      const data = await res.json();
      if (data.code !== 'Ok' || !data.routes?.[0]) return null;
      totalMeters += data.routes[0].distance;
    } catch (_) {
      return null;
    }
    i += CHUNK_SIZE - 1;
  }
  return totalMeters;
}

// ── Montar grupos de vendedor+dia a partir dos clientes ───────────────────────
function buildGroups(clients, jornadas) {
  const jornadaByNome = {};
  const jornadaByUserId = {};
  (jornadas || []).forEach(j => {
    if (j.vendedorNome) jornadaByNome[j.vendedorNome] = j;
    if (j.vendedorUserId) jornadaByUserId[j.vendedorUserId] = j;
  });

  const groups = {};
  clients.forEach(c => {
    if (!c.salespersonName || !c.diaVisita) return;
    const lat = parseFloat(c.latitude);
    const lng = parseFloat(c.longitude);
    if (isNaN(lat) || isNaN(lng)) return;
    const key = `${c.salespersonName}__${c.diaVisita}`;
    if (!groups[key]) groups[key] = {
      vendedor: c.salespersonName,
      vendedorUserId: c.salespersonUserId,
      dia: c.diaVisita,
      pts: []
    };
    groups[key].pts.push([lat, lng]);
  });

  return { groups, jornadaByNome, jornadaByUserId };
}

// ── Tabela flutuante de Jornadas ──────────────────────────────────────────────
function JornadasFloatingPanel({ jornadas }) {
  const [collapsed, setCollapsed] = useState(true);

  if (!jornadas || jornadas.length === 0) return null;

  return (
    <div className="absolute bottom-6 left-2 z-[500] w-[340px] bg-white/95 backdrop-blur-sm rounded-xl shadow-xl border border-slate-200 overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-3 py-2 bg-slate-50 hover:bg-slate-100 border-b border-slate-200 transition-colors"
        onClick={() => setCollapsed(v => !v)}
      >
        <div className="flex items-center gap-2">
          <Users className="w-3.5 h-3.5" style={{ color: '#2563EB' }} />
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">Resumo das Jornadas</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium" style={{ background: '#EFF6FF', color: '#2563EB' }}>{jornadas.length}</span>
        </div>
        <span className="text-slate-400 text-xs">{collapsed ? '▲' : '▼'}</span>
      </button>

      {!collapsed && (
        <div className="overflow-y-auto max-h-[220px]">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-2 py-1.5 text-left font-semibold text-slate-500">Vendedor</th>
                <th className="px-2 py-1.5 text-center font-semibold text-slate-500">Partida</th>
                <th className="px-2 py-1.5 text-center font-semibold text-slate-500">Retorno</th>
              </tr>
            </thead>
            <tbody>
              {jornadas.map((j, i) => {
                const hasPartida = j.pontoPartidaLat && j.pontoPartidaLng;
                const hasRetorno = j.pontoRetornoLat && j.pontoRetornoLng;
                const retornoSame = hasPartida && hasRetorno &&
                  parseFloat(j.pontoPartidaLat).toFixed(4) === parseFloat(j.pontoRetornoLat).toFixed(4) &&
                  parseFloat(j.pontoPartidaLng).toFixed(4) === parseFloat(j.pontoRetornoLng).toFixed(4);

                return (
                  <tr key={i} className={`border-b border-slate-50 hover:bg-slate-50 ${i % 2 === 0 ? '' : 'bg-slate-25'}`}>
                    <td className="px-2 py-2">
                      <p className="font-medium text-slate-700 truncate max-w-[110px]">{j.vendedorNome || '—'}</p>
                      {j.revendaNome && <p className="text-[10px] text-slate-400 truncate max-w-[110px]">{j.revendaNome}</p>}
                    </td>
                    <td className="px-2 py-2 text-center">
                      {hasPartida ? (
                        <div>
                          <p className="text-[10px] font-mono text-green-700">{parseFloat(j.pontoPartidaLat).toFixed(4)}</p>
                          <p className="text-[10px] font-mono text-green-700">{parseFloat(j.pontoPartidaLng).toFixed(4)}</p>
                        </div>
                      ) : (
                        <span className="text-slate-300 text-[10px]">—</span>
                      )}
                    </td>
                    <td className="px-2 py-2 text-center">
                      {retornoSame ? (
                        <span className="text-[10px] text-blue-500 italic">= Partida</span>
                      ) : hasRetorno ? (
                        <div>
                          <p className="text-[10px] font-mono text-red-600">{parseFloat(j.pontoRetornoLat).toFixed(4)}</p>
                          <p className="text-[10px] font-mono text-red-600">{parseFloat(j.pontoRetornoLng).toFixed(4)}</p>
                        </div>
                      ) : (
                        <span className="text-slate-300 text-[10px]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Painel de Resumo Diário por Vendedor ──────────────────────────────────────
function DailyDistancePanel({ clients, jornadas }) {
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processed, setProcessed] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  // Resetar quando clientes mudam
  useEffect(() => {
    setSummary([]);
    setProcessed(false);
    setProgress({ current: 0, total: 0 });
  }, [clients]);

  const handleProcess = async () => {
    if (clients.length === 0) return;
    setLoading(true);
    setProcessed(false);

    const { groups, jornadaByNome, jornadaByUserId } = buildGroups(clients, jornadas);
    const groupList = Object.values(groups);
    setProgress({ current: 0, total: groupList.length });

    const results = [];
    for (let idx = 0; idx < groupList.length; idx++) {
      const g = groupList[idx];
      setProgress({ current: idx + 1, total: groupList.length });

      const sorted = sortByProximity(g.pts);
      const jornada = jornadaByUserId[g.vendedorUserId] || jornadaByNome[g.vendedor];

      const partida = jornada?.pontoPartidaLat && jornada?.pontoPartidaLng
        ? [parseFloat(jornada.pontoPartidaLat), parseFloat(jornada.pontoPartidaLng)] : null;
      const retorno = jornada?.pontoRetornoLat && jornada?.pontoRetornoLng
        ? [parseFloat(jornada.pontoRetornoLat), parseFloat(jornada.pontoRetornoLng)]
        : partida;

      let fullPts = [...sorted];
      if (partida) fullPts = [partida, ...fullPts];
      if (retorno) fullPts = [...fullPts, retorno];

      // Tentar Google Directions
      const totalMeters = await fetchSegmentDistance(fullPts);

      let metersPartida = null;
      let metersRetorno = null;
      if (totalMeters !== null) {
        if (partida && sorted.length > 0) metersPartida = await fetchSegmentDistance([partida, sorted[0]]);
        if (retorno && sorted.length > 0) metersRetorno = await fetchSegmentDistance([sorted[sorted.length - 1], retorno]);
      }

      if (totalMeters !== null) {
        results.push({
          vendedor: g.vendedor,
          dia: g.dia,
          count: sorted.length,
          km: (totalMeters / 1000).toFixed(1),
          kmPartida: metersPartida !== null ? (metersPartida / 1000).toFixed(1) : null,
          kmRetorno: metersRetorno !== null ? (metersRetorno / 1000).toFixed(1) : null,
          real: true,
        });
      } else {
        // Fallback haversine
        const kmPartida = partida && sorted.length > 0
          ? haversineKm(partida[0], partida[1], sorted[0][0], sorted[0][1]).toFixed(1) : null;
        const kmRetorno = retorno && sorted.length > 0
          ? haversineKm(sorted[sorted.length - 1][0], sorted[sorted.length - 1][1], retorno[0], retorno[1]).toFixed(1) : null;
        let km = 0;
        for (let i = 1; i < fullPts.length; i++) {
          km += haversineKm(fullPts[i-1][0], fullPts[i-1][1], fullPts[i][0], fullPts[i][1]);
        }
        results.push({ vendedor: g.vendedor, dia: g.dia, count: sorted.length, km: km.toFixed(1), kmPartida, kmRetorno, real: false });
      }
    }

    setSummary(results.sort((a, b) => a.vendedor.localeCompare(b.vendedor) || a.dia.localeCompare(b.dia)));
    setLoading(false);
    setProcessed(true);
    toast.success('Trajetos processados com sucesso!');
  };

  if (clients.length === 0) return null;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="px-3 py-2 border-b bg-slate-50">
        <p className="text-xs font-bold text-slate-700 uppercase tracking-wide">Deslocamento Diário</p>
        <p className="text-[10px] text-slate-400">por vendedor · dia · rota otimizada</p>
      </div>

      {!processed && !loading && (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 p-4 text-center">
          <Route className="w-8 h-8 text-slate-300" />
          <p className="text-xs text-slate-500">Clique em "Processar Trajetos" para calcular as distâncias reais por rodovias (Google Maps).</p>
          <Button
            size="sm"
            style={{ background: '#2563EB' }} className="w-full gap-1.5 text-white hover:opacity-90"
            onClick={handleProcess}
          >
            <Route className="w-3.5 h-3.5" />
            Processar Trajetos
          </Button>
        </div>
      )}

      {loading && (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 p-4 text-center">
          <Loader2 className="w-6 h-6 animate-spin" style={{ color: '#2563EB' }} />
          <p className="text-xs text-slate-600 font-medium">Calculando via Google Maps...</p>
          <p className="text-[11px] text-slate-400">{progress.current} / {progress.total} rotas</p>
          <div className="w-full bg-slate-100 rounded-full h-1.5">
            <div
            style={{ background: '#2563EB' }} className="h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%` }}
            />
          </div>
        </div>
      )}

      {processed && !loading && (
        <>
          <div className="flex-1 overflow-y-auto">
            {summary.map((item, i) => (
              <div key={i} className="flex items-center justify-between px-3 py-2 hover:bg-slate-50 border-b border-slate-50">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: diaColors[item.dia] || '#6366f1' }} />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-700 truncate">{item.vendedor}</p>
                    <p className="text-[11px] text-slate-400">{diasPtBr[item.dia] || item.dia} · {item.count} clientes</p>
                  </div>
                </div>
                <div className="flex flex-col items-end flex-shrink-0 ml-2">
                  <span className="text-xs font-bold" style={{ color: '#2563EB' }}>{item.km} km</span>
                  <span className={`text-[10px] ${item.real ? 'text-green-500' : 'text-orange-400'}`}>
                    {item.real ? 'rodovias' : 'estimado'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="px-3 py-2 border-t bg-slate-50 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Total</span>
              <span className="font-bold text-slate-700">
                {summary.reduce((s, r) => s + parseFloat(r.km), 0).toFixed(1)} km
              </span>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="w-full h-7 text-xs gap-1.5"
              onClick={handleProcess}
              disabled={loading}
            >
              <RefreshCw className="w-3 h-3" />
              Recalcular
            </Button>
            <Button
              size="sm"
              className="w-full h-7 text-xs gap-1.5 bg-green-600 hover:bg-green-700 text-white"
              onClick={() => exportToExcel(summary)}
            >
              <Download className="w-3 h-3" />
              Exportar Excel
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

export default function MapaRotas() {
  const [clients, setClients] = useState([]);
  const [revendas, setRevendas] = useState([]);
  const [recentEvaluations, setRecentEvaluations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [jornadas, setJornadas] = useState([]);
  const [vendedores, setVendedores] = useState([]);
  const [showJornadaModal, setShowJornadaModal] = useState(false);
  const [editingJornada, setEditingJornada] = useState(null);

  // Filtros (arrays para multi-seleção)
  const [filters, setFilters] = useState({
    search: '',
    states: [],
    resales: [],
    channels: [],
    priorities: [],
    vendedores: [],
    diasVisita: []
  });

  // Estado da rota
  const [selectedClients, setSelectedClients] = useState([]);
  const [activeTab, setActiveTab] = useState('planner');

  // Carregar dados iniciais
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [clientsData, revendasData, evalsData, userData, jornadasData, usersData] = await Promise.all([
          Client.filter({ status: 'ativo' }),
          Revenda.filter({ status: 'ativa' }),
          Evaluation.filter({ status: 'Aprovada' }, '-evaluationDate', 100),
          User.me(),
          JornadaVendedor.filter({ status: 'ativo' }),
          User.list()
        ]);

        setClients(clientsData);
        setRevendas(revendasData);
        setRecentEvaluations(evalsData);
        setCurrentUser(userData);
        setJornadas(jornadasData);
        
        // Filtrar vendedores (usuários com tipo Vendedor)
        const vendedoresList = usersData.filter(u => 
          u.tipo_usuario === 'Vendedor' || u.cargo === 'Vendedor'
        );
        setVendedores(vendedoresList);

        // Filtrar por revendas do usuário se não for admin
        if (userData.tipo_usuario !== 'Administrador' && userData.revendaIds?.length > 0) {
          const filteredClients = clientsData.filter(c => 
            userData.revendaIds.includes(c.revendaId)
          );
          setClients(filteredClients);
        }
      } catch (err) {
        console.error('Erro ao carregar dados:', err);
        toast.error('Erro ao carregar dados');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();

    // Obter localização do usuário
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude
          });
        },
        (err) => console.warn('Erro ao obter localização:', err)
      );
    }
  }, []);

  // Valores distintos para filtros
  const filterOptions = useMemo(() => {
    return {
      states: [...new Set(clients.map(c => c.state).filter(Boolean))].sort(),
      resales: [...new Set(clients.map(c => c.resaleName).filter(Boolean))].sort(),
      channels: [...new Set(clients.map(c => c.channel).filter(Boolean))].sort(),
      priorities: [...new Set(clients.map(c => c.prioritizationMatrix).filter(Boolean))].sort(),
      vendedores: [...new Set(clients.map(c => c.salespersonName).filter(Boolean))].sort(),
      dias: ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo'],
    };
  }, [clients]);

  // Clientes filtrados
  const filteredClients = useMemo(() => {
    return clients.filter(client => {
      if (filters.search) {
        const s = filters.search.toLowerCase();
        if (!client.fantasyName?.toLowerCase().includes(s) &&
            !client.companyName?.toLowerCase().includes(s) &&
            !client.codeERP?.toLowerCase().includes(s)) return false;
      }
      if (filters.states.length > 0 && !filters.states.includes(client.state)) return false;
      if (filters.resales.length > 0 && !filters.resales.includes(client.resaleName)) return false;
      if (filters.channels.length > 0 && !filters.channels.includes(client.channel)) return false;
      if (filters.priorities.length > 0 && !filters.priorities.includes(client.prioritizationMatrix)) return false;
      if (filters.vendedores.length > 0 && !filters.vendedores.includes(client.salespersonName)) return false;
      if (filters.diasVisita.length > 0 && !filters.diasVisita.includes(client.diaVisita)) return false;
      return true;
    });
  }, [clients, filters]);

  // Clientes com geolocalização
  const geoClients = useMemo(() => {
    return filteredClients.filter(c => 
      c.latitude && c.longitude && 
      !isNaN(parseFloat(c.latitude)) && 
      !isNaN(parseFloat(c.longitude))
    );
  }, [filteredClients]);

  // Handlers
  const handleClientSelect = useCallback((client) => {
    setSelectedClients(prev => {
      const exists = prev.some(c => c.id === client.id);
      if (exists) {
        return prev.filter(c => c.id !== client.id);
      }
      return [...prev, client];
    });
  }, []);

  const handleClientRemove = useCallback((clientId) => {
    setSelectedClients(prev => prev.filter(c => c.id !== clientId));
  }, []);

  const handleRouteOptimized = useCallback((optimizedRoute) => {
    setSelectedClients(optimizedRoute);
  }, []);

  const handleReorder = useCallback((newOrder) => {
    setSelectedClients(newOrder);
  }, []);

  const clearFilters = () => {
    setFilters({ search: '', states: [], resales: [], channels: [], priorities: [], vendedores: [], diasVisita: [] });
  };

  const handleJornadaClose = (refresh) => {
    setShowJornadaModal(false);
    setEditingJornada(null);
    if (refresh) {
      // Recarregar jornadas
      JornadaVendedor.filter({ status: 'ativo' }).then(setJornadas);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin mx-auto mb-4" style={{ color: '#2563EB' }} />
          <p className="text-slate-600">Carregando mapa...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b px-4 py-3 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Map className="w-6 h-6" style={{ color: '#2563EB' }} />
            <div>
              <h1 className="text-lg font-bold text-slate-800">Mapa de Rotas</h1>
              <p className="text-xs text-slate-500">
                {geoClients.length} de {filteredClients.length} clientes com geolocalização
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowJornadaModal(true)}
              className="flex items-center gap-2"
            >
              <Settings className="w-4 h-4" />
              Configurar Jornadas
            </Button>
            <Badge variant="outline" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              <Route className="w-3 h-3 mr-1" />
              {selectedClients.length} na rota
            </Badge>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <MapFilters
        filters={filters}
        onChange={setFilters}
        filterOptions={filterOptions}
        onClear={clearFilters}
      />

      {/* Barra de tabs */}
      <div className="px-4 py-2 bg-white border-b flex-shrink-0">
        <div className="flex gap-1 max-w-xl">
          {[
            { value: 'planner', icon: Calendar, label: 'Planejamento' },
            { value: 'map', icon: Map, label: 'Mapa' },
            { value: 'optimize', icon: Route, label: 'Otimizar' },
            { value: 'agregados', icon: BarChart3, label: 'Dados por Região' },
          ].map(({ value, icon: Icon, label }) => (
            <button
              key={value}
              onClick={() => setActiveTab(value)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === value
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Conteúdo principal */}
      <div className="flex-1 overflow-hidden relative min-h-0">

        {/* Planejamento */}
        {activeTab === 'planner' && (
          <div className="absolute inset-0 overflow-y-auto p-4">
            <RouteScheduler
              clients={filteredClients}
              jornadas={jornadas}
              selectedVendedor={filters.vendedores[0] || ''}
              onClientSelect={handleClientSelect}
              vendedores={vendedores}
              onRefresh={() => Client.filter({ status: 'ativo' }).then(setClients)}
            />
          </div>
        )}

        {/* Mapa */}
        {activeTab === 'map' && (
          <div className="absolute inset-0">
            <ClientsMap
              clients={geoClients}
              selectedClients={selectedClients}
              onClientSelect={handleClientSelect}
              optimizedRoute={selectedClients}
              userLocation={userLocation}
              groupByDay={true}
              jornadas={jornadas}
              vendedores={vendedores}
            />
            <JornadasFloatingPanel jornadas={jornadas} />
            <div className="absolute top-2 right-2 z-[500] w-[240px] bg-white/95 backdrop-blur-sm rounded-xl shadow-xl border border-slate-200 flex flex-col overflow-hidden max-h-[calc(100%-16px)]">
              <DailyDistancePanel clients={geoClients} jornadas={jornadas} />
            </div>
          </div>
        )}

        {/* Otimizar */}
        {activeTab === 'optimize' && (
          <div className="absolute inset-0 flex">
            <div className="flex-1 relative">
              <ClientsMap
                clients={geoClients}
                selectedClients={selectedClients}
                onClientSelect={handleClientSelect}
                optimizedRoute={selectedClients}
                userLocation={userLocation}
                groupByDay={true}
                vendedores={vendedores}
              />
            </div>
            <div className="w-[350px] border-l bg-white flex-shrink-0 overflow-y-auto">
              <RouteOptimizer
                selectedClients={selectedClients}
                onRouteOptimized={handleRouteOptimized}
                onClientRemove={handleClientRemove}
                onReorder={handleReorder}
                userLocation={userLocation}
              />
            </div>
          </div>
        )}

        {/* Dados por Região */}
        {activeTab === 'agregados' && (
          <div className="absolute inset-0 flex">
            <MapaAgregados clients={filteredClients} evaluations={recentEvaluations} />
          </div>
        )}
      </div>

      {/* Modal de Jornada */}
      <JornadaVendedorModal
        isOpen={showJornadaModal}
        onClose={handleJornadaClose}
        jornada={editingJornada}
        vendedores={vendedores}
        revendas={revendas}
      />

      {/* Painel inferior mobile */}
      <div className="lg:hidden bg-white border-t p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge style={{ background: '#EFF6FF', color: '#2563EB' }}>
              {selectedClients.length} cliente(s) selecionado(s)
            </Badge>
          </div>
          <Button
            onClick={() => setActiveTab(activeTab === 'map' ? 'route' : 'map')}
            variant="outline"
            size="sm"
          >
            {activeTab === 'map' ? (
              <>
                <Route className="w-4 h-4 mr-2" /> Ver Rota
              </>
            ) : (
              <>
                <Map className="w-4 h-4 mr-2" /> Ver Mapa
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}