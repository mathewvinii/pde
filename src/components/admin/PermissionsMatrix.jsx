import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Eye, Plus, Edit, Trash2, Play, CheckCircle, Download,
  FileText, Users, Building, ClipboardList, Settings, BarChart3,
  Package, Shield, Wallet
} from 'lucide-react';

// Definição de módulos e suas ações disponíveis
const MODULES = [
  { 
    id: 'Dashboard', 
    label: 'Dashboard', 
    icon: BarChart3,
    actions: ['visualizar', 'exportar']
  },
  { 
    id: 'Avaliacoes', 
    label: 'Avaliações', 
    icon: ClipboardList,
    actions: ['visualizar', 'criar', 'editar', 'excluir', 'aprovar', 'exportar']
  },
  { 
    id: 'Formularios', 
    label: 'Formulários', 
    icon: FileText,
    actions: ['visualizar', 'criar', 'editar', 'excluir', 'exportar']
  },
  { 
    id: 'Clientes', 
    label: 'Clientes/PDVs', 
    icon: Building,
    actions: ['visualizar', 'criar', 'editar', 'excluir', 'exportar']
  },
  { 
    id: 'Usuarios', 
    label: 'Usuários', 
    icon: Users,
    actions: ['visualizar', 'criar', 'editar', 'excluir']
  },
  { 
    id: 'Revendas', 
    label: 'Revendas', 
    icon: Building,
    actions: ['visualizar', 'criar', 'editar', 'excluir']
  },
  { 
    id: 'Materiais', 
    label: 'Materiais', 
    icon: Package,
    actions: ['visualizar', 'criar', 'editar', 'excluir', 'aprovar']
  },
  { 
    id: 'Configuracoes', 
    label: 'Configurações', 
    icon: Settings,
    actions: ['visualizar', 'editar']
  },
  { 
    id: 'Administracao', 
    label: 'Administração', 
    icon: Shield,
    actions: ['visualizar', 'criar', 'editar', 'excluir']
  },
  { 
    id: 'Financeiro', 
    label: 'Financeiro', 
    icon: Wallet,
    actions: ['visualizar', 'criar', 'editar', 'excluir', 'aprovar', 'exportar']
  }
];

const ACTION_ICONS = {
  visualizar: Eye,
  criar: Plus,
  editar: Edit,
  excluir: Trash2,
  executar: Play,
  aprovar: CheckCircle,
  exportar: Download
};

const ACTION_LABELS = {
  visualizar: 'Ver',
  criar: 'Criar',
  editar: 'Editar',
  excluir: 'Excluir',
  executar: 'Executar',
  aprovar: 'Aprovar',
  exportar: 'Exportar'
};

export default function PermissionsMatrix({ permissions = {}, onChange, readOnly = false }) {
  const handlePermissionChange = (moduleId, action, checked) => {
    if (readOnly) return;
    
    const newPermissions = { ...permissions };
    if (!newPermissions[moduleId]) {
      newPermissions[moduleId] = {};
    }
    newPermissions[moduleId][action] = checked;
    
    onChange(newPermissions);
  };

  const handleToggleAll = (moduleId, checked) => {
    if (readOnly) return;
    
    const module = MODULES.find(m => m.id === moduleId);
    if (!module) return;
    
    const newPermissions = { ...permissions };
    newPermissions[moduleId] = {};
    module.actions.forEach(action => {
      newPermissions[moduleId][action] = checked;
    });
    
    onChange(newPermissions);
  };

  const isAllChecked = (moduleId) => {
    const module = MODULES.find(m => m.id === moduleId);
    if (!module || !permissions[moduleId]) return false;
    return module.actions.every(action => permissions[moduleId]?.[action] === true);
  };

  const countActivePermissions = (moduleId) => {
    const module = MODULES.find(m => m.id === moduleId);
    if (!module || !permissions[moduleId]) return 0;
    return module.actions.filter(action => permissions[moduleId]?.[action] === true).length;
  };

  return (
    <Card className="border-slate-200">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Shield className="w-5 h-5 text-purple-600" />
          Matriz de Permissões
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[400px]">
          <div className="space-y-1 p-4">
            {MODULES.map((module) => {
              const Icon = module.icon;
              const activeCount = countActivePermissions(module.id);
              const allChecked = isAllChecked(module.id);
              
              return (
                <div 
                  key={module.id}
                  className="p-3 bg-slate-50 rounded-lg border border-slate-200 hover:border-purple-200 transition-colors"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-slate-600" />
                      <span className="font-medium text-slate-700">{module.label}</span>
                      {activeCount > 0 && (
                        <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 text-xs">
                          {activeCount}/{module.actions.length}
                        </Badge>
                      )}
                    </div>
                    {!readOnly && (
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id={`all-${module.id}`}
                          checked={allChecked}
                          onCheckedChange={(checked) => handleToggleAll(module.id, !!checked)}
                        />
                        <Label 
                          htmlFor={`all-${module.id}`}
                          className="text-xs text-slate-500 cursor-pointer"
                        >
                          Todos
                        </Label>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex flex-wrap gap-3">
                    {module.actions.map((action) => {
                      const ActionIcon = ACTION_ICONS[action];
                      const isChecked = permissions[module.id]?.[action] === true;
                      
                      return (
                        <div 
                          key={`${module.id}-${action}`}
                          className={`flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors ${
                            isChecked ? 'bg-purple-100' : 'bg-white'
                          } ${readOnly ? '' : 'cursor-pointer hover:bg-purple-50'}`}
                          onClick={() => !readOnly && handlePermissionChange(module.id, action, !isChecked)}
                        >
                          <Checkbox
                            id={`${module.id}-${action}`}
                            checked={isChecked}
                            onCheckedChange={(checked) => handlePermissionChange(module.id, action, !!checked)}
                            disabled={readOnly}
                            className="pointer-events-none"
                          />
                          <ActionIcon className={`w-3 h-3 ${isChecked ? 'text-purple-600' : 'text-slate-400'}`} />
                          <Label 
                            htmlFor={`${module.id}-${action}`}
                            className={`text-xs cursor-pointer ${isChecked ? 'text-purple-700 font-medium' : 'text-slate-600'}`}
                          >
                            {ACTION_LABELS[action]}
                          </Label>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

export { MODULES, ACTION_LABELS, ACTION_ICONS };