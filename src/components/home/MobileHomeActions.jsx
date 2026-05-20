import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckSquare, TrendingUp, Bot, Map, User as UserIcon, BarChart3,
  LayoutDashboard, AlertCircle, Store, Package, Activity, DollarSign,
  FileText, Lightbulb, UserCircle, Calendar, Clock, Camera, Briefcase,
  FileSignature, FileBarChart, History, BookOpen, KeyRound, LineChart,
  Settings, Building, Sparkles
} from 'lucide-react';
import { filterShortcutsByPermission } from './ShortcutPermissionFilter';

const PAGE_ICON_MAP = {
  Dashboard: LayoutDashboard,
  NovaAvaliacaoTrade: CheckSquare,
  RotasDiversas: Map,
  DashboardRotasDiversas: BarChart3,
  MapaRotas: Map,
  RelatoriosAvancados: FileBarChart,
  AvaliacoesPendentes: AlertCircle,
  PontosDeVenda: Store,
  Perfil: UserIcon,
  MinhasTarefas: CheckSquare,
  AlterarSenha: KeyRound,
  BoasPraticas: BookOpen,
  Materiais: Package,
  GestaoDeLancamentos: FileText,
  GestaoDosPDVs: Store,
  Estoque: Package,
  SolicitacaoDeMateriais: AlertCircle,
  RelatoriosMateriais: BarChart3,
  DashboardPromotor: UserCircle,
  AgendaDeAvaliacao: Calendar,
  GerenciarAgendas: Clock,
  DashboardInteligenciaMercado: Activity,
  RegistroAcoesConcorrente: Camera,
  GestaoConcorrentesProdutos: Briefcase,
  GestaoContratosConcorrentes: FileSignature,
  AgenteTradeMarketing: Bot,
  DashboardFinanceiro: LineChart,
  GestaoFinanceira: DollarSign,
  Usuarios: UserIcon,
  TiposDeUsuarioEPermissoes: UserCircle,
  LogsAuditoria: History,
  StatusSincronizacao: Settings,
  Cargos: Building,
  Revendas: Store,
  Canais: Settings,
  FotografiaDeSucesso: Camera,
  GestorDeFormularios: FileText,
  MatrizPriorizacao: TrendingUp,
  VisaoApp: Settings,
  ConfiguracoesIA: Sparkles,
  ConfiguracaoAgente: Bot,
};

const PAGE_LABEL_MAP = {
  Dashboard: 'Dashboard',
  NovaAvaliacaoTrade: 'Nova Avaliação Trade',
  RotasDiversas: 'Rotas Diversas',
  DashboardRotasDiversas: 'Dashboard Rotas',
  MapaRotas: 'Mapa de Rotas',
  RelatoriosAvancados: 'Relatórios Avançados',
  AvaliacoesPendentes: 'Avaliações Pendentes',
  PontosDeVenda: 'Pontos de Venda',
  Perfil: 'Meu Perfil',
  MinhasTarefas: 'Minhas Tarefas',
  AlterarSenha: 'Alterar Senha',
  BoasPraticas: 'Boas Práticas',
  Materiais: 'Materiais',
  GestaoDeLancamentos: 'Gestão de Lançamentos',
  GestaoDosPDVs: 'Gestão dos PDVs',
  Estoque: 'Estoque',
  SolicitacaoDeMateriais: 'Solicitação de Materiais',
  RelatoriosMateriais: 'Relatórios Materiais',
  DashboardPromotor: 'Dashboard Promotor',
  AgendaDeAvaliacao: 'Agenda de Avaliação',
  GerenciarAgendas: 'Gerenciar Agendas',
  DashboardInteligenciaMercado: 'Dashboard Mercado',
  RegistroAcoesConcorrente: 'Coleta de Dados',
  GestaoConcorrentesProdutos: 'Gestão de Concorrentes',
  GestaoContratosConcorrentes: 'Gestão de Contratos',
  AgenteTradeMarketing: 'Assistente Trade IA',
  DashboardFinanceiro: 'Dashboard Financeiro',
  GestaoFinanceira: 'Gestão Financeira',
  Usuarios: 'Usuários',
  TiposDeUsuarioEPermissoes: 'Tipos de Usuário',
  LogsAuditoria: 'Logs de Auditoria',
  StatusSincronizacao: 'Status Sincronização',
  Cargos: 'Cargos',
  Revendas: 'Revendas',
  Canais: 'Canais Padrão',
  FotografiaDeSucesso: 'Fotografia de Sucesso',
  GestorDeFormularios: 'Gestor de Formulários',
  MatrizPriorizacao: 'Matriz de Priorização',
  VisaoApp: 'Visão APP',
  ConfiguracoesIA: 'Configurações de IA',
  ConfiguracaoAgente: 'Agente IA Trade',
};

