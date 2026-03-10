// AI processing interfaces
import type { SupportedLanguage } from './voice';
import type { PriceData } from './price';

export interface NLPEngine {
  parseQuery(transcript: string, language: SupportedLanguage): ParsedQuery;
  extractEntities(text: string): EntityExtractionResult;
  normalizeInput(rawInput: string): string;
}

export interface ParsedQuery {
  crop: string;
  mandi: string;
  intent: QueryIntent;
  confidence: number;
}

export const QueryIntent = {
  PRICE_CHECK: 'price_check',
  NEGOTIATION_HELP: 'negotiation_help',
  TREND_ANALYSIS: 'trend_analysis'
} as const;

export type QueryIntent = typeof QueryIntent[keyof typeof QueryIntent];

export interface EntityExtractionResult {
  crops: string[];
  mandis: string[];
  quantities: number[];
  confidence: number;
}

export interface NegotiationAssistant {
  analyzeOffer(offer: number, marketData: PriceData): OfferAnalysis;
  generateCounterOffer(analysis: OfferAnalysis): CounterOfferSuggestion;
  getMarketInsights(crop: string, mandi: string): MarketInsights;
  formatAdvice(advice: NegotiationAdvice, language: SupportedLanguage): string;
}

export interface OfferAnalysis {
  offerVsMarket: number;
  recommendation: NegotiationAction;
  reasoning: string[];
  confidence: number;
}

export const NegotiationAction = {
  ACCEPT: 'accept',
  COUNTER: 'counter',
  REJECT: 'reject',
  NEGOTIATE: 'negotiate'
} as const;

export type NegotiationAction = typeof NegotiationAction[keyof typeof NegotiationAction];

export interface CounterOfferSuggestion {
  suggestedPrice: number;
  reasoning: string;
  fallbackPrices: number[];
}

export interface MarketInsights {
  demandLevel: 'low' | 'medium' | 'high';
  supplyLevel: 'low' | 'medium' | 'high';
  seasonalFactor: number;
  qualityPremium: number;
}

export interface NegotiationAdvice {
  action: NegotiationAction;
  message: string;
  counterOffer?: number;
  reasoning: string[];
}