/**
 * TREP DAWOUD - Caching and Storage Manager
 * Advanced caching system for better performance and offline support
 */

class CacheManager {
    constructor(options = {}) {
        this.cachePrefix = options.prefix || 'trep_';
        this.defaultTTL = options.ttl || 3600000; // 1 hour
        this.useIndexedDB = options.useIndexedDB !== false;
        this.dbName = 'trepdawoud_db';
        this.dbVersion = 1;
        this.init();
    }

    /**
     * Initialize cache manager
     */
    init() {
        if (this.useIndexedDB && 'indexedDB' in window) {
            this.initIndexedDB();
        }
    }

    /**
     * Initialize IndexedDB
     */
    initIndexedDB() {
        const request = indexedDB.open(this.dbName, this.dbVersion);

        request.onerror = () => {
            console.error('IndexedDB error:', request.error);
        };

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains('cache')) {
                db.createObjectStore('cache', { keyPath: 'key' });
            }
        };

        request.onsuccess = () => {
            this.db = request.result;
        };
    }

    /**
     * Set cache item
     */
    set(key, value, ttl = this.defaultTTL) {
        const cacheKey = this.cachePrefix + key;
        const expiresAt = Date.now() + ttl;
        const data = {
            value,
            expiresAt,
            timestamp: Date.now()
        };

        // Store in localStorage
        try {
            localStorage.setItem(cacheKey, JSON.stringify(data));
        } catch (e) {
            console.warn('localStorage full or unavailable:', e);
        }

        // Store in IndexedDB
        if (this.db) {
            const transaction = this.db.transaction(['cache'], 'readwrite');
            const store = transaction.objectStore('cache');
            store.put({ key: cacheKey, ...data });
        }

        return data;
    }

    /**
     * Get cache item
     */
    get(key) {
        const cacheKey = this.cachePrefix + key;
        const stored = localStorage.getItem(cacheKey);

        if (!stored) return null;

        try {
            const data = JSON.parse(stored);

            // Check if expired
            if (Date.now() > data.expiresAt) {
                localStorage.removeItem(cacheKey);
                return null;
            }

            return data.value;
        } catch (e) {
            console.error('Error parsing cache:', e);
            localStorage.removeItem(cacheKey);
            return null;
        }
    }

    /**
     * Check if key exists and is valid
     */
    has(key) {
        return this.get(key) !== null;
    }

    /**
     * Remove item from cache
     */
    remove(key) {
        const cacheKey = this.cachePrefix + key;
        localStorage.removeItem(cacheKey);

        if (this.db) {
            const transaction = this.db.transaction(['cache'], 'readwrite');
            const store = transaction.objectStore('cache');
            store.delete(cacheKey);
        }
    }

    /**
     * Clear all cache
     */
    clear() {
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith(this.cachePrefix)) {
                keys.push(key);
            }
        }
        keys.forEach(key => localStorage.removeItem(key));

        if (this.db) {
            const transaction = this.db.transaction(['cache'], 'readwrite');
            const store = transaction.objectStore('cache');
            store.clear();
        }
    }

    /**
     * Get all cache keys
     */
    keys() {
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith(this.cachePrefix)) {
                keys.push(key.replace(this.cachePrefix, ''));
            }
        }
        return keys;
    }

    /**
     * Get cache size
     */
    getSize() {
        let size = 0;
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith(this.cachePrefix)) {
                size += localStorage.getItem(key).length;
            }
        }
        return size;
    }

    /**
     * Clean up expired items
     */
    cleanup() {
        const keys = this.keys();
        let cleaned = 0;

        for (const key of keys) {
            const cacheKey = this.cachePrefix + key;
            const stored = localStorage.getItem(cacheKey);

            try {
                const data = JSON.parse(stored);
                if (Date.now() > data.expiresAt) {
                    localStorage.removeItem(cacheKey);
                    cleaned++;
                }
            } catch (e) {
                localStorage.removeItem(cacheKey);
                cleaned++;
            }
        }

        return cleaned;
    }

    /**
     * Get cache statistics
     */
    getStats() {
        const keys = this.keys();
        let expired = 0;
        let valid = 0;

        for (const key of keys) {
            const value = this.get(key);
            if (value === null) {
                expired++;
            } else {
                valid++;
            }
        }

        return {
            total: keys.length,
            valid,
            expired,
            size: this.getSize(),
            sizeKB: (this.getSize() / 1024).toFixed(2)
        };
    }
}

/**
 * API Response Cacher
 */
class APICacher {
    constructor(cacheManager, defaultTTL = 300000) {
        this.cache = cacheManager;
        this.defaultTTL = defaultTTL;
    }

