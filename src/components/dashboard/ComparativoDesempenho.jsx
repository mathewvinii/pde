import React, { useState, useMemo } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  LineChart, Line, ReferenceLine
} from 'recharts';
import {
  Users, Building2, TrendingUp, FileText, Star, BarChart3,
  Plus, X, Bell, BellOff, AlertTriangle, Settings, Check, BarChart2, Activity, Radar as RadarIcon
} from 'lucide-react';

// Paleta de cores para múltiplos itens
const PALETTE = [
  '#7c3aed', '#06b6d4', '#f59e0b', '#10b981', '#ef4444', '#f97316', '#8b5cf6', '#ec4899'
];

const VIEW_MODES = [
  { id: 'bar', label: 'Barras', icon: BarChart2 },
  { id: 'line', label: 'Linha Temporal', icon: Activity },
  { id: 'radar', label: 'Radar', icon: RadarIcon },
];

// ---------- helpers ----------
function getSubjectKey(e, compareBy) {
  return compareBy === 'vendedor' ? e.salespersonName : e.resaleName;
}

function computeStats(subject, evaluations, compareBy, selectedFormId) {
  if (!subject) return null;
  const filtered = evaluations.filter(e => {
    const name = getSubjectKey(e, compareBy);
    const formMatch = selectedFormId ? e.formId === selectedFormId : true;
    return name === subject && formMatch;
  });
  if (filtered.length === 0) return null;

  const avgScore = parseFloat((filtered.reduce((s, e) => s + (e.score || 0), 0) / filtered.length).toFixed(1));

  const byForm = {};
  filtered.forEach(e => {
    if (!e.formTitle) return;
    if (!byForm[e.formTitle]) byForm[e.formTitle] = { total: 0, count: 0 };
    byForm[e.formTitle].total += e.score || 0;
    byForm[e.formTitle].count += 1;
  });
  const formAverages = Object.entries(byForm).map(([title, d]) => ({
    fullTitle: title,
    avg: parseFloat((d.total / d.count).toFixed(1))
  }));

  const byMonth = {};
  filtered.forEach(e => {
    const m = e.evaluationDate?.slice(0, 7);
    if (!m) return;
    if (!byMonth[m]) byMonth[m] = { total: 0, count: 0 };
    byMonth[m].total += e.score || 0;
    byMonth[m].count += 1;
  });
  const monthly = Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([m, d]) => ({ month: m, avg: parseFloat((d.total / d.count).toFixed(1)) }));

  return { count: filtered.length, avgScore, forms: new Set(filtered.map(e => e.formTitle)).size, formAverages, monthly };
}

// ---------- sub-components ----------
function SubjectTag({ name, color, onRemove }) {
  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium bg-white shadow-sm" style={{ borderColor: color, color }}>
      <span className="w-2 h-2 rounded-full inline-block" style={{ background: color }} />
      <span className="max-w-[120px] truncate">{name}</span>
      <button onClick={onRemove} className="ml-0.5 opacity-60 hover:opacity-100 transition-opacity">
        <X className="w-3 h-3" />
      </button>
    </div>
  );
}

