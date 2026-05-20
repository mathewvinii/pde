import React, { useState, useEffect } from 'react';
import { AIConfig } from '@/entities/AIConfig';
import { User } from '@/entities/User';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Brain, 
  Settings, 
  Save, 
  Loader2, 
  RefreshCw,
  Lightbulb,
  TrendingUp,
  FileText,
  ListTodo,
  Bell,
  Clock,
  Sparkles,
  AlertTriangle,
  CheckCircle,
  Info
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const AI_MODULES = [
  {
    id: 'proactive_insights',
    name: 'Insights Proativos',
    description: 'Análise de tendências, treinamento e correlações no Dashboard principal',
    icon: Lightbulb,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    defaultPrompt: `Analise os dados de avaliações e forneça insights sobre:
1. Tendências de desempenho por vendedor ou região
2. Áreas de foco para treinamento baseadas em pilares fracos
3. Correlações entre conclusão de tarefas e performance
4. Oportunidades de melhoria específicas
5. Alertas sobre declínios de performance`
  },
  {
    id: 'predictive',
    name: 'Previsão de Tendências',
    description: 'Previsões baseadas em dados históricos de avaliações',
    icon: TrendingUp,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    defaultPrompt: `Com base nos dados históricos, preveja:
1. Tendências de pontuação para os próximos períodos
2. Vendedores ou regiões que podem precisar de atenção
3. Padrões sazonais identificados
4. Riscos potenciais de queda de performance`
  },
  {
    id: 'form_insights',
    name: 'Insights de Formulários',
    description: 'Análise de padrões nas respostas de formulários customizados',
    icon: FileText,
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-50',
    defaultPrompt: `Analise as respostas dos formulários e identifique:
1. Padrões de respostas recorrentes
2. Tendências por avaliador ou vendedor
3. Áreas problemáticas nos processos de assessment
4. Oportunidades de melhoria nos formulários`
  },
  {
    id: 'task_suggester',
    name: 'Sugestão de Tarefas',
    description: 'Sugestões inteligentes de tarefas baseadas em avaliações',
    icon: ListTodo,
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    defaultPrompt: `Com base nas avaliações e dados de concorrentes, sugira:
1. Tarefas de treinamento para pilares fracos
2. Follow-ups para clientes problemáticos
3. Ações de reação competitiva
4. Tarefas vinculadas a clientes ou produtos específicos`
  }
];

const FREQUENCY_OPTIONS = [
  { value: 'manual', label: 'Manual', description: 'Apenas quando solicitado' },
  { value: 'daily', label: 'Diário', description: 'Uma vez por dia' },
  { value: 'weekly', label: 'Semanal', description: 'Uma vez por semana' },
  { value: 'monthly', label: 'Mensal', description: 'Uma vez por mês' }
];

