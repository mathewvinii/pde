/**
 * Gerenciador de cache offline para entidades específicas
 * Complementa o indexedDBManager com funcionalidades específicas para entidades
 * 
 * Estratégias implementadas:
 * - Stale-while-revalidate: exibe cache imediatamente e atualiza em background
 * - Versionamento com hash: detecta mudanças comparando hash dos dados
 * - Background refresh: atualiza dados em segundo plano sem bloquear UI
 */

import dbManager from './indexedDBManager';

const CACHE_KEYS = {
  CLIENTS: 'offline_clients',
  REVENDAS: 'offline_revendas',
  USERS: 'offline_users',
  CRITERIOS: 'offline_criterios',
  CANAIS: 'offline_canais',
  CUSTOM_FORMS: 'offline_custom_forms',
  FDS: 'offline_fds',
  PENDING_EVALUATIONS: 'pending_evaluations',
  SYNC_METADATA: 'sync_metadata',
  ENTITY_VERSIONS: 'entity_versions',
  OFFLINE_IMAGES: 'offline_images',
  // Novas chaves para cache otimizado
  TIPOS_USUARIO: 'offline_tipos_usuario',
  CARGOS: 'offline_cargos',
  AGENDAS: 'offline_agendas',
  MATERIAIS: 'offline_materiais',
  PRIORITIZATION_MATRIX: 'offline_prioritization_matrix'
};

const CACHE_MAX_AGE = {
  CLIENTS: 60 * 60 * 1000, // 1 hora (aumentado para melhor offline)
  REVENDAS: 2 * 60 * 60 * 1000, // 2 horas
  USERS: 2 * 60 * 60 * 1000, // 2 horas
  CRITERIOS: 4 * 60 * 60 * 1000, // 4 horas
  CANAIS: 4 * 60 * 60 * 1000, // 4 horas
  CUSTOM_FORMS: 60 * 60 * 1000, // 1 hora
  FDS: 4 * 60 * 60 * 1000, // 4 horas
  TIPOS_USUARIO: 4 * 60 * 60 * 1000, // 4 horas
  CARGOS: 4 * 60 * 60 * 1000, // 4 horas
  AGENDAS: 30 * 60 * 1000, // 30 minutos
  MATERIAIS: 2 * 60 * 60 * 1000, // 2 horas
  PRIORITIZATION_MATRIX: 4 * 60 * 60 * 1000, // 4 horas
};

// Tempos de background refresh (mais curtos que max age)
const BACKGROUND_REFRESH_AGE = {
  CLIENTS: 15 * 60 * 1000, // 15 minutos - refresh em background
  REVENDAS: 30 * 60 * 1000, // 30 minutos
  USERS: 30 * 60 * 1000, // 30 minutos
  CRITERIOS: 60 * 60 * 1000, // 1 hora
  CANAIS: 60 * 60 * 1000, // 1 hora
  CUSTOM_FORMS: 15 * 60 * 1000, // 15 minutos
  FDS: 60 * 60 * 1000, // 1 hora
  TIPOS_USUARIO: 60 * 60 * 1000, // 1 hora
  CARGOS: 60 * 60 * 1000, // 1 hora
  AGENDAS: 10 * 60 * 1000, // 10 minutos
  MATERIAIS: 30 * 60 * 1000, // 30 minutos
  PRIORITIZATION_MATRIX: 60 * 60 * 1000, // 1 hora
};

class OfflineCacheManager {
  constructor() {
    this.syncListeners = [];
    this.pendingRefreshes = new Map(); // Evitar refreshes duplicados
    this.memoryCache = new Map(); // Cache em memória para acesso rápido
    this.maxMemoryCacheSize = 50; // Limite de itens em memória
  }

  // Cache em memória para acesso ultra-rápido
  getFromMemory(key) {
    const item = this.memoryCache.get(key);
    if (item && Date.now() - item.timestamp < 60000) { // 1 minuto
      return item.data;
    }
    return null;
  }

