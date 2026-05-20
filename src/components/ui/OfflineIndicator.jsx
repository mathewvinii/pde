import React, { useEffect, useState, useCallback } from 'react';
import { WifiOff, Wifi, RefreshCw, CloudOff, Cloud, Upload, Loader2, CheckCircle2, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useSyncQueue } from '../hooks/useSyncQueue';
import { Button } from './button';
import offlineCacheManager from '../utils/offlineCacheManager';
import { Evaluation } from '@/entities/Evaluation';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

/**
 * Componente que indica status offline/online e operações pendentes
 */
const OfflineIndicator = () => {
  const { isOnline, isOffline, wasOffline, isSlowConnection, isSyncing: networkSyncing, triggerSync, lastSyncResult } = useNetworkStatus();
  const { pendingOperations, isSyncing: queueSyncing } = useSyncQueue();
  const [showReconnected, setShowReconnected] = useState(false);
  const [showSyncSuccess, setShowSyncSuccess] = useState(false);
  const [pendingEvaluations, setPendingEvaluations] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);

  // Carregar avaliações pendentes
  useEffect(() => {
    const loadPending = async () => {
      const pending = await offlineCacheManager.getPendingEvaluations();
      setPendingEvaluations(pending);
    };
    loadPending();

    const unsubscribe = offlineCacheManager.addSyncListener((event, data) => {
      if (event === 'evaluation_saved' || event === 'evaluation_synced' || event === 'sync_complete' || event === 'auto_sync_complete') {
        loadPending();
        
        if (event === 'auto_sync_complete' && data?.synced > 0) {
          setShowSyncSuccess(true);
          setTimeout(() => setShowSyncSuccess(false), 4000);
        }
      }
    });

    const interval = setInterval(loadPending, 15000);
    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  // Mostrar sucesso quando lastSyncResult mudar
  useEffect(() => {
    if (lastSyncResult?.synced > 0) {
      setShowSyncSuccess(true);
      setTimeout(() => setShowSyncSuccess(false), 4000);
    }
  }, [lastSyncResult]);

  // Mostrar mensagem de reconexão temporariamente
  useEffect(() => {
    if (isOnline && wasOffline) {
      setShowReconnected(true);
      const timer = setTimeout(() => setShowReconnected(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isOnline, wasOffline]);

  // Sincronizar avaliações pendentes
  const handleSyncEvaluations = useCallback(async () => {
    if (!isOnline || pendingEvaluations.length === 0 || networkSyncing) return;

    setIsSyncing(true);
    try {
      const result = await triggerSync();

      if (result) {
        if (result.synced > 0 && result.failed === 0) {
          toast.success('Sincronização concluída!', { description: `${result.synced} avaliação(ões) enviada(s).` });
        } else if (result.synced > 0) {
          toast.warning('Sincronização parcial', { description: `${result.synced} enviadas, ${result.failed} com erro.` });
        } else if (result.failed > 0) {
          toast.error('Falha na sincronização', { description: 'Verifique os erros e tente novamente.' });
        }
      }

      const pending = await offlineCacheManager.getPendingEvaluations();
      setPendingEvaluations(pending);
    } catch (err) {
      toast.error('Erro na sincronização', { description: err.message });
    } finally {
      setIsSyncing(false);
    }
  }, [isOnline, pendingEvaluations.length, networkSyncing, triggerSync]);

  const hasPendingOps = (pendingOperations?.length ?? 0) > 0;
  const hasPendingEvals = pendingEvaluations.length > 0;
  const totalPending = (pendingOperations?.length ?? 0) + pendingEvaluations.length;
  const actualSyncing = isSyncing || queueSyncing || networkSyncing;

  return (
    <AnimatePresence>
      {/* Notificação de sincronização bem-sucedida */}
      {showSyncSuccess && lastSyncResult && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className="fixed top-0 left-0 right-0 z-[9999] text-white px-4 py-2.5 shadow-md" style={{ background: '#059669' }}
        >
          <div className="flex items-center justify-center gap-2 text-sm font-medium">
            <CheckCircle2 className="w-5 h-5" />
            <span>{lastSyncResult.synced} avaliação(ões) sincronizada(s) automaticamente!</span>
          </div>
        </motion.div>
      )}

      {/* Indicador Offline */}
      {isOffline && !showSyncSuccess && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className="fixed top-0 left-0 right-0 z-[9999] text-white px-4 py-2.5 shadow-md" style={{ background: '#dc2626' }}
        >
          <div className="flex items-center justify-center gap-2 text-sm font-medium">
            <WifiOff className="w-4 h-4" />
            <span>Você está offline. Suas alterações serão sincronizadas quando a conexão for restabelecida.</span>
          </div>
        </motion.div>
      )}

      {/* Indicador de Reconexão */}
      {showReconnected && !isOffline && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className="fixed top-0 left-0 right-0 z-[9999] text-white px-4 py-2.5 shadow-md" style={{ background: '#059669' }}
        >
          <div className="flex items-center justify-center gap-2 text-sm font-medium">
            <Wifi className="w-4 h-4" />
            <span>Conexão restabelecida!</span>
            {hasPendingOps && (
              <span className="flex items-center gap-1">
                <RefreshCw className="w-3 h-3 animate-spin" />
                Sincronizando {pendingOperations.length} item(s)...
              </span>
            )}
          </div>
        </motion.div>
      )}

      {/* Indicador de Conexão Lenta */}
      {isSlowConnection && isOnline && !showReconnected && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className="fixed top-0 left-0 right-0 z-[9999] text-white px-4 py-2.5 shadow-md" style={{ background: '#d97706' }}
        >
          <div className="flex items-center justify-center gap-2 text-sm font-medium">
            <CloudOff className="w-4 h-4" />
            <span>Conexão lenta detectada. Alguns recursos podem demorar mais.</span>
          </div>
        </motion.div>
      )}

      {/* Badge flutuante de operações pendentes (quando online mas com pendências) */}
      {isOnline && (hasPendingOps || hasPendingEvals) && !showReconnected && !showSyncSuccess && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          className="fixed bottom-20 right-4 z-[9998]"
        >
          <div className="flex flex-col items-end gap-2">
            <div className="text-white px-3 py-2 rounded-lg flex items-center gap-2" style={{ background: '#2563EB', boxShadow: '0 2px 8px rgba(37,99,235,0.25)' }}>
              {actualSyncing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-xs font-medium">Sincronizando...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span className="text-xs font-medium">{totalPending} pendente(s)</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleSyncEvaluations}
                    className="h-6 px-2 bg-white/20 hover:bg-white/30 text-white ml-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </Button>
                </>
              )}
            </div>
            <Link 
              to={createPageUrl('StatusSincronizacao')}
              className="text-xs text-slate-600 hover:text-blue-600 underline flex items-center gap-1"
            >
              Ver detalhes <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OfflineIndicator;