import type { Crop } from '../types/data';
import type { Mandi } from '../types/data';
import type { PriceDatabase } from '../types/price';

// Import JSON data
import cropsData from '../data/crops.json';
import mandisData from '../data/mandis.json';
import pricesData from '../data/prices.json';

/**
 * Data loader utility for accessing static crop, mandi, and price data
 */
export class DataLoader {
  private static crops: Crop[] = cropsData.crops as Crop[];
  private static mandis: Mandi[] = mandisData.mandis as Mandi[];
  private static priceDatabase: PriceDatabase = pricesData as PriceDatabase;

  /**
   * Get all available crops
   */
  static getCrops(): Crop[] {
    return this.crops;
  }

  /**
   * Get crop by ID
   */
  static getCropById(id: string): Crop | undefined {
    return this.crops.find(crop => crop.id === id);
  }

  /**
   * Find crop by name in any supported language
   */
  static findCropByName(name: string): Crop | undefined {
    const normalizedName = name.toLowerCase().trim();
    
    return this.crops.find(crop => {
      // Check exact matches in all languages
      if (crop.names.hindi.toLowerCase() === normalizedName ||
          crop.names.english.toLowerCase() === normalizedName ||
          crop.names.tamil?.toLowerCase() === normalizedName ||
          crop.names.bengali?.toLowerCase() === normalizedName ||
          crop.names.telugu?.toLowerCase() === normalizedName ||
          crop.names.marathi?.toLowerCase() === normalizedName) {
        return true;
      }
      
      // Check aliases
      return crop.names.aliases.some(alias => 
        alias.toLowerCase() === normalizedName
      );
    });
  }

  /**
   * Get all available mandis
   */
  static getMandis(): Mandi[] {
    return this.mandis;
  }

  /**
   * Get mandi by ID
   */
  static getMandiById(id: string): Mandi | undefined {
    return this.mandis.find(mandi => mandi.id === id);
  }

  /**
   * Find mandi by name in any supported language
   */
  static findMandiByName(name: string): Mandi | undefined {
    const normalizedName = name.toLowerCase().trim();
    
    return this.mandis.find(mandi => {
      // Check exact matches in all languages
      if (mandi.names.hindi.toLowerCase() === normalizedName ||
          mandi.names.english.toLowerCase() === normalizedName ||
          mandi.names.tamil?.toLowerCase() === normalizedName ||
          mandi.names.bengali?.toLowerCase() === normalizedName ||
          mandi.names.telugu?.toLowerCase() === normalizedName ||
          mandi.names.marathi?.toLowerCase() === normalizedName) {
        return true;
      }
      
      // Check aliases
      return mandi.names.aliases.some(alias => 
        alias.toLowerCase() === normalizedName
      );
    });
  }

  /**
   * Get price data for a specific crop-mandi combination
   */
  static getPriceData(cropId: string, mandiId: string) {
    return this.priceDatabase.priceData[cropId]?.[mandiId];
  }

  /**
   * Get all price data
   */
  static getAllPriceData(): PriceDatabase {
    return this.priceDatabase;
  }

  /**
   * Get available crop-mandi combinations
   */
  static getAvailableCombinations(): Array<{crop: string, mandi: string}> {
    const combinations: Array<{crop: string, mandi: string}> = [];
    
    Object.keys(this.priceDatabase.priceData).forEach(cropId => {
      Object.keys(this.priceDatabase.priceData[cropId]).forEach(mandiId => {
        combinations.push({ crop: cropId, mandi: mandiId });
      });
    });
    
    return combinations;
  }

  /**
   * Check if a crop-mandi combination has price data available
   */
  static hasPriceData(cropId: string, mandiId: string): boolean {
    return !!(this.priceDatabase.priceData[cropId]?.[mandiId]);
  }

  /**
   * Get metadata about the price database
   */
  static getPriceMetadata() {
    return this.priceDatabase.metadata;
  }
}