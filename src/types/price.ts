// Price data interfaces
export interface PriceData {
  minimum: number;
  maximum: number;
  modal: number;
  unit: string;
  currency: string;
  lastUpdated: string;
  source: string;
  reliability: number;
  trend?: 'up' | 'down' | 'stable';
}

export interface PriceRange {
  minimum: number;
  maximum: number;
  recommended: number;
  factors: string[];
}

export interface TrendData {
  prices: DailyPrice[];
  direction: 'up' | 'down' | 'stable';
  changePercent: number;
  volatility: number;
}

export interface DailyPrice {
  date: string;
  minimum: number;
  maximum: number;
  modal: number;
  volume: number;
}

export interface CachedPriceData extends PriceData {
  cachedAt: Date;
  expiresAt: Date;
  isStale: boolean;
}

export interface MarketData {
  currentPrice: PriceData;
  weeklyTrend: DailyPrice[];
  fairPriceRange: PriceRange;
  trendIndicators: TrendIndicators;
}

export interface TrendIndicators {
  direction: 'rising' | 'declining' | 'stable';
  volatility: 'low' | 'moderate' | 'high';
  seasonalFactor: number;
  demandLevel: 'low' | 'moderate' | 'high' | 'stable';
}

export interface PriceDatabase {
  priceData: Record<string, Record<string, MarketData>>;
  metadata: {
    lastUpdated: string;
    dataSource: string;
    updateFrequency: string;
    coverage: {
      crops: number;
      mandis: number;
      totalCombinations: number;
    };
    reliability: {
      average: number;
      minimum: number;
      maximum: number;
    };
  };
}