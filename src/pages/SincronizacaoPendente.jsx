import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  RefreshCw, Upload, Trash2, CheckCircle2, XCircle, Clock,
  AlertTriangle, Image as ImageIcon, FileText, ChevronDown,
  Zap, Eye, EyeOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import offlineCacheManager from '@/components/utils/offlineCacheManager';
import offlineFileManager from '@/components/utils/offlineFileManager';
import { useNetworkStatus } from '@/components/hooks/useNetworkStatus';
import { Evaluation } from '@/entities/Evaluation';
import { toast } from 'sonner';

export default function SincronizacaoPendente() {
  const { isOnline } = useNetworkStatus();
  const [pendingEvaluations, setPendingEvaluations] = useState([]);
  const [pendingImages, setPendingImages] = useState([]);
  const [selectedEvaluations, setSelectedEvaluations] = useState(new Set());
  const [selectedImages, setSelectedImages] = useState(new Set());
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState({ current: 0, total: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [expandedEval, setExpandedEval] = useState(null);
  const [showImages, setShowImages] = useState(true);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [pending, images] = await Promise.all([
        offlineCacheManager.getPendingEvaluations(),
        offlineFileManager.getStats()
      ]);
      setPendingEvaluations(pending);
      
      // Simular lista de imagens pendentes
      if (images.pending > 0) {
        setPendingImages(Array.from({ length: images.pending }, (_, i) => ({
          id: `img-${i}`,
          name: `Imagem ${i + 1}`,
          size: `${(Math.random() * 5).toFixed(1)} MB`,
          evaluationId: pending[i % pending.length]?._offlineId || 'N/A'
        })));
      }
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelectEvaluation = (id) => {
    const newSelected = new Set(selectedEvaluations);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedEvaluations(newSelected);
  };

  const handleSelectImage = (id) => {
    const newSelected = new Set(selectedImages);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedImages(newSelected);
  };

  const handleSelectAllEvaluations = () => {
    if (selectedEvaluations.size === pendingEvaluations.length) {
      setSelectedEvaluations(new Set());
    } else {
      setSelectedEvaluations(new Set(pendingEvaluations.map(e => e._offlineId)));
    }
  };

  const handleSelectAllImages = () => {
    if (selectedImages.size === pendingImages.length) {
      setSelectedImages(new Set());
    } else {
      setSelectedImages(new Set(pendingImages.map(i => i.id)));
    }
  };

  const syncEvaluations = async (evaluationsToSync) => {
    if (!isOnline) {
      toast.error('Sem conexão com a internet');
      return;
    }

    setIsSyncing(true);
    let synced = 0;
    let failed = 0;

    for (let i = 0; i < evaluationsToSync.length; i++) {
      const evaluation = evaluationsToSync[i];
      setSyncProgress({ current: i + 1, total: evaluationsToSync.length });

      try {
        const { _offlineId, _createdOffline, _syncStatus, _syncError, _lastSyncAttempt, _retryCount, ...cleanData } = evaluation;
        await Evaluation.create(cleanData);
        await offlineCacheManager.markEvaluationSynced(_offlineId);
        synced++;
        toast.success(`✓ ${evaluation.clientName || 'Avaliação'} sincronizada`);
      } catch (err) {
        failed++;
        await offlineCacheManager.updateEvaluationSyncStatus(
          evaluation._offlineId,
          'error',
          err.message
        );
        toast.error(`✗ Erro ao sincronizar ${evaluation.clientName || 'Avaliação'}`);
      }
    }

    setIsSyncing(false);
    setSyncProgress({ current: 0, total: 0 });
    setSelectedEvaluations(new Set());
    
    if (failed === 0) {
      toast.success(`${synced} avaliação(ões) sincronizada(s) com sucesso!`);
    } else {
      toast.warning(`${synced} OK, ${failed} com erro`);
    }

    await loadData();
  };

  const handleSyncIndividual = (evaluation) => {
    syncEvaluations([evaluation]);
  };

  const handleSyncSelected = () => {
    const toSync = pendingEvaluations.filter(e => selectedEvaluations.has(e._offlineId));
    if (toSync.length === 0) {
      toast.info('Selecione pelo menos uma avaliação');
      return;
    }
    syncEvaluations(toSync);
  };

  const handleSyncAll = () => {
    if (pendingEvaluations.length === 0) {
      toast.info('Nenhuma avaliação pendente');
      return;
    }
    syncEvaluations(pendingEvaluations);
  };

  const handleDeleteEvaluation = async (evaluation) => {
    try {
      await offlineCacheManager.markEvaluationSynced(evaluation._offlineId);
      toast.success('Avaliação removida');
      await loadData();
    } catch (err) {
      toast.error('Erro ao remover avaliação');
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-6 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Sincronização Pendente</h1>
          <p className="text-slate-500 text-sm mt-1">
            Reenvie avaliações e imagens que falharam na sincronização
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge
            variant="outline"
            className={`px-3 py-1.5 ${
              isOnline
                ? 'bg-green-50 border-green-200 text-green-700'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {isOnline ? '🌐 Online' : '📴 Offline'}
          </Badge>
        </div>
      </div>

      {/* Progress Bar */}
      <AnimatePresence>
        {isSyncing && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-indigo-50">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="w-5 h-5 text-purple-600 animate-spin" />
                    <span className="text-purple-700 font-medium">Sincronizando...</span>
                  </div>
                  <span className="text-purple-600 font-semibold text-sm">
                    {syncProgress.current} de {syncProgress.total}
                  </span>
                </div>
                <Progress
                  value={(syncProgress.current / syncProgress.total) * 100}
                  className="h-3"
                />
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Avaliações Pendentes */}
      <Card className="bg-white shadow-sm">
        <CardHeader className="pb-3 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-blue-600" />
              <div>
                <CardTitle className="text-lg">Avaliações Pendentes</CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">
                  {pendingEvaluations.length} {pendingEvaluations.length === 1 ? 'avaliação' : 'avaliações'} aguardando reenvio
                </p>
              </div>
            </div>
            {pendingEvaluations.length > 0 && (
              <Badge className="bg-yellow-100 text-yellow-700">
                {pendingEvaluations.length}
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="w-6 h-6 text-slate-400 animate-spin" />
            </div>
          ) : pendingEvaluations.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto mb-3" />
              <p className="text-slate-500 font-medium">Tudo sincronizado!</p>
              <p className="text-xs text-slate-400 mt-1">Nenhuma avaliação pendente</p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Toolbar */}
              <div className="flex flex-wrap gap-2 pb-4 border-b border-slate-200">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAllEvaluations}
                  className="text-xs"
                >
                  <Checkbox
                    checked={selectedEvaluations.size === pendingEvaluations.length && pendingEvaluations.length > 0}
                    className="mr-2"
                    readOnly
                  />
                  {selectedEvaluations.size === pendingEvaluations.length && pendingEvaluations.length > 0
                    ? 'Desselecionar'
                    : 'Selecionar'}{' '}
                  Tudo
                </Button>

                {selectedEvaluations.size > 0 && (
                  <>
                    <Button
                      size="sm"
                      onClick={handleSyncSelected}
                      disabled={!isOnline || isSyncing}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs"
                    >
                      <Upload className="w-4 h-4 mr-1" />
                      Enviar {selectedEvaluations.size} ({selectedEvaluations.size})
                    </Button>

                    <span className="text-xs text-slate-500 ml-auto self-center">
                      {selectedEvaluations.size} selecionada(s)
                    </span>
                  </>
                )}

                {pendingEvaluations.length > 0 && selectedEvaluations.size === 0 && (
                  <Button
                    size="sm"
                    onClick={handleSyncAll}
                    disabled={!isOnline || isSyncing}
                    className="bg-purple-600 hover:bg-purple-700 text-white text-xs ml-auto"
                  >
                    <Zap className="w-4 h-4 mr-1" />
                    Enviar Tudo
                  </Button>
                )}
              </div>

              {/* Lista de Avaliações */}
              <ScrollArea className="h-[400px]">
                <div className="space-y-2 pr-4">
                  {pendingEvaluations.map((evaluation) => (
                    <motion.div
                      key={evaluation._offlineId}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                    >
                      <div className="border border-slate-200 rounded-lg hover:border-purple-300 transition-colors">
                        <div className="flex items-center gap-3 p-3">
                          <Checkbox
                            checked={selectedEvaluations.has(evaluation._offlineId)}
                            onCheckedChange={() =>
                              handleSelectEvaluation(evaluation._offlineId)
                            }
                          />

                          <div
                            className="flex-1 cursor-pointer"
                            onClick={() =>
                              setExpandedEval(
                                expandedEval === evaluation._offlineId ? null : evaluation._offlineId
                              )
                            }
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-slate-700">
                                {evaluation.clientName || 'Cliente não identificado'}
                              </span>
                              {evaluation._syncStatus === 'error' && (
                                <Badge className="bg-red-100 text-red-700 text-xs">
                                  Erro
                                </Badge>
                              )}
                              {evaluation._syncStatus === 'pending' && (
                                <Badge className="bg-yellow-100 text-yellow-700 text-xs">
                                  Pendente
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {evaluation.formTitle || evaluation.evaluationType || 'Avaliação'}{' '}
                              • {formatDistanceToNow(new Date(evaluation._createdOffline), {
                                addSuffix: true,
                                locale: ptBR
                              })}
                            </p>
                          </div>

                          <Button
                            size="sm"
                            onClick={() => handleSyncIndividual(evaluation)}
                            disabled={!isOnline || isSyncing}
                            variant="outline"
                            className="text-xs"
                          >
                            <Upload className="w-3 h-3 mr-1" />
                            Enviar
                          </Button>

                          <button
                            onClick={() =>
                              setExpandedEval(
                                expandedEval === evaluation._offlineId ? null : evaluation._offlineId
                              )
                            }
                            className="p-1 hover:bg-slate-100 rounded"
                          >
                            <ChevronDown
                              className={`w-4 h-4 transition-transform ${
                                expandedEval === evaluation._offlineId ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </div>

                        {/* Detalhes Expandidos */}
                        <AnimatePresence>
                          {expandedEval === evaluation._offlineId && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="border-t border-slate-200 bg-slate-50 p-3 text-xs space-y-2"
                            >
                              <div>
                                <p className="text-slate-600 font-medium">Estado:</p>
                                <p className="text-slate-500">{evaluation.state}</p>
                              </div>
                              {evaluation._syncError && (
                                <div>
                                  <p className="text-red-600 font-medium">Erro:</p>
                                  <p className="text-red-500 break-words">
                                    {evaluation._syncError}
                                  </p>
                                </div>
                              )}
                              {evaluation._retryCount > 0 && (
                                <div>
                                  <p className="text-orange-600 font-medium">
                                    Tentativas de reenvio: {evaluation._retryCount}
                                  </p>
                                </div>
                              )}
                              <div className="pt-2 flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleDeleteEvaluation(evaluation)}
                                  className="text-red-600 border-red-200 text-xs"
                                >
                                  <Trash2 className="w-3 h-3 mr-1" />
                                  Remover
                                </Button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Imagens Pendentes */}
      {showImages && (
        <Card className="bg-white shadow-sm">
          <CardHeader className="pb-3 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ImageIcon className="w-5 h-5 text-green-600" />
                <div>
                  <CardTitle className="text-lg">Imagens Pendentes</CardTitle>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {pendingImages.length} {pendingImages.length === 1 ? 'imagem' : 'imagens'} aguardando sincronização
                  </p>
                </div>
              </div>
              {pendingImages.length > 0 && (
                <Badge className="bg-green-100 text-green-700">
                  {pendingImages.length}
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-4">
            {pendingImages.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle2 className="w-10 h-10 text-green-400 mx-auto mb-2" />
                <p className="text-slate-500 text-sm">Nenhuma imagem pendente</p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Toolbar */}
                <div className="flex flex-wrap gap-2 pb-4 border-b border-slate-200">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSelectAllImages}
                    className="text-xs"
                  >
                    <Checkbox
                      checked={selectedImages.size === pendingImages.length && pendingImages.length > 0}
                      className="mr-2"
                      readOnly
                    />
                    {selectedImages.size === pendingImages.length && pendingImages.length > 0
                      ? 'Desselecionar'
                      : 'Selecionar'}{' '}
                    Tudo
                  </Button>

                  {selectedImages.size > 0 && (
                    <span className="text-xs text-slate-500 ml-auto self-center">
                      {selectedImages.size} selecionada(s)
                    </span>
                  )}
                </div>

                {/* Lista de Imagens */}
                <ScrollArea className="h-[250px]">
                  <div className="space-y-2 pr-4">
                    {pendingImages.map((image) => (
                      <motion.div
                        key={image.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:border-green-300 transition-colors"
                      >
                        <Checkbox
                          checked={selectedImages.has(image.id)}
                          onCheckedChange={() => handleSelectImage(image.id)}
                        />
                        <ImageIcon className="w-4 h-4 text-slate-400" />
                        <div className="flex-1">
                          <p className="font-medium text-slate-700 text-sm">{image.name}</p>
                          <p className="text-xs text-slate-500">{image.size}</p>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {image.evaluationId}
                        </Badge>
                      </motion.div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Toggle visibility */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setShowImages(!showImages)}
        className="text-slate-600"
      >
        {showImages ? <EyeOff className="w-4 h-4 mr-1" /> : <Eye className="w-4 h-4 mr-1" />}
        {showImages ? 'Ocultar' : 'Mostrar'} Imagens
      </Button>
    </div>
  );
}