  setInMemory(key, data) {
    // Limpar cache se exceder limite
    if (this.memoryCache.size >= this.maxMemoryCacheSize) {
      const oldestKey = this.memoryCache.keys().next().value;
      this.memoryCache.delete(oldestKey);
    }
    this.memoryCache.set(key, { data, timestamp: Date.now() });
  }

  clearMemoryCache() {
    this.memoryCache.clear();
  }

  // Gerar hash simples para comparação de dados
  generateDataHash(data) {
    if (!data) return null;
    try {
      const str = JSON.stringify(data);
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
      }
      return hash.toString(36);
    } catch (err) {
      return Date.now().toString(36);
    }
  }

  // Adicionar listener para eventos de sincronização
  addSyncListener(callback) {
    this.syncListeners.push(callback);
    return () => {
      this.syncListeners = this.syncListeners.filter(cb => cb !== callback);
    };
  }

  // Notificar listeners
  notifySyncListeners(event, data) {
    this.syncListeners.forEach(cb => cb(event, data));
  }

  // Salvar entidade no cache com versionamento
  async cacheEntity(entityType, data, options = {}) {
    const cacheKey = CACHE_KEYS[entityType.toUpperCase()];
    if (!cacheKey) {
      console.warn(`Tipo de entidade não suportado: ${entityType}`);
      return false;
    }

    try {
      const dataHash = this.generateDataHash(data);
      
      // Salvar dados
      await dbManager.setItem(cacheKey, data);
      
      // Salvar versão/hash
      await this.saveEntityVersion(entityType, {
        hash: dataHash,
        timestamp: Date.now(),
        itemCount: Array.isArray(data) ? data.length : 1
      });
      
      // Notificar atualização
      if (!options.silent) {
        this.notifySyncListeners('cache_updated', { entityType, hash: dataHash });
      }
      
      return true;
    } catch (err) {
      console.error(`Erro ao cachear ${entityType}:`, err);
      return false;
    }
  }

  // Salvar versão da entidade
  async saveEntityVersion(entityType, versionInfo) {
    try {
      const cached = await dbManager.getItem(CACHE_KEYS.ENTITY_VERSIONS);
      const versions = cached?.data || {};
      versions[entityType.toUpperCase()] = versionInfo;
      await dbManager.setItem(CACHE_KEYS.ENTITY_VERSIONS, versions);
    } catch (err) {
      console.error('Erro ao salvar versão:', err);
    }
  }

  // Obter versão da entidade
  async getEntityVersion(entityType) {
    try {
      const cached = await dbManager.getItem(CACHE_KEYS.ENTITY_VERSIONS);
      return cached?.data?.[entityType.toUpperCase()] || null;
    } catch (err) {
      return null;
    }
  }

  // Obter entidade do cache com informações detalhadas (otimizado com memória)
  async getCachedEntity(entityType) {
    const cacheKey = CACHE_KEYS[entityType.toUpperCase()];
    if (!cacheKey) return null;

    // Tentar cache em memória primeiro (mais rápido)
    const memoryData = this.getFromMemory(cacheKey);
    if (memoryData) {
      return memoryData;
    }

    try {
      const cached = await dbManager.getItem(cacheKey);
      if (!cached) return null;

      const maxAge = CACHE_MAX_AGE[entityType.toUpperCase()] || 30 * 60 * 1000;
      const backgroundRefreshAge = BACKGROUND_REFRESH_AGE[entityType.toUpperCase()] || 5 * 60 * 1000;
      const age = Date.now() - cached.timestamp;
      
      const isExpired = age > maxAge;
      const needsBackgroundRefresh = age > backgroundRefreshAge;

      const version = await this.getEntityVersion(entityType);

      const result = {
        data: cached.data,
        timestamp: cached.timestamp,
        isExpired,
        needsBackgroundRefresh,
        age,
        hash: version?.hash || null,
        itemCount: version?.itemCount || (Array.isArray(cached.data) ? cached.data.length : 1)
      };

      // Salvar em memória para acesso rápido
      this.setInMemory(cacheKey, result);

      return result;
    } catch (err) {
      console.error(`Erro ao obter cache de ${entityType}:`, err);
      return null;
    }
  }

  // Verificar se o cache está válido
  async isCacheValid(entityType) {
    const cached = await this.getCachedEntity(entityType);
    return cached && !cached.isExpired;
  }

  // Verificar se os dados mudaram comparando hashes
  async hasDataChanged(entityType, newData) {
    const version = await this.getEntityVersion(entityType);
    if (!version) return true;
    
    const newHash = this.generateDataHash(newData);
    return version.hash !== newHash;
  }

  // Smart refresh: busca dados apenas se houver mudanças
  async smartRefresh(entityType, fetchFunction, options = {}) {
    const { forceRefresh = false, onDataUpdate = null } = options;
    const upperType = entityType.toUpperCase();
    
    // Evitar refreshes duplicados
    if (this.pendingRefreshes.has(upperType) && !forceRefresh) {
      return this.pendingRefreshes.get(upperType);
    }

    const refreshPromise = (async () => {
      try {
        const cached = await this.getCachedEntity(entityType);
        
        // Buscar novos dados
        const freshData = await fetchFunction();
        
        // Verificar se houve mudança
        const hasChanged = await this.hasDataChanged(entityType, freshData);
        
        if (hasChanged || forceRefresh) {
          await this.cacheEntity(entityType, freshData, { silent: !hasChanged });
          
          if (hasChanged && onDataUpdate) {
            onDataUpdate(freshData);
          }
          
          return { 
            data: freshData, 
            changed: hasChanged, 
            fromCache: false 
          };
        }
        
        return { 
          data: cached?.data || freshData, 
          changed: false, 
          fromCache: !!cached 
        };
      } catch (err) {
        console.error(`Erro no smart refresh de ${entityType}:`, err);
        throw err;
      } finally {
        this.pendingRefreshes.delete(upperType);
      }
    })();

    this.pendingRefreshes.set(upperType, refreshPromise);
    return refreshPromise;
  }

  // Stale-while-revalidate: retorna cache imediatamente e atualiza em background
  async staleWhileRevalidate(entityType, fetchFunction, options = {}) {
    const { onDataUpdate = null, skipBackgroundRefresh = false } = options;
    
    // Primeiro, tentar obter do cache
    const cached = await this.getCachedEntity(entityType);
    
    // Se tem cache válido, retorna imediatamente
    if (cached && !cached.isExpired) {
      // Se precisa de background refresh, iniciar em segundo plano
      if (cached.needsBackgroundRefresh && !skipBackgroundRefresh) {
        this.smartRefresh(entityType, fetchFunction, { onDataUpdate })
          .catch(err => console.warn(`Background refresh falhou para ${entityType}:`, err));
      }
      
      return {
        data: cached.data,
        fromCache: true,
        isStale: cached.needsBackgroundRefresh,
        timestamp: cached.timestamp
      };
    }
    
    // Se cache expirou ou não existe, buscar dados frescos
    try {
      const result = await this.smartRefresh(entityType, fetchFunction, { 
        forceRefresh: true,
        onDataUpdate 
      });
      
      return {
        data: result.data,
        fromCache: false,
        isStale: false,
        timestamp: Date.now()
      };
    } catch (err) {
      // Se falhar e tiver cache (mesmo expirado), usar cache
      if (cached) {
        return {
          data: cached.data,
          fromCache: true,
          isStale: true,
          error: err.message,
          timestamp: cached.timestamp
        };
      }
      throw err;
    }
  }

  // Salvar avaliação pendente (para sincronização posterior)
  async savePendingEvaluation(evaluation) {
    try {
      const cached = await dbManager.getItem(CACHE_KEYS.PENDING_EVALUATIONS);
      const pending = cached?.data || [];
      
      const newEvaluation = {
        ...evaluation,
        _offlineId: `offline_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        _createdOffline: Date.now(),
        _syncStatus: 'pending'
      };

      pending.push(newEvaluation);
      await dbManager.setItem(CACHE_KEYS.PENDING_EVALUATIONS, pending);
      
      this.notifySyncListeners('evaluation_saved', newEvaluation);
      
      return newEvaluation;
    } catch (err) {
      console.error('Erro ao salvar avaliação pendente:', err);
      throw err;
    }
  }

  // Obter avaliações pendentes
  async getPendingEvaluations() {
    try {
      const cached = await dbManager.getItem(CACHE_KEYS.PENDING_EVALUATIONS);
      return cached?.data || [];
    } catch (err) {
      console.error('Erro ao obter avaliações pendentes:', err);
      return [];
    }
  }

  // Marcar avaliação como sincronizada
  async markEvaluationSynced(offlineId) {
    try {
      const cached = await dbManager.getItem(CACHE_KEYS.PENDING_EVALUATIONS);
      const pending = cached?.data || [];
      
      const updated = pending.filter(ev => ev._offlineId !== offlineId);
      await dbManager.setItem(CACHE_KEYS.PENDING_EVALUATIONS, updated);
      
      this.notifySyncListeners('evaluation_synced', { offlineId });
      
      return true;
    } catch (err) {
      console.error('Erro ao marcar avaliação como sincronizada:', err);
      return false;
    }
  }

  // Atualizar status de sincronização de uma avaliação
  async updateEvaluationSyncStatus(offlineId, status, error = null) {
    try {
      const cached = await dbManager.getItem(CACHE_KEYS.PENDING_EVALUATIONS);
      const pending = cached?.data || [];
      
      const updated = pending.map(ev => {
        if (ev._offlineId === offlineId) {
          return {
            ...ev,
            _syncStatus: status,
            _syncError: error,
            _lastSyncAttempt: Date.now()
          };
        }
        return ev;
      });
      
      await dbManager.setItem(CACHE_KEYS.PENDING_EVALUATIONS, updated);
      return true;
    } catch (err) {
      console.error('Erro ao atualizar status de sincronização:', err);
      return false;
    }
  }

  // Sincronizar todas as avaliações pendentes
  async syncPendingEvaluations(submitFunction) {
    const pending = await this.getPendingEvaluations();
    if (pending.length === 0) return { success: true, synced: 0, failed: 0 };

    let synced = 0;
    let failed = 0;

    for (const evaluation of pending) {
      try {
        // Remover campos de controle offline antes de enviar
        const { _offlineId, _createdOffline, _syncStatus, _syncError, _lastSyncAttempt, ...cleanEvaluation } = evaluation;
        
        await submitFunction(cleanEvaluation);
        await this.markEvaluationSynced(_offlineId);
        synced++;
      } catch (err) {
        console.error(`Erro ao sincronizar avaliação ${evaluation._offlineId}:`, err);
        await this.updateEvaluationSyncStatus(evaluation._offlineId, 'error', err.message);
        failed++;
      }
    }

    this.notifySyncListeners('sync_complete', { synced, failed });
    
    return { success: failed === 0, synced, failed };
  }

  // Obter metadados de sincronização
  async getSyncMetadata() {
    try {
      const cached = await dbManager.getItem(CACHE_KEYS.SYNC_METADATA);
      return cached?.data || { lastFullSync: null, entityTimestamps: {} };
    } catch (err) {
      console.error('Erro ao obter metadados de sincronização:', err);
      return { lastFullSync: null, entityTimestamps: {} };
    }
  }

  // Atualizar metadados de sincronização
  async updateSyncMetadata(entityType) {
    try {
      const metadata = await this.getSyncMetadata();
      metadata.entityTimestamps[entityType] = Date.now();
      await dbManager.setItem(CACHE_KEYS.SYNC_METADATA, metadata);
    } catch (err) {
      console.error('Erro ao atualizar metadados de sincronização:', err);
    }
  }

  // Limpar todo o cache offline
  async clearAllCache() {
    try {
      this.clearMemoryCache();
      await Promise.all(
        Object.values(CACHE_KEYS).map(key => dbManager.removeItem(key))
      );
      return true;
    } catch (err) {
      console.error('Erro ao limpar cache:', err);
      return false;
    }
  }

  // Obter status da carga diária
  async getDailyDataStatus() {
    try {
      const metadata = await this.getSyncMetadata();
      return {
        lastDailyLoad: metadata.lastDailyLoad ? new Date(metadata.lastDailyLoad) : null,
        entityTimestamps: metadata.entityTimestamps || {}
      };
    } catch (err) {
      return { lastDailyLoad: null, entityTimestamps: {} };
    }
  }

  // Compactar cache removendo dados antigos
  async compactCache(maxAgeMs = 24 * 60 * 60 * 1000) {
    try {
      const now = Date.now();
      for (const [name, key] of Object.entries(CACHE_KEYS)) {
        if (name === 'PENDING_EVALUATIONS' || name === 'SYNC_METADATA') continue;
        
        const cached = await dbManager.getItem(key);
        if (cached && now - cached.timestamp > maxAgeMs) {
          await dbManager.removeItem(key);
        }
      }
      this.clearMemoryCache();
      return true;
    } catch (err) {
      console.error('Erro ao compactar cache:', err);
      return false;
    }
  }

  // Obter estatísticas do cache
  async getCacheStats() {
    const stats = {};
    
    for (const [name, key] of Object.entries(CACHE_KEYS)) {
      try {
        const cached = await dbManager.getItem(key);
        if (cached) {
          stats[name] = {
            hasData: true,
            timestamp: cached.timestamp,
            age: Date.now() - cached.timestamp,
            itemCount: Array.isArray(cached.data) ? cached.data.length : 1
          };
        } else {
          stats[name] = { hasData: false };
        }
      } catch (err) {
        stats[name] = { hasData: false, error: err.message };
      }
    }
    
    return stats;
  }

  // Download de carga diária completa
  async downloadDailyData(fetchConfigs = []) {
    const results = { success: [], failed: [] };
    
    for (const config of fetchConfigs) {
      try {
        const data = await config.fetchFn();
        await this.cacheEntity(config.key, data, { silent: true });
        results.success.push(config.key);
      } catch (err) {
        console.error(`Erro ao baixar ${config.key}:`, err);
        results.failed.push(config.key);
      }
    }

    // Atualizar metadados
    const metadata = await this.getSyncMetadata();
    metadata.lastDailyLoad = Date.now();
    await this.updateSyncMetadata('DAILY_LOAD');

    return results;
  }

  // Sincronização automática robusta
  async autoSync(submitFunction, options = {}) {
    const { maxRetries = 3, retryDelay = 2000 } = options;
    const pending = await this.getPendingEvaluations();
    
    if (pending.length === 0) return { synced: 0, failed: 0, pending: 0 };

    let synced = 0;
    let failed = 0;
    const stillPending = [];

    for (const evaluation of pending) {
      let success = false;
      let lastError = null;

      for (let attempt = 1; attempt <= maxRetries && !success; attempt++) {
        try {
          const { _offlineId, _createdOffline, _syncStatus, _syncError, _lastSyncAttempt, _retryCount, ...cleanData } = evaluation;
          
          await submitFunction(cleanData);
          await this.markEvaluationSynced(_offlineId);
          success = true;
          synced++;
        } catch (err) {
          lastError = err;
          if (attempt < maxRetries) {
            await new Promise(r => setTimeout(r, retryDelay * attempt));
          }
        }
      }

      if (!success) {
        await this.updateEvaluationSyncStatus(
          evaluation._offlineId, 
          'error', 
          lastError?.message || 'Falha após múltiplas tentativas'
        );
        failed++;
        stillPending.push(evaluation);
      }
    }

    this.notifySyncListeners('auto_sync_complete', { synced, failed, pending: stillPending.length });
    
    return { synced, failed, pending: stillPending.length };
  }

  // Pré-carregar entidades frequentes para modo offline
  async preloadForOffline(fetchConfigs = []) {
    const results = { success: [], failed: [], skipped: [] };
    
    for (const config of fetchConfigs) {
      try {
        // Verificar se já tem cache válido
        const cached = await this.getCachedEntity(config.key);
        if (cached && !cached.isExpired) {
          results.skipped.push(config.key);
          continue;
        }
        
        const data = await config.fetchFn();
        await this.cacheEntity(config.key, data, { silent: true });
        results.success.push(config.key);
      } catch (err) {
        console.error(`Erro ao pré-carregar ${config.key}:`, err);
        results.failed.push(config.key);
      }
    }

    // Atualizar metadados
    const metadata = await this.getSyncMetadata();
    metadata.lastPreload = Date.now();
    await dbManager.setItem(CACHE_KEYS.SYNC_METADATA, metadata);

    return results;
  }

  // Obter dados com fallback offline automático
  async getWithOfflineFallback(entityType, fetchFunction, options = {}) {
    const { forceRefresh = false } = options;
    
    // Se offline, retornar cache direto
    if (!navigator.onLine) {
      const cached = await this.getCachedEntity(entityType);
      if (cached) {
        return {
          data: cached.data,
          fromCache: true,
          isOffline: true,
          age: cached.age
        };
      }
      return { data: null, fromCache: true, isOffline: true, error: 'Sem dados em cache' };
    }

    // Se online, usar stale-while-revalidate
    return this.staleWhileRevalidate(entityType, fetchFunction, {
      skipBackgroundRefresh: false,
      ...options
    });
  }

  // Salvar imagem offline (para avaliações Trade e Assessment)
  async saveOfflineImage(imageId, imageData, metadata = {}) {
    try {
      const images = await this.getOfflineImages() || {};
      images[imageId] = {
        data: imageData, // Base64 ou Blob serializado
        metadata,
        timestamp: Date.now(),
        syncStatus: 'pending'
      };
      await dbManager.setItem(CACHE_KEYS.OFFLINE_IMAGES, images);
      return { success: true, imageId };
    } catch (err) {
      console.error('Erro ao salvar imagem offline:', err);
      return { success: false, error: err.message };
    }
  }

  // Obter imagens offline
  async getOfflineImages() {
    try {
      const cached = await dbManager.getItem(CACHE_KEYS.OFFLINE_IMAGES);
      return cached?.data || {};
    } catch (err) {
      console.error('Erro ao obter imagens offline:', err);
      return {};
    }
  }

  // Marcar imagem como sincronizada
  async markImageSynced(imageId, uploadedUrl) {
    try {
      const images = await this.getOfflineImages();
      if (images[imageId]) {
        images[imageId].syncStatus = 'synced';
        images[imageId].uploadedUrl = uploadedUrl;
      }
      await dbManager.setItem(CACHE_KEYS.OFFLINE_IMAGES, images);
      return true;
    } catch (err) {
      console.error('Erro ao marcar imagem como sincronizada:', err);
      return false;
    }
  }

  // Sincronizar imagens pendentes
  async syncPendingImages(uploadFunction) {
    const images = await this.getOfflineImages();
    let synced = 0;
    let failed = 0;

    for (const [imageId, imageInfo] of Object.entries(images)) {
      if (imageInfo.syncStatus === 'pending') {
        try {
          const uploadedUrl = await uploadFunction(imageInfo.data, imageInfo.metadata);
          await this.markImageSynced(imageId, uploadedUrl);
          synced++;
        } catch (err) {
          console.error(`Erro ao sincronizar imagem ${imageId}:`, err);
          failed++;
        }
      }
    }

    return { synced, failed };
  }

  // Limpar imagens sincronizadas
  async clearSyncedImages() {
    try {
      const images = await this.getOfflineImages();
      const pending = Object.entries(images).reduce((acc, [id, info]) => {
        if (info.syncStatus === 'pending') {
          acc[id] = info;
        }
        return acc;
      }, {});
      await dbManager.setItem(CACHE_KEYS.OFFLINE_IMAGES, pending);
      return true;
    } catch (err) {
      console.error('Erro ao limpar imagens sincronizadas:', err);
      return false;
    }
  }
}

// Singleton instance
const offlineCacheManager = new OfflineCacheManager();

// Listener para sincronização automática ao voltar online
if (typeof window !== 'undefined') {
  window.addEventListener('app:sync-pending', async () => {
    const pending = await offlineCacheManager.getPendingEvaluations();
    if (pending.length > 0) {
      offlineCacheManager.notifySyncListeners('auto_sync_started', { count: pending.length });
    }
  });
}

export default offlineCacheManager;
export { CACHE_KEYS, CACHE_MAX_AGE, BACKGROUND_REFRESH_AGE };