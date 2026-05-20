/**
 * Gerenciador simplificado de IndexedDB para cache de dados
 * Muito mais robusto que localStorage - suporta até ~50MB ou mais
 */

const DB_NAME = 'base44_cache_db';
const DB_VERSION = 1;
const STORE_NAME = 'cache_store';

class IndexedDBManager {
  constructor() {
    this.db = null;
    this.initPromise = null;
  }

  // Inicializar o banco de dados
  async init() {
    if (this.db) return this.db;
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('Erro ao abrir IndexedDB:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        
        // Criar object store se não existir
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const objectStore = db.createObjectStore(STORE_NAME, { keyPath: 'key' });
          objectStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });

    return this.initPromise;
  }

  // Salvar dados no cache
  async setItem(key, data) {
    try {
      await this.init();
      
      return new Promise((resolve, reject) => {
        const transaction = this.db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        
        const item = {
          key: key,
          data: data,
          timestamp: Date.now()
        };
        
        const request = store.put(item);
        
        request.onsuccess = () => resolve(true);
        request.onerror = () => {
          console.error('Erro ao salvar no IndexedDB:', request.error);
          reject(request.error);
        };
      });
    } catch (error) {
      console.error('Erro ao salvar item:', error);
      throw error;
    }
  }

  // Recuperar dados do cache
  async getItem(key) {
    try {
      await this.init();
      
      return new Promise((resolve, reject) => {
        const transaction = this.db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(key);
        
        request.onsuccess = () => {
          resolve(request.result || null);
        };
        
        request.onerror = () => {
          console.error('Erro ao ler do IndexedDB:', request.error);
          reject(request.error);
        };
      });
    } catch (error) {
      console.error('Erro ao recuperar item:', error);
      return null;
    }
  }

  // Remover item do cache
  async removeItem(key) {
    try {
      await this.init();
      
      return new Promise((resolve, reject) => {
        const transaction = this.db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(key);
        
        request.onsuccess = () => resolve(true);
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('Erro ao remover item:', error);
      throw error;
    }
  }

  // Limpar caches antigos
  async clearOldCaches(maxAge = 24 * 60 * 60 * 1000) {
    try {
      await this.init();
      
      return new Promise((resolve, reject) => {
        const transaction = this.db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const index = store.index('timestamp');
        
        const cutoffTime = Date.now() - maxAge;
        const range = IDBKeyRange.upperBound(cutoffTime);
        
        const request = index.openCursor(range);
        let deletedCount = 0;
        
        request.onsuccess = (event) => {
          const cursor = event.target.result;
          if (cursor) {
            store.delete(cursor.primaryKey);
            deletedCount++;
            cursor.continue();
          } else {
            console.log(`Limpeza concluída: ${deletedCount} itens removidos`);
            resolve(deletedCount);
          }
        };
        
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('Erro ao limpar caches antigos:', error);
      return 0;
    }
  }

  // Obter todas as chaves do cache
  async getAllKeys() {
    try {
      await this.init();
      
      return new Promise((resolve, reject) => {
        const transaction = this.db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAllKeys();
        
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('Erro ao obter chaves:', error);
      return [];
    }
  }

  // Limpar todo o cache
  async clearAll() {
    try {
      await this.init();
      
      return new Promise((resolve, reject) => {
        const transaction = this.db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.clear();
        
        request.onsuccess = () => resolve(true);
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('Erro ao limpar cache:', error);
      throw error;
    }
  }
}

// Singleton instance
const dbManager = new IndexedDBManager();

export default dbManager;