import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Download, 
  CheckCircle2, 
  Clock, 
  Database,
  Loader2,
  RefreshCw,
  Package
} from 'lucide-react';
import { format, isToday, differenceInHours } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import offlineCacheManager from '../utils/offlineCacheManager';
import { toast } from 'sonner';

// Entidades para carga diária
import { Client } from '@/entities/Client';
import { CustomForm } from '@/entities/CustomForm';
import { Revenda } from '@/entities/Revenda';
import { Canal } from '@/entities/Canal';
import { FotografiaSucesso } from '@/entities/FotografiaSucesso';
import { Criteria } from '@/entities/Criteria';

const DAILY_DATA_CONFIG = [
  { key: 'CLIENTS', label: 'Clientes/PDVs', entity: Client, filter: { status: 'ativo' }, limit: 500 },
  { key: 'CUSTOM_FORMS', label: 'Formulários', entity: CustomForm, filter: { status: 'ativo' } },
  { key: 'REVENDAS', label: 'Revendas', entity: Revenda, filter: { status: 'ativa' } },
  { key: 'CANAIS', label: 'Canais', entity: Canal, filter: {} },
  { key: 'FDS', label: 'Fotografias de Sucesso', entity: FotografiaSucesso, filter: { status: 'ativo' } },
  { key: 'CRITERIOS', label: 'Critérios', entity: Criteria, filter: {} }
];

