import './App.css'
import { Suspense, lazy } from 'react'
import ExportarDados from './pages/ExportarDados'
import GerenciarApelidos from './pages/GerenciarApelidos'
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import VisualEditAgent from '@/lib/VisualEditAgent'
import NavigationTracker from '@/lib/NavigationTracker'
import { pagesConfig } from './pages.config'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import LazyPageLoader from '@/components/shared/LazyPageLoader';

// Lazy-load heavy pages (reduces initial bundle by ~25-30%)
const RelatoriosAvancados = lazy(() => import('./pages/RelatoriosAvancados'));
const DashboardFinanceiro = lazy(() => import('./pages/DashboardFinanceiro'));
const GestaoConcorrentesProdutos = lazy(() => import('./pages/GestaoConcorrentesProdutos'));
const DashboardInteligenciaMercado = lazy(() => import('./pages/DashboardInteligenciaMercado'));
const RelatoriosMateriais = lazy(() => import('./pages/RelatoriosMateriais'));
const ConfiguracoesIA = lazy(() => import('./pages/ConfiguracoesIA'));
const AvaliacaoPromotor = lazy(() => import('./pages/AvaliacaoPromotor'));

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : <></>;

const LayoutWrapper = ({ children, currentPageName }) => Layout ?
  <Layout currentPageName={currentPageName}>{children}</Layout>
  : <>{children}</>;

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, isAuthenticated, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <>
    <NavigationTracker />
    <Routes>
      <Route path="/" element={
        <LayoutWrapper currentPageName={mainPageKey}>
          <MainPage />
        </LayoutWrapper>
      } />
      {Object.entries(Pages).map(([path, Page]) => (
        <Route
          key={path}
          path={`/${path}`}
          element={
            <LayoutWrapper currentPageName={path}>
              <Page />
            </LayoutWrapper>
          }
        />
      ))}
      
      {/* Lazy-loaded heavy pages */}
      <Route path="/RelatoriosAvancados" element={
        <LayoutWrapper currentPageName="RelatoriosAvancados">
          <Suspense fallback={<LazyPageLoader />}>
            <RelatoriosAvancados />
          </Suspense>
        </LayoutWrapper>
      } />
      <Route path="/DashboardFinanceiro" element={
        <LayoutWrapper currentPageName="DashboardFinanceiro">
          <Suspense fallback={<LazyPageLoader />}>
            <DashboardFinanceiro />
          </Suspense>
        </LayoutWrapper>
      } />
      <Route path="/GestaoConcorrentesProdutos" element={
        <LayoutWrapper currentPageName="GestaoConcorrentesProdutos">
          <Suspense fallback={<LazyPageLoader />}>
            <GestaoConcorrentesProdutos />
          </Suspense>
        </LayoutWrapper>
      } />
      <Route path="/DashboardInteligenciaMercado" element={
        <LayoutWrapper currentPageName="DashboardInteligenciaMercado">
          <Suspense fallback={<LazyPageLoader />}>
            <DashboardInteligenciaMercado />
          </Suspense>
        </LayoutWrapper>
      } />
      <Route path="/RelatoriosMateriais" element={
        <LayoutWrapper currentPageName="RelatoriosMateriais">
          <Suspense fallback={<LazyPageLoader />}>
            <RelatoriosMateriais />
          </Suspense>
        </LayoutWrapper>
      } />
      <Route path="/ConfiguracoesIA" element={
        <LayoutWrapper currentPageName="ConfiguracoesIA">
          <Suspense fallback={<LazyPageLoader />}>
            <ConfiguracoesIA />
          </Suspense>
        </LayoutWrapper>
      } />
      <Route path="/AvaliacaoPromotor" element={
        <LayoutWrapper currentPageName="AvaliacaoPromotor">
          <Suspense fallback={<LazyPageLoader />}>
            <AvaliacaoPromotor />
          </Suspense>
        </LayoutWrapper>
      } />

      <Route path="/ExportarDados" element={
        <LayoutWrapper currentPageName="ExportarDados">
          <ExportarDados />
        </LayoutWrapper>
      } />
      <Route path="/GerenciarApelidos" element={
        <LayoutWrapper currentPageName="GerenciarApelidos">
          <GerenciarApelidos />
        </LayoutWrapper>
      } />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
    </>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
          <Toaster />
          <VisualEditAgent />
        </Router>
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App