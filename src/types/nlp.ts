import type { SupportedLanguage } from './voice';

export const QueryIntent = {
  PRICE_CHECK: 'price_check',
  NEGOTIATION_HELP: 'negotiation_help',
  TREND_ANALYSIS: 'trend_analysis',
  UNKNOWN: 'unknown'
} as const;

export type QueryIntent = typeof QueryIntent[keyof typeof QueryIntent];

export interface ParsedQuery {
  crop: string | null;
  mandi: string | null;
  intent: QueryIntent;
  confidence: number;
  originalText: string;
  language: SupportedLanguage;
}

export interface EntityExtractionResult {
  crops: ExtractedEntity[];
  mandis: ExtractedEntity[];
  confidence: number;
}

export interface ExtractedEntity {
  id: string;
  name: string;
  confidence: number;
  matchedText: string;
  language: SupportedLanguage;
}

export interface NLPEngine {
  parseQuery(transcript: string, language: SupportedLanguage): ParsedQuery;
  extractEntities(text: string, language: SupportedLanguage): EntityExtractionResult;
  normalizeInput(rawInput: string): string;
}

export interface CropData {
  id: string;
  names: {
    hindi: string;
    english: string;
    tamil?: string;
    bengali?: string;
    telugu?: string;
    marathi?: string;
    aliases: string[];
  };
  category: string;
  unit: string;
}

export interface MandiData {
  id: string;
  names: {
    hindi: string;
    english: string;
    tamil?: string;
    bengali?: string;
    telugu?: string;
    marathi?: string;
    aliases: string[];
  };
  location: {
    state: string;
    district: string;
  };
  majorCrops: string[];
}