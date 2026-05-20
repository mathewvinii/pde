/**
 * Filtra atalhos da Home baseado em permissões do usuário
 * Impede que atalhos para páginas sem acesso sejam renderizados
 */

export function filterShortcutsByPermission(shortcuts, hasPermission) {
  if (!Array.isArray(shortcuts) || shortcuts.length === 0) return [];

  // Páginas que requerem permissões específicas
  const pagePermissions = {
    Dashboard: 'Dashboard',
    PontosDeVenda: 'PontosDeVenda',
    NovaAvaliacaoTrade: 'NovaAvaliacaoTrade',
    RotasDiversas: 'RotasDiversas',
    DashboardRotasDiversas: 'DashboardRotasDiversas',
    MapaRotas: 'MapaRotas',
    RelatoriosAvancados: 'RelatoriosAvancados',
    AvaliacoesPendentes: 'AvaliacoesPendentes',
    GestaoDosPDVs: 'GestaoDosPDVs',
    GestorDeFormularios: 'GestorDeFormularios',
    ConfiguracaoAgente: 'ConfiguracaoAgente',
    // Adicionar mais conforme necessário
  };

  return shortcuts.filter(shortcutId => {
    const pageOrSection = pagePermissions[shortcutId];
    
    // Se a página é conhecida, validar permissão
    if (pageOrSection) {
      return hasPermission(pageOrSection, 'visualizar');
    }
    
    // Páginas sem restrição (Perfil, BoasPráticas, etc.)
    return true;
  });
}