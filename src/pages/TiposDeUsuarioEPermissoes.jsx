import React, { useState, useEffect, useCallback } from 'react';
import PermissionsMatrix from '@/components/admin/PermissionsMatrix';
import { TipoUsuario } from '@/entities/TipoUsuario';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Settings, 
  Users, 
  Shield, 
  Eye, 
  PlusCircle, 
  Edit3, 
  Trash, 
  Play, 
  CheckCircle, 
  Download,
  AlertTriangle,
  Save,
  X,
  Copy,
  Search,
  UserCog,
  Lock,
  Unlock,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  FileText
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { motion, AnimatePresence } from 'framer-motion';

const PERMISSIONS_STRUCTURE = {
  // Páginas principais
  'Dashboard': { label: 'Dashboard', category: 'Principal', description: 'Painel principal com métricas' },
  'NovaAvaliacaoTrade': { label: 'Nova Avaliação Trade', category: 'Principal', description: 'Realizar avaliações de trade' },
  'RotasDiversas': { label: 'Rotas Diversas', category: 'Principal', description: 'Formulários customizados' },
  'DashboardRotasDiversas': { label: 'Dashboard Rotas Diversas', category: 'Principal', description: 'Métricas de rotas' },
  'AvaliacoesPendentes': { label: 'Avaliações Pendentes', category: 'Principal', description: 'Aprovar/reprovar avaliações' },
  'PontosDeVenda': { label: 'Pontos de Venda', category: 'Principal', description: 'Gestão de PDVs/Clientes' },
  'MinhasTarefas': { label: 'Minhas Tarefas', category: 'Principal', description: 'Gerenciar tarefas e follow-ups' },
  'ConfiguracoesNotificacoes': { label: 'Configurações de Notificações', category: 'Principal', description: 'Preferências de notificação' },
  
  // Materiais
  'Materiais': { label: 'Materiais', category: 'Materiais', description: 'Cadastro de materiais' },
  'GestaoDeLancamentos': { label: 'Gestão de Lançamentos', category: 'Materiais', description: 'Lançamentos de estoque' },
  'GestaoDosPDVs': { label: 'Gestão dos PDVs', category: 'Materiais', description: 'Materiais por PDV' },
  'Estoque': { label: 'Estoque', category: 'Materiais', description: 'Controle de estoque' },
  'SolicitacaoDeMateriais': { label: 'Solicitação de Materiais', category: 'Materiais', description: 'Solicitar materiais' },
  'RelatoriosMateriais': { label: 'Relatórios Materiais', category: 'Materiais', description: 'Relatórios de materiais' },
  
  // Promotor
  'DashboardPromotor': { label: 'Dashboard Promotor', category: 'Promotor', description: 'Painel do promotor' },
  'AgendaDeAvaliacao': { label: 'Agenda de Avaliação', category: 'Promotor', description: 'Agenda de visitas' },
  'GerenciarAgendas': { label: 'Gerenciar Agendas', category: 'Promotor', description: 'Gestão de agendas' },
  
  // Inteligência de Mercado
  'DashboardInteligenciaMercado': { label: 'Dashboard Inteligência', category: 'Inteligência', description: 'Análise de mercado' },
  'RegistroAcoesConcorrente': { label: 'Coleta de Dados', category: 'Inteligência', description: 'Registrar concorrentes' },
  'GestaoConcorrentesProdutos': { label: 'Gestão de Concorrentes', category: 'Inteligência', description: 'Cadastro de concorrentes' },
  'GestaoContratosConcorrentes': { label: 'Gestão de Contratos', category: 'Inteligência', description: 'Contratos concorrentes' },
  
  // Administração
  'Usuarios': { label: 'Usuários', category: 'Administração', description: 'Gestão de usuários' },
  'TiposDeUsuarioEPermissoes': { label: 'Tipos de Usuário', category: 'Administração', description: 'Roles e permissões' },
  'Cargos': { label: 'Cargos', category: 'Administração', description: 'Cadastro de cargos' },
  'Revendas': { label: 'Revendas', category: 'Administração', description: 'Gestão de revendas' },
  'Canais': { label: 'Canais Padrão', category: 'Administração', description: 'Canais de venda' },
  'FotografiaDeSucesso': { label: 'Fotografia de Sucesso', category: 'Administração', description: 'Critérios FDS' },
  'GestorDeFormularios': { label: 'Gestor de Formulários', category: 'Administração', description: 'Criar formulários' },
  'MatrizPriorizacao': { label: 'Matriz de Priorização', category: 'Administração', description: 'Categorias de PDV' },
  
  // Financeiro
  'DashboardFinanceiro': { label: 'Dashboard Financeiro', category: 'Financeiro', description: 'Métricas financeiras' },
  'GestaoFinanceira': { label: 'Gestão Financeira', category: 'Financeiro', description: 'Controle financeiro' }
};