export default function DailyDataLoader({ onDataLoaded = null }) {
  const { isOnline } = useNetworkStatus();
  
  const [isLoading, setIsLoading] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [currentEntity, setCurrentEntity] = useState('');
  const [lastLoadTime, setLastLoadTime] = useState(null);
  const [dataStatus, setDataStatus] = useState({});

  // Verificar status dos dados
  const checkDataStatus = useCallback(async () => {
    const status = {};
    
    for (const config of DAILY_DATA_CONFIG) {
      const cached = await offlineCacheManager.getCachedEntity(config.key);
      status[config.key] = {
        hasData: !!cached?.data,
        itemCount: cached?.itemCount || 0,
        timestamp: cached?.timestamp || null,
        isStale: cached?.isExpired || false
      };
    }
    
    setDataStatus(status);

    // Verificar última carga
    const metadata = await offlineCacheManager.getSyncMetadata();
    if (metadata.lastDailyLoad) {
      setLastLoadTime(new Date(metadata.lastDailyLoad));
    }
  }, []);

  useEffect(() => {
    checkDataStatus();
  }, [checkDataStatus]);

  // Baixar carga diária
  const downloadDailyData = async () => {
    if (!isOnline) {
      toast.error('Sem conexão com a internet');
      return;
    }

    setIsLoading(true);
    setLoadProgress(0);

    try {
      const total = DAILY_DATA_CONFIG.length;
      let loaded = 0;
      const errors = [];

      for (const config of DAILY_DATA_CONFIG) {
        setCurrentEntity(config.label);
        
        try {
          let data;
          if (config.limit) {
            data = await config.entity.filter(config.filter, '-created_date', config.limit);
          } else if (Object.keys(config.filter).length > 0) {
            data = await config.entity.filter(config.filter);
          } else {
            data = await config.entity.list('-created_date', 200);
          }

          await offlineCacheManager.cacheEntity(config.key, data, { silent: true });
          loaded++;
        } catch (err) {
          console.error(`Erro ao carregar ${config.key}:`, err);
          errors.push(config.label);
        }

        setLoadProgress(Math.round((loaded / total) * 100));
      }

      // Atualizar metadados
      const metadata = await offlineCacheManager.getSyncMetadata();
      metadata.lastDailyLoad = Date.now();
      await offlineCacheManager.updateSyncMetadata('DAILY_LOAD');

      setLastLoadTime(new Date());
      await checkDataStatus();

      if (errors.length === 0) {
        toast.success('Carga diária concluída!', { 
          description: 'Todos os dados foram baixados para uso offline.' 
        });
      } else {
        toast.warning('Carga parcial', { 
          description: `Erro ao carregar: ${errors.join(', ')}` 
        });
      }

      if (onDataLoaded) {
        onDataLoaded({ success: errors.length === 0, errors });
      }
    } catch (err) {
      console.error('Erro na carga diária:', err);
      toast.error('Erro ao baixar dados', { description: err.message });
    } finally {
      setIsLoading(false);
      setCurrentEntity('');
    }
  };

  // Sincronização incremental (apenas mudanças)
  const syncIncrementalData = async () => {
    if (!isOnline) return;

    try {
      // Sincronizar apenas entidades com cache stale
      for (const config of DAILY_DATA_CONFIG) {
        const status = dataStatus[config.key];
        if (status?.isStale || !status?.hasData) {
          await offlineCacheManager.smartRefresh(config.key, async () => {
            if (config.limit) {
              return config.entity.filter(config.filter, '-created_date', config.limit);
            } else if (Object.keys(config.filter).length > 0) {
              return config.entity.filter(config.filter);
            }
            return config.entity.list('-created_date', 200);
          });
        }
      }

      await checkDataStatus();
    } catch (err) {
      console.warn('Erro na sincronização incremental:', err);
    }
  };

  // Verificar se precisa atualizar
  const needsUpdate = !lastLoadTime || !isToday(lastLoadTime) || differenceInHours(new Date(), lastLoadTime) > 6;

  // Calcular totais
  const totalItems = Object.values(dataStatus).reduce((sum, s) => sum + (s.itemCount || 0), 0);
  const loadedEntities = Object.values(dataStatus).filter(s => s.hasData).length;

  return (
    <Card className="border-slate-200">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Package className="w-4 h-4 text-blue-600" />
            Carga Diária Offline
          </CardTitle>
          {lastLoadTime && (
            <Badge 
              variant="outline" 
              className={needsUpdate ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-green-50 text-green-700 border-green-200'}
            >
              <Clock className="w-3 h-3 mr-1" />
              {format(lastLoadTime, "dd/MM HH:mm", { locale: ptBR })}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Status geral */}
        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
          <div className="flex items-center gap-3">
            <Database className="w-8 h-8 text-blue-500" />
            <div>
              <p className="font-semibold text-slate-800">{totalItems.toLocaleString()} itens</p>
              <p className="text-xs text-slate-500">
                {loadedEntities}/{DAILY_DATA_CONFIG.length} categorias carregadas
              </p>
            </div>
          </div>
          {needsUpdate && !isLoading && (
            <Badge className="bg-amber-100 text-amber-700">Atualização recomendada</Badge>
          )}
        </div>

        {/* Progresso de carregamento */}
        {isLoading && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" />
                {currentEntity || 'Carregando...'}
              </span>
              <span>{loadProgress}%</span>
            </div>
            <Progress value={loadProgress} className="h-2" />
          </div>
        )}

        {/* Lista de entidades */}
        <div className="grid grid-cols-2 gap-2">
          {DAILY_DATA_CONFIG.map(config => {
            const status = dataStatus[config.key];
            return (
              <div 
                key={config.key}
                className={`flex items-center justify-between p-2 rounded text-xs ${
                  status?.hasData 
                    ? status?.isStale ? 'bg-amber-50' : 'bg-green-50' 
                    : 'bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  {status?.hasData ? (
                    <CheckCircle2 className={`w-3 h-3 ${status?.isStale ? 'text-amber-500' : 'text-green-500'}`} />
                  ) : (
                    <div className="w-3 h-3 rounded-full bg-slate-300" />
                  )}
                  <span className="text-slate-700">{config.label}</span>
                </div>
                <span className="text-slate-500 font-medium">
                  {status?.itemCount || 0}
                </span>
              </div>
            );
          })}
        </div>

        {/* Botões de ação */}
        <div className="flex gap-2">
          <Button
            onClick={downloadDailyData}
            disabled={!isOnline || isLoading}
            className="flex-1 bg-blue-600 hover:bg-blue-700"
            size="sm"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Download className="w-4 h-4 mr-2" />
            )}
            {isLoading ? 'Baixando...' : 'Baixar Carga Completa'}
          </Button>
          
          <Button
            onClick={syncIncrementalData}
            disabled={!isOnline || isLoading}
            variant="outline"
            size="sm"
            title="Atualizar apenas dados alterados"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>

        {!isOnline && (
          <p className="text-xs text-center text-slate-500">
            Conecte-se à internet para baixar ou atualizar dados
          </p>
        )}
      </CardContent>
    </Card>
  );
}