    /**
     * Get or fetch from API
     */
    async getOrFetch(key, fetcher, ttl = this.defaultTTL, forceRefresh = false) {
        // Return cached data if available and not forcing refresh
        if (!forceRefresh) {
            const cached = this.cache.get(key);
            if (cached) return cached;
        }

        try {
            // Fetch fresh data
            const data = await fetcher();
            
            // Cache the result
            this.cache.set(key, data, ttl);
            
            return data;
        } catch (error) {
            // Try to use stale cache on error
            const cached = this.cache.get(key);
            if (cached) {
                console.warn('Using stale cache for:', key);
                return cached;
            }
            
            throw error;
        }
    }

    /**
     * Cache an API endpoint
     */
    async cacheEndpoint(endpoint, options = {}) {
        const { ttl = this.defaultTTL, forceRefresh = false } = options;
        const cacheKey = `api_${endpoint}`;

        return this.getOrFetch(
            cacheKey,
            () => fetch(endpoint).then(r => r.json()),
            ttl,
            forceRefresh
        );
    }

    /**
     * Clear API cache
     */
    clearAPICache(pattern = null) {
        if (!pattern) {
            // Clear all API cache
            const keys = this.cache.keys();
            keys.forEach(key => {
                if (key.startsWith('api_')) {
                    this.cache.remove(key);
                }
            });
        } else {
            // Clear specific pattern
            const regex = new RegExp(pattern);
            const keys = this.cache.keys();
            keys.forEach(key => {
                if (regex.test(key)) {
                    this.cache.remove(key);
                }
            });
        }
    }
}

/**
 * Service Worker Manager
 */
class ServiceWorkerManager {
    constructor(swPath = '/sw.js') {
        this.swPath = swPath;
        this.registered = false;
    }

    /**
     * Register service worker
     */
    async register() {
        if (!('serviceWorker' in navigator)) {
            console.warn('Service Workers not supported');
            return null;
        }

        try {
            const registration = await navigator.serviceWorker.register(this.swPath);
            this.registered = true;
            console.log('Service Worker registered:', registration);
            return registration;
        } catch (error) {
            console.error('Service Worker registration failed:', error);
            return null;
        }
    }

    /**
     * Unregister service worker
     */
    async unregister() {
        if (!this.registered) return false;

        try {
            const registrations = await navigator.serviceWorker.getRegistrations();
            for (const registration of registrations) {
                await registration.unregister();
            }
            this.registered = false;
            console.log('Service Worker unregistered');
            return true;
        } catch (error) {
            console.error('Service Worker unregistration failed:', error);
            return false;
        }
    }

    /**
     * Update service worker
     */
    async update() {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const registration of registrations) {
            await registration.update();
        }
    }

    /**
     * Check if offline
     */
    isOffline() {
        return !navigator.onLine;
    }

    /**
     * Listen to online/offline events
     */
    onStatusChange(callback) {
        window.addEventListener('online', () => callback(true));
        window.addEventListener('offline', () => callback(false));
    }
}

/**
 * Offline Storage Manager
 */
class OfflineManager {
    constructor() {
        this.queue = [];
        this.loadQueue();
        this.syncInterval = null;
    }

    /**
     * Queue action for offline
     */
    queueAction(action) {
        this.queue.push({
            ...action,
            timestamp: Date.now(),
            id: `${Date.now()}_${Math.random()}`
        });
        this.saveQueue();
    }

    /**
     * Save queue to storage
     */
    saveQueue() {
        localStorage.setItem('offline_queue', JSON.stringify(this.queue));
    }

    /**
     * Load queue from storage
     */
    loadQueue() {
        const stored = localStorage.getItem('offline_queue');
        this.queue = stored ? JSON.parse(stored) : [];
    }

    /**
     * Get queue length
     */
    getQueueLength() {
        return this.queue.length;
    }

    /**
     * Start syncing when online
     */
    startSync(handler) {
        if (!navigator.onLine) {
            window.addEventListener('online', () => this.sync(handler));
        }

        // Also check periodically
        this.syncInterval = setInterval(() => {
            if (navigator.onLine) {
                this.sync(handler);
            }
        }, 5000);
    }

    /**
     * Sync queued actions
     */
    async sync(handler) {
        if (this.queue.length === 0) return;

        for (const action of this.queue) {
            try {
                await handler(action);
                this.queue = this.queue.filter(a => a.id !== action.id);
                this.saveQueue();
            } catch (error) {
                console.error('Sync failed for action:', action, error);
            }
        }
    }

    /**
     * Clear queue
     */
    clearQueue() {
        this.queue = [];
        localStorage.removeItem('offline_queue');
    }

    /**
     * Stop sync
     */
    stopSync() {
        if (this.syncInterval) {
            clearInterval(this.syncInterval);
        }
    }

    /**
     * Get offline status
     */
    isOffline() {
        return !navigator.onLine;
    }
}

// Export managers
window.CacheManager = CacheManager;
window.APICacher = APICacher;
window.ServiceWorkerManager = ServiceWorkerManager;
window.OfflineManager = OfflineManager;

// Initialize global cache manager
window.appCache = new CacheManager({
    prefix: 'trep_',
    ttl: 3600000 // 1 hour
});