// Templates de permissões predefinidos
const PERMISSION_TEMPLATES = {
  'Administrador': {
    description: 'Acesso total a todas as funcionalidades',
    permissions: Object.keys(PERMISSIONS_STRUCTURE).reduce((acc, key) => {
      acc[key] = { visualizar: true, criar: true, editar: true, excluir: true, executar: true, aprovar: true, exportar: true };
      return acc;
    }, {})
  },
  'Gerente': {
    description: 'Acesso a gestão e aprovações',
    permissions: {
      'Dashboard': { visualizar: true, exportar: true },
      'NovaAvaliacaoTrade': { visualizar: true, criar: true, executar: true },
      'RotasDiversas': { visualizar: true, criar: true, executar: true },
      'DashboardRotasDiversas': { visualizar: true, exportar: true },
      'AvaliacoesPendentes': { visualizar: true, aprovar: true },
      'PontosDeVenda': { visualizar: true, criar: true, editar: true },
      'Usuarios': { visualizar: true },
      'Revendas': { visualizar: true },
    }
  },
  'Avaliador': {
    description: 'Realizar avaliações e visualizar relatórios',
    permissions: {
      'Dashboard': { visualizar: true },
      'NovaAvaliacaoTrade': { visualizar: true, criar: true, executar: true },
      'RotasDiversas': { visualizar: true, criar: true, executar: true },
      'DashboardRotasDiversas': { visualizar: true },
      'PontosDeVenda': { visualizar: true },
      'AgendaDeAvaliacao': { visualizar: true, executar: true },
    }
  },
  'Usuário Padrão': {
    description: 'Acesso básico somente leitura',
    permissions: {
      'Dashboard': { visualizar: true },
      'PontosDeVenda': { visualizar: true },
    }
  }
};

const ACTIONS = [
  { key: 'visualizar', label: 'Visualizar', icon: Eye },
  { key: 'criar', label: 'Criar', icon: PlusCircle },
  { key: 'editar', label: 'Editar', icon: Edit3 },
  { key: 'excluir', label: 'Excluir', icon: Trash },
  { key: 'executar', label: 'Executar', icon: Play },
  { key: 'aprovar', label: 'Aprovar', icon: CheckCircle },
  { key: 'exportar', label: 'Exportar', icon: Download }
];