export default function ConfiguracoesIA() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [configs, setConfigs] = useState({});
  const [activeTab, setActiveTab] = useState('modules');
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [user, existingConfigs] = await Promise.all([
        User.me(),
        AIConfig.list()
      ]);
      
      setCurrentUser(user);
      setIsAdmin(user?.tipo_usuario === 'Administrador' || user?.role === 'admin');

      // Organizar configs por módulo
      const configMap = {};
      existingConfigs.forEach(c => {
        if (c.moduleName) {
          configMap[c.moduleName] = c;
        }
      });

      // Inicializar configs padrão para módulos sem configuração
      AI_MODULES.forEach(module => {
        if (!configMap[module.id]) {
          configMap[module.id] = {
            moduleName: module.id,
            enabled: true,
            customPrompt: module.defaultPrompt,
            frequency: 'manual',
            maxInsightsPerRun: 8,
            minDataPoints: 10,
            notifyOnInsights: false,
            additionalInstructions: ''
          };
        }
      });

      setConfigs(configMap);
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
      toast({ title: 'Erro', description: 'Erro ao carregar configurações.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleModuleToggle = (moduleId, enabled) => {
    setConfigs(prev => ({
      ...prev,
      [moduleId]: { ...prev[moduleId], enabled }
    }));
  };

  const handleConfigChange = (moduleId, field, value) => {
    setConfigs(prev => ({
      ...prev,
      [moduleId]: { ...prev[moduleId], [field]: value }
    }));
  };

  const handleSaveModule = async (moduleId) => {
    setSaving(true);
    try {
      const config = configs[moduleId];
      const existingConfigs = await AIConfig.filter({ moduleName: moduleId });

      const configData = {
        configType: 'module',
        moduleName: moduleId,
        enabled: config.enabled,
        customPrompt: config.customPrompt,
        frequency: config.frequency,
        maxInsightsPerRun: config.maxInsightsPerRun,
        minDataPoints: config.minDataPoints,
        notifyOnInsights: config.notifyOnInsights,
        additionalInstructions: config.additionalInstructions
      };

      if (existingConfigs.length > 0) {
        await AIConfig.update(existingConfigs[0].id, configData);
      } else {
        await AIConfig.create(configData);
      }

      toast({ title: 'Sucesso', description: 'Configurações salvas com sucesso!' });
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast({ title: 'Erro', description: 'Erro ao salvar configurações.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      for (const moduleId of Object.keys(configs)) {
        await handleSaveModule(moduleId);
      }
      toast({ title: 'Sucesso', description: 'Todas as configurações foram salvas!' });
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast({ title: 'Erro', description: 'Erro ao salvar configurações.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const resetToDefault = (moduleId) => {
    const module = AI_MODULES.find(m => m.id === moduleId);
    if (module) {
      setConfigs(prev => ({
        ...prev,
        [moduleId]: {
          ...prev[moduleId],
          customPrompt: module.defaultPrompt,
          maxInsightsPerRun: 8,
          minDataPoints: 10
        }
      }));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-8 text-center">
            <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-amber-800 mb-2">Acesso Restrito</h2>
            <p className="text-amber-700">Apenas administradores podem acessar as configurações de IA.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <Brain className="w-8 h-8 text-purple-600" />
            Configurações de IA
          </h1>
          <p className="text-slate-600 mt-1">Gerencie módulos, prompts e frequência de análises</p>
        </div>
        <Button 
          onClick={handleSaveAll} 
          disabled={saving}
          className="bg-purple-600 hover:bg-purple-700"
        >
          {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Salvar Todas
        </Button>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {AI_MODULES.map(module => {
          const config = configs[module.id];
          const Icon = module.icon;
          return (
            <Card key={module.id} className={`${config?.enabled ? 'border-green-200' : 'border-slate-200 opacity-60'}`}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${module.bgColor}`}>
                    <Icon className={`w-5 h-5 ${module.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">{module.name}</p>
                    <Badge variant={config?.enabled ? 'default' : 'secondary'} className="text-[10px]">
                      {config?.enabled ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-white border">
          <TabsTrigger value="modules">Módulos</TabsTrigger>
          <TabsTrigger value="prompts">Prompts</TabsTrigger>
          <TabsTrigger value="advanced">Avançado</TabsTrigger>
        </TabsList>

        <TabsContent value="modules" className="mt-6 space-y-4">
          {AI_MODULES.map(module => {
            const config = configs[module.id] || {};
            const Icon = module.icon;
            
            return (
              <Card key={module.id} className="overflow-hidden">
                <CardHeader className={`${module.bgColor} border-b`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Icon className={`w-6 h-6 ${module.color}`} />
                      <div>
                        <CardTitle className="text-lg">{module.name}</CardTitle>
                        <CardDescription className="text-slate-600">{module.description}</CardDescription>
                      </div>
                    </div>
                    <Switch
                      checked={config.enabled}
                      onCheckedChange={(checked) => handleModuleToggle(module.id, checked)}
                    />
                  </div>
                </CardHeader>
                
                {config.enabled && (
                  <CardContent className="p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label className="text-sm font-medium">Frequência de Geração</Label>
                        <Select 
                          value={config.frequency || 'manual'} 
                          onValueChange={(v) => handleConfigChange(module.id, 'frequency', v)}
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {FREQUENCY_OPTIONS.map(opt => (
                              <SelectItem key={opt.value} value={opt.value}>
                                <div className="flex flex-col">
                                  <span>{opt.label}</span>
                                  <span className="text-xs text-slate-500">{opt.description}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label className="text-sm font-medium">Máx. Insights por Execução</Label>
                        <Input
                          type="number"
                          min={1}
                          max={20}
                          value={config.maxInsightsPerRun || 8}
                          onChange={(e) => handleConfigChange(module.id, 'maxInsightsPerRun', parseInt(e.target.value))}
                          className="mt-1"
                        />
                      </div>
                      
                      <div>
                        <Label className="text-sm font-medium">Mín. Dados Necessários</Label>
                        <Input
                          type="number"
                          min={1}
                          max={100}
                          value={config.minDataPoints || 10}
                          onChange={(e) => handleConfigChange(module.id, 'minDataPoints', parseInt(e.target.value))}
                          className="mt-1"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={config.notifyOnInsights || false}
                          onCheckedChange={(checked) => handleConfigChange(module.id, 'notifyOnInsights', checked)}
                        />
                        <Label className="text-sm">Notificar sobre novos insights</Label>
                      </div>
                      
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleSaveModule(module.id)}
                        disabled={saving}
                      >
                        {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
                        Salvar
                      </Button>
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </TabsContent>

        <TabsContent value="prompts" className="mt-6 space-y-4">
          {AI_MODULES.map(module => {
            const config = configs[module.id] || {};
            const Icon = module.icon;
            
            if (!config.enabled) return null;
            
            return (
              <Card key={module.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className={`w-5 h-5 ${module.color}`} />
                      <CardTitle className="text-base">{module.name}</CardTitle>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => resetToDefault(module.id)}
                    >
                      <RefreshCw className="w-3 h-3 mr-1" />
                      Restaurar Padrão
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium">Prompt Base</Label>
                    <Textarea
                      value={config.customPrompt || ''}
                      onChange={(e) => handleConfigChange(module.id, 'customPrompt', e.target.value)}
                      className="mt-1 min-h-[150px] font-mono text-sm"
                      placeholder="Digite o prompt base para este módulo..."
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Este prompt será usado como base para gerar os insights. Seja específico sobre o que deseja analisar.
                    </p>
                  </div>
                  
                  <div>
                    <Label className="text-sm font-medium">Instruções Adicionais</Label>
                    <Textarea
                      value={config.additionalInstructions || ''}
                      onChange={(e) => handleConfigChange(module.id, 'additionalInstructions', e.target.value)}
                      className="mt-1 min-h-[80px]"
                      placeholder="Instruções adicionais para personalizar a análise..."
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button 
                      onClick={() => handleSaveModule(module.id)}
                      disabled={saving}
                      size="sm"
                    >
                      {saving ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Save className="w-3 h-3 mr-1" />}
                      Salvar Prompt
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        <TabsContent value="advanced" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Configurações Avançadas
              </CardTitle>
              <CardDescription>Ajustes globais para todos os módulos de IA</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-medium text-slate-800">Limites e Performance</h3>
                  
                  <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-600">Chamadas de IA por dia</span>
                      <Badge variant="outline">Ilimitado</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-600">Tempo máximo por análise</span>
                      <Badge variant="outline">60s</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-600">Cache de resultados</span>
                      <Badge variant="outline">24h</Badge>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-medium text-slate-800">Informações</h3>
                  
                  <div className="bg-blue-50 rounded-lg p-4 space-y-2">
                    <div className="flex items-start gap-2">
                      <Info className="w-4 h-4 text-blue-600 mt-0.5" />
                      <p className="text-sm text-blue-800">
                        Os módulos de IA utilizam análise de linguagem natural para processar dados de avaliações e gerar insights acionáveis.
                      </p>
                    </div>
                  </div>

                  <div className="bg-amber-50 rounded-lg p-4 space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5" />
                      <p className="text-sm text-amber-800">
                        Alterações nos prompts podem afetar a qualidade dos insights. Teste em ambiente controlado antes de aplicar em produção.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="font-medium text-slate-800">Histórico de Execuções</h3>
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-sm text-slate-500 text-center py-4">
                    O histórico detalhado de execuções estará disponível em breve.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}