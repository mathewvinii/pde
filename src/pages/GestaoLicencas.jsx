import React, { useState, useEffect } from 'react';
import { Revenda, TipoUsuario } from '@/entities/all';
import { User } from '@/entities/User';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { 
  Building2, 
  Users, 
  Shield, 
  Search, 
  UserX, 
  CheckCircle2, 
  XCircle, 
  Loader2,
  Save,
  Eye,
  Lock,
  Unlock
} from 'lucide-react';

// Módulos disponíveis no sistema
const SYSTEM_MODULES = [
  { id: 'Dashboard', label: 'Dashboard Principal', category: 'Dashboards' },
  { id: 'DashboardRotasDiversas', label: 'Dashboard Rotas Assessment', category: 'Dashboards' },
  { id: 'DashboardFinanceiro', label: 'Dashboard Financeiro', category: 'Dashboards' },
  { id: 'DashboardInteligenciaMercado', label: 'Dashboard Inteligência de Mercado', category: 'Dashboards' },
  
  { id: 'NovaAvaliacaoTrade', label: 'Nova Avaliação Trade', category: 'Avaliações' },
  { id: 'RotasDiversas', label: 'Rotas Diversas', category: 'Avaliações' },
  { id: 'AvaliacoesPendentes', label: 'Avaliações Pendentes', category: 'Avaliações' },
  
  { id: 'AgendaDeAvaliacao', label: 'Agenda de Avaliação', category: 'Agenda' },
  { id: 'GerenciarAgendas', label: 'Gerenciar Agendas', category: 'Agenda' },
  
  { id: 'PontosDeVenda', label: 'Pontos de Venda', category: 'Gestão' },
  { id: 'Usuarios', label: 'Usuários', category: 'Gestão' },
  { id: 'Revendas', label: 'Revendas', category: 'Gestão' },
  { id: 'TiposDeUsuarioEPermissoes', label: 'Tipos de Usuário', category: 'Gestão' },
  { id: 'Cargos', label: 'Cargos', category: 'Gestão' },
  
  { id: 'CanaisEFDS', label: 'Canais e FDS', category: 'Configurações' },
  { id: 'GestorDeFormularios', label: 'Gestor de Formulários', category: 'Configurações' },
  { id: 'MatrizPriorizacao', label: 'Matriz de Priorização', category: 'Configurações' },
  
  { id: 'Materiais', label: 'Materiais', category: 'Merchandising' },
  { id: 'Estoque', label: 'Estoque', category: 'Merchandising' },
  { id: 'SolicitacaoDeMateriais', label: 'Solicitação de Materiais', category: 'Merchandising' },
  
  { id: 'GestaoConcorrentesProdutos', label: 'Gestão Concorrentes/Produtos', category: 'Inteligência' },
  { id: 'RegistroAcoesConcorrente', label: 'Registro Ações Concorrente', category: 'Inteligência' },
  { id: 'GestaoContratosConcorrentes', label: 'Gestão Contratos Concorrentes', category: 'Inteligência' },
  
  { id: 'GestaoFinanceira', label: 'Gestão Financeira', category: 'Financeiro' },
  { id: 'MinhasTarefas', label: 'Minhas Tarefas', category: 'Outros' },
  { id: 'ConfiguracoesNotificacoes', label: 'Configurações de Notificações', category: 'Outros' },
  { id: 'ConfiguracoesIA', label: 'Configurações de IA', category: 'Outros' },
];

const AVAILABLE_PERMISSIONS = ['visualizar', 'criar', 'editar', 'excluir', 'executar', 'aprovar', 'exportar'];

