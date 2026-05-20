import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  RefreshCw, Cloud, CloudOff, CheckCircle2, XCircle, 
  Clock, AlertTriangle, Wifi, WifiOff, Database,
  Upload, Download, Trash2, History, Zap, Activity,
  ArrowUpCircle, ArrowDownCircle, Signal, Info, Paperclip
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import offlineCacheManager from '@/components/utils/offlineCacheManager';
import offlineFileManager from '@/components/utils/offlineFileManager';
import { useNetworkStatus } from '@/components/hooks/useNetworkStatus';
import { Evaluation } from '@/entities/Evaluation';
import { User } from '@/entities/User';
import { toast } from 'sonner';

export default function StatusSincronizacao() {
  const { isOnline, connectionQuality: networkQuality, isSyncing: isAutoSyncing, lastSyncResult, triggerSync } = useNetworkStatus();
  const [pendingEvaluations, setPendingEvaluations] = useState([]);
  const [syncHistory, setSyncHistory] = useState([]);
  const [cacheStats, setCacheStats] = useState({});
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState({ current: 0, total: 0, currentItem: null });
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('status');
  const [realtimeLogs, setRealtimeLogs] = useState([]);
  const [fileStats, setFileStats] = useState({ pending: 0, synced: 0, error: 0, totalSizeMB: '0' });
  const syncLogRef = useRef(null);
  const [currentUser, setCurrentUser] = useState(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [pending, stats, metadata, fStats, user] = await Promise.all([
        offlineCacheManager.getPendingEvaluations(),
        offlineCacheManager.getCacheStats(),
        offlineCacheManager.getSyncMetadata(),
        offlineFileManager.getStats(),
        User.me().catch(() => null)
      ]);
      
      setPendingEvaluations(pending);
      setCacheStats(stats);
      setFileStats(fStats);
      setLastSyncTime(metadata.lastFullSync ? new Date(metadata.lastFullSync) : null);
      setCurrentUser(user);
      
      // Carregar histórico do localStorage
      const history = JSON.parse(localStorage.getItem('sync_history') || '[]');
      setSyncHistory(history.slice(0, 50)); // Aumentado para 50 registros
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    } finally {
      setIsLoading(false);
    }
  }, [networkQuality]);

  // Criar notificação visual de sincronização
  const createSyncNotification = (entry) => {
    const { synced = 0, failed = 0, type } = entry;
    
    if (failed === 0 && synced > 0) {
      toast.success('Sincronização concluída', {
        description: `${synced} avaliação(ões) enviada(s) com sucesso`,
        duration: 4000
      });
    } else if (failed > 0 && synced > 0) {
      toast.warning('Sincronização parcial', {
        description: `${synced} OK, ${failed} com erro`,
        duration: 5000
      });
    } else if (failed > 0 && synced === 0) {
      toast.error('Falha na sincronização', {
        description: `${failed} avaliação(ões) não sincronizada(s)`,
        duration: 6000
      });
    }
  };

  // Adicionar log em tempo real com persistência
  const addRealtimeLog = useCallback((message, type = 'info', metadata = {}) => {
    const log = { 
      id: Date.now(), 
      message, 
      type, 
      timestamp: new Date(),
      user: currentUser?.email || 'Unknown',
      ...metadata
    };
    setRealtimeLogs(prev => [log, ...prev].slice(0, 100));
    
    // Persistir logs importantes no localStorage
    if (type === 'error' || type === 'warning') {
      const persistedLogs = JSON.parse(localStorage.getItem('sync_logs') || '[]');
      localStorage.setItem('sync_logs', JSON.stringify([log, ...persistedLogs].slice(0, 200)));
    }
    
    // Auto-scroll para o topo
    if (syncLogRef.current) {
      syncLogRef.current.scrollTop = 0;
    }
  }, [currentUser]);

  useEffect(() => {
    loadData();
    
    // Listener para atualizações de sincronização
    const unsubscribe = offlineCacheManager.addSyncListener((event, data) => {
      if (event === 'evaluation_synced') {
        addRealtimeLog(`✓ Avaliação sincronizada: ${data.offlineId?.substring(0, 15)}...`, 'success');
        loadData();
      } else if (event === 'sync_complete' || event === 'auto_sync_complete') {
        addRealtimeLog(`Sincronização concluída: ${data.synced} OK, ${data.failed} falha(s)`, data.failed > 0 ? 'warning' : 'success');
        loadData();
      } else if (event === 'auto_sync_started') {
        addRealtimeLog(`Iniciando sincronização automática de ${data.count} item(ns)...`, 'info');
      } else if (event === 'evaluation_saved') {
        addRealtimeLog(`Nova avaliação salva offline: ${data.clientName || 'Cliente'}`, 'info');
        loadData();
      }
    });

    // Listeners para eventos de rede
    const handleBackOnline = () => {
      addRealtimeLog('🌐 Conexão restabelecida! Iniciando sincronização...', 'success');
    };
    
    const handleWentOffline = () => {
      addRealtimeLog('📴 Conexão perdida. Modo offline ativado.', 'warning');
    };
    
    const handleSyncComplete = (e) => {
      const { synced, failed } = e.detail || {};
      if (synced > 0 || failed > 0) {
        addRealtimeLog(`Push automático: ${synced} enviado(s), ${failed} falha(s)`, failed > 0 ? 'warning' : 'success');
      }
    };

    window.addEventListener('app:back-online', handleBackOnline);
    window.addEventListener('app:went-offline', handleWentOffline);
    window.addEventListener('app:sync-complete', handleSyncComplete);

    return () => {
      unsubscribe();
      window.removeEventListener('app:back-online', handleBackOnline);
      window.removeEventListener('app:went-offline', handleWentOffline);
      window.removeEventListener('app:sync-complete', handleSyncComplete);
    };
  }, [loadData, addRealtimeLog]);

  // Adicionar entrada ao histórico com detalhes completos
  const addToHistory = (entry) => {
    const history = JSON.parse(localStorage.getItem('sync_history') || '[]');
    const newEntry = { 
      ...entry, 
      timestamp: Date.now(), 
      id: Date.now(),
      user: currentUser?.email || 'Unknown',
      networkQuality: networkQuality || 'Unknown'
    };
    const updated = [newEntry, ...history].slice(0, 100); // Aumentado para 100
    localStorage.setItem('sync_history', JSON.stringify(updated));
    setSyncHistory(updated.slice(0, 50)); // Mostrar 50 no histórico
    
    // Criar notificação visual
    if (entry.synced > 0 || entry.failed > 0) {
      createSyncNotification(entry);
    }
  };

  // Sincronização manual forçada
  const handleForceSync = async () => {
    if (!isOnline) {
      toast.error('Sem conexão com a internet');
      addRealtimeLog('❌ Tentativa de sincronização falhou: sem conexão', 'error');
      return;
    }

    if (pendingEvaluations.length === 0) {
      toast.info('Nenhuma avaliação pendente para sincronizar');
      addRealtimeLog('ℹ️ Nenhuma avaliação pendente', 'info');
      return;
    }

    setIsSyncing(true);
    addRealtimeLog(`🚀 Iniciando sincronização manual de ${pendingEvaluations.length} avaliação(ões)...`, 'info');
    setSyncProgress({ current: 0, total: pendingEvaluations.length, currentItem: null });

    let synced = 0;
    let failed = 0;
    const errors = [];
    const startTime = Date.now();

    for (let i = 0; i < pendingEvaluations.length; i++) {
      const evaluation = pendingEvaluations[i];
      const clientName = evaluation.clientName || 'Cliente não identificado';
      setSyncProgress({ 
        current: i + 1, 
        total: pendingEvaluations.length,
        currentItem: clientName
      });
      addRealtimeLog(`📤 Enviando: ${clientName}...`, 'info');

      try {
        const { _offlineId, _createdOffline, _syncStatus, _syncError, _lastSyncAttempt, _retryCount, ...cleanData } = evaluation;
        
        await Evaluation.create(cleanData);
        await offlineCacheManager.markEvaluationSynced(_offlineId);
        synced++;
        addRealtimeLog(`✓ Sucesso: ${clientName}`, 'success');
      } catch (err) {
        failed++;
        errors.push({ id: evaluation._offlineId, error: err.message, client: clientName });
        await offlineCacheManager.updateEvaluationSyncStatus(
          evaluation._offlineId,
          'error',
          err.message
        );
        addRealtimeLog(`✗ Falha: ${clientName} - ${err.message}`, 'error');
      }
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);

    // Registrar no histórico com detalhes
    addToHistory({
      type: 'manual_sync',
      synced,
      failed,
      total: pendingEvaluations.length,
      duration: parseFloat(duration),
      errors: errors.length > 0 ? errors : undefined,
      details: {
        successItems: pendingEvaluations.slice(0, synced).map(e => e.clientName),
        failedItems: errors.map(e => ({ client: e.client, error: e.error }))
      }
    });

    // Atualizar metadados
    await offlineCacheManager.updateSyncMetadata('FULL_SYNC');

    setIsSyncing(false);
    setSyncProgress({ current: 0, total: 0, currentItem: null });
    setLastSyncTime(new Date());
    
    await loadData();

    const resultMsg = `Sincronização concluída em ${duration}s: ${synced} OK, ${failed} falha(s)`;
    addRealtimeLog(failed === 0 ? `✅ ${resultMsg}` : `⚠️ ${resultMsg}`, failed > 0 ? 'warning' : 'success');

    if (failed === 0) {
      toast.success(`${synced} avaliação(ões) sincronizada(s) com sucesso!`);
    } else {
      toast.warning(`Sincronização parcial: ${synced} OK, ${failed} falha(s)`);
    }
  };

  // Botão de sincronização rápida (usa o hook)
  const handleQuickSync = async () => {
    if (!isOnline) {
      toast.error('Sem conexão com a internet');
      return;
    }
    addRealtimeLog('⚡ Sincronização rápida iniciada...', 'info');
    const result = await triggerSync();
    if (result) {
      addRealtimeLog(`⚡ Sincronização rápida: ${result.synced} OK, ${result.failed} falha(s)`, result.failed > 0 ? 'warning' : 'success');
    }
    await loadData();
  };

  // Limpar avaliações com erro
  const handleClearErrors = async () => {
    const errorEvals = pendingEvaluations.filter(e => e._syncStatus === 'error');
    
    for (const ev of errorEvals) {
      await offlineCacheManager.markEvaluationSynced(ev._offlineId);
    }
    
    addToHistory({
      type: 'clear_errors',
      count: errorEvals.length
    });
    
    toast.success(`${errorEvals.length} avaliação(ões) com erro removida(s)`);
    await loadData();
  };

  // Limpar todo o cache
  const handleClearCache = async () => {
    if (pendingEvaluations.length > 0) {
      toast.error('Existem avaliações pendentes. Sincronize antes de limpar.');
      return;
    }

    await offlineCacheManager.clearAllCache();
    addToHistory({ type: 'cache_cleared' });
    toast.success('Cache limpo com sucesso');
    await loadData();
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'syncing': return <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />;
      case 'error': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'synced': return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      default: return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getHistoryIcon = (type) => {
    switch (type) {
      case 'manual_sync': return <Upload className="w-4 h-4 text-blue-500" />;
      case 'auto_sync': return <Zap className="w-4 h-4 text-purple-500" />;
      case 'clear_errors': return <Trash2 className="w-4 h-4 text-orange-500" />;
      case 'cache_cleared': return <Database className="w-4 h-4 text-gray-500" />;
      default: return <History className="w-4 h-4 text-gray-400" />;
    }
  };

  const errorCount = pendingEvaluations.filter(e => e._syncStatus === 'error').length;
  const pendingCount = pendingEvaluations.filter(e => e._syncStatus === 'pending').length;
  const totalDataTransferred = syncHistory.reduce((acc, h) => acc + (h.synced || 0), 0);

  const getLogTypeStyles = (type) => {
    switch (type) {
      case 'success': return 'text-green-700 bg-green-50 border-green-200';
      case 'error': return 'text-red-700 bg-red-50 border-red-200';
      case 'warning': return 'text-amber-700 bg-amber-50 border-amber-200';
      default: return 'text-blue-700 bg-blue-50 border-blue-200';
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-6 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Status de Sincronização</h1>
          <p className="text-slate-500 text-sm mt-1">
            Gerencie suas avaliações offline e sincronização de dados
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <Badge 
            variant="outline" 
            className={`flex items-center gap-2 px-3 py-1.5 ${
              isOnline ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            {isOnline ? 'Online' : 'Offline'}
          </Badge>

          {(isSyncing || isAutoSyncing) && (
            <Badge variant="outline" className="bg-purple-50 border-purple-200 text-purple-700 animate-pulse">
              <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
              Sincronizando...
            </Badge>
          )}
          
          <div className="flex gap-2">
            <Button
              onClick={handleQuickSync}
              disabled={!isOnline || isSyncing || isAutoSyncing}
              variant="outline"
              size="sm"
              className="border-purple-300 text-purple-700 hover:bg-purple-50"
            >
              <Zap className="w-4 h-4 mr-1" />
              Sync Rápido
            </Button>
            
            <Button
              onClick={handleForceSync}
              disabled={!isOnline || isSyncing || isAutoSyncing || pendingEvaluations.length === 0}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {isSyncing ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Upload className="w-4 h-4 mr-2" />
              )}
              {isSyncing ? 'Sincronizando...' : `Sincronizar (${pendingEvaluations.length})`}
            </Button>
          </div>
        </div>
      </div>

      {/* Progress Bar durante sincronização */}
      <AnimatePresence>
        {isSyncing && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-indigo-50 shadow-lg">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="w-5 h-5 text-purple-600 animate-spin" />
                    <span className="text-purple-700 font-medium">Sincronizando avaliações...</span>
                  </div>
                  <span className="text-purple-600 text-sm font-semibold">
                    {syncProgress.current} de {syncProgress.total}
                  </span>
                </div>
                <Progress 
                  value={(syncProgress.current / syncProgress.total) * 100} 
                  className="h-3 mb-2"
                />
                {syncProgress.currentItem && (
                  <p className="text-xs text-purple-600 truncate">
                    Enviando: {syncProgress.currentItem}
                  </p>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs de navegação */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-3 mb-4">
          <TabsTrigger value="status" className="flex items-center gap-2">
            <Activity className="w-4 h-4" />
            Status
          </TabsTrigger>
          <TabsTrigger value="logs" className="flex items-center gap-2">
            <Info className="w-4 h-4" />
            Logs
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <History className="w-4 h-4" />
            Histórico
          </TabsTrigger>
        </TabsList>

        <TabsContent value="status" className="space-y-6">
      {/* Cards de Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-sm">Pendentes</p>
                <p className="text-2xl font-bold text-yellow-600">{pendingCount}</p>
              </div>
              <div className="p-3 bg-yellow-100 rounded-full">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-sm">Com Erro</p>
                <p className="text-2xl font-bold text-red-600">{errorCount}</p>
              </div>
              <div className="p-3 bg-red-100 rounded-full">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
            </div>
            {errorCount > 0 && (
              <Button 
                variant="link" 
                size="sm" 
                onClick={handleClearErrors}
                className="text-red-600 p-0 h-auto mt-2"
              >
                Limpar erros
              </Button>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-sm">Última Sync</p>
                <p className="text-lg font-semibold text-slate-700">
                  {lastSyncTime ? format(lastSyncTime, 'HH:mm', { locale: ptBR }) : '--:--'}
                </p>
                {lastSyncTime && (
                  <p className="text-xs text-slate-400">
                    {format(lastSyncTime, 'dd/MM/yyyy', { locale: ptBR })}
                  </p>
                )}
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <RefreshCw className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-sm">Arquivos Locais</p>
                <p className="text-2xl font-bold text-cyan-600">{fileStats.pending}</p>
                <p className="text-xs text-slate-400">{fileStats.totalSizeMB} MB</p>
              </div>
              <div className="p-3 bg-cyan-100 rounded-full">
                <Paperclip className="w-6 h-6 text-cyan-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lista de Avaliações Pendentes */}
      <Card className="bg-white shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Database className="w-5 h-5 text-purple-600" />
            Avaliações Pendentes
            {pendingEvaluations.length > 0 && (
              <Badge className="bg-yellow-100 text-yellow-700 ml-2">{pendingEvaluations.length}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="w-6 h-6 text-slate-400 animate-spin" />
            </div>
          ) : pendingEvaluations.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto mb-3" />
              <p className="text-slate-500">Todas as avaliações estão sincronizadas!</p>
            </div>
          ) : (
            <ScrollArea className="h-[350px]">
              <div className="space-y-3">
                {pendingEvaluations.map((evaluation) => (
                  <motion.div
                    key={evaluation._offlineId}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200 hover:border-purple-200 transition-colors"
                  >
                    {getStatusIcon(evaluation._syncStatus)}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-700 truncate">
                        {evaluation.clientName || 'Cliente não identificado'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {evaluation.formTitle || evaluation.evaluationType || 'Avaliação'}
                        {evaluation._createdOffline && (
                          <span className="ml-2">
                            • {formatDistanceToNow(new Date(evaluation._createdOffline), { addSuffix: true, locale: ptBR })}
                          </span>
                        )}
                      </p>
                      {evaluation._syncError && (
                        <p className="text-xs text-red-500 mt-1 truncate">
                          {evaluation._syncError}
                        </p>
                      )}
                      {evaluation._retryCount > 0 && (
                        <p className="text-xs text-orange-500 mt-1">
                          Tentativas: {evaluation._retryCount}
                        </p>
                      )}
                    </div>
                    <Badge 
                      variant="outline"
                      className={`text-xs ${
                        evaluation._syncStatus === 'error' 
                          ? 'border-red-200 text-red-600 bg-red-50' 
                          : 'border-yellow-200 text-yellow-600 bg-yellow-50'
                      }`}
                    >
                      {evaluation._syncStatus === 'error' ? 'Erro' : 'Pendente'}
                    </Badge>
                  </motion.div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
      </TabsContent>

      {/* Aba de Logs em Tempo Real */}
      <TabsContent value="logs" className="space-y-4">
        {/* Cards de resumo de logs */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <Info className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-xs text-blue-600">Info</p>
                  <p className="text-xl font-bold text-blue-700">
                    {realtimeLogs.filter(l => l.type === 'info').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-green-50 border-green-200">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <div>
                  <p className="text-xs text-green-600">Sucesso</p>
                  <p className="text-xl font-bold text-green-700">
                    {realtimeLogs.filter(l => l.type === 'success').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-amber-50 border-amber-200">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <div>
                  <p className="text-xs text-amber-600">Avisos</p>
                  <p className="text-xl font-bold text-amber-700">
                    {realtimeLogs.filter(l => l.type === 'warning').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-red-50 border-red-200">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <XCircle className="w-5 h-5 text-red-600" />
                <div>
                  <p className="text-xs text-red-600">Erros</p>
                  <p className="text-xl font-bold text-red-700">
                    {realtimeLogs.filter(l => l.type === 'error').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Activity className="w-5 h-5 text-purple-600" />
                Logs em Tempo Real
                <Badge variant="outline" className="ml-2">{realtimeLogs.length}</Badge>
              </CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const logs = realtimeLogs.map(log => 
                      `[${format(log.timestamp, 'yyyy-MM-dd HH:mm:ss')}] [${log.type.toUpperCase()}] ${log.message}`
                    ).join('\n');
                    const blob = new Blob([logs], { type: 'text/plain' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `sync-logs-${format(new Date(), 'yyyy-MM-dd-HH-mm-ss')}.txt`;
                    a.click();
                    URL.revokeObjectURL(url);
                    toast.success('Logs exportados com sucesso');
                  }}
                  className="text-slate-500"
                  disabled={realtimeLogs.length === 0}
                >
                  <Download className="w-4 h-4 mr-1" />
                  Exportar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setRealtimeLogs([]);
                    localStorage.removeItem('sync_logs');
                    toast.success('Logs limpos');
                  }}
                  className="text-slate-500"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Limpar
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px]" ref={syncLogRef}>
              {realtimeLogs.length === 0 ? (
                <div className="text-center py-12">
                  <Activity className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500">Aguardando eventos de sincronização...</p>
                  <p className="text-xs text-slate-400 mt-1">Os logs aparecerão aqui em tempo real</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {realtimeLogs.map((log) => (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`p-3 rounded-md text-sm border ${getLogTypeStyles(log.type)}`}
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-xs opacity-70 whitespace-nowrap font-mono">
                          {format(log.timestamp, 'HH:mm:ss')}
                        </span>
                        <div className="flex-1">
                          <span>{log.message}</span>
                          {log.user && log.user !== 'Unknown' && (
                            <p className="text-xs opacity-60 mt-1">Por: {log.user}</p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Aba de Histórico */}
      <TabsContent value="history" className="space-y-4">
        {/* Resumo de Dados Transferidos */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <ArrowUpCircle className="w-8 h-8 text-green-600" />
                <div>
                  <p className="text-sm text-green-600">Total Enviado</p>
                  <p className="text-2xl font-bold text-green-700">{totalDataTransferred}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <History className="w-8 h-8 text-blue-600" />
                <div>
                  <p className="text-sm text-blue-600">Sincronizações</p>
                  <p className="text-2xl font-bold text-blue-700">{syncHistory.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-purple-50 to-violet-50 border-purple-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Signal className="w-8 h-8 text-purple-600" />
                <div>
                  <p className="text-sm text-purple-600">Última Sync</p>
                  <p className="text-lg font-bold text-purple-700">
                    {lastSyncTime ? formatDistanceToNow(lastSyncTime, { addSuffix: true, locale: ptBR }) : 'Nunca'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <History className="w-5 h-5 text-purple-600" />
              Histórico de Sincronizações
            </CardTitle>
          </CardHeader>
          <CardContent>
            {syncHistory.length === 0 ? (
              <div className="text-center py-8">
                <History className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">Nenhuma sincronização registrada</p>
              </div>
            ) : (
              <ScrollArea className="h-[350px]">
                <div className="space-y-3">
                  {syncHistory.map((entry) => (
                    <motion.div
                      key={entry.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200"
                    >
                      {getHistoryIcon(entry.type)}
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-slate-700 text-sm">
                            {entry.type === 'manual_sync' && 'Sincronização Manual'}
                            {entry.type === 'auto_sync' && 'Sincronização Automática'}
                            {entry.type === 'clear_errors' && 'Erros Removidos'}
                            {entry.type === 'cache_cleared' && 'Cache Limpo'}
                          </p>
                          {entry.duration && (
                            <span className="text-xs text-slate-400">{entry.duration}s</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          {format(new Date(entry.timestamp), "dd/MM/yyyy 'às' HH:mm:ss", { locale: ptBR })}
                        </p>
                        {(entry.synced !== undefined || entry.failed !== undefined) && (
                          <div className="flex gap-2 mt-1">
                            {entry.synced > 0 && (
                              <Badge variant="outline" className="text-xs bg-green-50 border-green-200 text-green-700">
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                {entry.synced} OK
                              </Badge>
                            )}
                            {entry.failed > 0 && (
                              <Badge variant="outline" className="text-xs bg-red-50 border-red-200 text-red-700">
                                <XCircle className="w-3 h-3 mr-1" />
                                {entry.failed} falha(s)
                              </Badge>
                            )}
                          </div>
                        )}
                        {entry.errors && entry.errors.length > 0 && (
                          <div className="mt-2 text-xs text-red-500">
                            {entry.errors.slice(0, 2).map((err, i) => (
                              <p key={i} className="truncate">• {err.client}: {err.error}</p>
                            ))}
                            {entry.errors.length > 2 && (
                              <p className="text-slate-400">+{entry.errors.length - 2} mais...</p>
                            )}
                          </div>
                        )}
                        {entry.count !== undefined && (
                         <Badge variant="outline" className="text-xs mt-1">
                           {entry.count} item(ns)
                         </Badge>
                        )}
                        {entry.user && (
                         <p className="text-xs text-slate-400 mt-1">
                           Usuário: {entry.user}
                         </p>
                        )}
                        {entry.networkQuality && entry.networkQuality !== 'Unknown' && (
                         <Badge variant="outline" className="text-xs mt-1 bg-blue-50 border-blue-200 text-blue-600">
                           Rede: {entry.networkQuality}
                         </Badge>
                        )}
                        {entry.details && (
                         <details className="mt-2 text-xs">
                           <summary className="cursor-pointer text-purple-600 font-medium">Ver detalhes</summary>
                           <div className="mt-2 p-2 bg-slate-100 rounded text-slate-700 space-y-1">
                             {entry.details.successItems && entry.details.successItems.length > 0 && (
                               <div>
                                 <p className="font-medium text-green-700">✓ Sincronizados:</p>
                                 <ul className="ml-3 list-disc">
                                   {entry.details.successItems.slice(0, 5).map((item, i) => (
                                     <li key={i}>{item}</li>
                                   ))}
                                   {entry.details.successItems.length > 5 && (
                                     <li className="text-slate-500">+{entry.details.successItems.length - 5} mais...</li>
                                   )}
                                 </ul>
                               </div>
                             )}
                             {entry.details.failedItems && entry.details.failedItems.length > 0 && (
                               <div className="mt-2">
                                 <p className="font-medium text-red-700">✗ Com Erro:</p>
                                 <ul className="ml-3 list-disc">
                                   {entry.details.failedItems.slice(0, 3).map((item, i) => (
                                     <li key={i}>
                                       <span className="font-medium">{item.client}:</span> {item.error}
                                     </li>
                                   ))}
                                   {entry.details.failedItems.length > 3 && (
                                     <li className="text-slate-500">+{entry.details.failedItems.length - 3} mais...</li>
                                   )}
                                 </ul>
                               </div>
                             )}
                           </div>
                         </details>
                        )}
                        </div>
                        </motion.div>
                        ))}
                        </div>
                        </ScrollArea>
                        )}
                        </CardContent>
                        </Card>
                        </TabsContent>
      </Tabs>

      {/* Status do Cache - Sempre visível */}
      <Card className="bg-white shadow-sm mt-6">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Database className="w-5 h-5 text-purple-600" />
              Status do Cache Local
            </CardTitle>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={loadData}
                className="text-slate-600"
              >
                <RefreshCw className="w-4 h-4 mr-1" />
                Atualizar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearCache}
                disabled={pendingEvaluations.length > 0}
                className="text-red-600 border-red-200 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Limpar
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {Object.entries(cacheStats).map(([key, stat]) => (
              <div
                key={key}
                className={`p-3 rounded-lg border transition-colors ${
                  stat.hasData ? 'bg-green-50 border-green-200 hover:border-green-300' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <p className="text-xs font-medium text-slate-600 mb-1 truncate">
                  {key.replace(/_/g, ' ')}
                </p>
                {stat.hasData ? (
                  <>
                    <p className="text-lg font-bold text-green-700">
                      {stat.itemCount || 1}
                    </p>
                    <p className="text-xs text-slate-500">
                      {stat.age < 60000 
                        ? 'agora' 
                        : `${Math.round(stat.age / 60000)}min`
                      }
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-slate-400">Vazio</p>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}