export default function TiposDeUsuarioEPermissoes() {
  const [tiposUsuario, setTiposUsuario] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPermissionsModalOpen, setIsPermissionsModalOpen] = useState(false);
  const [isUserPermissionsModalOpen, setIsUserPermissionsModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editingTipo, setEditingTipo] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [deletingTipo, setDeletingTipo] = useState(null);
  const [selectedPermissions, setSelectedPermissions] = useState({});
  
  // Form states para criar/editar tipo
  const [tipoForm, setTipoForm] = useState({ nome: '', descricao: '', status: 'ativo' });
  const [selectedTemplate, setSelectedTemplate] = useState('');
  
  // Estados de UI
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCategories, setExpandedCategories] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  
  const { toast } = useToast();

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [userData, tiposData, usuariosData] = await Promise.all([
        User.me(),
        TipoUsuario.list(),
        User.list()
      ]);
      
      setCurrentUser(userData);
      setTiposUsuario(tiposData);
      setUsuarios(usuariosData);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados. Tente novamente.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Criar/Editar tipo de usuário
  const handleCreateTipo = () => {
    setEditingTipo(null);
    setTipoForm({ nome: '', descricao: '', status: 'ativo' });
    setSelectedPermissions({});
    setSelectedTemplate('');
    setIsModalOpen(true);
  };

  const handleEditTipo = (tipo) => {
    setEditingTipo(tipo);
    setTipoForm({ nome: tipo.nome, descricao: tipo.descricao || '', status: tipo.status || 'ativo' });
    setSelectedPermissions(tipo.permissoes || {});
    setSelectedTemplate('');
    setIsModalOpen(true);
  };

  const handleDeleteTipo = (tipo) => {
    const usuariosDoTipo = usuarios.filter(u => u.tipo_usuario === tipo.nome);
    if (usuariosDoTipo.length > 0) {
      toast({
        title: "Não é possível excluir",
        description: `Existem ${usuariosDoTipo.length} usuário(s) associado(s) a este tipo.`,
        variant: "destructive"
      });
      return;
    }
    setDeletingTipo(tipo);
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteTipo = async () => {
    if (!deletingTipo) return;
    setIsSaving(true);
    try {
      await TipoUsuario.delete(deletingTipo.id);
      toast({
        title: "Sucesso",
        description: "Tipo de usuário excluído com sucesso!"
      });
      setIsDeleteDialogOpen(false);
      setDeletingTipo(null);
      loadData();
    } catch (error) {
      console.error("Erro ao excluir:", error);
      toast({
        title: "Erro",
        description: "Erro ao excluir tipo de usuário.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const saveTipo = async () => {
    if (!tipoForm.nome.trim()) {
      toast({
        title: "Erro",
        description: "O nome do tipo de usuário é obrigatório.",
        variant: "destructive"
      });
      return;
    }

    setIsSaving(true);
    try {
      const data = {
        nome: tipoForm.nome.trim(),
        descricao: tipoForm.descricao.trim(),
        status: tipoForm.status,
        permissoes: selectedPermissions
      };

      if (editingTipo) {
        await TipoUsuario.update(editingTipo.id, data);
        toast({ title: "Sucesso", description: "Tipo de usuário atualizado!" });
      } else {
        await TipoUsuario.create(data);
        toast({ title: "Sucesso", description: "Tipo de usuário criado!" });
      }

      setIsModalOpen(false);
      loadData();
    } catch (error) {
      console.error("Erro ao salvar:", error);
      toast({
        title: "Erro",
        description: "Erro ao salvar tipo de usuário.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditPermissions = (tipo) => {
    setEditingTipo(tipo);
    setSelectedPermissions(tipo.permissoes || {});
    setIsPermissionsModalOpen(true);
  };

  const handleEditUserPermissions = (user) => {
    setEditingUser(user);
    setSelectedPermissions(user.permissoes || {});
    setIsUserPermissionsModalOpen(true);
  };

  const handlePermissionChange = (page, action, value) => {
    setSelectedPermissions(prev => {
      const newPermissions = { ...prev };
      
      if (!newPermissions[page]) {
        newPermissions[page] = {};
      }
      
      newPermissions[page][action] = value;
      
      // Auto-enable visualizar when enabling other actions
      if (action !== 'visualizar' && value) {
        newPermissions[page].visualizar = true;
      }
      
      // Auto-disable all when disabling visualizar
      if (action === 'visualizar' && !value) {
        Object.keys(newPermissions[page]).forEach(key => {
          newPermissions[page][key] = false;
        });
      }
      
      return newPermissions;
    });
  };

  const applyTemplate = (templateKey) => {
    if (!templateKey || !PERMISSION_TEMPLATES[templateKey]) return;
    setSelectedTemplate(templateKey);
    setSelectedPermissions({ ...PERMISSION_TEMPLATES[templateKey].permissions });
    toast({
      title: "Template aplicado",
      description: `Permissões do template "${templateKey}" aplicadas.`
    });
  };

  const toggleCategoryPermission = (category, action, value) => {
    const pages = Object.entries(PERMISSIONS_STRUCTURE)
      .filter(([_, config]) => config.category === category)
      .map(([page]) => page);

    setSelectedPermissions(prev => {
      const newPermissions = { ...prev };
      pages.forEach(page => {
        if (!newPermissions[page]) newPermissions[page] = {};
        newPermissions[page][action] = value;
        if (action !== 'visualizar' && value) {
          newPermissions[page].visualizar = true;
        }
      });
      return newPermissions;
    });
  };

  const toggleExpandCategory = (category) => {
    setExpandedCategories(prev => ({ ...prev, [category]: !prev[category] }));
  };

  const savePermissions = async () => {
    setIsSaving(true);
    try {
      if (editingTipo) {
        await TipoUsuario.update(editingTipo.id, {
          ...editingTipo,
          permissoes: selectedPermissions
        });
        toast({
          title: "Sucesso",
          description: "Permissões do tipo de usuário atualizadas com sucesso!"
        });
      } else if (editingUser) {
        await User.update(editingUser.id, {
          ...editingUser,
          permissoes: selectedPermissions
        });
        toast({
          title: "Sucesso",
          description: "Permissões do usuário atualizadas com sucesso!"
        });
      }
      
      setIsPermissionsModalOpen(false);
      setIsUserPermissionsModalOpen(false);
      setEditingTipo(null);
      setEditingUser(null);
      loadData();
    } catch (error) {
      console.error("Erro ao salvar permissões:", error);
      toast({
        title: "Erro",
        description: "Erro ao salvar permissões. Tente novamente.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const duplicateTipo = async (tipo) => {
    try {
      const newTipo = {
        nome: `${tipo.nome} (Cópia)`,
        descricao: tipo.descricao,
        status: 'ativo',
        permissoes: tipo.permissoes
      };
      await TipoUsuario.create(newTipo);
      toast({ title: "Sucesso", description: "Tipo de usuário duplicado!" });
      loadData();
    } catch (error) {
      toast({ title: "Erro", description: "Erro ao duplicar.", variant: "destructive" });
    }
  };

  const clearUserPermissions = async (user) => {
    try {
      await User.update(user.id, { ...user, permissoes: {} });
      toast({ title: "Sucesso", description: "Permissões customizadas removidas!" });
      loadData();
    } catch (error) {
      toast({ title: "Erro", description: "Erro ao limpar permissões.", variant: "destructive" });
    }
  };

  const renderPermissionsMatrix = () => {
    const categories = [...new Set(Object.values(PERMISSIONS_STRUCTURE).map(p => p.category))];
    
    // Filtrar páginas pelo termo de busca
    const filterPages = (pages) => {
      if (!searchTerm) return pages;
      return pages.filter(([_, config]) => 
        config.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        config.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    };

    return (
      <div className="space-y-4">
        {/* Busca */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
          <Input
            placeholder="Buscar funcionalidade..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {categories.map(category => {
          const pages = filterPages(
            Object.entries(PERMISSIONS_STRUCTURE).filter(([_, config]) => config.category === category)
          );
          
          if (pages.length === 0) return null;
          
          const isExpanded = expandedCategories[category] !== false;
          const categoryHasAllVisualize = pages.every(([page]) => selectedPermissions[page]?.visualizar);
          
          return (
            <Card key={category} className="overflow-hidden">
              <div 
                className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b cursor-pointer hover:bg-slate-100 transition-colors"
                onClick={() => toggleExpandCategory(category)}
              >
                <div className="flex items-center gap-3">
                  {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  <span className="font-semibold text-slate-700">{category}</span>
                  <Badge variant="outline" className="text-xs">{pages.length} páginas</Badge>
                </div>
                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-xs h-7"
                    onClick={() => toggleCategoryPermission(category, 'visualizar', !categoryHasAllVisualize)}
                  >
                    {categoryHasAllVisualize ? <Unlock className="w-3 h-3 mr-1" /> : <Lock className="w-3 h-3 mr-1" />}
                    {categoryHasAllVisualize ? 'Revogar Acesso' : 'Liberar Acesso'}
                  </Button>
                </div>
              </div>
              
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-slate-50/50">
                            <TableHead className="w-64">Funcionalidade</TableHead>
                            {ACTIONS.map(action => (
                              <TableHead key={action.key} className="text-center w-20">
                                <div className="flex flex-col items-center gap-1">
                                  <action.icon className="w-3.5 h-3.5 text-slate-500" />
                                  <span className="text-xs font-normal">{action.label}</span>
                                </div>
                              </TableHead>
                            ))}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pages.map(([page, config]) => (
                            <TableRow key={page} className="hover:bg-slate-50/50">
                              <TableCell>
                                <div>
                                  <span className="font-medium text-slate-700">{config.label}</span>
                                  {config.description && (
                                    <p className="text-xs text-slate-500">{config.description}</p>
                                  )}
                                </div>
                              </TableCell>
                              {ACTIONS.map(action => (
                                <TableCell key={action.key} className="text-center">
                                  <Switch
                                    checked={selectedPermissions[page]?.[action.key] || false}
                                    onCheckedChange={(checked) => handlePermissionChange(page, action.key, checked)}
                                    className="data-[state=checked]:bg-blue-600"
                                  />
                                </TableCell>
                              ))}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          );
        })}
      </div>
    );
  };

  // Filtrar usuários
  const filteredUsuarios = usuarios.filter(u => 
    u.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.tipo_usuario?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: '#2563EB' }}></div>
      </div>
    );
  }

  if (currentUser?.tipo_usuario !== 'Administrador') {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Você não tem permissão para acessar esta página. Apenas administradores podem gerenciar permissões.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Shield className="w-8 h-8" style={{ color: '#2563EB' }} />
            Gerenciamento de Permissões
          </h1>
          <p className="text-gray-600 mt-2">Defina roles e controle o acesso a funcionalidades do sistema</p>
        </div>
        <Button onClick={handleCreateTipo} style={{ background: '#2563EB' }} className="hover:opacity-90">
          <Plus className="w-4 h-4 mr-2" />
          Novo Tipo de Usuário
        </Button>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="bg-white border-slate-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg" style={{ background: '#EFF6FF' }}>
                  <UserCog className="w-5 h-5" style={{ color: '#2563EB' }} />
              </div>
              <div>
                <p className="text-2xl font-bold" style={{ color: '#2563EB' }}>{tiposUsuario.length}</p>
                <p className="text-sm" style={{ color: '#2563EB' }}>Tipos de Usuário</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-700">{usuarios.length}</p>
                <p className="text-sm text-blue-600">Usuários Totais</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <Lock className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-amber-700">
                  {usuarios.filter(u => u.permissoes && Object.keys(u.permissoes).length > 0).length}
                </p>
                <p className="text-sm text-amber-600">Com Permissões Custom</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <FileText className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-700">{Object.keys(PERMISSIONS_STRUCTURE).length}</p>
                <p className="text-sm text-emerald-600">Funcionalidades</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="tipos" className="space-y-6">
        <TabsList className="bg-white border">
            <TabsTrigger value="tipos" style={{ background: '#ffffff' }} className="data-[state=active]:text-blue-600">
            <Shield className="w-4 h-4 mr-2" />
            Tipos de Usuário
          </TabsTrigger>
          <TabsTrigger value="usuarios" style={{ background: '#ffffff' }} className="data-[state=active]:text-blue-600">
            <Users className="w-4 h-4 mr-2" />
            Usuários Individuais
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tipos">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" style={{ color: '#2563EB' }} />
                Permissões por Tipo de Usuário (Roles)
              </CardTitle>
              <CardDescription>
                Defina permissões padrão para cada tipo de usuário. Todos os usuários deste tipo herdarão estas permissões.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {tiposUsuario.map((tipo) => {
                  const usuariosDoTipo = usuarios.filter(u => u.tipo_usuario === tipo.nome);
                  const permCount = tipo.permissoes ? Object.keys(tipo.permissoes).length : 0;
                  
                  return (
                    <Card key={tipo.id} className="border transition-colors">
                      <CardContent className="p-4">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <div className={`p-3 rounded-lg ${tipo.status === 'ativo' ? 'bg-blue-100' : 'bg-slate-100'}`}>
                                <Shield className={`w-6 h-6 ${tipo.status === 'ativo' ? 'text-blue-600' : 'text-slate-400'}`} style={tipo.status === 'ativo' ? { color: '#2563EB' } : {}} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-semibold text-lg text-slate-800">{tipo.nome}</h3>
                                <Badge variant={tipo.status === 'ativo' ? 'default' : 'secondary'}>
                                  {tipo.status}
                                </Badge>
                              </div>
                              <p className="text-slate-500 text-sm mt-1">{tipo.descricao || 'Sem descrição'}</p>
                              <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                                <span className="flex items-center gap-1">
                                  <Users className="w-3 h-3" />
                                  {usuariosDoTipo.length} usuário(s)
                                </span>
                                <span className="flex items-center gap-1">
                                  <Lock className="w-3 h-3" />
                                  {permCount} página(s) configuradas
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 flex-wrap">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditPermissions(tipo)}
                            >
                              <Settings className="w-4 h-4 mr-2" />
                              Permissões
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditTipo(tipo)}
                            >
                              <Edit className="w-4 h-4 mr-2" />
                              Editar
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => duplicateTipo(tipo)}
                            >
                              <Copy className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteTipo(tipo)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              disabled={usuariosDoTipo.length > 0}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="usuarios">
          <Card>
            <CardHeader>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-blue-600" />
                    Permissões Individuais de Usuários
                  </CardTitle>
                  <CardDescription>
                    Configure permissões customizadas que sobrescrevem as permissões do tipo de usuário.
                  </CardDescription>
                </div>
                <div className="relative w-full md:w-64">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <Input
                    placeholder="Buscar usuário..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Permissões Custom</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsuarios.map((user) => {
                    const hasCustomPermissions = user.permissoes && Object.keys(user.permissoes).length > 0;
                    return (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.full_name}</TableCell>
                        <TableCell className="text-slate-500">{user.email}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-purple-50">{user.tipo_usuario}</Badge>
                        </TableCell>
                        <TableCell>
                          {hasCustomPermissions ? (
                            <Badge className="bg-amber-100 text-amber-800 border-amber-200">
                              <Lock className="w-3 h-3 mr-1" />
                              {Object.keys(user.permissoes).length} páginas
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-slate-100">
                              <Unlock className="w-3 h-3 mr-1" />
                              Herda do tipo
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditUserPermissions(user)}
                            >
                              <Settings className="w-4 h-4 mr-2" />
                              Configurar
                            </Button>
                            {hasCustomPermissions && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => clearUserPermissions(user)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <RefreshCw className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modal de Criar/Editar Tipo de Usuário */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-purple-600" />
              {editingTipo ? 'Editar Tipo de Usuário' : 'Novo Tipo de Usuário'}
            </DialogTitle>
            <DialogDescription>
              {editingTipo 
                ? 'Atualize as informações do tipo de usuário.' 
                : 'Crie um novo tipo de usuário e defina suas permissões iniciais.'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome do Tipo *</Label>
                <Input
                  id="nome"
                  value={tipoForm.nome}
                  onChange={(e) => setTipoForm(p => ({ ...p, nome: e.target.value }))}
                  placeholder="Ex: Gerente Regional"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select 
                  value={tipoForm.status} 
                  onValueChange={(v) => setTipoForm(p => ({ ...p, status: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="inativo">Inativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="descricao">Descrição</Label>
              <Textarea
                id="descricao"
                value={tipoForm.descricao}
                onChange={(e) => setTipoForm(p => ({ ...p, descricao: e.target.value }))}
                placeholder="Descreva as responsabilidades deste tipo de usuário..."
                rows={3}
              />
            </div>

            {!editingTipo && (
              <div className="space-y-2">
                <Label>Aplicar Template de Permissões</Label>
                <Select value={selectedTemplate} onValueChange={applyTemplate}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um template..." />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(PERMISSION_TEMPLATES).map(([key, template]) => (
                      <SelectItem key={key} value={key}>
                        <div>
                          <span className="font-medium">{key}</span>
                          <span className="text-xs text-slate-500 ml-2">- {template.description}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-slate-500">
                  Templates fornecem permissões pré-configuradas. Você pode ajustá-las após criar o tipo.
                </p>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsModalOpen(false)} disabled={isSaving}>
              Cancelar
            </Button>
            <Button onClick={saveTipo} disabled={isSaving} style={{ background: '#2563EB' }} className="hover:opacity-90">
              {isSaving && <RefreshCw className="w-4 h-4 mr-2 animate-spin" />}
              {editingTipo ? 'Salvar Alterações' : 'Criar Tipo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Permissões do Tipo de Usuário */}
      <Dialog open={isPermissionsModalOpen} onOpenChange={setIsPermissionsModalOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] flex flex-col p-0">
          <DialogHeader className="p-6 pb-4 border-b">
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-purple-600" />
              Gerenciar Permissões: {editingTipo?.nome}
            </DialogTitle>
            <DialogDescription>
              Configure as permissões de acesso para este tipo de usuário.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden p-6 pt-4">
            <ScrollArea className="h-full pr-4">
              {renderPermissionsMatrix()}
            </ScrollArea>
          </div>
          
          <div className="p-6 pt-4 border-t bg-slate-50 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Label className="text-sm text-slate-600">Aplicar Template:</Label>
              <Select value="" onValueChange={applyTemplate}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Selecionar..." />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PERMISSION_TEMPLATES).map(([key, template]) => (
                    <SelectItem key={key} value={key}>{key}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setIsPermissionsModalOpen(false)} disabled={isSaving}>
                <X className="w-4 h-4 mr-2" />
                Cancelar
              </Button>
              <Button onClick={savePermissions} disabled={isSaving} style={{ background: '#2563EB' }} className="hover:opacity-90">
                {isSaving && <RefreshCw className="w-4 h-4 mr-2 animate-spin" />}
                <Save className="w-4 h-4 mr-2" />
                Salvar Permissões
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Permissões do Usuário Individual */}
      <Dialog open={isUserPermissionsModalOpen} onOpenChange={setIsUserPermissionsModalOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] flex flex-col p-0">
          <DialogHeader className="p-6 pb-4 border-b">
            <DialogTitle className="flex items-center gap-2">
              <UserCog className="w-5 h-5" style={{ color: '#2563EB' }} />
              Permissões Customizadas: {editingUser?.full_name}
            </DialogTitle>
            <Alert className="mt-4 bg-amber-50 border-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800">
                Estas permissões <strong>sobrescrevem</strong> as permissões do tipo "{editingUser?.tipo_usuario}".
                Deixe desmarcado para herdar a permissão do tipo.
              </AlertDescription>
            </Alert>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden p-6 pt-4">
            <ScrollArea className="h-full pr-4">
              {renderPermissionsMatrix()}
            </ScrollArea>
          </div>
          
          <div className="p-6 pt-4 border-t bg-slate-50 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsUserPermissionsModalOpen(false)} disabled={isSaving}>
              <X className="w-4 h-4 mr-2" />
              Cancelar
            </Button>
            <Button onClick={savePermissions} disabled={isSaving} style={{ background: '#2563EB' }} className="hover:opacity-90">
              {isSaving && <RefreshCw className="w-4 h-4 mr-2 animate-spin" />}
              <Save className="w-4 h-4 mr-2" />
              Salvar Permissões
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Confirmação de Exclusão */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Confirmar Exclusão
            </DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir o tipo de usuário "{deletingTipo?.nome}"? 
              Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)} disabled={isSaving}>
              Cancelar
            </Button>
            <Button 
              variant="destructive" 
              onClick={confirmDeleteTipo}
              disabled={isSaving}
            >
              {isSaving && <RefreshCw className="w-4 h-4 mr-2 animate-spin" />}
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}