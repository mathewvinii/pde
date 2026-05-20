import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  LayoutDashboard,
  ClipboardList,
  Map,
  AlertCircle,
  Store,
  UserCircle,
  Calendar,
  Users,
  Settings,
  Building,
  FileText,
  DollarSign,
  Menu,
  X,
  LogOut,
  Clock,
  Camera,
  User as UserIcon,
  TrendingUp,
  LineChart,
  BookOpen,
  BarChart3,
  KeyRound,
  Package,
  Briefcase,
  Activity,
  FileSignature,
  Sparkles,
  Search,
  FileBarChart,
  History,
  RefreshCw,
  ChevronDown,
  Bot,
  Smartphone,
  Download,
  Bell
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { usePagePrefetch } from '../hooks/usePagePrefetch';
import GlobalSearchTrigger from '../search/GlobalSearchTrigger';
import { NotificationProvider, useNotification } from '../notifications/NotificationCenter';

/* ── Palette constants ── */
const S = {
  bg:           '#0B1F4D',
  bgItem:       'rgba(255,255,255,0.04)',
  bgItemHover:  'rgba(255,255,255,0.07)',
  bgItemActive: 'rgba(59,130,246,0.18)',
  border:       'rgba(255,255,255,0.08)',
  textPrimary:  'rgba(255,255,255,0.88)',
  textSecondary:'rgba(255,255,255,0.44)',
  textSection:  'rgba(255,255,255,0.26)',
  accent:       '#3B82F6',
  accentLight:  '#93C5FD',
};

