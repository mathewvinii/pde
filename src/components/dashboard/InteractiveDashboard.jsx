import React, { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, 
  AreaChart, Area, LabelList 
} from 'recharts';
import { 
  TrendingUp, Users, MapPin, Cloud, CloudOff, Filter, 
  Trash2, Building, Award, BarChart3, Activity
} from 'lucide-react';
import { format, parseISO, isValid, subDays, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import EvaluationMapView from './EvaluationMapView';

const COLORS = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#6366f1', '#84cc16'];

export default function InteractiveDashboard({ evaluations = [], revendas = [] }) {
  const [filters, setFilters] = useState({
    startDate: format(subMonths(new Date(), 1), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
    resaleName: '',
    evaluatorName: '',
    channel: '',
    status: ''
  });

  const [activeSubTab, setActiveSubTab] = useState('volume');

  // Valores distintos para filtros - otimizado com Set único
  const distinctValues = useMemo(() => {
    const resales = new Set();
    const evaluators = new Set();
    const channels = new Set();
    const statuses = new Set();
    
    for (const e of evaluations) {
      if (e.resaleName) resales.add(e.resaleName);
      if (e.evaluatorName) evaluators.add(e.evaluatorName);
      if (e.channel) channels.add(e.channel);
      if (e.status) statuses.add(e.status);
    }
    
    return { 
      resales: [...resales].sort(), 
      evaluators: [...evaluators].sort(), 
      channels: [...channels].sort(), 
      statuses: [...statuses].sort() 
    };
  }, [evaluations]);

  // Aplicar filtros - otimizado com early returns
  const filteredEvaluations = useMemo(() => {
    const startDate = filters.startDate ? parseISO(filters.startDate) : null;
    const endDate = filters.endDate ? parseISO(filters.endDate) : null;
    
    const result = [];
    for (const e of evaluations) {
      const evalDate = parseISO(e.evaluationDate);
      if (!isValid(evalDate)) continue;
      if (startDate && evalDate < startDate) continue;
      if (endDate && evalDate > endDate) continue;
      if (filters.resaleName && e.resaleName !== filters.resaleName) continue;
      if (filters.evaluatorName && e.evaluatorName !== filters.evaluatorName) continue;
      if (filters.channel && e.channel !== filters.channel) continue;
      if (filters.status && e.status !== filters.status) continue;
      result.push(e);
    }
    return result;
  }, [evaluations, filters]);

  // Estatísticas de sincronização (online/offline)
  const syncStats = useMemo(() => {
    const online = filteredEvaluations.filter(e => !e.pendingSync).length;
    const offline = filteredEvaluations.filter(e => e.pendingSync).length;
    return [
      { name: 'Online', value: online, color: '#10b981' },
      { name: 'Offline (Pendente)', value: offline, color: '#f59e0b' }
    ];
  }, [filteredEvaluations]);

  // Dados de volume por dia
  const volumeByDay = useMemo(() => {
    const dayStats = {};
    filteredEvaluations.forEach(e => {
      const day = format(parseISO(e.evaluationDate), 'dd/MM');
      if (!dayStats[day]) {
        dayStats[day] = { date: day, total: 0, online: 0, offline: 0 };
      }
      dayStats[day].total += 1;
      if (e.pendingSync) {
        dayStats[day].offline += 1;
      } else {
        dayStats[day].online += 1;
      }
    });
    return Object.values(dayStats).slice(-30); // Últimos 30 dias
  }, [filteredEvaluations]);

  // Performance por vendedor
  const sellerPerformance = useMemo(() => {
    const sellerStats = {};
    filteredEvaluations.forEach(e => {
      const seller = e.salespersonName || 'Não identificado';
      if (!sellerStats[seller]) {
        sellerStats[seller] = { name: seller, count: 0, totalScore: 0, avgScore: 0 };
      }
      sellerStats[seller].count += 1;
      sellerStats[seller].totalScore += (e.score || 0);
    });

    return Object.values(sellerStats)
      .map(s => ({
        ...s,
        avgScore: s.count > 0 ? parseFloat((s.totalScore / s.count).toFixed(1)) : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [filteredEvaluations]);

  // Performance por revenda
  const revendaPerformance = useMemo(() => {
    const revendaStats = {};
    filteredEvaluations.forEach(e => {
      const revenda = e.resaleName || 'Não identificada';
      if (!revendaStats[revenda]) {
        revendaStats[revenda] = { name: revenda, count: 0, totalScore: 0, avgScore: 0 };
      }
      revendaStats[revenda].count += 1;
      revendaStats[revenda].totalScore += (e.score || 0);
    });

    return Object.values(revendaStats)
      .map(r => ({
        ...r,
        avgScore: r.count > 0 ? parseFloat((r.totalScore / r.count).toFixed(1)) : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [filteredEvaluations]);

  // Avaliações com geolocalização para o mapa
  // Verifica múltiplos campos possíveis de coordenadas
  const geoEvaluations = useMemo(() => {
    return filteredEvaluations.filter(e => {
      // Tentar múltiplas fontes de coordenadas
      const lat = e.clientLatitude ?? e.latitude ?? e.gpsLatitude ?? e.lat;
      const lng = e.clientLongitude ?? e.longitude ?? e.gpsLongitude ?? e.lng;
      
      if (!lat || !lng) return false;
      
      const parsedLat = parseFloat(lat);
      const parsedLng = parseFloat(lng);
      
      return !isNaN(parsedLat) && !isNaN(parsedLng) &&
        parsedLat !== 0 && parsedLng !== 0 &&
        parsedLat >= -90 && parsedLat <= 90 &&
        parsedLng >= -180 && parsedLng <= 180;
    }).map(e => ({
      ...e,
      clientLatitude: e.clientLatitude ?? e.latitude ?? e.gpsLatitude ?? e.lat,
      clientLongitude: e.clientLongitude ?? e.longitude ?? e.gpsLongitude ?? e.lng
    }));
  }, [filteredEvaluations]);

  const clearFilters = () => {
    setFilters({
      startDate: format(subMonths(new Date(), 1), 'yyyy-MM-dd'),
      endDate: format(new Date(), 'yyyy-MM-dd'),
      resaleName: '',
      evaluatorName: '',
      channel: '',
      status: ''
    });
  };

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <Card className="bg-white shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2 text-slate-700">
            <Filter className="w-5 h-5 text-purple-600" />
            Filtros do Dashboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <div>
              <Label className="text-slate-600 text-sm">Data Inicial</Label>
              <Input 
                type="date" 
                value={filters.startDate}
                onChange={(e) => setFilters(p => ({...p, startDate: e.target.value}))}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-slate-600 text-sm">Data Final</Label>
              <Input 
                type="date" 
                value={filters.endDate}
                onChange={(e) => setFilters(p => ({...p, endDate: e.target.value}))}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-slate-600 text-sm">Revenda</Label>
              <Select 
                value={filters.resaleName} 
                onValueChange={(v) => setFilters(p => ({...p, resaleName: v === 'all' ? '' : v}))}
              >
                <SelectTrigger className="mt-1"><SelectValue placeholder="Todas" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {distinctValues.resales.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-slate-600 text-sm">Avaliador</Label>
              <Select 
                value={filters.evaluatorName} 
                onValueChange={(v) => setFilters(p => ({...p, evaluatorName: v === 'all' ? '' : v}))}
              >
                <SelectTrigger className="mt-1"><SelectValue placeholder="Todos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {distinctValues.evaluators.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-slate-600 text-sm">Canal</Label>
              <Select 
                value={filters.channel} 
                onValueChange={(v) => setFilters(p => ({...p, channel: v === 'all' ? '' : v}))}
              >
                <SelectTrigger className="mt-1"><SelectValue placeholder="Todos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {distinctValues.channels.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-slate-600 text-sm">Status</Label>
              <Select 
                value={filters.status} 
                onValueChange={(v) => setFilters(p => ({...p, status: v === 'all' ? '' : v}))}
              >
                <SelectTrigger className="mt-1"><SelectValue placeholder="Todos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {distinctValues.statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button variant="outline" onClick={clearFilters} size="sm">
              <Trash2 className="w-4 h-4 mr-2" />
              Limpar Filtros
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm">Total de Avaliações</p>
                <p className="text-3xl font-bold mt-1">{filteredEvaluations.length}</p>
              </div>
              <BarChart3 className="w-10 h-10 text-purple-200" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-emerald-100 text-sm">Enviadas Online</p>
                <p className="text-3xl font-bold mt-1">{syncStats[0].value}</p>
              </div>
              <Cloud className="w-10 h-10 text-emerald-200" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-500 to-amber-600 text-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-amber-100 text-sm">Pendentes (Offline)</p>
                <p className="text-3xl font-bold mt-1">{syncStats[1].value}</p>
              </div>
              <CloudOff className="w-10 h-10 text-amber-200" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-cyan-500 to-cyan-600 text-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-cyan-100 text-sm">Com Geolocalização</p>
                <p className="text-3xl font-bold mt-1">{geoEvaluations.length}</p>
              </div>
              <MapPin className="w-10 h-10 text-cyan-200" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sub-tabs para diferentes visualizações */}
      <Tabs value={activeSubTab} onValueChange={setActiveSubTab}>
        <TabsList className="bg-white border shadow-sm">
          <TabsTrigger value="volume" className="data-[state=active]:bg-purple-100 data-[state=active]:text-purple-700">
            <Activity className="w-4 h-4 mr-2" />
            Volume
          </TabsTrigger>
          <TabsTrigger value="performance" className="data-[state=active]:bg-purple-100 data-[state=active]:text-purple-700">
            <Award className="w-4 h-4 mr-2" />
            Performance
          </TabsTrigger>
          <TabsTrigger value="map" className="data-[state=active]:bg-purple-100 data-[state=active]:text-purple-700">
            <MapPin className="w-4 h-4 mr-2" />
            Mapa
          </TabsTrigger>
        </TabsList>

        {/* Aba de Volume */}
        <TabsContent value="volume" className="mt-4 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Gráfico de Volume Diário */}
            <Card className="bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg text-slate-700 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-purple-600" />
                  Volume de Avaliações por Dia
                </CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={volumeByDay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                    />
                    <Legend />
                    <Area 
                      type="monotone" 
                      dataKey="online" 
                      stackId="1"
                      stroke="#10b981" 
                      fill="#10b981" 
                      name="Online"
                    />
                    <Area 
                      type="monotone" 
                      dataKey="offline" 
                      stackId="1"
                      stroke="#f59e0b" 
                      fill="#f59e0b" 
                      name="Offline"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Gráfico de Pizza Online/Offline */}
            <Card className="bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg text-slate-700 flex items-center gap-2">
                  <Cloud className="w-5 h-5 text-emerald-600" />
                  Distribuição de Sincronização
                </CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={syncStats}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {syncStats.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Aba de Performance */}
        <TabsContent value="performance" className="mt-4 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Performance por Vendedor */}
            <Card className="bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg text-slate-700 flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-600" />
                  Top 10 Vendedores
                </CardTitle>
              </CardHeader>
              <CardContent className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sellerPerformance} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis 
                      dataKey="name" 
                      type="category" 
                      width={120} 
                      tick={{ fontSize: 10, fill: '#64748b' }} 
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                      formatter={(value, name) => [value, name === 'count' ? 'Avaliações' : 'Pontuação Média']}
                    />
                    <Legend />
                    <Bar dataKey="count" fill="#8b5cf6" name="Avaliações" radius={[0, 4, 4, 0]}>
                      <LabelList dataKey="count" position="right" style={{ fontSize: 11, fill: '#64748b' }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Performance por Revenda */}
            <Card className="bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg text-slate-700 flex items-center gap-2">
                  <Building className="w-5 h-5 text-emerald-600" />
                  Top 10 Revendas
                </CardTitle>
              </CardHeader>
              <CardContent className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revendaPerformance} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis 
                      dataKey="name" 
                      type="category" 
                      width={120} 
                      tick={{ fontSize: 10, fill: '#64748b' }} 
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                      formatter={(value, name) => [value, name === 'count' ? 'Avaliações' : 'Pontuação Média']}
                    />
                    <Legend />
                    <Bar dataKey="count" fill="#10b981" name="Avaliações" radius={[0, 4, 4, 0]}>
                      <LabelList dataKey="count" position="right" style={{ fontSize: 11, fill: '#64748b' }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Comparativo de Pontuação Média */}
          <Card className="bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg text-slate-700 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-600" />
                Pontuação Média por Vendedor e Revenda
              </CardTitle>
            </CardHeader>
            <CardContent className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sellerPerformance.slice(0, 8)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} angle={-45} textAnchor="end" height={80} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} domain={[0, 100]} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                  />
                  <Bar dataKey="avgScore" fill="#f59e0b" name="Pontuação Média" radius={[4, 4, 0, 0]}>
                    <LabelList dataKey="avgScore" position="top" style={{ fontSize: 11, fill: '#64748b' }} formatter={(v) => `${v}%`} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Aba de Mapa */}
        <TabsContent value="map" className="mt-4">
          <Card className="bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg text-slate-700 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-red-600" />
                Mapa de Avaliações Geolocalizadas
                <Badge variant="outline" className="ml-2">
                  {geoEvaluations.length} pontos
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="h-[500px] rounded-b-lg overflow-hidden">
                <EvaluationMapView evaluations={geoEvaluations} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}