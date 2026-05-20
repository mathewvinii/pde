import React, { useState, useEffect, useCallback } from 'react';
import { TipoUsuario } from '@/entities/TipoUsuario';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Smartphone, Save, RefreshCw, AlertTriangle, Home, ClipboardList, BarChart3,
  User as UserIcon, Bot, CheckSquare, Map, Store, Calendar, Settings,
  Package, Activity, DollarSign, FileText, Lightbulb, Shield, Star,
  TrendingUp, Trophy, LogOut, Loader2, LayoutDashboard, AlertCircle,
  KeyRound, LineChart, UserCircle, Clock, Camera, Briefcase, FileSignature,
  FileBarChart, History, BookOpen, Sparkles, Building
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/lib/AuthContext';

// Catálogo de botões da navbar mobile (barra inferior)
const NAVBAR_BUTTONS = [
  { id: 'home', label: 'Início', icon: Home, description: 'Atalho para a tela inicial' },
  { id: 'avaliar', label: 'Avaliar', icon: ClipboardList, description: 'Iniciar nova avaliação' },
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3, description: 'Ver dashboards' },
  { id: 'agente', label: 'Agente IA', icon: Bot, description: 'Chat com IA de Trade' },
  { id: 'perfil', label: 'Perfil', icon: UserIcon, description: 'Perfil do usuário' },
];

// Atalhos da Home agrupados por seção do navbar lateral
const HOME_SHORTCUT_SECTIONS = [
  {
    section: 'Principal',
    items: [
      { id: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'NovaAvaliacaoTrade', label: 'Nova Avaliação Trade', icon: ClipboardList },
      { id: 'RotasDiversas', label: 'Rotas Diversas', icon: Map },
      { id: 'DashboardRotasDiversas', label: 'Dashboard Rotas', icon: BarChart3 },
      { id: 'MapaRotas', label: 'Mapa de Rotas', icon: Map },
      { id: 'RelatoriosAvancados', label: 'Relatórios Avançados', icon: FileBarChart },
      { id: 'AvaliacoesPendentes', label: 'Avaliações Pendentes', icon: AlertCircle },
      { id: 'PontosDeVenda', label: 'Pontos de Venda', icon: Store },
      { id: 'Perfil', label: 'Meu Perfil', icon: UserIcon },
      { id: 'MinhasTarefas', label: 'Minhas Tarefas', icon: ClipboardList },
      { id: 'AlterarSenha', label: 'Alterar Senha', icon: KeyRound },
      { id: 'BoasPraticas', label: 'Boas Práticas', icon: BookOpen },
    ],
  },
  {
    section: 'Gestão Materiais',
    items: [
      { id: 'Materiais', label: 'Materiais', icon: Package },
      { id: 'GestaoDeLancamentos', label: 'Gestão de Lançamentos', icon: FileText },
      { id: 'GestaoDosPDVs', label: 'Gestão dos PDVs', icon: Store },
      { id: 'Estoque', label: 'Estoque', icon: ClipboardList },
      { id: 'SolicitacaoDeMateriais', label: 'Solicitação de Materiais', icon: AlertCircle },
      { id: 'RelatoriosMateriais', label: 'Relatórios Materiais', icon: BarChart3 },
    ],
  },
  {
    section: 'Área do Promotor',
    items: [
      { id: 'DashboardPromotor', label: 'Dashboard Promotor', icon: UserCircle },
      { id: 'AgendaDeAvaliacao', label: 'Agenda de Avaliação', icon: Calendar },
    ],
  },
  {
    section: 'Gestão de Promotores',
    items: [
      { id: 'GerenciarAgendas', label: 'Gerenciar Agendas', icon: Clock },
    ],
  },
  {
    section: 'Inteligência de Mercado',
    items: [
      { id: 'DashboardInteligenciaMercado', label: 'Dashboard Mercado', icon: Activity },
      { id: 'RegistroAcoesConcorrente', label: 'Coleta de Dados', icon: Camera },
      { id: 'GestaoConcorrentesProdutos', label: 'Gestão de Concorrentes', icon: Briefcase },
      { id: 'GestaoContratosConcorrentes', label: 'Gestão de Contratos', icon: FileSignature },
    ],
  },
  {
    section: 'Assistente IA',
    items: [
      { id: 'AgenteTradeMarketing', label: 'Assistente Trade IA', icon: Bot },
    ],
  },
  {
    section: 'Financeiro',
    items: [
      { id: 'DashboardFinanceiro', label: 'Dashboard Financeiro', icon: LineChart },
      { id: 'GestaoFinanceira', label: 'Gestão Financeira', icon: DollarSign },
    ],
  },
  {
    section: 'Administração',
    items: [
      { id: 'Usuarios', label: 'Usuários', icon: UserIcon },
      { id: 'TiposDeUsuarioEPermissoes', label: 'Tipos de Usuário', icon: UserCircle },
      { id: 'LogsAuditoria', label: 'Logs de Auditoria', icon: History },
      { id: 'StatusSincronizacao', label: 'Status Sincronização', icon: RefreshCw },
      { id: 'Cargos', label: 'Cargos', icon: Building },
      { id: 'Revendas', label: 'Revendas', icon: Store },
      { id: 'Canais', label: 'Canais Padrão', icon: Settings },
      { id: 'FotografiaDeSucesso', label: 'Fotografia de Sucesso', icon: Camera },
      { id: 'GestorDeFormularios', label: 'Gestor de Formulários', icon: FileText },
      { id: 'MatrizPriorizacao', label: 'Matriz de Priorização', icon: TrendingUp },
      { id: 'VisaoApp', label: 'Visão APP', icon: Smartphone },
      { id: 'ConfiguracoesIA', label: 'Configurações de IA', icon: Sparkles },
      { id: 'ConfiguracaoAgente', label: 'Agente IA Trade', icon: Bot },
    ],
  },
];

