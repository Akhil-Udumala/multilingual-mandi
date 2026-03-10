import { AIService } from './aiService';
import { NLPService } from './nlpService';
import type { ParsedQuery } from '../types/nlp';
import type { PriceData } from '../types/price';
import type { SupportedLanguage } from '../types/voice';
import type { NegotiationAdvice } from '../types/ai';

/**
 * Integrated AI service that combines NLP processing with Google AI Studio
 * for enhanced query understanding and response generation
 */
export class AIIntegrationService {
  private aiService: AIService;
  private nlpService: NLPService;

  constructor() {
    this.aiService = new AIService();
    this.nlpService = new NLPService();
  }

  /**
   * Process voice input with enhanced AI understanding
   */
  async processVoiceQuery(
    transcript: string, 
    language: SupportedLanguage
  ): Promise<ParsedQuery> {
    try {
      // First pass: Basic NLP processing
      const basicQuery = this.nlpService.parseQuery(transcript, language);
      
      // Second pass: AI enhancement if confidence is low
      if (basicQuery.confidence < 0.7) {
        const enhancedQuery = await this.aiService.enhanceQueryUnderstanding(basicQuery);
        return enhancedQuery;
      }
      
      return basicQuery;
    } catch (error) {
      console.error('Voice query processing failed:', error);
      // Fallback to basic NLP only
      return this.nlpService.parseQuery(transcript, language);
    }
  }

  /**
   * Generate comprehensive price response with AI enhancement
   */
  async generatePriceResponse(
    query: ParsedQuery,
    priceData: PriceData,
    language: SupportedLanguage
  ): Promise<string> {
    try {
      return await this.aiService.generatePriceResponse(query, priceData, language);
    } catch (error) {
      console.error('AI price response generation failed:', error);
      return this.getFallbackPriceResponse(query, priceData, language);
    }
  }

  /**
   * Provide negotiation assistance with AI-powered analysis
   */
  async provideNegotiationAssistance(
    offer: number,
    priceData: PriceData,
    language: SupportedLanguage
  ): Promise<string> {
    try {
      // Analyze the offer using AI-enhanced method
      const analysis = await this.aiService.analyzeOfferWithAI(offer, priceData);
      
      // Generate counter-offer if needed
      let counterOffer;
      if (analysis.recommendation === 'counter') {
        counterOffer = await this.aiService.generateCounterOfferWithAI(analysis);
      }

      // Create negotiation advice
      const advice: NegotiationAdvice = {
        action: analysis.recommendation,
        message: analysis.reasoning.join('. '),
        counterOffer: counterOffer?.suggestedPrice,
        reasoning: analysis.reasoning
      };

      // Format for voice output
      return this.aiService.formatAdvice(advice, language);
    } catch (error) {
      console.error('Negotiation assistance failed:', error);
      return this.getFallbackNegotiationAdvice(offer, priceData, language);
    }
  }

  /**
   * Get market insights for better decision making
   */
  async getMarketInsights(crop: string, mandi: string, language: SupportedLanguage): Promise<string> {
    try {
      const insights = await this.aiService.getMarketInsightsWithAI(crop, mandi);
      return this.formatMarketInsights(insights, language);
    } catch (error) {
      console.error('Market insights failed:', error);
      return this.getFallbackMarketInsights(language);
    }
  }

  /**
   * Check if AI service is available
   */
  isAIServiceAvailable(): boolean {
    try {
      return !!this.aiService;
    } catch (error) {
      return false;
    }
  }

  // Private helper methods

  private getFallbackPriceResponse(
    query: ParsedQuery,
    priceData: PriceData,
    language: SupportedLanguage
  ): string {
    const templates = {
      'hi': `${query.crop} का आज का भाव ${priceData.modal} रुपये प्रति ${priceData.unit} है। रेंज ${priceData.minimum} से ${priceData.maximum} रुपये है।`,
      'en': `Today's rate for ${query.crop} is ₹${priceData.modal} per ${priceData.unit}. Range is ₹${priceData.minimum} to ₹${priceData.maximum}.`,
      'ta': `${query.crop} இன் இன்றைய விலை ${priceData.modal} ரூபாய் ஒரு ${priceData.unit} க்கு. வரம்பு ${priceData.minimum} முதல் ${priceData.maximum} ரூபாய் வரை.`,
      'bn': `${query.crop} এর আজকের দাম ${priceData.modal} টাকা প্রতি ${priceData.unit}।`,
      'te': `${query.crop} యొక్క నేటి ధర ${priceData.modal} రూపాయలు ప్రతి ${priceData.unit}. పరిధి ${priceData.minimum} నుండి ${priceData.maximum} రూపాయలు.`,
      'mr': `${query.crop} चा आजचा भाव ${priceData.modal} रुपये प्रति ${priceData.unit} आहे। रेंज ${priceData.minimum} ते ${priceData.maximum} रुपये आहे।`
    };

    return templates[language] || templates['hi'];
  }

