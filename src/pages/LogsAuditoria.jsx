import React, { useState, useEffect, useMemo } from 'react';
import { AuditLog } from '@/entities/AuditLog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  History, Search, Filter, RefreshCw, Eye, Download, Trash2, 
  Edit, Plus, LogIn, LogOut, CheckCircle, XCircle, Users,
  FileText, ClipboardList, Building, Shield, Clock, User as UserIcon,
  AlertTriangle, Info, AlertCircle as CriticalIcon
} from 'lucide-react';
import { format, parseISO, isValid, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';

const ACTION_CONFIG = {
  CREATE: { icon: Plus, color: 'bg-green-100 text-green-700', label: 'Criação' },
  UPDATE: { icon: Edit, color: 'bg-blue-100 text-blue-700', label: 'Edição' },
  DELETE: { icon: Trash2, color: 'bg-red-100 text-red-700', label: 'Exclusão' },
  LOGIN: { icon: LogIn, color: 'bg-blue-100 text-blue-700', label: 'Login' },
  LOGOUT: { icon: LogOut, color: 'bg-slate-100 text-slate-700', label: 'Logout' },
  EXPORT: { icon: Download, color: 'bg-cyan-100 text-cyan-700', label: 'Exportação' },
  APPROVE: { icon: CheckCircle, color: 'bg-emerald-100 text-emerald-700', label: 'Aprovação' },
  REJECT: { icon: XCircle, color: 'bg-orange-100 text-orange-700', label: 'Rejeição' },
  PERMISSION_CHANGE: { icon: Shield, color: 'bg-amber-100 text-amber-700', label: 'Permissão' },
  INVITE_USER: { icon: Users, color: 'bg-blue-100 text-blue-700', label: 'Convite' },
  DEACTIVATE_USER: { icon: Users, color: 'bg-red-100 text-red-700', label: 'Desativação' },
  SYNC: { icon: RefreshCw, color: 'bg-teal-100 text-teal-700', label: 'Sincronização' }
};

const SEVERITY_CONFIG = {
  info: { icon: Info, color: 'text-blue-500', bg: 'bg-blue-50' },
  warning: { icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-50' },
  critical: { icon: CriticalIcon, color: 'text-red-500', bg: 'bg-red-50' }
};

const ENTITY_ICONS = {
  CustomForm: FileText,
  Evaluation: ClipboardList,
  User: UserIcon,
  Client: Building,
  Revenda: Building,
  Session: LogIn
};

export default function LogsAuditoria() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState(null);
  const [filters, setFilters] = useState({
    action: '',
    entityName: '',
    userName: '',
    severity: '',
    startDate: format(subDays(new Date(), 7), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd')
  });

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const data = await AuditLog.list('-timestamp', 500);
      setLogs(data);
    } catch (err) {
      console.error('Erro ao carregar logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      if (filters.action && log.action !== filters.action) return false;
      if (filters.entityName && log.entityName !== filters.entityName) return false;
      if (filters.severity && log.severity !== filters.severity) return false;
      if (filters.userName && !log.userName?.toLowerCase().includes(filters.userName.toLowerCase())) return false;
      
      if (filters.startDate) {
        const logDate = parseISO(log.timestamp);
        const startDate = parseISO(filters.startDate);
        if (isValid(logDate) && isValid(startDate) && logDate < startDate) return false;
      }
      
      if (filters.endDate) {
        const logDate = parseISO(log.timestamp);
        const endDate = parseISO(filters.endDate);
        if (isValid(logDate) && isValid(endDate) && logDate > endDate) return false;
      }
      
      return true;
    });
  }, [logs, filters]);

  const distinctValues = useMemo(() => {
    return {
      actions: [...new Set(logs.map(l => l.action).filter(Boolean))].sort(),
      entities: [...new Set(logs.map(l => l.entityName).filter(Boolean))].sort(),
      users: [...new Set(logs.map(l => l.userName).filter(Boolean))].sort()
    };
  }, [logs]);

  const clearFilters = () => {
    setFilters({
      action: '',
      entityName: '',
      userName: '',
      severity: '',
      startDate: format(subDays(new Date(), 7), 'yyyy-MM-dd'),
      endDate: format(new Date(), 'yyyy-MM-dd')
    });
  };

  const LogItem = ({ log }) => {
    const actionConfig = ACTION_CONFIG[log.action] || { icon: Info, color: 'bg-slate-100 text-slate-700', label: log.action };
    const ActionIcon = actionConfig.icon;
    const EntityIcon = ENTITY_ICONS[log.entityName] || FileText;
    const severityConfig = SEVERITY_CONFIG[log.severity || 'info'];
    
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`p-4 rounded-lg border hover:shadow-md transition-shadow cursor-pointer ${severityConfig.bg}`}
        onClick={() => setSelectedLog(log)}
      >
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-lg ${actionConfig.color}`}>
            <ActionIcon className="w-4 h-4" />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className={actionConfig.color}>
                {actionConfig.label}
              </Badge>
              <Badge variant="outline" className="bg-slate-50">
                <EntityIcon className="w-3 h-3 mr-1" />
                {log.entityName}
              </Badge>
              {log.severity && log.severity !== 'info' && (
                <Badge variant="outline" className={`${SEVERITY_CONFIG[log.severity]?.color}`}>
                  {log.severity === 'critical' ? 'Crítico' : 'Alerta'}
                </Badge>
              )}
            </div>
            
            <p className="text-sm text-slate-700 mt-1 truncate">
              {log.entityTitle || log.entityId || 'Sem identificação'}
            </p>
            
            <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <UserIcon className="w-3 h-3" />
                {log.userName}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {isValid(parseISO(log.timestamp)) 
                  ? format(parseISO(log.timestamp), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
                  : 'Data inválida'
                }
              </span>
            </div>
          </div>
          
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Eye className="w-4 h-4 text-slate-400" />
          </Button>
        </div>
      </motion.div>
    );
  };

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-24 w-full" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 min-h-screen" style={{ background: '#F5F7FA' }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <History className="w-6 h-6" style={{ color: '#2563EB' }} />
            Logs de Auditoria
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Histórico completo de ações realizadas no sistema
          </p>
        </div>
        
        <Button onClick={loadLogs} variant="outline" className="flex items-center gap-2">
          <RefreshCw className="w-4 h-4" />
          Atualizar
        </Button>
      </div>

      {/* Filtros */}
      <Card className="mb-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2 text-slate-600">
            <Filter className="w-4 h-4" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div>
              <Label className="text-xs">Ação</Label>
              <Select value={filters.action} onValueChange={(v) => setFilters(p => ({ ...p, action: v === 'all' ? '' : v }))}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {distinctValues.actions.map(a => (
                    <SelectItem key={a} value={a}>
                      {ACTION_CONFIG[a]?.label || a}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Entidade</Label>
              <Select value={filters.entityName} onValueChange={(v) => setFilters(p => ({ ...p, entityName: v === 'all' ? '' : v }))}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {distinctValues.entities.map(e => (
                    <SelectItem key={e} value={e}>{e}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Severidade</Label>
              <Select value={filters.severity} onValueChange={(v) => setFilters(p => ({ ...p, severity: v === 'all' ? '' : v }))}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="info">Info</SelectItem>
                  <SelectItem value="warning">Alerta</SelectItem>
                  <SelectItem value="critical">Crítico</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Usuário</Label>
              <Input
                value={filters.userName}
                onChange={(e) => setFilters(p => ({ ...p, userName: e.target.value }))}
                placeholder="Buscar usuário..."
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-xs">Data Início</Label>
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters(p => ({ ...p, startDate: e.target.value }))}
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-xs">Data Fim</Label>
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters(p => ({ ...p, endDate: e.target.value }))}
                className="mt-1"
              />
            </div>
          </div>
          
          <div className="flex justify-between items-center mt-4">
            <span className="text-sm text-slate-500">
              {filteredLogs.length} registro(s) encontrado(s)
            </span>
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Limpar Filtros
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Logs */}
      <Card>
        <CardContent className="p-4">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12">
              <History className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500">Nenhum log encontrado</p>
            </div>
          ) : (
            <ScrollArea className="h-[600px]">
              <div className="space-y-3 pr-4">
                <AnimatePresence>
                  {filteredLogs.map((log) => (
                    <LogItem key={log.id} log={log} />
                  ))}
                </AnimatePresence>
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Modal de Detalhes */}
      <Dialog open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Detalhes do Log</DialogTitle>
            <DialogDescription>
              Informações completas sobre esta ação
            </DialogDescription>
          </DialogHeader>
          
          {selectedLog && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-slate-500">Ação</Label>
                  <p className="font-medium">{ACTION_CONFIG[selectedLog.action]?.label || selectedLog.action}</p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Entidade</Label>
                  <p className="font-medium">{selectedLog.entityName}</p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Usuário</Label>
                  <p className="font-medium">{selectedLog.userName}</p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Email</Label>
                  <p className="font-medium text-sm">{selectedLog.userEmail || '-'}</p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Data/Hora</Label>
                  <p className="font-medium">
                    {isValid(parseISO(selectedLog.timestamp))
                      ? format(parseISO(selectedLog.timestamp), "dd/MM/yyyy 'às' HH:mm:ss", { locale: ptBR })
                      : 'Data inválida'
                    }
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Módulo</Label>
                  <p className="font-medium">{selectedLog.module || '-'}</p>
                </div>
              </div>
              
              {selectedLog.entityTitle && (
                <div>
                  <Label className="text-xs text-slate-500">Registro Afetado</Label>
                  <p className="font-medium">{selectedLog.entityTitle}</p>
                </div>
              )}
              
              {selectedLog.details && Object.keys(selectedLog.details).length > 0 && (
                <div>
                  <Label className="text-xs text-slate-500">Detalhes</Label>
                  <pre className="mt-1 p-3 bg-slate-100 rounded-lg text-xs overflow-auto max-h-48">
                    {JSON.stringify(selectedLog.details, null, 2)}
                  </pre>
                </div>
              )}
              
              {selectedLog.userAgent && (
                <div>
                  <Label className="text-xs text-slate-500">Navegador/Dispositivo</Label>
                  <p className="text-xs text-slate-600 truncate">{selectedLog.userAgent}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}