const SNAKE_TO_PASCAL = {
  nova_avaliacao: 'NovaAvaliacaoTrade',
  nova_avaliacao_trade: 'NovaAvaliacaoTrade',
  rotas_diversas: 'RotasDiversas',
  dashboard: 'Dashboard',
  dashboard_rotas: 'DashboardRotasDiversas',
  dashboard_rotas_diversas: 'DashboardRotasDiversas',
  mapa_rotas: 'MapaRotas',
  relatorios_avancados: 'RelatoriosAvancados',
  avaliacoes_pendentes: 'AvaliacoesPendentes',
  pontos_de_venda: 'PontosDeVenda',
  perfil: 'Perfil',
  minhas_tarefas: 'MinhasTarefas',
  alterar_senha: 'AlterarSenha',
  boas_praticas: 'BoasPraticas',
  materiais: 'Materiais',
  gestao_de_lancamentos: 'GestaoDeLancamentos',
  gestao_dos_pdvs: 'GestaoDosPDVs',
  estoque: 'Estoque',
  solicitacao_de_materiais: 'SolicitacaoDeMateriais',
  relatorios_materiais: 'RelatoriosMateriais',
  dashboard_promotor: 'DashboardPromotor',
  agenda_de_avaliacao: 'AgendaDeAvaliacao',
  gerenciar_agendas: 'GerenciarAgendas',
  dashboard_inteligencia_mercado: 'DashboardInteligenciaMercado',
  registro_acoes_concorrente: 'RegistroAcoesConcorrente',
  gestao_concorrentes_produtos: 'GestaoConcorrentesProdutos',
  gestao_contratos_concorrentes: 'GestaoContratosConcorrentes',
  agente_ia: 'AgenteTradeMarketing',
  agente_trade_marketing: 'AgenteTradeMarketing',
  dashboard_financeiro: 'DashboardFinanceiro',
  gestao_financeira: 'GestaoFinanceira',
  usuarios: 'Usuarios',
  tipos_de_usuario: 'TiposDeUsuarioEPermissoes',
  tipos_de_usuario_e_permissoes: 'TiposDeUsuarioEPermissoes',
  logs_auditoria: 'LogsAuditoria',
  status_sincronizacao: 'StatusSincronizacao',
  cargos: 'Cargos',
  revendas: 'Revendas',
  canais: 'Canais',
  fotografia_de_sucesso: 'FotografiaDeSucesso',
  gestor_de_formularios: 'GestorDeFormularios',
  matriz_priorizacao: 'MatrizPriorizacao',
  visao_app: 'VisaoApp',
  configuracoes_ia: 'ConfiguracoesIA',
  configuracao_agente: 'ConfiguracaoAgente',
};

function normalizeId(id) {
  if (!id) return null;
  if (PAGE_ICON_MAP[id]) return id;
  return SNAKE_TO_PASCAL[id.toLowerCase()] || null;
}

/* Enterprise BI color palette — solid, no gradients */
const CARD_COLORS = [
  { bg: '#2563EB', text: '#ffffff' },
  { bg: '#0369a1', text: '#ffffff' },
  { bg: '#059669', text: '#ffffff' },
  { bg: '#0369a1', text: '#ffffff' },
  { bg: '#d97706', text: '#ffffff' },
  { bg: '#0891b2', text: '#ffffff' },
  { bg: '#dc2626', text: '#ffffff' },
  { bg: '#374151', text: '#ffffff' },
];

