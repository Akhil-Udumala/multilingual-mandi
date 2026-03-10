import { DataLoader } from '../utils/dataLoader';
import type { 
  PriceData, 
  PriceRange, 
  TrendData, 
  MarketData,
  DailyPrice
} from '../types/price';
import type { Quality } from '../types/data';

/**
 * Price Discovery Service
 * Handles price lookup, calculations, and trend analysis for crop-mandi combinations
 */
export class PriceDiscoveryService {
  
  /**
   * Get current price for a crop-mandi combination
   * @param cropId - Crop identifier
   * @param mandiId - Mandi identifier
   * @returns Current price data or null if not found
   */
  static getCurrentPrice(cropId: string, mandiId: string): PriceData | null {
    const marketData = DataLoader.getPriceData(cropId, mandiId);
    return marketData?.currentPrice || null;
  }

  /**
   * Get fair price range for a crop-mandi combination with quality adjustment
   * @param cropId - Crop identifier
   * @param mandiId - Mandi identifier
   * @param quality - Quality grade (optional, defaults to 'average')
   * @returns Fair price range or null if not found
   */
  static getFairPriceRange(
    cropId: string, 
    mandiId: string, 
    quality: Quality = 'average'
  ): PriceRange | null {
    const marketData = DataLoader.getPriceData(cropId, mandiId);
    if (!marketData?.fairPriceRange) return null;

    const baseRange = marketData.fairPriceRange;
    
    // Apply quality adjustments
    const qualityMultiplier = this.getQualityMultiplier(quality);
    
    return {
      minimum: Math.round(baseRange.minimum * qualityMultiplier),
      maximum: Math.round(baseRange.maximum * qualityMultiplier),
      recommended: Math.round(baseRange.recommended * qualityMultiplier),
      factors: [...baseRange.factors, `quality_${quality}`]
    };
  }

  /**
   * Get 7-day trend analysis for a crop-mandi combination
   * @param cropId - Crop identifier
   * @param mandiId - Mandi identifier
   * @returns Trend analysis data or null if not found
   */
  static getTrendAnalysis(cropId: string, mandiId: string): TrendData | null {
    const marketData = DataLoader.getPriceData(cropId, mandiId);
    if (!marketData?.weeklyTrend) return null;

    const prices = marketData.weeklyTrend;
    const trendIndicators = marketData.trendIndicators;
    
    // Calculate price change percentage
    const firstPrice = prices[0]?.modal || 0;
    const lastPrice = prices[prices.length - 1]?.modal || 0;
    const changePercent = firstPrice > 0 ? 
      ((lastPrice - firstPrice) / firstPrice) * 100 : 0;

    // Map trend direction
    const direction = this.mapTrendDirection(trendIndicators.direction);
    
    // Calculate volatility score
    const volatility = this.calculateVolatilityScore(prices);

    return {
      prices,
      direction,
      changePercent: Math.round(changePercent * 100) / 100,
      volatility
    };
  }

  /**
   * Get complete market data for a crop-mandi combination
   * @param cropId - Crop identifier
   * @param mandiId - Mandi identifier
   * @returns Complete market data or null if not found
   */
  static getMarketData(cropId: string, mandiId: string): MarketData | null {
    return DataLoader.getPriceData(cropId, mandiId) || null;
  }

  /**
   * Format price information for voice response
   * @param cropId - Crop identifier
   * @param mandiId - Mandi identifier
   * @param quality - Quality grade (optional)
   * @returns Formatted price information for voice synthesis
   */
  static formatPriceForVoice(
    cropId: string, 
    mandiId: string, 
    quality: Quality = 'average'
  ): string | null {
    const crop = DataLoader.getCropById(cropId);
    const mandi = DataLoader.getMandiById(mandiId);
    const currentPrice = this.getCurrentPrice(cropId, mandiId);
    const fairRange = this.getFairPriceRange(cropId, mandiId, quality);
    const trend = this.getTrendAnalysis(cropId, mandiId);

    if (!crop || !mandi || !currentPrice || !fairRange || !trend) {
      return null;
    }

    // Format price information in Hindi for voice response
    const cropName = crop.names.hindi;
    const mandiName = mandi.names.hindi;
    const unit = currentPrice.unit === 'kg' ? 'किलो' : 'क्विंटल';
    
    let response = `${mandiName} में ${cropName} का आज का भाव `;
    response += `${currentPrice.minimum} से ${currentPrice.maximum} रुपये प्रति ${unit} है। `;
    response += `मध्यम भाव ${currentPrice.modal} रुपये है। `;
    
    // Add fair price range
    response += `उचित दाम ${fairRange.minimum} से ${fairRange.maximum} रुपये के बीच है। `;
    
    // Add trend information
    const trendText = this.getTrendTextInHindi(trend.direction, trend.changePercent);
    response += `सप्ताह भर का रुझान ${trendText}। `;
    
    return response;
  }

