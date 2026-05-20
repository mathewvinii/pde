import React, { useState, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { User } from "@/entities/User";
import { TipoUsuario } from "@/entities/TipoUsuario";
import { Revenda } from "@/entities/Revenda";
import { useAuth } from '@/lib/AuthContext';
import { AlertTriangle, LogOut, Home, ClipboardList, BarChart3, User as UserIcon, X, TrendingUp, CheckSquare, Bot, Search, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetClose } from "@/components/ui/sheet";
// Animation removed - reducing bundle size and improving mobile performance
import { createPageUrl } from '@/utils';

// Importando os layouts e o hook
import DesktopLayout from './components/layout/DesktopLayout';
import FloatingAIAgent from './components/ai/FloatingAIAgent';
import MobileHome from './pages/MobileHome';
import { useMediaQuery } from './components/hooks/useMediaQuery';
import { usePagePrefetch } from './components/hooks/usePagePrefetch';
import dbManager from './components/utils/indexedDBManager';
import OfflineIndicator from './components/ui/OfflineIndicator';
import LoginButton from './components/ui/LoginButton';
import { usePushNotifications } from './components/notifications/PushNotificationManager';
import DailySyncModal from './components/mobile/DailySyncModal';
import offlineCacheManager from './components/utils/offlineCacheManager';

// Páginas que ocultam a navbar inferior (formulários/avaliações)
const HIDE_NAVBAR_PAGES = [];

// New MobileLayout component definition
const MobileLayout = ({ children, user, hasPermission, handleLogout, currentPageName }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isDashboardSheetOpen, setIsDashboardSheetOpen] = useState(false);
  const [isEvaluateSheetOpen, setIsEvaluateSheetOpen] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);

  const hideNavbar = false;

  // Verificar itens pendentes de sincronização
  useEffect(() => {
    const checkPendingSync = async () => {
      try {
        const pending = await offlineCacheManager.getPendingEvaluations();
        setPendingSyncCount(pending?.length || 0);
      } catch (err) {
        console.warn('Erro ao verificar sincronização pendente:', err);
      }
    };

    checkPendingSync();
    const interval = setInterval(checkPendingSync, 30000); // Atualizar a cada 30s
    return () => clearInterval(interval);
  }, []);

  const handleNavigation = (path) => {
    navigate(path);
  };

  const NavLink = ({ to, icon: IconComponent, label, disabled = false, onClick, highlight = false }) => {
    const isActive = to && location.pathname === to;
    const isHighlightActive = highlight && !isActive;

    const handleClick = (e) => {
      if (disabled) { e.preventDefault(); return; }
      if (onClick) onClick(e);
      else if (to) handleNavigation(to);
    };

    const Element = to ? Link : 'button';
    const elProps = to ? { to } : { type: 'button' };

    return (
      <Element
        {...elProps}
        onClick={handleClick}
        disabled={disabled}
        className={`flex-1 h-full flex flex-col items-center justify-center gap-0.5 focus:outline-none ${disabled ? 'opacity-40 pointer-events-none' : ''}`}
      >
        <div
          className="flex items-center justify-center w-7 h-7 rounded-xl transition-all duration-200"
          style={{
            background: isActive ? '#2563EB' : isHighlightActive ? 'rgba(37,99,235,0.1)' : 'transparent',
          }}
        >
          <IconComponent
            size={16}
            strokeWidth={isActive ? 2.5 : 2}
            style={{ color: isActive ? '#ffffff' : isHighlightActive ? '#2563EB' : '#9CA3AF' }}
          />
        </div>
        <span
          className="text-[9.5px] font-medium transition-colors duration-200"
          style={{ color: isActive ? '#2563EB' : isHighlightActive ? '#2563EB' : '#9CA3AF' }}
        >
          {label}
        </span>
      </Element>
    );
  };

  const NavSheet = ({ open, onOpenChange, title, children }) =>
  <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
      side="bottom"
      className="bg-white border-none rounded-t-3xl shadow-2xl p-6">
        <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-5" />
        <SheetHeader className="text-left mb-5">
          <SheetTitle className="text-slate-800 text-lg font-bold">{title}</SheetTitle>
        </SheetHeader>
        <SheetClose className="absolute right-4 top-4 rounded-full w-8 h-8 flex items-center justify-center bg-slate-100 opacity-80 hover:opacity-100 transition-opacity focus:outline-none">
          <X className="h-4 w-4 text-slate-500" />
          <span className="sr-only">Close</span>
        </SheetClose>
        <div className="space-y-3">
          {children}
        </div>
      </SheetContent>
    </Sheet>;


  const NavCard = ({ to, icon: NavCardIcon, title, subtitle, iconBgColor, onClick }) =>
  <Link to={to} onClick={onClick} className="block text-left p-0">
      <div className="bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl transition-all active:scale-98 p-3.5 flex items-center gap-3.5" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <div className={`p-2.5 rounded-lg ${iconBgColor}`}>
          <NavCardIcon className="w-4.5 h-4.5 text-white" style={{ width: '18px', height: '18px' }} />
        </div>
        <div>
          <h3 className="text-slate-800 font-semibold text-[13px] leading-tight">{title}</h3>
          <p className="text-slate-500 text-xs mt-0.5">{subtitle}</p>
        </div>
      </div>
    </Link>;


  return (
    <div className="flex flex-col h-screen" style={{ background: '#F5F7FA' }}>
      <main className={`flex-1 overflow-y-auto ${!hideNavbar ? 'pb-[calc(58px+env(safe-area-inset-bottom,0px))]' : ''}`} style={{ background: '#F5F7FA' }}>
        {children}
      </main>

      {/* Navigation Sheets */}
      <NavSheet open={isDashboardSheetOpen} onOpenChange={setIsDashboardSheetOpen} title="Qual resultado você quer ver?">
        <NavCard
          to={createPageUrl('DashboardRotasDiversas')}
          icon={BarChart3}
          title="Resultados Assessment"
          subtitle="Acompanhe os dashboards de Rotas"
          iconBgColor="bg-green-500/80"
          onClick={() => setIsDashboardSheetOpen(false)} />

        <NavCard
          to={createPageUrl('Dashboard')}
          icon={TrendingUp}
          title="Resultados Circuito de Execução"
          subtitle="Acompanhe os dashboards de Trade"
          iconBgColor="bg-blue-500/80"
          onClick={() => setIsDashboardSheetOpen(false)} />

      </NavSheet>

      <NavSheet open={isEvaluateSheetOpen} onOpenChange={setIsEvaluateSheetOpen} title="Qual avaliação realizar?">
        <NavCard
          to={createPageUrl('RotasDiversas')}
          icon={ClipboardList}
          title="Rotas Assessment"
          subtitle="Realize avaliações de formulários"
          iconBgColor="bg-yellow-500/80"
          onClick={() => setIsEvaluateSheetOpen(false)} />

        <NavCard
          to={createPageUrl('NovaAvaliacaoTrade')}
          icon={CheckSquare}
          title="Avaliação de Execução"
          subtitle="Fotografia de sucesso (Trade)"
          iconBgColor="bg-orange-500/80"
          onClick={() => setIsEvaluateSheetOpen(false)} />

        <NavCard
          to={createPageUrl('RegistroAcoesConcorrente')}
          icon={Search}
          title="Pesquisa de Mercado"
          subtitle="Coleta de dados da concorrência"
          iconBgColor="bg-purple-500/80"
          onClick={() => setIsEvaluateSheetOpen(false)} />

      </NavSheet>

      {!hideNavbar &&
        <footer
          className="fixed bottom-0 left-0 right-0 z-50"
          style={{
            background: 'rgba(255,255,255,0.98)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderTop: '1px solid #E5E7EB',
            boxShadow: '0 -1px 0 #E5E7EB, 0 -4px 16px rgba(0,0,0,0.05)'
          }}>
            <nav className="px-3 flex justify-around items-center h-[58px]" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
                <NavLink
                  to="/"
                  icon={Home}
                  label="Início"
                />
                {user?.tipo_usuario === 'Vendedor' ? (
                  <NavLink
                    to={createPageUrl('NovaAvaliacaoTrade')}
                    icon={CheckSquare}
                    label="Avaliar"
                  />
                ) : (
                  <NavLink
                    icon={ClipboardList}
                    label="Avaliar"
                    onClick={() => setIsEvaluateSheetOpen(true)}
                  />
                )}
                <NavLink
                  to={createPageUrl('AgenteTradeMarketing')}
                  icon={Bot}
                  label="Agente IA"
                  highlight
                />
                {user?.tipo_usuario === 'Vendedor' ? (
                  <NavLink
                    to={createPageUrl('Dashboard')}
                    icon={BarChart3}
                    label="Dashboard"
                  />
                ) : (
                  <NavLink
                    icon={BarChart3}
                    label="Dashboard"
                    onClick={() => setIsDashboardSheetOpen(true)}
                  />
                )}
                {pendingSyncCount > 0 && (
                  <NavLink
                    to={createPageUrl('SincronizacaoPendente')}
                    icon={Upload}
                    label="Sincronizar"
                    highlight={true}
                  />
                )}
                <NavLink
                  to={createPageUrl('Perfil')}
                  icon={UserIcon}
                  label="Perfil"
                />
              </nav>
          </footer>
        }
    </div>);

};