function DesktopLayoutContent({
  children,
  currentPageName,
  user,
  hasPermission,
  handleLogout,
  isOpen,
  setIsOpen
}) {
  const location = useLocation();
  const { prefetchPage } = usePagePrefetch();

  const [openSections, setOpenSections] = React.useState({});

  const toggleSection = (title) => {
    setOpenSections(prev => ({ ...prev, [title]: !prev[title] }));
  };

  const isSectionOpen = (title, visibleItems) => {
    if (title in openSections) return openSections[title];
    if (title === 'PRINCIPAL') return true;
    return visibleItems.some(item => location.pathname === createPageUrl(item.path));
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 5) return "Boa madrugada";
    if (hour < 12) return "Bom dia";
    if (hour < 18) return "Boa tarde";
    return "Boa noite";
  };

  const capitalizeFirstLetter = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const formattedDate = capitalizeFirstLetter(format(new Date(), "eeee, dd 'de' MMMM", { locale: ptBR }));

  const hasSectionPermissions = (sectionConfig) => {
    if (sectionConfig.permission && !sectionConfig.permission(user)) return false;
    const visibleItems = sectionConfig.items.filter(item =>
      (item.permission && item.permission(user)) || hasPermission(item.path, 'visualizar')
    );
    return visibleItems.length > 0;
  };

  const menuSections = [
    {
      title: "PRINCIPAL",
      icon: <LayoutDashboard className="w-3.5 h-3.5" />,
      items: [
        { name: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" />, path: "Dashboard" },
        { name: "Nova Avaliação Trade", icon: <ClipboardList className="w-4 h-4" />, path: "NovaAvaliacaoTrade", permission: (u) => hasPermission("NovaAvaliacaoTrade", "visualizar", u) },
        { name: "Rotas Diversas", icon: <Map className="w-4 h-4" />, path: "RotasDiversas", permission: (u) => hasPermission("RotasDiversas", "visualizar", u) },
        { name: "Dashboard Rotas", icon: <BarChart3 className="w-4 h-4" />, path: "DashboardRotasDiversas", permission: (u) => hasPermission("DashboardRotasDiversas", "visualizar", u) },
        { name: "Mapa de Rotas", icon: <Map className="w-4 h-4" />, path: "MapaRotas", permission: (u) => hasPermission("MapaRotas", "visualizar", u) },
        { name: "Relatórios Avançados", icon: <FileBarChart className="w-4 h-4" />, path: "RelatoriosAvancados", permission: (u) => hasPermission("RelatoriosAvancados", "visualizar", u) },
        { name: "Avaliações Pendentes", icon: <AlertCircle className="w-4 h-4" />, path: "AvaliacoesPendentes", permission: (u) => hasPermission("AvaliacoesPendentes", "visualizar", u) },
        { name: "Pontos de Venda", icon: <Store className="w-4 h-4" />, path: "PontosDeVenda", permission: (u) => hasPermission("PontosDeVenda", "visualizar", u) },
        { name: "Meu Perfil", icon: <UserIcon className="w-4 h-4" />, path: "Perfil" },
        { name: "Minhas Tarefas", icon: <ClipboardList className="w-4 h-4" />, path: "MinhasTarefas" },
        { name: "Alterar Senha", icon: <KeyRound className="w-4 h-4" />, path: "AlterarSenha" }
      ]
    },
    {
      title: "GESTÃO MATERIAIS",
      icon: <Package className="w-3.5 h-3.5" />,
      permission: (u) => hasPermission("Materiais", "visualizar", u),
      items: [
        { name: "Materiais", icon: <Package className="w-4 h-4" />, path: "Materiais", permission: (u) => hasPermission("Materiais", "visualizar", u) },
        { name: "Gestão de Lançamentos", icon: <FileText className="w-4 h-4" />, path: "GestaoDeLancamentos", permission: (u) => hasPermission("GestaoDeLancamentos", "visualizar", u) },
        { name: "Gestão dos PDVs", icon: <Store className="w-4 h-4" />, path: "GestaoDosPDVs", permission: (u) => hasPermission("GestaoDosPDVs", "visualizar", u) },
        { name: "Estoque", icon: <ClipboardList className="w-4 h-4" />, path: "Estoque", permission: (u) => hasPermission("Estoque", "visualizar", u) },
        { name: "Solicitação de Materiais", icon: <AlertCircle className="w-4 h-4" />, path: "SolicitacaoDeMateriais", permission: (u) => hasPermission("SolicitacaoDeMateriais", "visualizar", u) },
        { name: "Relatórios", icon: <BarChart3 className="w-4 h-4" />, path: "RelatoriosMateriais", permission: (u) => hasPermission("RelatoriosMateriais", "visualizar", u) },
      ]
    },
    {
      title: "ÁREA DO PROMOTOR",
      icon: <UserCircle className="w-3.5 h-3.5" />,
      permission: (u) => hasPermission("DashboardPromotor", "visualizar", u) || hasPermission("AgendaDeAvaliacao", "visualizar", u),
      items: [
        { name: "Dashboard Promotor", icon: <UserCircle className="w-4 h-4" />, path: "DashboardPromotor", permission: (u) => hasPermission("DashboardPromotor", "visualizar", u) },
        { name: "Agenda de Avaliação", icon: <Calendar className="w-4 h-4" />, path: "AgendaDeAvaliacao", permission: (u) => hasPermission("AgendaDeAvaliacao", "visualizar", u) }
      ]
    },
    {
      title: "GESTÃO DE PROMOTORES",
      icon: <Clock className="w-3.5 h-3.5" />,
      permission: (u) => hasPermission("GerenciarAgendas", "visualizar", u),
      items: [
        { name: "Gerenciar Agendas", icon: <Clock className="w-4 h-4" />, path: "GerenciarAgendas", permission: (u) => hasPermission("GerenciarAgendas", "visualizar", u) }
      ]
    },
    {
      title: "INTELIGÊNCIA DE MERCADO",
      icon: <Activity className="w-3.5 h-3.5" />,
      permission: (u) => u?.role === 'admin' || u?.tipo_usuario === "Administrador" || hasPermission("DashboardInteligenciaMercado", "visualizar", u),
      items: [
        { name: "Dashboard Mercado", icon: <Activity className="w-4 h-4" />, path: "DashboardInteligenciaMercado", permission: (u) => hasPermission("DashboardInteligenciaMercado", "visualizar", u) },
        { name: "Coleta de Dados", icon: <Camera className="w-4 h-4" />, path: "RegistroAcoesConcorrente", permission: (u) => hasPermission("RegistroAcoesConcorrente", "visualizar", u) },
        { name: "Gestão de Concorrentes", icon: <Briefcase className="w-4 h-4" />, path: "GestaoConcorrentesProdutos", permission: (u) => hasPermission("GestaoConcorrentesProdutos", "visualizar", u) },
        { name: "Gestão de Contratos", icon: <FileSignature className="w-4 h-4" />, path: "GestaoContratosConcorrentes", permission: (u) => hasPermission("GestaoContratosConcorrentes", "visualizar", u) },
      ]
    },
    {
      title: "ASSISTENTE IA",
      icon: <Bot className="w-3.5 h-3.5" />,
      items: [
        { name: "Assistente Trade IA", icon: <Bot className="w-4 h-4" />, path: "AgenteTradeMarketing" },
      ]
    },
    {
      title: "FINANCEIRO",
      icon: <DollarSign className="w-3.5 h-3.5" />,
      permission: (u) => hasPermission("GestaoFinanceira", "visualizar", u),
      items: [
        { name: "Dashboard Financeiro", icon: <LineChart className="w-4 h-4" />, path: "DashboardFinanceiro", permission: (u) => hasPermission("DashboardFinanceiro", "visualizar", u) },
        { name: "Gestão Financeira", icon: <DollarSign className="w-4 h-4" />, path: "GestaoFinanceira", permission: (u) => hasPermission("GestaoFinanceira", "visualizar", u) }
      ]
    },
    {
      title: "ADMINISTRAÇÃO",
      icon: <Settings className="w-3.5 h-3.5" />,
      permission: (u) => u?.role === 'admin' || u?.tipo_usuario === "Administrador",
      items: [
        { name: "Usuários", icon: <Users className="w-4 h-4" />, path: "Usuarios" },
        { name: "Tipos de Usuário", icon: <UserCircle className="w-4 h-4" />, path: "TiposDeUsuarioEPermissoes" },
        { name: "Logs de Auditoria", icon: <History className="w-4 h-4" />, path: "LogsAuditoria" },
        { name: "Status Sincronização", icon: <RefreshCw className="w-4 h-4" />, path: "StatusSincronizacao" },
        { name: "Cargos", icon: <Building className="w-4 h-4" />, path: "Cargos" },
        { name: "Revendas", icon: <Store className="w-4 h-4" />, path: "Revendas" },
        { name: "Canais Padrão", icon: <Settings className="w-4 h-4" />, path: "Canais" },
        { name: "Fotografia de Sucesso", icon: <Camera className="w-4 h-4" />, path: "FotografiaDeSucesso" },
        { name: "Gestor de Formulários", icon: <FileText className="w-4 h-4" />, path: "GestorDeFormularios" },
        { name: "Matriz de Priorização", icon: <TrendingUp className="w-4 h-4" />, path: "MatrizPriorizacao" },
        { name: "Visão APP", icon: <Smartphone className="w-4 h-4" />, path: "VisaoApp" },
        { name: "Configurações de IA", icon: <Sparkles className="w-4 h-4" />, path: "ConfiguracoesIA" },
        { name: "Agente IA Trade", icon: <Bot className="w-4 h-4" />, path: "ConfiguracaoAgente" },
        { name: "Exportar Dados", icon: <Download className="w-4 h-4" />, path: "ExportarDados", permission: (u) => u?.role === 'admin' || u?.tipo_usuario === "Administrador" },
      ]
    },
  ];

  const boasPraticasItem = { name: "Boas Práticas", icon: <BookOpen className="w-4 h-4" />, path: "BoasPraticas" };

  /* ── Page name formatter ── */
  const formatPageName = (name) => {
    if (!name) return "Dashboard";
    const map = {
      Dashboard: "Dashboard",
      NovaAvaliacaoTrade: "Nova Avaliação Trade",
      AvaliacoesPendentes: "Avaliações Pendentes",
      DashboardRotasDiversas: "Dashboard Rotas Diversas",
      RotasDiversas: "Rotas Diversas",
      PontosDeVenda: "Pontos de Venda",
      RelatoriosAvancados: "Relatórios Avançados",
      GestorDeFormularios: "Gestor de Formulários",
      FotografiaDeSucesso: "Fotografia de Sucesso",
      TiposDeUsuarioEPermissoes: "Tipos de Usuário e Permissões",
      AgenteTradeMarketing: "Assistente Trade IA",
      DashboardInteligenciaMercado: "Inteligência de Mercado",
      RegistroAcoesConcorrente: "Coleta de Dados",
      GestaoConcorrentesProdutos: "Gestão de Concorrentes",
      GestaoContratosConcorrentes: "Gestão de Contratos",
      DashboardFinanceiro: "Dashboard Financeiro",
      GestaoFinanceira: "Gestão Financeira",
      MapaRotas: "Mapa de Rotas",
      MinhasTarefas: "Minhas Tarefas",
      BoasPraticas: "Boas Práticas",
      AlterarSenha: "Alterar Senha",
      StatusSincronizacao: "Status de Sincronização",
      LogsAuditoria: "Logs de Auditoria",
      MatrizPriorizacao: "Matriz de Priorização",
      ConfiguracoesIA: "Configurações de IA",
      ConfiguracaoAgente: "Agente IA Trade",
      GestaoDosPDVs: "Gestão dos PDVs",
      GestaoDeLancamentos: "Gestão de Lançamentos",
      SolicitacaoDeMateriais: "Solicitação de Materiais",
      RelatoriosMateriais: "Relatórios de Materiais",
      DashboardPromotor: "Dashboard Promotor",
      AgendaDeAvaliacao: "Agenda de Avaliação",
      GerenciarAgendas: "Gerenciar Agendas",
      GerenciarApelidos: "Gerenciar Apelidos",
      ExportarDados: "Exportar Dados",
    };
    return map[name] || name.replace(/([A-Z])/g, ' $1').trim();
  };

  return (
    <div className="flex h-screen font-sans" style={{ background: '#F5F7FA' }}>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ── Sidebar BI Premium ── */}
      <div
        className={cn(
          "fixed top-0 left-0 z-50 h-full transition-transform duration-250 ease-in-out",
          "transform", isOpen ? "translate-x-0" : "-translate-x-full",
          "md:relative md:translate-x-0 md:flex md:z-auto",
          "flex flex-col w-[220px] flex-shrink-0"
        )}
        role="navigation"
        aria-label="Menu Principal"
      >
        <div
          className="flex flex-col h-full overflow-hidden"
          style={{ background: S.bg, borderRight: `1px solid ${S.border}`, boxShadow: '4px 0 24px rgba(11,31,77,0.2)' }}
        >
          {/* ── Brand ── */}
          <div className="flex items-center justify-between px-4 pt-5 pb-4">
            <Link
              to={createPageUrl("Dashboard")}
              className="flex items-center gap-2.5 group"
              onClick={() => setIsOpen(false)}
              onMouseEnter={() => prefetchPage("Dashboard")}
            >
              <div className="w-7 h-7 rounded-lg overflow-hidden flex-shrink-0" style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.3)' }}>
                <img
                  src="https://media.base44.com/images/public/6827a4a30296ae9c0a68c4c0/24b7a205d_901694_PDE_Trade_Vision_Logo_HQ.png"
                  alt="PDE Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h1 className="text-[13px] font-bold leading-tight" style={{ color: S.textPrimary }}>Trade Vision</h1>
                <p className="text-[9px] font-semibold tracking-widest uppercase" style={{ color: S.textSecondary }}>PDE Enterprise</p>
              </div>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden rounded-lg w-7 h-7"
              style={{ color: S.textSecondary }}
              onClick={() => setIsOpen(false)}
              aria-label="Fechar menu"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>

          {/* ── User card ── */}
          <div
            className="mx-3 mb-3 px-3 py-2.5 rounded-lg flex items-center gap-2.5"
            style={{ background: 'rgba(255,255,255,0.06)', border: `1px solid ${S.border}` }}
          >
            <div className="relative flex-shrink-0">
              <Avatar className="h-7 w-7">
                <AvatarImage src={user?.avatarUrl || ""} alt={user?.full_name || "Usuário"} />
                <AvatarFallback className="text-[10px] font-bold text-white" style={{ background: '#2563EB' }}>
                  {user?.full_name?.substring(0, 2).toUpperCase() || "US"}
                </AvatarFallback>
              </Avatar>
              <div className="absolute -bottom-0.5 -right-0.5 w-2 h-2 bg-emerald-400 border-2 rounded-full" style={{ borderColor: S.bg }} />
            </div>
            <div className="flex-1 min-w-0">
              <Link to={createPageUrl("Perfil")} onClick={() => setIsOpen(false)} className="block hover:opacity-80 transition-opacity">
                <p className="text-[11.5px] font-semibold truncate" style={{ color: S.textPrimary }}>
                  {(user?.apelido || user?.full_name) || "Usuário"}
                </p>
                <p className="text-[9.5px] truncate" style={{ color: S.textSecondary }}>
                  {user?.cargo || user?.tipo_usuario || "Usuário"}
                </p>
              </Link>
            </div>
          </div>

          {/* ── Menu items ── */}
          <div className="flex-grow overflow-y-auto px-2 custom-scrollbar pb-2">
            {menuSections.map((section) => {
              if (!hasSectionPermissions(section)) return null;
              const visibleItems = section.items.filter(item =>
                (item.permission && item.permission(user)) || hasPermission(item.path, 'visualizar')
              );
              if (visibleItems.length === 0 && section.title !== "PRINCIPAL") return null;

              const open = isSectionOpen(section.title, visibleItems);
              const hasActive = visibleItems.some(item => location.pathname === createPageUrl(item.path));

              return (
                <div key={section.title} className="mb-0.5">
                  {/* Section header */}
                  <button
                    type="button"
                    onClick={() => section.title !== 'PRINCIPAL' ? toggleSection(section.title) : null}
                    className="w-full flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors duration-150"
                    style={{ cursor: section.title !== 'PRINCIPAL' ? 'pointer' : 'default' }}
                    aria-expanded={open}
                  >
                    <span style={{ color: hasActive ? S.accentLight : S.textSection }}>{section.icon}</span>
                    <h2
                      className="text-[9px] font-bold tracking-widest uppercase flex-1 text-left"
                      style={{ color: hasActive ? S.accentLight : S.textSection }}
                    >
                      {section.title}
                    </h2>
                    {section.title !== 'PRINCIPAL' && (
                      <ChevronDown
                        className={cn("w-2.5 h-2.5 transition-transform duration-200", open ? "rotate-0" : "-rotate-90")}
                        style={{ color: S.textSection }}
                      />
                    )}
                  </button>

                  {/* Items */}
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        key="content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.16, ease: 'easeInOut' }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-px pb-1 pt-0.5">
                          {visibleItems.map((item) => {
                            const pagePath = createPageUrl(item.path);
                            const isActive = location.pathname === pagePath ||
                              (item.path === "Dashboard" && (location.pathname === "/" || location.pathname === createPageUrl("Dashboard")));

                            return (
                              <Link
                                key={item.path}
                                to={pagePath}
                                onClick={() => setIsOpen(false)}
                                onMouseEnter={() => prefetchPage(item.path)}
                                aria-current={isActive ? "page" : undefined}
                                className="group flex items-center gap-2 px-2.5 py-[5px] rounded-md transition-all duration-150 text-sm relative"
                                style={{
                                  background: isActive ? S.bgItemActive : 'transparent',
                                  color: isActive ? '#93C5FD' : S.textSecondary,
                                  fontWeight: isActive ? '500' : '400',
                                }}
                                onMouseEnter={(e) => {
                                  prefetchPage(item.path);
                                  if (!isActive) e.currentTarget.style.background = S.bgItemHover;
                                  if (!isActive) e.currentTarget.style.color = 'rgba(255,255,255,0.72)';
                                }}
                                onMouseLeave={(e) => {
                                  if (!isActive) e.currentTarget.style.background = 'transparent';
                                  if (!isActive) e.currentTarget.style.color = S.textSecondary;
                                }}
                              >
                                {isActive && (
                                  <motion.div
                                    className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full"
                                    style={{ background: '#3B82F6' }}
                                    layoutId="activeBarSidebar"
                                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                                  />
                                )}
                                <div className="flex-shrink-0" style={{ color: isActive ? '#60A5FA' : 'rgba(255,255,255,0.35)' }}>
                                  {React.cloneElement(item.icon, { strokeWidth: isActive ? 2 : 1.75, className: 'w-[14px] h-[14px]' })}
                                </div>
                                <span className="truncate text-[12px]">{item.name}</span>
                              </Link>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}

            {/* Boas Práticas */}
            {hasPermission(boasPraticasItem.path, 'visualizar') && (
              <div className="mb-1 mt-1">
                <Link
                  to={createPageUrl(boasPraticasItem.path)}
                  className="flex items-center gap-2 px-2.5 py-[5px] rounded-md transition-all duration-150 text-[12px] relative"
                  style={{
                    background: location.pathname === createPageUrl(boasPraticasItem.path) ? 'rgba(16,185,129,0.15)' : 'transparent',
                    color: location.pathname === createPageUrl(boasPraticasItem.path) ? '#6ee7b7' : S.textSecondary,
                  }}
                  onClick={() => setIsOpen(false)}
                  onMouseEnter={() => prefetchPage(boasPraticasItem.path)}
                >
                  <BookOpen className="w-[14px] h-[14px] flex-shrink-0" strokeWidth={1.75} />
                  <span className="truncate flex-1">Boas Práticas</span>
                  <Sparkles className="w-2.5 h-2.5" style={{ color: '#34d399' }} />
                </Link>
              </div>
            )}
          </div>

          {/* ── Footer / Logout ── */}
          <div className="px-2 pb-3 pt-2" style={{ borderTop: `1px solid ${S.border}` }}>
            <p className="text-[9px] font-medium px-2 mb-1 tracking-wider uppercase" style={{ color: S.textSection }}>
              {formattedDate}
            </p>
            <button
              type="button"
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[12px] transition-all duration-150"
              style={{ color: S.textSecondary }}
              onClick={handleLogout}
              aria-label="Sair do sistema"
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.12)'; e.currentTarget.style.color = '#fca5a5'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = S.textSecondary; }}
            >
              <LogOut className="w-[14px] h-[14px] flex-shrink-0" strokeWidth={1.75} />
              <span>Sair do Sistema</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Main content area ── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* ── Topbar enterprise BI ── */}
        <header
          className="flex items-center justify-between px-5 h-[52px] flex-shrink-0"
          style={{
            background: '#ffffff',
            borderBottom: '1px solid #E5E7EB',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="md:hidden p-1.5 rounded-lg transition-colors hover:bg-gray-100"
              style={{ color: '#6B7280' }}
              onClick={() => setIsOpen(true)}
              aria-label="Abrir menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="w-1 h-4 rounded-full flex-shrink-0" style={{ background: '#2563EB' }} />
              <h1 className="text-[14px] font-semibold" style={{ color: '#111827', letterSpacing: '-0.01em' }}>
                {formatPageName(currentPageName)}
              </h1>
            </div>
          </div>

          <div className="hidden md:flex flex-1 justify-center max-w-sm">
            <GlobalSearchTrigger />
          </div>

          <div className="flex items-center gap-1">
            <div className="md:hidden">
              <GlobalSearchTrigger variant="icon" />
            </div>
            <NotificationIconButton />
          </div>
        </header>

        {/* ── Canvas ── */}
        <main
          className="flex-1 overflow-auto custom-scrollbar"
          style={{ background: '#F5F7FA', padding: '20px 24px' }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

function NotificationIconButton() {
  const { addNotification } = useNotification();
  return (
    <button
      onClick={() => addNotification('Verificando notificações...', 'info')}
      className="p-1.5 rounded-lg transition-colors hover:bg-gray-100"
      style={{ color: '#6B7280' }}
      aria-label="Notificações"
    >
      <Bell style={{ width: '16px', height: '16px' }} />
    </button>
  );
}

export default function DesktopLayout(props) {
  return (
    <NotificationProvider>
      <DesktopLayoutContent {...props} />
    </NotificationProvider>
  );
}