/**
 * Gerenciador de arquivos offline
 * Armazena fotos e documentos localmente para sincronização posterior
 */

import dbManager from './indexedDBManager';
import { base44 } from '@/api/base44Client';

const FILE_STORE_KEY = 'offline_files';
const PENDING_UPLOADS_KEY = 'pending_file_uploads';

class OfflineFileManager {
  constructor() {
    this.uploadListeners = [];
    this.isUploading = false;
  }

  // Gerar ID único para arquivo offline
  generateFileId() {
    return `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Converter File para base64 para armazenamento
  async fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Converter base64 de volta para Blob
  base64ToBlob(base64, mimeType) {
    const byteString = atob(base64.split(',')[1]);
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    return new Blob([ab], { type: mimeType });
  }

  // Salvar arquivo localmente
  async saveFileLocally(file, metadata = {}) {
    try {
      const fileId = this.generateFileId();
      const base64Data = await this.fileToBase64(file);
      
      const fileEntry = {
        id: fileId,
        name: file.name,
        type: file.type,
        size: file.size,
        base64: base64Data,
        metadata,
        createdAt: Date.now(),
        syncStatus: 'pending',
        uploadedUrl: null,
        lastAttempt: null,
        retryCount: 0
      };

      // Obter arquivos existentes
      const cached = await dbManager.getItem(FILE_STORE_KEY);
      const files = cached?.data || [];
      files.push(fileEntry);
      
      await dbManager.setItem(FILE_STORE_KEY, files);
      
      this.notifyListeners('file_saved', fileEntry);
      
      return {
        fileId,
        localUrl: base64Data,
        isOffline: true
      };
    } catch (error) {
      console.error('Erro ao salvar arquivo localmente:', error);
      throw error;
    }
  }

  // Obter arquivo local por ID
  async getLocalFile(fileId) {
    try {
      const cached = await dbManager.getItem(FILE_STORE_KEY);
      const files = cached?.data || [];
      return files.find(f => f.id === fileId) || null;
    } catch (error) {
      console.error('Erro ao obter arquivo local:', error);
      return null;
    }
  }

  // Obter todos os arquivos pendentes de upload
  async getPendingFiles() {
    try {
      const cached = await dbManager.getItem(FILE_STORE_KEY);
      const files = cached?.data || [];
      return files.filter(f => f.syncStatus === 'pending' || f.syncStatus === 'error');
    } catch (error) {
      console.error('Erro ao obter arquivos pendentes:', error);
      return [];
    }
  }

  // Fazer upload de um arquivo
  async uploadFile(fileEntry) {
    try {
      const blob = this.base64ToBlob(fileEntry.base64, fileEntry.type);
      const file = new File([blob], fileEntry.name, { type: fileEntry.type });
      
      const result = await base44.integrations.Core.UploadFile({ file });
      
      return result.file_url;
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      throw error;
    }
  }

  // Atualizar status de um arquivo
  async updateFileStatus(fileId, status, uploadedUrl = null, error = null) {
    try {
      const cached = await dbManager.getItem(FILE_STORE_KEY);
      const files = cached?.data || [];
      
      const updatedFiles = files.map(f => {
        if (f.id === fileId) {
          return {
            ...f,
            syncStatus: status,
            uploadedUrl: uploadedUrl || f.uploadedUrl,
            lastAttempt: Date.now(),
            lastError: error,
            retryCount: status === 'error' ? (f.retryCount || 0) + 1 : f.retryCount
          };
        }
        return f;
      });
      
      await dbManager.setItem(FILE_STORE_KEY, updatedFiles);
      
      return true;
    } catch (error) {
      console.error('Erro ao atualizar status do arquivo:', error);
      return false;
    }
  }

  // Remover arquivo local após upload bem-sucedido
  async removeLocalFile(fileId) {
    try {
      const cached = await dbManager.getItem(FILE_STORE_KEY);
      const files = cached?.data || [];
      
      const filteredFiles = files.filter(f => f.id !== fileId);
      await dbManager.setItem(FILE_STORE_KEY, filteredFiles);
      
      return true;
    } catch (error) {
      console.error('Erro ao remover arquivo local:', error);
      return false;
    }
  }

  // Sincronizar todos os arquivos pendentes
  async syncPendingFiles(options = {}) {
    if (this.isUploading) return { synced: 0, failed: 0 };
    
    const { maxRetries = 3, onProgress = null } = options;
    this.isUploading = true;
    
    const pendingFiles = await this.getPendingFiles();
    let synced = 0;
    let failed = 0;
    const results = [];

    for (let i = 0; i < pendingFiles.length; i++) {
      const fileEntry = pendingFiles[i];
      
      if (onProgress) {
        onProgress({ current: i + 1, total: pendingFiles.length, file: fileEntry.name });
      }

      // Pular arquivos com muitas tentativas
      if (fileEntry.retryCount >= maxRetries) {
        failed++;
        continue;
      }

      try {
        await this.updateFileStatus(fileEntry.id, 'uploading');
        
        const uploadedUrl = await this.uploadFile(fileEntry);
        
        await this.updateFileStatus(fileEntry.id, 'synced', uploadedUrl);
        
        results.push({
          fileId: fileEntry.id,
          localUrl: fileEntry.base64,
          uploadedUrl,
          metadata: fileEntry.metadata
        });
        
        synced++;
        this.notifyListeners('file_uploaded', { fileId: fileEntry.id, uploadedUrl });
        
      } catch (error) {
        await this.updateFileStatus(fileEntry.id, 'error', null, error.message);
        failed++;
        this.notifyListeners('file_upload_failed', { fileId: fileEntry.id, error: error.message });
      }
    }

    this.isUploading = false;
    this.notifyListeners('sync_complete', { synced, failed, results });
    
    return { synced, failed, results };
  }

  // Limpar arquivos já sincronizados (mais de 24h)
  async cleanupSyncedFiles(maxAge = 24 * 60 * 60 * 1000) {
    try {
      const cached = await dbManager.getItem(FILE_STORE_KEY);
      const files = cached?.data || [];
      const now = Date.now();
      
      const filteredFiles = files.filter(f => {
        // Manter arquivos pendentes
        if (f.syncStatus !== 'synced') return true;
        // Remover arquivos sincronizados há mais de maxAge
        return (now - f.createdAt) < maxAge;
      });
      
      await dbManager.setItem(FILE_STORE_KEY, filteredFiles);
      
      return files.length - filteredFiles.length;
    } catch (error) {
      console.error('Erro ao limpar arquivos:', error);
      return 0;
    }
  }

  // Obter estatísticas de arquivos
  async getStats() {
    try {
      const cached = await dbManager.getItem(FILE_STORE_KEY);
      const files = cached?.data || [];
      
      const pending = files.filter(f => f.syncStatus === 'pending').length;
      const error = files.filter(f => f.syncStatus === 'error').length;
      const synced = files.filter(f => f.syncStatus === 'synced').length;
      const totalSize = files.reduce((acc, f) => acc + (f.size || 0), 0);
      
      return {
        total: files.length,
        pending,
        error,
        synced,
        totalSize,
        totalSizeMB: (totalSize / (1024 * 1024)).toFixed(2)
      };
    } catch (error) {
      console.error('Erro ao obter estatísticas:', error);
      return { total: 0, pending: 0, error: 0, synced: 0, totalSize: 0, totalSizeMB: '0' };
    }
  }

  // Adicionar listener
  addListener(callback) {
    this.uploadListeners.push(callback);
    return () => {
      this.uploadListeners = this.uploadListeners.filter(cb => cb !== callback);
    };
  }

  // Notificar listeners
  notifyListeners(event, data) {
    this.uploadListeners.forEach(cb => cb(event, data));
  }

  // Verificar se um arquivo é uma URL remota ou local
  isRemoteUrl(url) {
    if (!url) return false;
    return url.startsWith('http://') || url.startsWith('https://');
  }

  // Obter URL apropriada (remota se disponível, senão local)
  async getFileUrl(fileId) {
    const file = await this.getLocalFile(fileId);
    if (!file) return null;
    
    return file.uploadedUrl || file.base64;
  }
}

// Singleton
const offlineFileManager = new OfflineFileManager();

// Auto-sync ao voltar online
if (typeof window !== 'undefined') {
  window.addEventListener('online', async () => {
    // Aguardar conexão estabilizar
    setTimeout(async () => {
      if (navigator.onLine) {
        const pending = await offlineFileManager.getPendingFiles();
        if (pending.length > 0) {
          console.log(`Sincronizando ${pending.length} arquivo(s) pendente(s)...`);
          await offlineFileManager.syncPendingFiles();
        }
      }
    }, 3000);
  });
}

export default offlineFileManager;