export default function Layout({ children, currentPageName }) {
  const [isOpen, setIsOpen] = useState(false);
  const [userTipoUsuario, setUserTipoUsuario] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [isFinanciallyBlocked, setIsFinanciallyBlocked] = useState(false);
  const [revendaDetails, setRevendaDetails] = useState(null);
  const [showDailySyncModal, setShowDailySyncModal] = useState(false);

  const location = useLocation();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const { user: authUser, isLoadingAuth, logout: authLogout } = useAuth();
  const [user, setUser] = useState(null);

  // Sincronizar user local com AuthContext
  useEffect(() => {
    setUser(authUser);
  }, [authUser]);

  // Inicializar prefetch
  usePagePrefetch();

  // Inicializar notificações push
  usePushNotifications(true);

  // Abrir modal de sincronização ao entrar no app (mobile)
  useEffect(() => {
    if (isMobile && user && !isFinanciallyBlocked) {
      const hasSeenSyncToday = localStorage.getItem('lastSyncModalShown');
      const today = new Date().toDateString();

      if (hasSeenSyncToday !== today) {
        const timer = setTimeout(() => {
          setShowDailySyncModal(true);
          localStorage.setItem('lastSyncModalShown', today);
        }, 1000);

        return () => clearTimeout(timer);
      }
    }
  }, [isMobile, user, isFinanciallyBlocked]);

  // Limpar caches antigos periodicamente (a cada 2 horas para menor overhead)
  useEffect(() => {
    const cleanupTimer = setInterval(async () => {
      if ('requestIdleCallback' in window) {
        requestIdleCallback(async () => {
          try {
            await dbManager.clearOldCaches(24 * 60 * 60 * 1000);
          } catch (err) {
            // Silencioso em produção
          }}, { timeout: 5000 });}
    }, 2 * 60 * 60 * 1000);

    return () => clearInterval(cleanupTimer);
  }, []);

  // Carregar TipoUsuario e status financeiro quando o user estiver disponível
  useEffect(() => {
    if (!authUser) {
      if (!isLoadingAuth) setLoadingUser(false);
      return;
    }

    const loadFinancialStatus = async () => {
      setLoadingUser(true);
      setIsFinanciallyBlocked(false);
      setRevendaDetails(null);
      try {
        if (authUser.tipo_usuario) {
          const tiposUsuario = await TipoUsuario.list();
          const tipoUsuario = tiposUsuario.find((t) => t.nome === authUser.tipo_usuario);
          setUserTipoUsuario(tipoUsuario);
        }

        if (authUser.revendaIds?.length > 0 && authUser.tipo_usuario !== 'Administrador') {
          const revendasData = await Promise.all(authUser.revendaIds.map((id) => Revenda.get(id)));
          const blockedRevenda = revendasData.find((r) => r && r.financialStatus === "Bloqueado");
          if (blockedRevenda) {
            setRevendaDetails(blockedRevenda);
            setIsFinanciallyBlocked(true);
          }
        }
      } catch (error) {
        console.error("Layout: Erro ao carregar dados financeiros:", error);
      } finally {
        setLoadingUser(false);
      }
    };

    loadFinancialStatus();
  }, [authUser, isLoadingAuth]);

  const handleLogout = async () => {
    try {
      authLogout();
    } catch (error) {
      console.error("Erro ao fazer logout:", error);
    }
  };

  const hasPermission = (pageOrSection, action = 'visualizar', userToVerify = null) => {
    const currentUser = userToVerify || user;
    if (!currentUser) return false;
    if (currentUser.role === 'admin' || currentUser.tipo_usuario === "Administrador") return true;

    // Primeiro, verifica permissões específicas do usuário
    if (currentUser.permissoes && currentUser.permissoes[pageOrSection]) {
      const userPermission = currentUser.permissoes[pageOrSection][action];
      if (userPermission !== undefined) {
        return userPermission;
      }
    }

    // Depois, verifica permissões do Tipo de Usuário
    if (userTipoUsuario && userTipoUsuario.permissoes && userTipoUsuario.permissoes[pageOrSection]) {
      const tipoPermission = userTipoUsuario.permissoes[pageOrSection][action];
      if (tipoPermission !== undefined) {
        return tipoPermission;
      }
    }

    // Libera acesso a páginas essenciais
    if (pageOrSection === 'Dashboard' || pageOrSection === 'Perfil' || pageOrSection === 'AlterarSenha' || pageOrSection === 'BoasPraticas' || pageOrSection === 'SincronizacaoPendente') {
      return action === 'visualizar';
    }

    // Se não houver regra definida, libera por padrão
    return true;
  };

  if (isLoadingAuth || loadingUser) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="text-center">
          <svg className="animate-spin h-10 w-10 mx-auto" style={{ color: '#2563EB' }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="mt-4 text-lg text-gray-700">Carregando...</p>
        </div>
      </div>);

  }

  if (isFinanciallyBlocked) {
    return (
      <div className="flex flex-col h-screen items-center justify-center bg-red-50 p-6 text-center">
        <AlertTriangle className="w-16 h-16 text-red-500 mb-6" />
        <h1 className="text-3xl font-bold text-red-700 mb-3">Acesso Bloqueado</h1>
        <p className="text-red-600 text-lg mb-1">
          Sua revenda, <span className="font-semibold">{revendaDetails?.name || "Não identificada"}</span>, está com pendências financeiras.
        </p>
        <p className="text-red-600 text-lg mb-4">Seu acesso ao sistema foi temporariamente suspenso.</p>
        <p className="text-slate-700 mb-6">Por favor, entre em contato com o administrador.</p>
        <Button variant="outline" className="mt-8 text-red-600 border-red-500 hover:bg-red-100" onClick={handleLogout}>
          <LogOut className="w-5 h-5 mr-2" />
          Sair
        </Button>
      </div>);

  }

  if (isMobile) {
    const PageComponent = location.pathname === '/'
      ? <MobileHome user={user} hasPermission={hasPermission} handleLogout={handleLogout} />
      : children;

    return (
      <>
        <OfflineIndicator />
        <LoginButton />
        {currentPageName !== 'AgenteTradeMarketing' && <FloatingAIAgent />}
        <DailySyncModal
          isOpen={showDailySyncModal}
          onClose={() => setShowDailySyncModal(false)} />

        <MobileLayout
          user={user}
          hasPermission={hasPermission}
          handleLogout={handleLogout}
          currentPageName={currentPageName}>

          {PageComponent}
        </MobileLayout>
      </>);

  }

  return (
    <>
      <OfflineIndicator />
      <LoginButton />
      <FloatingAIAgent />
      <DesktopLayout
        user={user}
        hasPermission={hasPermission}
        handleLogout={handleLogout}
        isOpen={isOpen}
        setIsOpen={setIsOpen}
        currentPageName={currentPageName}>

        {children}
      </DesktopLayout>
    </>);

}