export default function GestaoLicencas() {
  const [revendas, setRevendas] = useState([]);
  const [tiposUsuario, setTiposUsuario] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedRevenda, setSelectedRevenda] = useState(null);
  const [selectedTipoUsuario, setSelectedTipoUsuario] = useState(null);
  const [revendaPermissions, setRevendaPermissions] = useState({});
  const [tipoPermissions, setTipoPermissions] = useState({});
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('revendas');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [revendasData, tiposData, usersData] = await Promise.all([
        Revenda.list(),
        TipoUsuario.list(),
        User.list()
      ]);
      
      setRevendas(revendasData.sort((a, b) => a.name.localeCompare(b.name)));
      setTiposUsuario(tiposData.sort((a, b) => a.nome.localeCompare(b.nome)));
      setUsers(usersData);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRevenda = async (revendaId) => {
    const revenda = revendas.find(r => r.id === revendaId);
    setSelectedRevenda(revenda);
    setRevendaPermissions(revenda?.permissoes_modulos || {});
  };

  const handleSelectTipoUsuario = async (tipoId) => {
    const tipo = tiposUsuario.find(t => t.id === tipoId);
    setSelectedTipoUsuario(tipo);
    setTipoPermissions(tipo?.permissoes || {});
  };

  const toggleRevendaModulePermission = (moduleId, permission) => {
    setRevendaPermissions(prev => ({
      ...prev,
      [moduleId]: {
        ...(prev[moduleId] || {}),
        [permission]: !(prev[moduleId]?.[permission] || false)
      }
    }));
  };

  const toggleTipoPermission = (pageOrSection, permission) => {
    setTipoPermissions(prev => ({
      ...prev,
      [pageOrSection]: {
        ...(prev[pageOrSection] || {}),
        [permission]: !(prev[pageOrSection]?.[permission] || false)
      }
    }));
  };

  const saveRevendaPermissions = async () => {
    if (!selectedRevenda) return;
    
    setLoading(true);
    try {
      await Revenda.update(selectedRevenda.id, {
        permissoes_modulos: revendaPermissions
      });
      
      toast.success('Permissões da revenda atualizadas com sucesso!');
      await loadData();
    } catch (error) {
      console.error('Erro ao salvar permissões:', error);
      toast.error('Erro ao salvar permissões da revenda');
    } finally {
      setLoading(false);
    }
  };

  const saveTipoPermissions = async () => {
    if (!selectedTipoUsuario) return;
    
    setLoading(true);
    try {
      await TipoUsuario.update(selectedTipoUsuario.id, {
        permissoes: tipoPermissions
      });
      
      toast.success('Permissões do tipo de usuário atualizadas com sucesso!');
      await loadData();
    } catch (error) {
      console.error('Erro ao salvar permissões:', error);
      toast.error('Erro ao salvar permissões do tipo de usuário');
    } finally {
      setLoading(false);
    }
  };

  const revokeUserLicense = async (userId, revendaId) => {
    if (!confirm('Tem certeza que deseja revogar a licença deste usuário para esta revenda?')) return;
    
    setLoading(true);
    try {
      const user = users.find(u => u.id === userId);
      const updatedRevendaIds = (user.revendaIds || []).filter(id => id !== revendaId);
      
      await User.update(userId, { revendaIds: updatedRevendaIds });
      
      toast.success('Licença revogada com sucesso!');
      await loadData();
    } catch (error) {
      console.error('Erro ao revogar licença:', error);
      toast.error('Erro ao revogar licença do usuário');
    } finally {
      setLoading(false);
    }
  };

  const getUsersForRevenda = (revendaId) => {
    return users.filter(user => 
      user.revendaIds && user.revendaIds.includes(revendaId)
    );
  };

  const filteredUsers = searchTerm
    ? getUsersForRevenda(selectedRevenda?.id).filter(user =>
        user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : getUsersForRevenda(selectedRevenda?.id);

  const groupedModules = SYSTEM_MODULES.reduce((acc, module) => {
    if (!acc[module.category]) acc[module.category] = [];
    acc[module.category].push(module);
    return acc;
  }, {});

  if (loading && revendas.length === 0) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: '#2563EB' }} />
      </div>
    );
  }

  return (
    <div className="p-6 min-h-screen" style={{ background: '#F5F7FA' }}>
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Gestão de Licenças e Permissões</h1>
          <p className="text-slate-600">Configure permissões de módulos por revenda e tipo de usuário</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="revendas" className="flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Permissões por Revenda
            </TabsTrigger>
            <TabsTrigger value="tipos" className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Permissões por Tipo de Usuário
            </TabsTrigger>
          </TabsList>

          {/* Tab: Permissões por Revenda */}
          <TabsContent value="revendas">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Seleção de Revenda */}
              <Card className="lg:col-span-1">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="w-5 h-5" />
                    Selecionar Revenda
                  </CardTitle>
                  <CardDescription>Escolha uma revenda para gerenciar</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {revendas.map(revenda => (
                    <Button
                      key={revenda.id}
                      variant={selectedRevenda?.id === revenda.id ? "default" : "outline"}
                      className="w-full justify-start"
                      onClick={() => handleSelectRevenda(revenda.id)}
                    >
                      <Building2 className="w-4 h-4 mr-2" />
                      <div className="flex-1 text-left">
                        <div className="font-medium">{revenda.name}</div>
                        <div className="text-xs opacity-70">{revenda.state}</div>
                      </div>
                      <Badge variant={revenda.status === 'ativa' ? 'default' : 'secondary'}>
                        {revenda.status}
                      </Badge>
                    </Button>
                  ))}
                </CardContent>
              </Card>

              {/* Permissões de Módulos e Usuários */}
              {selectedRevenda && (
                <div className="lg:col-span-2 space-y-6">
                  {/* Permissões de Módulos */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <Lock className="w-5 h-5" />
                          Permissões de Módulos - {selectedRevenda.name}
                        </span>
                        <Button onClick={saveRevendaPermissions} disabled={loading}>
                          {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                          Salvar
                        </Button>
                      </CardTitle>
                      <CardDescription>
                        Controle quais módulos os usuários desta revenda podem acessar
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="max-h-96 overflow-y-auto">
                      {Object.entries(groupedModules).map(([category, modules]) => (
                        <div key={category} className="mb-6 last:mb-0">
                          <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                            <div className="w-1 h-4 rounded" style={{ background: '#2563EB' }}></div>
                              {category}
                          </h3>
                          <div className="space-y-3 pl-3">
                            {modules.map(module => (
                              <div key={module.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200">
                                <Label htmlFor={`revenda-${module.id}`} className="text-sm font-medium cursor-pointer">
                                  {module.label}
                                </Label>
                                <Switch
                                  id={`revenda-${module.id}`}
                                  checked={revendaPermissions[module.id]?.visualizar || false}
                                  onCheckedChange={() => toggleRevendaModulePermission(module.id, 'visualizar')}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* Usuários com Licença */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Users className="w-5 h-5" />
                        Usuários com Licença ({getUsersForRevenda(selectedRevenda.id).length})
                      </CardTitle>
                      <CardDescription>Visualize e gerencie usuários desta revenda</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="mb-4">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <Input
                            placeholder="Buscar por nome ou email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                          />
                        </div>
                      </div>

                      <div className="space-y-2 max-h-96 overflow-y-auto">
                        {filteredUsers.length === 0 ? (
                          <div className="text-center py-8 text-slate-500">
                            <Users className="w-12 h-12 mx-auto mb-2 opacity-20" />
                            <p>Nenhum usuário encontrado</p>
                          </div>
                        ) : (
                          filteredUsers.map(user => (
                            <div key={user.id} className="flex items-center justify-between p-4 bg-white rounded-lg border border-slate-200 hover:border-purple-300 transition-colors">
                              <div className="flex-1">
                                <div className="font-medium text-slate-800">{user.full_name}</div>
                                <div className="text-sm text-slate-500">{user.email}</div>
                                <div className="flex gap-2 mt-1">
                                  <Badge variant="outline" className="text-xs">
                                    {user.tipo_usuario || 'Sem tipo'}
                                  </Badge>
                                  {user.cargo && (
                                    <Badge variant="outline" className="text-xs">
                                      {user.cargo}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => revokeUserLicense(user.id, selectedRevenda.id)}
                                disabled={loading}
                              >
                                <UserX className="w-4 h-4 mr-2" />
                                Revogar
                              </Button>
                            </div>
                          ))
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {!selectedRevenda && (
                <div className="lg:col-span-2 flex items-center justify-center">
                  <Card className="w-full max-w-md">
                    <CardContent className="text-center py-12">
                      <Building2 className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                      <h3 className="text-lg font-semibold text-slate-700 mb-2">Selecione uma Revenda</h3>
                      <p className="text-slate-500">Escolha uma revenda ao lado para gerenciar permissões e usuários</p>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Tab: Permissões por Tipo de Usuário */}
          <TabsContent value="tipos">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Seleção de Tipo */}
              <Card className="lg:col-span-1">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Selecionar Tipo
                  </CardTitle>
                  <CardDescription>Escolha um tipo de usuário</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {tiposUsuario.map(tipo => (
                    <Button
                      key={tipo.id}
                      variant={selectedTipoUsuario?.id === tipo.id ? "default" : "outline"}
                      className="w-full justify-start"
                      onClick={() => handleSelectTipoUsuario(tipo.id)}
                    >
                      <Shield className="w-4 h-4 mr-2" />
                      <div className="flex-1 text-left">
                        <div className="font-medium">{tipo.nome}</div>
                      </div>
                      <Badge variant={tipo.status === 'ativo' ? 'default' : 'secondary'}>
                        {tipo.status}
                      </Badge>
                    </Button>
                  ))}
                </CardContent>
              </Card>

              {/* Permissões Detalhadas */}
              {selectedTipoUsuario && (
                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Lock className="w-5 h-5" />
                        Permissões Detalhadas - {selectedTipoUsuario.nome}
                      </span>
                      <Button onClick={saveTipoPermissions} disabled={loading}>
                        {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                        Salvar
                      </Button>
                    </CardTitle>
                    <CardDescription>
                      Configure permissões granulares por módulo/seção
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="max-h-[600px] overflow-y-auto">
                    {Object.entries(groupedModules).map(([category, modules]) => (
                      <div key={category} className="mb-6 last:mb-0">
                        <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                          <div className="w-1 h-4 rounded" style={{ background: '#2563EB' }}></div>
                            {category}
                        </h3>
                        <div className="space-y-4 pl-3">
                          {modules.map(module => (
                            <div key={module.id} className="p-4 bg-white rounded-lg border border-slate-200">
                              <div className="font-medium text-slate-800 mb-3">{module.label}</div>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                {AVAILABLE_PERMISSIONS.map(perm => (
                                  <div key={perm} className="flex items-center space-x-2">
                                    <Switch
                                      id={`tipo-${module.id}-${perm}`}
                                      checked={tipoPermissions[module.id]?.[perm] || false}
                                      onCheckedChange={() => toggleTipoPermission(module.id, perm)}
                                    />
                                    <Label 
                                      htmlFor={`tipo-${module.id}-${perm}`}
                                      className="text-xs cursor-pointer capitalize"
                                    >
                                      {perm}
                                    </Label>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {!selectedTipoUsuario && (
                <div className="lg:col-span-2 flex items-center justify-center">
                  <Card className="w-full max-w-md">
                    <CardContent className="text-center py-12">
                      <Shield className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                      <h3 className="text-lg font-semibold text-slate-700 mb-2">Selecione um Tipo de Usuário</h3>
                      <p className="text-slate-500">Escolha um tipo ao lado para gerenciar suas permissões</p>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}