// Módulos visuais exibíveis na home
const DISPLAY_MODULES = [
  {
    id: 'showTradeResults',
    label: 'Resultados de Execução (Trade)',
    description: 'Exibe KPIs, pilares FDS, canais e avaliações de trade. Ideal para vendedores que realizam rota de execução.',
    icon: CheckSquare,
    color: 'text-purple-600',
    defaultValue: true,
  },
  {
    id: 'showAssessmentResults',
    label: 'Resultados de Rotas Assessment',
    description: 'Exibe o acompanhamento de rotas diversas (formulários customizados). Ideal para gestores e avaliadores.',
    icon: Map,
    color: 'text-yellow-600',
    defaultValue: true,
  },
  {
    id: 'showDicas',
    label: 'Dicas de Execução (Boas Práticas)',
    description: 'Atalho destacado para boas práticas e dicas de execução no campo.',
    icon: Lightbulb,
    color: 'text-amber-600',
    defaultValue: true,
  },
  {
    id: 'showGamificacao',
    label: 'Gamificação e Conquistas',
    description: 'Painel de conquistas, badges e progresso do usuário.',
    icon: Trophy,
    color: 'text-emerald-600',
    defaultValue: true,
  },
];

const DEFAULT_CONFIG = {
  navbarButtons: ['home', 'avaliar', 'dashboard', 'agente', 'perfil'],
  homeShortcuts: ['NovaAvaliacaoTrade', 'RotasDiversas', 'PontosDeVenda', 'AgenteTradeMarketing'],
  showTradeResults: true,
  showAssessmentResults: true,
  showDicas: true,
  showGamificacao: true,
};

