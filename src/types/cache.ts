// Caching and storage interfaces
import type { PriceData, CachedPriceData } from './price';

export interface CacheManager {
  storePrice(key: string, data: PriceData, ttl: number): void;
  getPrice(key: string): CachedPriceData | null;
  invalidateCache(pattern: string): void;
  getStorageUsage(): StorageStats;
  cleanupExpiredData(): void;
}

export interface StorageStats {
  used: number;
  available: number;
  percentage: number;
}

export interface CacheConfig {
  maxSize: number;
  defaultTTL: number;
  cleanupInterval: number;
  evictionPolicy: 'LRU' | 'LFU' | 'FIFO';
}

export interface CacheEntry<T> {
  key: string;
  data: T;
  timestamp: number;
  expiresAt: number;
  accessCount: number;
  lastAccessed: number;
}