function KpiRow({ subjects, statsMap, colorMap }) {
  const kpis = [
    { label: 'Avaliações', key: 'count', icon: FileText, fmt: v => v },
    { label: 'Pontuação Média', key: 'avgScore', icon: TrendingUp, fmt: v => `${v}%` },
    { label: 'Formulários', key: 'forms', icon: Star, fmt: v => v },
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {kpis.map(({ label, key, icon: Icon, fmt }) => (
        <div key={key} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
          <div className="flex items-center gap-2 mb-3">
            <Icon className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {subjects.map(s => {
              const stats = statsMap[s];
              const color = colorMap[s];
              const val = stats ? fmt(stats[key]) : '—';
              return (
                <div key={s} className="flex-1 min-w-[70px] text-center p-2 rounded-xl" style={{ background: color + '15' }}>
                  <p className="text-[10px] font-medium truncate mb-1" style={{ color }}>{s}</p>
                  <p className="text-xl font-bold" style={{ color }}>{val}</p>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function AlertsPanel({ subjects, statsMap, colorMap }) {
  const [alerts, setAlerts] = useState([]);
  const [newAlert, setNewAlert] = useState({ subject: '', kpi: 'avgScore', threshold: 70 });
  const [showForm, setShowForm] = useState(false);

  const KPI_LABELS = { avgScore: 'Pontuação Média (%)', count: 'Nº de Avaliações', forms: 'Nº de Formulários' };

  const addAlert = () => {
    if (!newAlert.subject) return;
    setAlerts(prev => [...prev, { ...newAlert, id: Date.now() }]);
    setShowForm(false);
    setNewAlert({ subject: subjects[0] || '', kpi: 'avgScore', threshold: 70 });
  };

  const triggered = alerts.filter(a => {
    const stats = statsMap[a.subject];
    if (!stats) return false;
    return (stats[a.kpi] ?? 0) < Number(a.threshold);
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
      <div className="px-5 pt-5 pb-3 border-b border-slate-50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-500" />
          <span className="text-sm font-semibold text-slate-700">Alertas de KPI</span>
          {triggered.length > 0 && (
            <Badge className="bg-red-100 text-red-600 border-0 text-[10px]">{triggered.length} ativo{triggered.length > 1 ? 's' : ''}</Badge>
          )}
        </div>
        <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => setShowForm(!showForm)}>
          <Plus className="w-3 h-3" /> Novo alerta
        </Button>
      </div>

      <div className="p-4 space-y-3">
        {/* Triggered alerts */}
        {triggered.map(a => (
          <div key={a.id} className="flex items-center gap-3 bg-red-50 border border-red-100 rounded-xl p-3">
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
            <div className="flex-1 text-xs">
              <span className="font-semibold text-red-700">{a.subject}</span>
              <span className="text-red-500"> — {KPI_LABELS[a.kpi]} abaixo de {a.threshold}</span>
              <span className="ml-1 font-bold text-red-700">
                (atual: {statsMap[a.subject]?.[a.kpi] ?? '—'}{a.kpi === 'avgScore' ? '%' : ''})
              </span>
            </div>
          </div>
        ))}

        {/* Configured alerts */}
        {alerts.filter(a => !triggered.find(t => t.id === a.id)).map(a => (
          <div key={a.id} className="flex items-center gap-3 bg-slate-50 border border-slate-100 rounded-xl p-3">
            <Check className="w-4 h-4 text-green-500 shrink-0" />
            <div className="flex-1 text-xs text-slate-500">
              <span className="font-medium text-slate-700">{a.subject}</span>
              {' — '}{KPI_LABELS[a.kpi]} &lt; {a.threshold}
            </div>
            <button onClick={() => setAlerts(prev => prev.filter(x => x.id !== a.id))} className="text-slate-300 hover:text-red-400">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {alerts.length === 0 && !showForm && (
          <p className="text-xs text-slate-400 text-center py-2">Nenhum alerta configurado</p>
        )}

        {/* New alert form */}
        {showForm && (
          <div className="border border-violet-100 bg-violet-50/50 rounded-xl p-4 space-y-3">
            <p className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5" /> Configurar novo alerta
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label className="text-[10px] text-slate-500 mb-1 block">Item</Label>
                <Select value={newAlert.subject} onValueChange={v => setNewAlert(p => ({ ...p, subject: v }))}>
                  <SelectTrigger className="h-8 text-xs bg-white">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-[10px] text-slate-500 mb-1 block">KPI</Label>
                <Select value={newAlert.kpi} onValueChange={v => setNewAlert(p => ({ ...p, kpi: v }))}>
                  <SelectTrigger className="h-8 text-xs bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(KPI_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-[10px] text-slate-500 mb-1 block">Limite mínimo</Label>
                <input
                  type="number"
                  min={0} max={100}
                  value={newAlert.threshold}
                  onChange={e => setNewAlert(p => ({ ...p, threshold: e.target.value }))}
                  className="h-8 w-full border border-slate-200 rounded-md px-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-violet-300"
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setShowForm(false)}>Cancelar</Button>
              <Button size="sm" className="h-7 text-xs bg-violet-600 hover:bg-violet-700 text-white" onClick={addAlert}>
                <Check className="w-3 h-3 mr-1" /> Salvar
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- main component ----------
export default function ComparativoDesempenho({ evaluations, forms }) {
  const [compareBy, setCompareBy] = useState('vendedor');
  const [selectedFormId, setSelectedFormId] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [addingSubject, setAddingSubject] = useState('');
  const [viewMode, setViewMode] = useState('bar');

  const colorMap = useMemo(() => {
    const m = {};
    selectedSubjects.forEach((s, i) => { m[s] = PALETTE[i % PALETTE.length]; });
    return m;
  }, [selectedSubjects]);

  const subjects = useMemo(() => {
    const set = new Set();
    const filtered = selectedFormId ? evaluations.filter(e => e.formId === selectedFormId) : evaluations;
    filtered.forEach(e => {
      const name = getSubjectKey(e, compareBy);
      if (name && name !== 'N/A') set.add(name);
    });
    return [...set].sort();
  }, [evaluations, compareBy, selectedFormId]);

  const statsMap = useMemo(() => {
    const m = {};
    selectedSubjects.forEach(s => { m[s] = computeStats(s, evaluations, compareBy, selectedFormId); });
    return m;
  }, [selectedSubjects, evaluations, compareBy, selectedFormId]);

  const addSubject = () => {
    if (!addingSubject || selectedSubjects.includes(addingSubject) || selectedSubjects.length >= 8) return;
    setSelectedSubjects(prev => [...prev, addingSubject]);
    setAddingSubject('');
  };

  const removeSubject = (s) => setSelectedSubjects(prev => prev.filter(x => x !== s));

  // Bar chart data (by form)
  const formCompareData = useMemo(() => {
    const allForms = new Set();
    selectedSubjects.forEach(s => statsMap[s]?.formAverages.forEach(f => allForms.add(f.fullTitle)));
    return [...allForms].map(title => {
      const short = title.length > 22 ? title.slice(0, 20) + '…' : title;
      const row = { name: short };
      selectedSubjects.forEach(s => {
        row[s] = statsMap[s]?.formAverages.find(f => f.fullTitle === title)?.avg ?? 0;
      });
      return row;
    });
  }, [statsMap, selectedSubjects]);

  // Line chart data (monthly)
  const lineChartData = useMemo(() => {
    const allMonths = new Set();
    selectedSubjects.forEach(s => statsMap[s]?.monthly.forEach(m => allMonths.add(m.month)));
    return [...allMonths].sort().map(month => {
      const row = { month };
      selectedSubjects.forEach(s => {
        const m = statsMap[s]?.monthly.find(x => x.month === month);
        row[s] = m?.avg ?? null;
      });
      return row;
    });
  }, [statsMap, selectedSubjects]);

  // Radar data
  const radarData = useMemo(() => {
    const allForms = new Set();
    selectedSubjects.forEach(s => statsMap[s]?.formAverages.forEach(f => allForms.add(f.fullTitle)));
    return [...allForms].map(title => {
      const short = title.length > 18 ? title.slice(0, 16) + '…' : title;
      const row = { subject: short };
      selectedSubjects.forEach(s => {
        row[s] = statsMap[s]?.formAverages.find(f => f.fullTitle === title)?.avg ?? 0;
      });
      return row;
    });
  }, [statsMap, selectedSubjects]);

  const hasData = selectedSubjects.length >= 2;
  const tooltipStyle = { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', fontSize: 12 };

  return (
    <div className="space-y-5">
      {/* Config panel */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-4 h-4 text-violet-500" />
          <span className="text-sm font-semibold text-slate-700">Configurar Comparativo</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <div>
            <Label className="text-slate-600 text-xs font-medium mb-1.5 block">Comparar por</Label>
            <Select value={compareBy} onValueChange={v => { setCompareBy(v); setSelectedSubjects([]); }}>
              <SelectTrigger className="bg-white border-slate-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="vendedor"><span className="flex items-center gap-2"><Users className="w-3.5 h-3.5" />Vendedor</span></SelectItem>
                <SelectItem value="revenda"><span className="flex items-center gap-2"><Building2 className="w-3.5 h-3.5" />Revenda</span></SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-slate-600 text-xs font-medium mb-1.5 block">Formulário (opcional)</Label>
            <Select value={selectedFormId} onValueChange={setSelectedFormId}>
              <SelectTrigger className="bg-white border-slate-200">
                <SelectValue placeholder="Todos os formulários" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Todos os formulários</SelectItem>
                {forms.map(f => <SelectItem key={f.id} value={f.id}>{f.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-slate-600 text-xs font-medium mb-1.5 block">
              Adicionar {compareBy === 'vendedor' ? 'vendedor' : 'revenda'} <span className="text-slate-400">({selectedSubjects.length}/8)</span>
            </Label>
            <div className="flex gap-2">
              <Select value={addingSubject} onValueChange={setAddingSubject}>
                <SelectTrigger className="bg-white border-slate-200 flex-1">
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {subjects.filter(s => !selectedSubjects.includes(s)).map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                size="sm"
                onClick={addSubject}
                disabled={!addingSubject || selectedSubjects.length >= 8}
                className="bg-violet-600 hover:bg-violet-700 text-white px-3"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Selected tags */}
        {selectedSubjects.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-50">
            {selectedSubjects.map(s => (
              <SubjectTag key={s} name={s} color={colorMap[s]} onRemove={() => removeSubject(s)} />
            ))}
          </div>
        )}
      </div>

      {!hasData && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-12 text-center">
          <BarChart3 className="w-12 h-12 text-slate-200 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">
            Adicione ao menos dois {compareBy === 'vendedor' ? 'vendedores' : 'revendas'} para ver o comparativo
          </p>
          <p className="text-slate-300 text-sm mt-1">Você pode comparar até 8 itens simultaneamente</p>
        </div>
      )}

      {hasData && (
        <>
          {/* KPIs */}
          <KpiRow subjects={selectedSubjects} statsMap={statsMap} colorMap={colorMap} />

          {/* View mode switcher */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Visualização:</span>
            <div className="flex gap-1 bg-white border border-slate-100 rounded-xl p-1 shadow-sm">
              {VIEW_MODES.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setViewMode(id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    viewMode === id
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {label}
                </button>
              ))}
            </div>
          </div>

          {/* Bar chart */}
          {viewMode === 'bar' && formCompareData.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
              <div className="px-5 pt-5 pb-3 border-b border-slate-50">
                <p className="text-sm font-semibold text-slate-700">Pontuação Média por Formulário</p>
              </div>
              <div className="p-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={formCompareData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`]} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    {selectedSubjects.map(s => (
                      <Bar key={s} dataKey={s} fill={colorMap[s]} radius={[4, 4, 0, 0]} maxBarSize={32} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Line chart */}
          {viewMode === 'line' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
              <div className="px-5 pt-5 pb-3 border-b border-slate-50">
                <p className="text-sm font-semibold text-slate-700">Evolução Temporal — Pontuação Média Mensal</p>
                <p className="text-xs text-slate-400 mt-0.5">Comparação mês a mês para cada item selecionado</p>
              </div>
              <div className="p-4 h-80">
                {lineChartData.length < 2 ? (
                  <div className="flex items-center justify-center h-full text-slate-300 text-sm">
                    Dados insuficientes para o gráfico temporal
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={lineChartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v) => v !== null ? [`${v}%`] : ['—']} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      {selectedSubjects.map(s => (
                        <Line
                          key={s}
                          type="monotone"
                          dataKey={s}
                          stroke={colorMap[s]}
                          strokeWidth={2.5}
                          dot={{ r: 4, fill: colorMap[s], strokeWidth: 0 }}
                          activeDot={{ r: 6 }}
                          connectNulls={false}
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          )}

          {/* Radar chart */}
          {viewMode === 'radar' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
              <div className="px-5 pt-5 pb-3 border-b border-slate-50">
                <p className="text-sm font-semibold text-slate-700">Visão Radar — Cobertura por Formulário</p>
                <p className="text-xs text-slate-400 mt-0.5">Necessário ao menos 3 formulários para exibição</p>
              </div>
              <div className="p-4 h-80">
                {radarData.length < 3 ? (
                  <div className="flex items-center justify-center h-full text-slate-300 text-sm">
                    Dados insuficientes (mínimo 3 formulários)
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#e2e8f0" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 11 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                      {selectedSubjects.map(s => (
                        <Radar key={s} name={s} dataKey={s} stroke={colorMap[s]} fill={colorMap[s]} fillOpacity={0.18} />
                      ))}
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`]} />
                    </RadarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          )}

          {/* Alerts */}
          <AlertsPanel subjects={selectedSubjects} statsMap={statsMap} colorMap={colorMap} />
        </>
      )}
    </div>
  );
}