const SECTION_MAP = {
  'NovaAvaliacaoTrade': 'Avaliações',
  'RotasDiversas': 'Avaliações',
  'AvaliacoesPendentes': 'Avaliações',
  'RegistroAcoesConcorrente': 'Avaliações',
  'Dashboard': 'Dashboards',
  'DashboardRotasDiversas': 'Dashboards',
  'DashboardPromotor': 'Dashboards',
  'DashboardInteligenciaMercado': 'Dashboards',
  'DashboardFinanceiro': 'Dashboards',
  'AgenteTradeMarketing': 'Agentes & IA',
  'ConfiguracaoAgente': 'Agentes & IA',
  'PontosDeVenda': 'Gestão de Dados',
  'GestaoDosPDVs': 'Gestão de Dados',
  'Materiais': 'Gestão de Dados',
  'Estoque': 'Gestão de Dados',
  'SolicitacaoDeMateriais': 'Gestão de Dados',
  'Usuarios': 'Gestão de Dados',
  'Revendas': 'Gestão de Dados',
  'GestorDeFormularios': 'Gestão de Dados',
  'RelatoriosAvancados': 'Relatórios',
  'RelatoriosMateriais': 'Relatórios',
  'MapaRotas': 'Relatórios',
  'Perfil': 'Configurações',
  'AlterarSenha': 'Configurações',
  'BoasPraticas': 'Configurações',
  'Cargos': 'Configurações',
  'Canais': 'Configurações',
  'FotografiaDeSucesso': 'Configurações',
  'MatrizPriorizacao': 'Configurações',
  'TiposDeUsuarioEPermissoes': 'Configurações',
  'LogsAuditoria': 'Configurações',
  'ConfiguracoesIA': 'Configurações',
  'GestaoFinanceira': 'Configurações',
};

function ActionCard({ to, Icon, label, color }) {
  return (
    <Link to={to} className="block h-full">
      <motion.div
        whileTap={{ scale: 0.96 }}
        className="rounded-xl p-3.5 flex flex-col gap-2.5 h-full min-h-[82px]"
        style={{
          background: color.bg,
          boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
        }}
      >
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: 'rgba(255,255,255,0.15)' }}
        >
          <Icon className="text-white" style={{ width: '16px', height: '16px' }} />
        </div>
        <p className="font-semibold text-[12px] leading-tight text-white">{label}</p>
      </motion.div>
    </Link>
  );
}

const sectionOrder = ['Avaliações', 'Dashboards', 'Agentes & IA', 'Gestão de Dados', 'Relatórios', 'Configurações', 'Outros'];

export default function MobileHomeActions({ showTradeResults, homeShortcuts, hasPermission }) {
  if (!homeShortcuts || homeShortcuts.length === 0) return null;

  const seen = new Set();
  const filtered = homeShortcuts
    .map(rawId => normalizeId(rawId))
    .filter(id => {
      if (!id || seen.has(id)) return false;
      if (!showTradeResults && ['NovaAvaliacaoTrade', 'Dashboard'].includes(id)) return false;
      seen.add(id);
      return true;
    });

  const permitted = hasPermission
    ? filterShortcutsByPermission(filtered, hasPermission)
    : filtered;

  if (permitted.length === 0) return null;

  const grouped = {};
  permitted.forEach(id => {
    const section = SECTION_MAP[id] || 'Outros';
    if (!grouped[section]) grouped[section] = [];
    grouped[section].push(id);
  });

  const sortedSections = sectionOrder.filter(s => grouped[s]);
  let globalIndex = 0;

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="w-0.5 h-4 rounded-full" style={{ background: '#2563EB' }} />
        <h2 className="text-[10px] font-bold tracking-widest uppercase" style={{ color: '#6B7280' }}>
          Ações Rápidas
        </h2>
      </div>

      {sortedSections.map(section => (
        <div key={section}>
          <h3 className="text-[11px] font-semibold mb-2 px-0.5" style={{ color: '#9CA3AF' }}>{section}</h3>
          <div className="grid grid-cols-2 gap-2.5">
            {grouped[section].map(id => {
              const Icon = PAGE_ICON_MAP[id] || Settings;
              const label = PAGE_LABEL_MAP[id] || id;
              const color = CARD_COLORS[globalIndex++ % CARD_COLORS.length];
              return (
                <ActionCard
                  key={id}
                  to={`/${id}`}
                  Icon={Icon}
                  label={label}
                  color={color}
                />
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}