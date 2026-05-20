import React, { useState, useEffect } from 'react';
import { User } from '@/entities/User';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { 
  Bell, 
  ClipboardList, 
  AlertTriangle, 
  FileText, 
  Package, 
  Mail,
  Save,
  Loader2,
  Settings,
  CheckCircle
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const NOTIFICATION_TYPES = [
  {
    key: 'tarefa_atribuida',
    label: 'Novas Tarefas',
    description: 'Receber notificação quando uma nova tarefa for atribuída a você',
    icon: ClipboardList,
    color: 'text-purple-600 bg-purple-100'
  },
  {
    key: 'tarefa_vencimento',
    label: 'Vencimento de Tarefas',
    description: 'Receber lembrete quando uma tarefa estiver próxima do vencimento',
    icon: AlertTriangle,
    color: 'text-amber-600 bg-amber-100'
  },
  {
    key: 'avaliacao_status',
    label: 'Status de Avaliações',
    description: 'Receber notificação sobre mudanças de status em avaliações',
    icon: FileText,
    color: 'text-blue-600 bg-blue-100'
  },
  {
    key: 'material_novo',
    label: 'Novos Materiais',
    description: 'Receber notificação quando novos materiais forem disponibilizados',
    icon: Package,
    color: 'text-green-600 bg-green-100'
  }
];

export default function ConfiguracoesNotificacoes() {
  const [currentUser, setCurrentUser] = useState(null);
  const [preferences, setPreferences] = useState({
    tarefa_atribuida: true,
    tarefa_vencimento: true,
    avaliacao_status: true,
    material_novo: true,
    email_enabled: false
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    setLoading(true);
    try {
      const user = await User.me();
      setCurrentUser(user);
      
      if (user.notificationPreferences) {
        setPreferences(prev => ({ ...prev, ...user.notificationPreferences }));
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast({ title: 'Erro', description: 'Erro ao carregar preferências.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = (key, value) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await User.updateMe({ notificationPreferences: preferences });
      toast({ 
        title: 'Preferências salvas', 
        description: 'Suas configurações de notificação foram atualizadas.',
      });
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast({ title: 'Erro', description: 'Erro ao salvar preferências.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const enableAll = () => {
    setPreferences(prev => ({
      ...prev,
      tarefa_atribuida: true,
      tarefa_vencimento: true,
      avaliacao_status: true,
      material_novo: true
    }));
  };

  const disableAll = () => {
    setPreferences(prev => ({
      ...prev,
      tarefa_atribuida: false,
      tarefa_vencimento: false,
      avaliacao_status: false,
      material_novo: false
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  const activeCount = Object.entries(preferences)
    .filter(([key, value]) => key !== 'email_enabled' && value)
    .length;

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <Bell className="w-8 h-8 text-purple-600" />
            Configurações de Notificações
          </h1>
          <p className="text-slate-600 mt-1">
            Personalize quais notificações você deseja receber
          </p>
        </div>
        <Badge className="bg-purple-100 text-purple-700">
          {activeCount} de {NOTIFICATION_TYPES.length} ativas
        </Badge>
      </div>

      {/* Card principal */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-slate-500" />
                Notificações In-App
              </CardTitle>
              <CardDescription>
                Escolha quais tipos de notificação você deseja receber no aplicativo
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={enableAll}>
                Ativar Todas
              </Button>
              <Button variant="outline" size="sm" onClick={disableAll}>
                Desativar Todas
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-1">
          {NOTIFICATION_TYPES.map((type, index) => {
            const Icon = type.icon;
            return (
              <React.Fragment key={type.key}>
                <div className="flex items-center justify-between py-4">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-lg ${type.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <Label htmlFor={type.key} className="text-base font-medium text-slate-800 cursor-pointer">
                        {type.label}
                      </Label>
                      <p className="text-sm text-slate-500 mt-0.5">{type.description}</p>
                    </div>
                  </div>
                  <Switch
                    id={type.key}
                    checked={preferences[type.key]}
                    onCheckedChange={(checked) => handleToggle(type.key, checked)}
                  />
                </div>
                {index < NOTIFICATION_TYPES.length - 1 && <Separator />}
              </React.Fragment>
            );
          })}
        </CardContent>
      </Card>

      {/* Card de Email (futuro) */}
      <Card className="opacity-60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-slate-400" />
            Notificações por Email
            <Badge variant="outline" className="ml-2">Em breve</Badge>
          </CardTitle>
          <CardDescription>
            Receba notificações importantes diretamente no seu email
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between py-2">
            <div>
              <Label className="text-slate-500">Ativar notificações por email</Label>
              <p className="text-sm text-slate-400 mt-0.5">
                Será enviado para: {currentUser?.email}
              </p>
            </div>
            <Switch disabled checked={preferences.email_enabled} />
          </div>
        </CardContent>
      </Card>

      {/* Botão Salvar */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving} className="bg-purple-600 hover:bg-purple-700">
          {saving ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Salvando...</>
          ) : (
            <><Save className="w-4 h-4 mr-2" /> Salvar Preferências</>
          )}
        </Button>
      </div>
    </div>
  );
}