// Preview do celular
function MobilePreview({ config, tipoNome }) {
  const showTradeResults = config.showTradeResults !== false;
  const showAssessmentResults = config.showAssessmentResults !== false;
  const showDicas = config.showDicas !== false;
  const showGamificacao = config.showGamificacao !== false;
  const avgScore = showTradeResults ? 78 : null;

  return (
    <div className="flex flex-col items-center sticky top-4">
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Preview — {tipoNome}</p>
      <div className="relative w-[200px] bg-slate-900 rounded-[28px] shadow-2xl p-2 border-4 border-slate-800">
        {/* Notch */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-16 h-2.5 bg-slate-800 rounded-full z-10" />
        {/* Screen */}
        <div className="w-full bg-slate-100 rounded-[20px] overflow-hidden flex flex-col">
          {/* Hero */}
          <div className="bg-gradient-to-br from-purple-700 via-purple-600 to-indigo-600 px-3 pt-6 pb-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1">
                <div className="w-4 h-4 bg-white/15 rounded flex items-center justify-center">
                  <span className="text-white font-bold text-[6px]">P</span>
                </div>
                <span className="text-white font-bold text-[8px]">PDE</span>
              </div>
              <LogOut className="w-2.5 h-2.5 text-white/50" />
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center flex-shrink-0">
                <span className="text-white font-bold text-[10px]">U</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white/60 text-[7px]">Bom dia 👋</p>
                <p className="text-white font-bold text-[9px] truncate">{tipoNome}</p>
              </div>
              {showTradeResults && (
                <div className="flex flex-col items-center flex-shrink-0">
                  <span className="text-white font-bold text-[10px]">{avgScore}%</span>
                  <span className="text-white/50 text-[6px]">média</span>
                </div>
              )}
            </div>
          </div>

          {/* KPIs (Trade) */}
          {showTradeResults && (
            <div className="px-2 -mt-2 mb-2">
              <div className="bg-white rounded-xl shadow px-1 py-2 flex divide-x divide-slate-100">
                {[['12', 'Total'], ['8', 'Aprov.'], ['78%', 'Score'], ['3', 'Canais']].map(([v, l]) => (
                  <div key={l} className="flex-1 flex flex-col items-center">
                    <span className="text-slate-700 font-bold text-[9px]">{v}</span>
                    <span className="text-slate-400 text-[6px]">{l}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="px-2 pb-2 space-y-1.5">
            {/* Dicas */}
            {showDicas && (
              <div className="bg-white border border-purple-100 rounded-xl px-2 py-1.5 flex items-center gap-1.5">
                <div className="w-5 h-5 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Lightbulb className="w-3 h-3 text-purple-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-slate-700 font-bold text-[8px]">Dicas de Execução</p>
                </div>
                <div className="w-0.5 h-4 bg-purple-400 rounded-full" />
              </div>
            )}

            {/* Assessment */}
            {showAssessmentResults && (
              <div className="bg-white rounded-xl border border-slate-100 px-2 py-1.5">
                <div className="flex items-center gap-1 mb-1">
                  <div className="w-0.5 h-3 bg-purple-500 rounded-full" />
                  <TrendingUp className="w-2.5 h-2.5 text-purple-500" />
                  <p className="text-slate-700 text-[7px] font-bold">Rotas Assessment</p>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full">
                  <div className="h-1.5 w-3/5 bg-purple-400 rounded-full" />
                </div>
                <p className="text-purple-600 text-[7px] font-bold text-right mt-0.5">60%</p>
              </div>
            )}

            {/* Pilares Trade */}
            {showTradeResults && (
              <div className="grid grid-cols-2 gap-1">
                {[['PRESENÇA','bg-blue-500','text-blue-600','border-blue-100',70],['POSIC.','bg-purple-500','text-purple-600','border-purple-100',55]].map(([p,bar,text,border,pct]) => (
                  <div key={p} className={`bg-white border ${border} rounded-xl p-1.5`}>
                    <div className="flex justify-between mb-1">
                      <span className={`text-[6px] font-bold ${text}`}>{p}</span>
                      <span className={`text-[8px] font-bold ${text}`}>{pct}%</span>
                    </div>
                    <div className="h-1 bg-slate-100 rounded-full">
                      <div className={`h-1 ${bar} rounded-full`} style={{width:`${pct}%`}} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Ações */}
            <div className="grid grid-cols-2 gap-1">
              {showTradeResults && (
                <div className="bg-gradient-to-br from-purple-600 to-indigo-600 rounded-xl p-2 flex flex-col gap-1">
                  <div className="w-4 h-4 bg-white/20 rounded-lg flex items-center justify-center">
                    <CheckSquare className="w-2.5 h-2.5 text-white" />
                  </div>
                  <p className="text-white font-bold text-[7px]">Nova Avaliação</p>
                </div>
              )}
              <div className="bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl p-2 flex flex-col gap-1">
                <div className="w-4 h-4 bg-white/20 rounded-lg flex items-center justify-center">
                  <Map className="w-2.5 h-2.5 text-white" />
                </div>
                <p className="text-white font-bold text-[7px]">Rotas</p>
              </div>
            </div>

            {/* Gamificação */}
            {showGamificacao && (
              <div className="bg-white rounded-xl border border-slate-100 px-2 py-1.5 flex items-center gap-1.5">
                <Trophy className="w-3 h-3 text-amber-500 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-slate-700 font-bold text-[7px]">Conquistas</p>
                  <div className="flex gap-0.5 mt-0.5">
                    {[1,2,3].map(i => (
                      <div key={i} className="w-3 h-3 rounded-full bg-amber-100 flex items-center justify-center">
                        <Star className="w-1.5 h-1.5 text-amber-500" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Navbar */}
          <div className="bg-white border-t border-slate-200 px-1 py-1.5 flex justify-around items-center">
            {(config.navbarButtons || DEFAULT_CONFIG.navbarButtons).slice(0, 5).map(id => {
              const btn = NAVBAR_BUTTONS.find(b => b.id === id);
              if (!btn) return null;
              return (
                <div key={id} className="flex flex-col items-center gap-0.5">
                  <div className="w-5 h-5 flex items-center justify-center">
                    <btn.icon className="w-3 h-3 text-slate-400" />
                  </div>
                  <span className="text-[6px] text-slate-400 font-medium">{btn.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleItem({ item, checked, onChange }) {
  return (
    <div className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${checked ? 'bg-purple-50 border-purple-200' : 'bg-white border-slate-200'}`}>
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${checked ? 'bg-purple-100' : 'bg-slate-100'}`}>
        <item.icon className={`w-4 h-4 ${checked ? 'text-purple-600' : 'text-slate-400'}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${checked ? 'text-purple-800' : 'text-slate-600'}`}>{item.label}</p>
        {item.description && <p className="text-[11px] text-slate-400">{item.description}</p>}
        {item.section && <p className="text-[11px] text-slate-400">{item.section}</p>}
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        className="data-[state=checked]:bg-purple-600"
      />
    </div>
  );
}

export default function VisaoApp() {
  const [tiposUsuario, setTiposUsuario] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedTipo, setSelectedTipo] = useState(null);
  const [configs, setConfigs] = useState({});
  const { toast } = useToast();
  const { user: authUser } = useAuth();

  const loadData = useCallback(async () => {
    try {
      const tipos = await TipoUsuario.list();
      setTiposUsuario(tipos);
      const initialConfigs = {};
      tipos.forEach(t => {
        initialConfigs[t.id] = { ...DEFAULT_CONFIG, ...(t.mobileAppConfig || {}) };
      });
      setConfigs(initialConfigs);
      if (tipos.length > 0) setSelectedTipo(tipos[0]);
    } catch (err) {
      toast({ title: 'Erro', description: 'Erro ao carregar tipos de usuário.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { loadData(); }, [loadData]);

  const getConfig = (tipoId) => configs[tipoId] || { ...DEFAULT_CONFIG };

  const toggleNavbarButton = (tipoId, btnId) => {
    setConfigs(prev => {
      const cfg = { ...getConfig(tipoId) };
      const cur = cfg.navbarButtons || [];
      cfg.navbarButtons = cur.includes(btnId)
        ? cur.filter(id => id !== btnId)
        : [...cur, btnId];
      return { ...prev, [tipoId]: cfg };
    });
  };

  const toggleShortcut = (tipoId, shortcutId) => {
    setConfigs(prev => {
      const cfg = { ...getConfig(tipoId) };
      const cur = cfg.homeShortcuts || [];
      cfg.homeShortcuts = cur.includes(shortcutId)
        ? cur.filter(id => id !== shortcutId)
        : [...cur, shortcutId];
      return { ...prev, [tipoId]: cfg };
    });
  };

  const toggleModule = (tipoId, moduleId, value) => {
    setConfigs(prev => {
      const cfg = { ...getConfig(tipoId), [moduleId]: value };
      return { ...prev, [tipoId]: cfg };
    });
  };

  const saveConfig = async (tipoId) => {
    setSaving(true);
    try {
      const tipo = tiposUsuario.find(t => t.id === tipoId);
      await TipoUsuario.update(tipoId, { ...tipo, mobileAppConfig: configs[tipoId] });
      toast({ title: 'Salvo!', description: 'Configurações do app salvas com sucesso.' });
    } catch (err) {
      toast({ title: 'Erro', description: 'Não foi possível salvar.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const resetToDefault = (tipoId) => {
    setConfigs(prev => ({ ...prev, [tipoId]: { ...DEFAULT_CONFIG } }));
    toast({ title: 'Resetado', description: 'Configuração padrão restaurada. Salve para confirmar.' });
  };

  if (authUser?.tipo_usuario !== 'Administrador' && authUser?.role !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>Apenas administradores podem acessar esta página.</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  const currentConfig = selectedTipo ? getConfig(selectedTipo.id) : { ...DEFAULT_CONFIG };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <Smartphone className="w-8 h-8 text-purple-600" />
            Visão APP
          </h1>
          <p className="text-slate-500 mt-1">
            Personalize a interface mobile para cada tipo de usuário — defina quais módulos, botões e atalhos serão exibidos.
          </p>
        </div>
      </div>

      {tiposUsuario.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Shield className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">Nenhum tipo de usuário cadastrado.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

          {/* Seletor de tipos */}
          <div className="lg:col-span-1 space-y-2">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1 mb-3">Tipo de Usuário</p>
            {tiposUsuario.map(tipo => (
              <button
                key={tipo.id}
                onClick={() => setSelectedTipo(tipo)}
                className={`w-full text-left px-4 py-3 rounded-xl border transition-all flex items-center gap-3 ${
                  selectedTipo?.id === tipo.id
                    ? 'bg-purple-600 border-purple-600 text-white shadow-md'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-purple-300'
                }`}
              >
                <Shield className={`w-4 h-4 flex-shrink-0 ${selectedTipo?.id === tipo.id ? 'text-white' : 'text-purple-500'}`} />
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{tipo.nome}</p>
                  {tipo.mobileAppConfig && (
                    <p className={`text-[10px] ${selectedTipo?.id === tipo.id ? 'text-white/70' : 'text-green-600'}`}>
                      ✓ Configurado
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>

          {/* Configurações */}
          {selectedTipo && (
            <div className="lg:col-span-2 space-y-5">

              {/* Módulos visuais */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Settings className="w-4 h-4 text-purple-600" />
                    Módulos da Home
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Defina quais módulos serão exibidos na tela inicial do app para este tipo de usuário.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {DISPLAY_MODULES.map(mod => (
                    <ToggleItem
                      key={mod.id}
                      item={mod}
                      checked={currentConfig[mod.id] !== false}
                      onChange={(v) => toggleModule(selectedTipo.id, mod.id, v)}
                    />
                  ))}
                </CardContent>
              </Card>

              {/* Navbar */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Home className="w-4 h-4 text-purple-600" />
                      Navbar Inferior
                    </CardTitle>
                    <Badge variant="outline" className="text-xs">
                      {(currentConfig.navbarButtons || []).length}/5 botões
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">
                    Selecione até 5 botões para a barra de navegação inferior.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {NAVBAR_BUTTONS.map(btn => (
                    <ToggleItem
                      key={btn.id}
                      item={btn}
                      checked={(currentConfig.navbarButtons || []).includes(btn.id)}
                      onChange={() => {
                        const cur = currentConfig.navbarButtons || [];
                        if (!cur.includes(btn.id) && cur.length >= 5) {
                          toast({ title: 'Limite atingido', description: 'A navbar suporta no máximo 5 botões.', variant: 'destructive' });
                          return;
                        }
                        toggleNavbarButton(selectedTipo.id, btn.id);
                      }}
                    />
                  ))}
                </CardContent>
              </Card>

              {/* Atalhos da Home */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <LayoutDashboard className="w-4 h-4 text-purple-600" />
                      Atalhos da Home
                    </CardTitle>
                    <Badge variant="outline" className="text-xs">
                      {(currentConfig.homeShortcuts || []).length} selecionados
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">
                    Selecione quais páginas aparecerão como atalhos rápidos na tela inicial do app.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                   {HOME_SHORTCUT_SECTIONS.map(sec => {
                     // Mostrar todos os itens sem filtro — o admin decide explicitamente
                     const visibleItems = sec.items;

                     if (visibleItems.length === 0) return null;

                     return (
                       <div key={sec.section}>
                         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">{sec.section}</p>
                         <div className="space-y-1.5">
                           {visibleItems.map(item => (
                             <ToggleItem
                               key={item.id}
                               item={item}
                               checked={(currentConfig.homeShortcuts || []).includes(item.id)}
                               onChange={() => toggleShortcut(selectedTipo.id, item.id)}
                             />
                           ))}
                         </div>
                       </div>
                     );
                   })}
                 </CardContent>
              </Card>

              {/* Actions */}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => resetToDefault(selectedTipo.id)}
                  disabled={saving}
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Restaurar Padrão
                </Button>
                <Button
                  className="flex-1 bg-purple-600 hover:bg-purple-700"
                  onClick={() => saveConfig(selectedTipo.id)}
                  disabled={saving}
                >
                  {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  Salvar
                </Button>
              </div>
            </div>
          )}

          {/* Preview */}
          {selectedTipo && (
            <div className="lg:col-span-1">
              <MobilePreview config={currentConfig} tipoNome={selectedTipo.nome} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}