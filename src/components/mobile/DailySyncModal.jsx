import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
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
  Package,
  Wifi,
  WifiOff,
  X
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
import { User } from '@/entities/User';

const DAILY_DATA_CONFIG = [
  { key: 'CLIENTS', label: 'Clientes/PDVs', entity: Client, filter: { status: 'ativo' } },
  { key: 'CUSTOM_FORMS', label: 'Formulários', entity: CustomForm, filter: { status: 'ativo' } },
  { key: 'REVENDAS', label: 'Revendas', entity: Revenda, filter: { status: 'ativa' } },
  { key: 'CANAIS', label: 'Canais', entity: Canal, filter: {} },
  { key: 'FDS', label: 'Fotografias de Sucesso', entity: FotografiaSucesso, filter: { status: 'ativo' } },
  { key: 'CRITERIOS', label: 'Critérios', entity: Criteria, filter: {} }
];

export default function DailySyncModal({ isOpen, onClose }) {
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
    if (isOpen) {
      checkDataStatus();
    }
  }, [isOpen, checkDataStatus]);

  // Baixar carga diária com filtragem por perfil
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
      const currentUser = await User.me();

      for (const config of DAILY_DATA_CONFIG) {
        setCurrentEntity(config.label);
        
        try {
          let data;
          
          // Filtragem especial para clientes por perfil (SEM LIMITE)
          if (config.key === 'CLIENTS') {
            if (currentUser.tipo_usuario === 'Administrador') {
              // Admin: todos os clientes
              data = await Client.filter(config.filter);
            } else if (currentUser.tipo_usuario === 'Vendedor') {
              // Vendedor: apenas seus clientes
              data = currentUser.id 
                ? await Client.filter({ ...config.filter, salespersonUserId: currentUser.id })
                : [];
            } else {
              // Gerentes, Supervisores: clientes das suas revendas
              if (currentUser.revendaIds && currentUser.revendaIds.length > 0) {
                const allClients = await Promise.all(
                  currentUser.revendaIds.map(rid => 
                    Client.filter({ ...config.filter, revendaId: rid })
                  )
                );
                data = allClients.flat();
              } else {
                data = [];
              }
            }
          } else {
            // Outros dados: usar filtro + limite padrão se houver
            if (Object.keys(config.filter).length > 0) {
              data = await config.entity.filter(config.filter);
            } else {
              data = await config.entity.list('-created_date', 200);
            }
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
    } catch (err) {
      console.error('Erro na carga diária:', err);
      toast.error('Erro ao baixar dados', { description: err.message });
    } finally {
      setIsLoading(false);
      setCurrentEntity('');
    }
  };

  // Verificar se precisa atualizar
  const needsUpdate = !lastLoadTime || !isToday(lastLoadTime) || differenceInHours(new Date(), lastLoadTime) > 6;

  // Calcular totais
  const totalItems = Object.values(dataStatus).reduce((sum, s) => sum + (s.itemCount || 0), 0);
  const loadedEntities = Object.values(dataStatus).filter(s => s.hasData).length;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-4 rounded-[12px]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-[15px] font-semibold text-slate-800 flex items-center gap-2">
              <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: 'hsl(228 40% 95%)', color: 'hsl(231 48% 44%)' }}>
                <Package className="w-3.5 h-3.5" />
              </div>
              Sincronização do Dia
            </DialogTitle>
            <button
              onClick={onClose}
              aria-label="Fechar modal"
              className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>
          <DialogDescription className="text-[12px] text-slate-500">
            Baixe os dados essenciais para trabalhar offline
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {/* Status de conexão */}
          <div className={`flex items-center gap-2 p-2.5 rounded-lg border text-[12px] font-medium ${
            isOnline
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}>
            {isOnline ? (
              <><Wifi className="w-3.5 h-3.5" />Online — Pronto para sincronizar</>
            ) : (
              <><WifiOff className="w-3.5 h-3.5" />Sem conexão</>
            )}
          </div>

          {/* Status geral */}
          <div className="flex items-center justify-between p-3 rounded-[10px] border border-slate-200 bg-white">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'hsl(228 40% 95%)', color: 'hsl(231 48% 44%)' }}>
                <Database className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[13px] font-bold text-slate-800">{totalItems.toLocaleString()} itens</p>
                <p className="text-[11px] text-slate-500">
                  {loadedEntities}/{DAILY_DATA_CONFIG.length} categorias
                </p>
              </div>
            </div>
            {lastLoadTime && (
              <Badge
                variant="outline"
                className={`text-[10.5px] ${needsUpdate ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}
              >
                <Clock className="w-3 h-3 mr-1" />
                {format(lastLoadTime, "dd/MM HH:mm", { locale: ptBR })}
              </Badge>
            )}
          </div>

          {/* Progresso de carregamento */}
          {isLoading && (
            <div className="space-y-2 p-3 rounded-lg border border-slate-200 bg-white">
              <div className="flex justify-between text-[12px]">
                <span className="flex items-center gap-1.5 font-medium text-slate-600">
                  <Loader2 className="w-3 h-3 animate-spin" style={{ color: 'hsl(231 48% 44%)' }} />
                  {currentEntity || 'Carregando...'}
                </span>
                <span className="font-bold text-slate-700">{loadProgress}%</span>
              </div>
              <Progress value={loadProgress} className="h-1.5" />
            </div>
          )}

          {/* Lista compacta de entidades */}
          <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar">
            {DAILY_DATA_CONFIG.map(config => {
              const status = dataStatus[config.key];
              return (
                <div
                  key={config.key}
                  className={`flex items-center justify-between p-2.5 rounded-lg border text-[12px] ${
                    status?.hasData
                      ? status?.isStale
                        ? 'bg-amber-50 border-amber-200'
                        : 'bg-emerald-50 border-emerald-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {status?.hasData ? (
                      <CheckCircle2 className={`w-3.5 h-3.5 flex-shrink-0 ${status?.isStale ? 'text-amber-600' : 'text-emerald-600'}`} />
                    ) : (
                      <div className="w-3.5 h-3.5 rounded-full border-2 border-slate-300 flex-shrink-0" />
                    )}
                    <span className="text-[12.5px] text-slate-700 font-medium">{config.label}</span>
                  </div>
                  <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-md ${
                    status?.hasData ? 'text-slate-600 bg-white border border-slate-200' : 'text-slate-400'
                  }`}>
                    {status?.itemCount || 0}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Botões de ação */}
          <div className="flex gap-2 pt-1">
            <Button
              onClick={downloadDailyData}
              disabled={!isOnline || isLoading}
              className="flex-1 text-white text-[13px] font-semibold disabled:opacity-50"
              style={{ background: 'hsl(231 48% 34%)' }}
            >
              {isLoading ? (
                <><Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />Baixando...</>
              ) : (
                <><Download className="w-3.5 h-3.5 mr-2" />Sincronizar Agora</>
              )}
            </Button>

            {!isLoading && (
              <Button onClick={onClose} variant="outline" className="border-slate-200 text-slate-600 text-[13px]">
                Fechar
              </Button>
            )}
          </div>

          {needsUpdate && !isLoading && isOnline && (
            <p className="text-[11px] text-amber-700 text-center bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Recomendamos sincronizar para trabalhar com dados atualizados
            </p>
          )}

          {!isOnline && (
            <p className="text-[11px] text-red-700 text-center bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              Conecte-se à internet para sincronizar
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}