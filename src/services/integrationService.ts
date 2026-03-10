import { VoiceService } from './voiceService';
import { NLPService } from './nlpService';
import { PriceDiscoveryService } from './priceDiscoveryService';
import { AIIntegrationService } from './aiIntegrationService';
import ConversationFlowService from './conversationFlowService';
import type { SupportedLanguage } from '../types/voice';
import type { ParsedQuery } from '../types/nlp';
import type { PriceData } from '../types/price';
import type { NegotiationAdvice } from '../types/ai';

/**
 * Integration Service that orchestrates the complete voice-to-voice flow
 * Voice Input → AI Processing → Price Lookup → Voice Output
 */
export class IntegrationService {
  private voiceService: VoiceService;
  private nlpService: NLPService;
  private aiIntegrationService: AIIntegrationService;
  private conversationFlow: ConversationFlowService;
  private isProcessing = false;

  constructor() {
    this.voiceService = new VoiceService();
    this.nlpService = new NLPService();
    this.aiIntegrationService = new AIIntegrationService();
    this.conversationFlow = new ConversationFlowService();
  }

  /**
   * Complete voice-to-voice interaction flow
   */
  async processVoiceQuery(language: SupportedLanguage = 'hi'): Promise<VoiceQueryResult> {
    if (this.isProcessing) {
      throw new Error('Another query is already being processed');
    }

    this.isProcessing = true;
    const startTime = Date.now();

    try {
      // Step 1: Voice Input
      const transcript = await this.captureVoiceInput(language);
      
      // Step 2: NLP Processing
      const parsedQuery = await this.processNaturalLanguage(transcript, language);
      
      // Step 3: Handle based on intent
      let response: string;
      let priceData: PriceData | null = null;
      let negotiationAdvice: NegotiationAdvice | null = null;

      switch (parsedQuery.intent) {
        case 'price_check':
          const priceResult = await this.handlePriceQuery(parsedQuery, language);
          response = priceResult.response;
          priceData = priceResult.priceData;
          break;
          
        case 'negotiation_help':
          const negotiationResult = await this.handleNegotiationQuery(parsedQuery, language);
          response = negotiationResult.response;
          negotiationAdvice = negotiationResult.advice;
          break;
          
        default:
          response = await this.handleClarificationRequest(parsedQuery, language);
      }

      // Step 4: Voice Output
      await this.deliverVoiceResponse(response, language);

      const endTime = Date.now();
      const processingTime = endTime - startTime;

      return {
        success: true,
        transcript,
        parsedQuery,
        response,
        priceData,
        negotiationAdvice,
        processingTime,
        language
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      await this.handleError(errorMessage, language);
      
      return {
        success: false,
        error: errorMessage,
        language,
        processingTime: Date.now() - startTime
      };
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Handle price discovery queries
   */
  async handlePriceQuery(query: ParsedQuery, language: SupportedLanguage): Promise<PriceQueryResult> {
    // Check if we have enough information
    if (!query.crop || !query.mandi) {
      const clarification = this.conversationFlow.getContextualPrompt();
      return {
        response: clarification,
        priceData: null,
        needsClarification: true
      };
    }

    // Get price data
    const priceData = PriceDiscoveryService.getCurrentPrice(query.crop, query.mandi);
    
    if (!priceData) {
      const errorResponse = await this.generateNoDataResponse(query, language);
      return {
        response: errorResponse,
        priceData: null,
        needsClarification: false
      };
    }

    // Generate enhanced response using AI if available
    let response: string;
    try {
      response = await this.aiIntegrationService.generatePriceResponse(query, priceData, language);
    } catch (error) {
      // Fallback to basic response
      response = PriceDiscoveryService.formatPriceForVoice(query.crop, query.mandi) || 
                 this.generateFallbackPriceResponse(query, priceData, language);
    }

    // Update conversation flow
    const followUp = this.conversationFlow.handlePriceResponse(priceData);
    if (followUp) {
      response += ' ' + followUp;
    }

    return {
      response,
      priceData,
      needsClarification: false
    };
  }

  /**
   * Handle negotiation assistance queries
   */
  async handleNegotiationQuery(query: ParsedQuery, language: SupportedLanguage): Promise<NegotiationQueryResult> {
    // Extract buyer offer from query
    const buyerOffer = this.extractOfferFromQuery(query.originalText);
    
    if (!buyerOffer) {
      return {
        response: this.generateOfferClarificationRequest(language),
        advice: null,
        needsClarification: true
      };
    }

    // Get current market price for context
    const crop = query.crop || this.conversationFlow.getCurrentState().context.crop;
    const mandi = query.mandi || this.conversationFlow.getCurrentState().context.mandi;

    if (!crop || !mandi) {
      return {
        response: this.generateContextClarificationRequest(language),
        advice: null,
        needsClarification: true
      };
    }

    const priceData = PriceDiscoveryService.getCurrentPrice(crop, mandi);
    if (!priceData) {
      return {
        response: this.generateNoMarketDataResponse(language),
        advice: null,
        needsClarification: false
      };
    }

    // Generate negotiation advice
    let response: string;
    let advice: NegotiationAdvice | null = null;

    try {
      response = await this.aiIntegrationService.provideNegotiationAssistance(
        buyerOffer,
        priceData,
        language
      );
      
      // Create advice object for return
      advice = this.createNegotiationAdvice(buyerOffer, priceData);
    } catch (error) {
      response = this.generateFallbackNegotiationAdvice(buyerOffer, priceData, language);
      advice = this.createNegotiationAdvice(buyerOffer, priceData);
    }

    // Update conversation flow
    if (advice) {
      const followUp = this.conversationFlow.handleNegotiationRequest(advice);
      if (followUp) {
        response += ' ' + followUp;
      }
    }

    return {
      response,
      advice,
      needsClarification: false
    };
  }

  /**
   * Handle clarification requests
   */
  async handleClarificationRequest(query: ParsedQuery, language: SupportedLanguage): Promise<string> {
    const nextStep = this.conversationFlow.processUserInput(query);
    
    if (nextStep === 'clarification') {
      return this.conversationFlow.getContextualPrompt();
    }
    
    return this.generateGenericHelpResponse(language);
  }

  /**
   * Capture voice input with error handling
   */
  private async captureVoiceInput(language: SupportedLanguage): Promise<string> {
    try {
      // Check microphone permission
      const hasPermission = await this.voiceService.requestMicrophonePermission();
      if (!hasPermission) {
        throw new Error('Microphone permission required');
      }

      // Start listening
      return await this.voiceService.startListening(language);
    } catch (error) {
      throw new Error(`Voice input failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Process natural language with AI enhancement
   */
  private async processNaturalLanguage(transcript: string, language: SupportedLanguage): Promise<ParsedQuery> {
    try {
      // Use AI-enhanced processing if available
      return await this.aiIntegrationService.processVoiceQuery(transcript, language);
    } catch (error) {
      // Fallback to basic NLP
      return this.nlpService.parseQuery(transcript, language);
    }
  }

  /**
   * Deliver voice response with error handling
   */
  private async deliverVoiceResponse(response: string, language: SupportedLanguage): Promise<void> {
    try {
      await this.voiceService.speak(response, language);
    } catch (error) {
      console.error('Voice output failed:', error);
      // Could implement visual fallback here
      throw new Error(`Voice output failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle errors with appropriate voice feedback
   */
  private async handleError(error: string, language: SupportedLanguage): Promise<void> {
    try {
      const errorResponse = this.conversationFlow.handleError(error);
      await this.voiceService.speak(errorResponse, language);
    } catch (voiceError) {
      console.error('Failed to deliver error message via voice:', voiceError);
    }
  }

  // Helper methods for response generation

  private extractOfferFromQuery(text: string): number | null {
    // Simple regex to extract numbers that might be offers
    const numberMatch = text.match(/(\d+(?:\.\d+)?)/);
    return numberMatch ? parseFloat(numberMatch[1]) : null;
  }

  private createNegotiationAdvice(offer: number, priceData: PriceData): NegotiationAdvice {
    const marketPrice = priceData.modal;
    const difference = ((offer - marketPrice) / marketPrice) * 100;
    
    let action: 'accept' | 'counter' | 'reject' | 'negotiate';
    let counterOffer: number | undefined;
    
    if (difference >= 0) {
      action = 'accept';
    } else if (difference >= -15) {
      action = 'negotiate';
      counterOffer = marketPrice * 1.05; // 5% above market
    } else {
      action = 'reject';
      counterOffer = marketPrice * 0.95; // 5% below market but reasonable
    }

    return {
      action,
      message: `Buyer offer is ${Math.abs(difference).toFixed(1)}% ${difference >= 0 ? 'above' : 'below'} market rate`,
      counterOffer,
      reasoning: [`Market rate is ₹${marketPrice}`, `Offer is ₹${offer}`]
    };
  }

  private generateFallbackPriceResponse(query: ParsedQuery, priceData: PriceData, language: SupportedLanguage): string {
    const templates = {
      'hi': `${query.crop} का आज का भाव ${priceData.modal} रुपये है।`,
      'en': `Today's rate for ${query.crop} is ₹${priceData.modal}.`,
      'ta': `${query.crop} இன் இன்றைய விலை ${priceData.modal} ரூபாய்.`,
      'bn': `${query.crop} এর আজকের দাম ${priceData.modal} টাকা।`,
      'te': `${query.crop} యొక్క నేటి ధర ${priceData.modal} రూపాయలు.`,
      'mr': `${query.crop} चा आजचा भाव ${priceData.modal} रुपये आहे।`
    };
    
    return templates[language] || templates['hi'];
  }

  private generateFallbackNegotiationAdvice(offer: number, priceData: PriceData, language: SupportedLanguage): string {
    const difference = ((offer - priceData.modal) / priceData.modal) * 100;
    
    const templates = {
      'hi': difference >= 0 ? 
        'यह अच्छा ऑफर है।' : 
        `यह कम है। ${priceData.modal * 1.05} रुपये मांगें।`,
      'en': difference >= 0 ? 
        'This is a good offer.' : 
        `This is low. Ask for ₹${priceData.modal * 1.05}.`,
      'ta': difference >= 0 ? 
        'இது நல்ல சலுகை.' : 
        `இது குறைவு. ₹${priceData.modal * 1.05} கேளுங்கள்.`,
      'bn': difference >= 0 ? 
        'এটি ভাল অফার।' : 
        `এটি কম। ${priceData.modal * 1.05} টাকা চান।`,
      'te': difference >= 0 ? 
        'ఇది మంచి ఆఫర్.' : 
        `ఇది తక్కువ. ₹${priceData.modal * 1.05} అడగండి.`,
      'mr': difference >= 0 ? 
        'हा चांगला ऑफर आहे.' : 
        `हे कमी आहे. ₹${priceData.modal * 1.05} मागा.`
    };
    
    return templates[language] || templates['hi'];
  }

  private async generateNoDataResponse(query: ParsedQuery, language: SupportedLanguage): Promise<string> {
    const templates = {
      'hi': `${query.crop} और ${query.mandi} के लिए डेटा उपलब्ध नहीं है।`,
      'en': `Data not available for ${query.crop} at ${query.mandi}.`,
      'ta': `${query.crop} மற்றும் ${query.mandi} க்கு தரவு கிடைக்கவில்லை.`,
      'bn': `${query.crop} এবং ${query.mandi} এর জন্য ডেটা নেই।`,
      'te': `${query.crop} మరియు ${query.mandi} కోసం డేటా అందుబాటులో లేదు.`,
      'mr': `${query.crop} आणि ${query.mandi} साठी डेटा उपलब्ध नाही.`
    };
    
    return templates[language] || templates['hi'];
  }

  private generateOfferClarificationRequest(language: SupportedLanguage): string {
    const templates = {
      'hi': 'खরीदार कितने रुपये दे रहा है?',
      'en': 'How much is the buyer offering?',
      'ta': 'வாங்குபவர் எவ்வளவு ரூபாய் தருகிறார்?',
      'bn': 'ক্রেতা কত টাকা দিচ্ছে?',
      'te': 'కొనుగోలుదారు ఎంత రూపాయలు ఇస్తున్నాడు?',
      'mr': 'खरेदीदार किती रुपये देत आहे?'
    };
    
    return templates[language] || templates['hi'];
  }

  private generateContextClarificationRequest(language: SupportedLanguage): string {
    const templates = {
      'hi': 'कृपया फসल और मंडी का नाम बताएं।',
      'en': 'Please tell me the crop and mandi name.',
      'ta': 'தயவுசெய்து பயிர் மற்றும் மண்டி பெயரைச் சொல்லுங்கள்.',
      'bn': 'অনুগ্রহ করে ফসল এবং মান্ডির নাম বলুন।',
      'te': 'దయచేసి పంట మరియు మండి పేరు చెప్పండి.',
      'mr': 'कृपया पीक आणि मंडीचे नाव सांगा.'
    };
    
    return templates[language] || templates['hi'];
  }

  private generateNoMarketDataResponse(language: SupportedLanguage): string {
    const templates = {
      'hi': 'इस फसल के लिए बाजार डेटा उपलब्ध नहीं है।',
      'en': 'Market data not available for this crop.',
      'ta': 'இந்த பயிருக்கு சந்தை தரவு கிடைக்கவில்லை.',
      'bn': 'এই ফসলের জন্য বাজার ডেটা নেই।',
      'te': 'ఈ పంటకు మార్కెట్ డేటా అందుబాటులో లేదు.',
      'mr': 'या पिकासाठी बाजार डेटा उपलब्ध नाही.'
    };
    
    return templates[language] || templates['hi'];
  }

  private generateGenericHelpResponse(language: SupportedLanguage): string {
    const templates = {
      'hi': 'मैं फसल की कीमतें और बातचीत में मदद कर सकता हूं।',
      'en': 'I can help with crop prices and negotiation.',
      'ta': 'நான் பயிர் விலைகள் மற்றும் பேச்சுவார்த்தையில் உதவ முடியும்.',
      'bn': 'আমি ফসলের দাম এবং দরদামে সাহায্য করতে পারি।',
      'te': 'నేను పంట ధరలు మరియు చర్చలలో సహాయం చేయగలను.',
      'mr': 'मी पिकांच्या किंमती आणि वाटाघाटीत मदत करू शकतो.'
    };
    
    return templates[language] || templates['hi'];
  }

  // Public utility methods

  /**
   * Check if all services are available and working
   */
  isSystemReady(): SystemStatus {
    return {
      voiceSupported: VoiceService.isSupported(),
      aiServiceAvailable: this.aiIntegrationService.isAIServiceAvailable(),
      priceDataAvailable: PriceDiscoveryService.getAvailableCombinations().length > 0,
      isProcessing: this.isProcessing
    };
  }

  /**
   * Reset conversation state
   */
  resetConversation(): void {
    this.conversationFlow.resetConversation();
  }

  /**
   * Get current conversation state
   */
  getConversationState() {
    return this.conversationFlow.getCurrentState();
  }
}

// Type definitions for integration service

export interface VoiceQueryResult {
  success: boolean;
  transcript?: string;
  parsedQuery?: ParsedQuery;
  response?: string;
  priceData?: PriceData | null;
  negotiationAdvice?: NegotiationAdvice | null;
  error?: string;
  processingTime: number;
  language: SupportedLanguage;
}

export interface PriceQueryResult {
  response: string;
  priceData: PriceData | null;
  needsClarification: boolean;
}

export interface NegotiationQueryResult {
  response: string;
  advice: NegotiationAdvice | null;
  needsClarification: boolean;
}

export interface SystemStatus {
  voiceSupported: boolean;
  aiServiceAvailable: boolean;
  priceDataAvailable: boolean;
  isProcessing: boolean;
}