  /**
   * Get default mandi for a crop when mandi is not specified
   * @param cropId - Crop identifier
   * @returns Default mandi ID or null if no suitable mandi found
   */
  static getDefaultMandiForCrop(cropId: string): string | null {
    const availableCombinations = DataLoader.getAvailableCombinations();
    
    // Find all mandis that have data for this crop
    const mandisForCrop = availableCombinations
      .filter((combo: { crop: string; mandi: string }) => combo.crop === cropId)
      .map((combo: { crop: string; mandi: string }) => combo.mandi);
    
    if (mandisForCrop.length === 0) {
      return null;
    }
    
    // Priority order for default mandis (major markets first)
    const priorityMandis = ['azadpur', 'vashi', 'koyambedu', 'lasalgaon'];
    
    // Find the first priority mandi that has data for this crop
    for (const priorityMandi of priorityMandis) {
      if (mandisForCrop.includes(priorityMandi)) {
        return priorityMandi;
      }
    }
    
    // If no priority mandi found, return the first available mandi
    return mandisForCrop[0];
  }

  /**
   * Get current price for a crop with optional mandi (uses default if not provided)
   * @param cropId - Crop identifier
   * @param mandiId - Mandi identifier (optional, uses default if not provided)
   * @returns Current price data or null if not found
   */
  static getCurrentPriceWithDefault(cropId: string, mandiId?: string): PriceData | null {
    const actualMandiId = mandiId || this.getDefaultMandiForCrop(cropId);
    if (!actualMandiId) {
      return null;
    }
    return this.getCurrentPrice(cropId, actualMandiId);
  }

  /**
   * Check if price data is available for a crop-mandi combination
   * @param cropId - Crop identifier
   * @param mandiId - Mandi identifier
   * @returns True if data is available, false otherwise
   */
  static hasPriceData(cropId: string, mandiId: string): boolean {
    return DataLoader.hasPriceData(cropId, mandiId);
  }

  /**
   * Get all available crop-mandi combinations with price data
   * @returns Array of available combinations
   */
  static getAvailableCombinations(): Array<{crop: string, mandi: string}> {
    return DataLoader.getAvailableCombinations();
  }

  // Private helper methods

  /**
   * Get quality multiplier for price adjustments
   */
  private static getQualityMultiplier(quality: Quality): number {
    const multipliers: Record<Quality, number> = {
      'poor': 0.8,
      'average': 1.0,
      'good': 1.15,
      'premium': 1.3
    };
    return multipliers[quality] ?? 1.0;
  }

  /**
   * Map trend direction from data format to standard format
   */
  private static mapTrendDirection(direction: string): 'up' | 'down' | 'stable' {
    switch (direction) {
      case 'rising': return 'up';
      case 'declining': return 'down';
      case 'stable': return 'stable';
      default: return 'stable';
    }
  }

  /**
   * Calculate volatility score from price data
   */
  private static calculateVolatilityScore(prices: DailyPrice[]): number {
    if (prices.length < 2) return 0;

    const modalPrices = prices.map(p => p.modal);
    const mean = modalPrices.reduce((sum, price) => sum + price, 0) / modalPrices.length;
    
    const variance = modalPrices.reduce((sum, price) => {
      return sum + Math.pow(price - mean, 2);
    }, 0) / modalPrices.length;
    
    const standardDeviation = Math.sqrt(variance);
    const coefficientOfVariation = mean > 0 ? (standardDeviation / mean) * 100 : 0;
    
    return Math.round(coefficientOfVariation * 100) / 100;
  }

  /**
   * Get trend description in Hindi for voice response
   */
  private static getTrendTextInHindi(direction: 'up' | 'down' | 'stable', changePercent: number): string {
    const absChange = Math.abs(changePercent);
    
    if (direction === 'up') {
      if (absChange > 5) return `तेजी से बढ़ रहा है (${changePercent.toFixed(1)}% वृद्धि)`;
      if (absChange > 2) return `बढ़ रहा है (${changePercent.toFixed(1)}% वृद्धि)`;
      return `हल्की तेजी है`;
    } else if (direction === 'down') {
      if (absChange > 5) return `तेजी से गिर रहा है (${absChange.toFixed(1)}% गिरावट)`;
      if (absChange > 2) return `गिर रहा है (${absChange.toFixed(1)}% गिरावट)`;
      return `हल्की गिरावट है`;
    } else {
      return `स्थिर है`;
    }
  }
}