  private getFallbackNegotiationAdvice(
    offer: number,
    priceData: PriceData,
    language: SupportedLanguage
  ): string {
    const difference = ((offer - priceData.modal) / priceData.modal) * 100;
    
    const templates = {
      'hi': {
        good: `यह अच्छा ऑफर है। बाजार भाव से ${Math.abs(difference).toFixed(1)}% ${difference >= 0 ? 'ज्यादा' : 'कम'} है।`,
        negotiate: `आप बातचीत कर सकते हैं। ${priceData.modal + (priceData.modal * 0.05)} रुपये मांगें।`,
        reject: `यह ऑफर बहुत कम है। कम से कम ${priceData.modal * 0.9} रुपये मांगें।`
      },
      'en': {
        good: `This is a good offer. It's ${Math.abs(difference).toFixed(1)}% ${difference >= 0 ? 'above' : 'below'} market rate.`,
        negotiate: `You can negotiate. Ask for ₹${priceData.modal + (priceData.modal * 0.05)}.`,
        reject: `This offer is too low. Ask for at least ₹${priceData.modal * 0.9}.`
      },
      'ta': {
        good: `இது நல்ல சலுகை. சந்தை விலையை விட ${Math.abs(difference).toFixed(1)}% ${difference >= 0 ? 'அதிகம்' : 'குறைவு'}.`,
        negotiate: `நீங்கள் பேச்சுவார்த்தை நடத்தலாம். ${priceData.modal + (priceData.modal * 0.05)} ரூபாய் கேளுங்கள்.`,
        reject: `இந்த சலுகை மிகவும் குறைவு. குறைந்தது ${priceData.modal * 0.9} ரூபாய் கேளுங்கள்.`
      },
      'bn': {
        good: `এটি একটি ভাল অফার। বাজার দামের চেয়ে ${Math.abs(difference).toFixed(1)}% ${difference >= 0 ? 'বেশি' : 'কম'}।`,
        negotiate: `আপনি দরদাম করতে পারেন। ${priceData.modal + (priceData.modal * 0.05)} টাকা চান।`,
        reject: `এই অফারটি খুবই কম। কমপক্ষে ${priceData.modal * 0.9} টাকা চান।`
      },
      'te': {
        good: `ఇది మంచి ఆఫర్. మార్కెట్ రేట్ కంటే ${Math.abs(difference).toFixed(1)}% ${difference >= 0 ? 'ఎక్కువ' : 'తక్కువ'}.`,
        negotiate: `మీరు చర్చలు జరపవచ్చు. ₹${priceData.modal + (priceData.modal * 0.05)} అడగండి.`,
        reject: `ఈ ఆఫర్ చాలా తక్కువ. కనీసం ₹${priceData.modal * 0.9} అడగండి.`
      },
      'mr': {
        good: `हा चांगला ऑफर आहे. बाजार भावापेक्षा ${Math.abs(difference).toFixed(1)}% ${difference >= 0 ? 'जास्त' : 'कमी'} आहे.`,
        negotiate: `तुम्ही वाटाघाटी करू शकता. ₹${priceData.modal + (priceData.modal * 0.05)} मागा.`,
        reject: `हा ऑफर खूप कमी आहे. किमान ₹${priceData.modal * 0.9} मागा.`
      }
    };

    const langTemplates = templates[language] || templates['hi'];
    
    if (difference >= 0) {
      return langTemplates.good;
    } else if (difference >= -15) {
      return langTemplates.negotiate;
    } else {
      return langTemplates.reject;
    }
  }

  private formatMarketInsights(insights: any, language: SupportedLanguage): string {
    const templates = {
      'hi': `बाजार में मांग ${insights.demandLevel === 'high' ? 'ज्यादा' : insights.demandLevel === 'low' ? 'कम' : 'सामान्य'} है। आपूर्ति ${insights.supplyLevel === 'high' ? 'ज्यादा' : insights.supplyLevel === 'low' ? 'कम' : 'सामान्य'} है।`,
      'en': `Market demand is ${insights.demandLevel}. Supply is ${insights.supplyLevel}.`,
      'ta': `சந்தையில் தேவை ${insights.demandLevel === 'high' ? 'அதிகம்' : insights.demandLevel === 'low' ? 'குறைவு' : 'சாதாரணம்'}. வழங்கல் ${insights.supplyLevel === 'high' ? 'அதிகம்' : insights.supplyLevel === 'low' ? 'குறைவு' : 'சாதாரணம்'}.`,
      'bn': `বাজারে চাহিদা ${insights.demandLevel === 'high' ? 'বেশি' : insights.demandLevel === 'low' ? 'কম' : 'সাধারণ'}।`,
      'te': `మార్కెట్‌లో డిమాండ్ ${insights.demandLevel === 'high' ? 'ఎక్కువ' : insights.demandLevel === 'low' ? 'తక్కువ' : 'సాధారణ'}. సప్లై ${insights.supplyLevel === 'high' ? 'ఎక్కువ' : insights.supplyLevel === 'low' ? 'తక్కువ' : 'సాధారణ'}.`,
      'mr': `बाजारात मागणी ${insights.demandLevel === 'high' ? 'जास्त' : insights.demandLevel === 'low' ? 'कमी' : 'सामान्य'} आहे। पुरवठा ${insights.supplyLevel === 'high' ? 'जास्त' : insights.supplyLevel === 'low' ? 'कमी' : 'सामान्य'} आहे।`
    };

    return templates[language] || templates['hi'];
  }

  private getFallbackMarketInsights(language: SupportedLanguage): string {
    const templates = {
      'hi': 'बाজार की स्थिति सामान्य है। कीमतें स्थिर हैं।',
      'en': 'Market conditions are normal. Prices are stable.',
      'ta': 'சந்தை நிலைமை சாதாரணமாக உள்ளது. விலைகள் நிலையாக உள்ளன.',
      'bn': 'বাজারের অবস্থা স্বাভাবিক।',
      'te': 'మార్కెట్ పరిస్థితులు సాధారణంగా ఉన్నాయి. ధరలు స్థిరంగా ఉన్నాయి.',
      'mr': 'बाजाराची स्थिती सामान्य आहे. किंमती स्थिर आहेत.'
    };

    return templates[language] || templates['hi'];
  }
}