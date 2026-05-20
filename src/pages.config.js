/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import AgendaDeAvaliacao from './pages/AgendaDeAvaliacao';
import AgenteTradeMarketing from './pages/AgenteTradeMarketing';
import ConfiguracaoAgente from './pages/ConfiguracaoAgente';
import AlterarSenha from './pages/AlterarSenha';
import AvaliacoesPendentes from './pages/AvaliacoesPendentes';
import BoasPraticas from './pages/BoasPraticas';
import Canais from './pages/Canais';
import CanaisEFDS from './pages/CanaisEFDS';
import Cargos from './pages/Cargos';
import ConfiguracoesIA from './pages/ConfiguracoesIA';
import ConfiguracoesNotificacoes from './pages/ConfiguracoesNotificacoes';
import Dashboard from './pages/Dashboard';
import DashboardFinanceiro from './pages/DashboardFinanceiro';
import DashboardInteligenciaMercado from './pages/DashboardInteligenciaMercado';
import DashboardPromotor from './pages/DashboardPromotor';
import DashboardRotasDiversas from './pages/DashboardRotasDiversas';
import Estoque from './pages/Estoque';
import FotografiaDeSucesso from './pages/FotografiaDeSucesso';
import GerenciarAgendas from './pages/GerenciarAgendas';
import GestaoConcorrentesProdutos from './pages/GestaoConcorrentesProdutos';
import GestaoContratosConcorrentes from './pages/GestaoContratosConcorrentes';
import GestaoDeLancamentos from './pages/GestaoDeLancamentos';
import GestaoDosPDVs from './pages/GestaoDosPDVs';
import GestaoFinanceira from './pages/GestaoFinanceira';
import GestaoLicencas from './pages/GestaoLicencas';
import GestorDeFormularios from './pages/GestorDeFormularios';
import Home from './pages/Home';
import LogsAuditoria from './pages/LogsAuditoria';
import MapaRotas from './pages/MapaRotas';
import Materiais from './pages/Materiais';
import MatrizPriorizacao from './pages/MatrizPriorizacao';
import MinhasTarefas from './pages/MinhasTarefas';
import MobileHome from './pages/MobileHome';
import NovaAvaliacaoTrade from './pages/NovaAvaliacaoTrade';
import Perfil from './pages/Perfil';
import PontosDeVenda from './pages/PontosDeVenda';
import RegistroAcoesConcorrente from './pages/RegistroAcoesConcorrente';
import RelatoriosAvancados from './pages/RelatoriosAvancados';
import RelatoriosMateriais from './pages/RelatoriosMateriais';
import ResponderFormulario from './pages/ResponderFormulario';
import Revendas from './pages/Revendas';
import RotasDiversas from './pages/RotasDiversas';
import SolicitacaoDeMateriais from './pages/SolicitacaoDeMateriais';
import StatusSincronizacao from './pages/StatusSincronizacao';
import TiposDeUsuarioEPermissoes from './pages/TiposDeUsuarioEPermissoes';
import Usuarios from './pages/Usuarios';
import VisaoApp from './pages/VisaoApp';
import __Layout from './Layout.jsx';


export const PAGES = {
    "AgendaDeAvaliacao": AgendaDeAvaliacao,
    "AgenteTradeMarketing": AgenteTradeMarketing,
    "ConfiguracaoAgente": ConfiguracaoAgente,
    "AlterarSenha": AlterarSenha,
    "AvaliacoesPendentes": AvaliacoesPendentes,
    "BoasPraticas": BoasPraticas,
    "Canais": Canais,
    "CanaisEFDS": CanaisEFDS,
    "Cargos": Cargos,
    "ConfiguracoesIA": ConfiguracoesIA,
    "ConfiguracoesNotificacoes": ConfiguracoesNotificacoes,
    "Dashboard": Dashboard,
    "DashboardFinanceiro": DashboardFinanceiro,
    "DashboardInteligenciaMercado": DashboardInteligenciaMercado,
    "DashboardPromotor": DashboardPromotor,
    "DashboardRotasDiversas": DashboardRotasDiversas,
    "Estoque": Estoque,
    "FotografiaDeSucesso": FotografiaDeSucesso,
    "GerenciarAgendas": GerenciarAgendas,
    "GestaoConcorrentesProdutos": GestaoConcorrentesProdutos,
    "GestaoContratosConcorrentes": GestaoContratosConcorrentes,
    "GestaoDeLancamentos": GestaoDeLancamentos,
    "GestaoDosPDVs": GestaoDosPDVs,
    "GestaoFinanceira": GestaoFinanceira,
    "GestaoLicencas": GestaoLicencas,
    "GestorDeFormularios": GestorDeFormularios,
    "Home": Home,
    "LogsAuditoria": LogsAuditoria,
    "MapaRotas": MapaRotas,
    "Materiais": Materiais,
    "MatrizPriorizacao": MatrizPriorizacao,
    "MinhasTarefas": MinhasTarefas,
    "MobileHome": MobileHome,
    "NovaAvaliacaoTrade": NovaAvaliacaoTrade,
    "Perfil": Perfil,
    "PontosDeVenda": PontosDeVenda,
    "RegistroAcoesConcorrente": RegistroAcoesConcorrente,
    "RelatoriosAvancados": RelatoriosAvancados,
    "RelatoriosMateriais": RelatoriosMateriais,
    "ResponderFormulario": ResponderFormulario,
    "Revendas": Revendas,
    "RotasDiversas": RotasDiversas,
    "SolicitacaoDeMateriais": SolicitacaoDeMateriais,
    "StatusSincronizacao": StatusSincronizacao,
    "TiposDeUsuarioEPermissoes": TiposDeUsuarioEPermissoes,
    "Usuarios": Usuarios,
    "VisaoApp": VisaoApp,
}

export const pagesConfig = {
    mainPage: "Perfil",
    Pages: PAGES,
    Layout: __Layout,
};