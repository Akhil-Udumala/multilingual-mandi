// Core data models
export interface MultilingualNames {
  hindi: string;
  english: string;
  tamil?: string;
  bengali?: string;
  telugu?: string;
  marathi?: string;
  aliases: string[];
}

export interface Crop {
  id: string;
  names: MultilingualNames;
  category: CropCategory;
  seasonality: SeasonalData;
  qualityFactors: QualityFactor[];
  unit: string;
}

export const CropCategory = {
  VEGETABLE: 'vegetable',
  GRAIN: 'grain',
  FRUIT: 'fruit',
  SPICE: 'spice'
} as const;

export type CropCategory = typeof CropCategory[keyof typeof CropCategory];

export interface SeasonalData {
  peak: string[];
  available: string[];
}

export type QualityFactor = string;

export interface Mandi {
  id: string;
  names: MultilingualNames;
  location: GeographicLocation;
  operatingHours: OperatingSchedule;
  majorCrops: string[];
  description: string;
}

export interface GeographicLocation {
  state: string;
  district: string;
  coordinates: [number, number];
  timezone: string;
}

export interface OperatingSchedule {
  open: string;
  close: string;
  days: string[];
}

export const Quality = {
  POOR: 'poor',
  AVERAGE: 'average',
  GOOD: 'good',
  PREMIUM: 'premium'
} as const;

export type Quality = typeof Quality[keyof typeof Quality];