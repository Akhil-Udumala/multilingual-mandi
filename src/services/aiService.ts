import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config';
import type { 
  ParsedQuery
} from '../types/nlp';
import type { 
  NegotiationAssistant,
  OfferAnalysis,
  CounterOfferSuggestion,
  MarketInsights,
  NegotiationAdvice,
  NegotiationAction
} from '../types/ai';
import type { PriceData } from '../types/price';
import type { SupportedLanguage } from '../types/voice';

export class AIService implements NegotiationAssistant {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor() {
    if (!config.googleAI.apiKey) {
      throw new Error('Google AI API key is required. Please set VITE_GOOGLE_AI_API_KEY environment variable.');
    }
    
    this.genAI = new GoogleGenerativeAI(config.googleAI.apiKey);
    
    // Use the current stable Gemini model
    this.model = this.genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: config.googleAI.temperature,
        maxOutputTokens: config.googleAI.maxTokens,
      }
    });
    
    console.log('AIService initialized with model: gemini-2.5-flash');
  }

  /**
   * Enhanced query understanding using AI
   */
  async enhanceQueryUnderstanding(query: ParsedQuery): Promise<ParsedQuery> {
    try {
      const prompt = this.createQueryUnderstandingPrompt(query);
      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      return this.parseEnhancedQuery(response, query);
    } catch (error) {
      console.warn('AI query enhancement failed, using original query:', error);
      return query;
    }
  }

  /**
   * Generate AI-powered price response
   */
  async generatePriceResponse(
    query: ParsedQuery, 
    priceData: PriceData, 
    language: SupportedLanguage
  ): Promise<string> {
    try {
      const prompt = this.createPriceResponsePrompt(query, priceData, language);
      const result = await this.model.generateContent(prompt);
      return result.response.text().trim();
    } catch (error) {
      console.error('AI price response generation failed:', error);
      return this.getFallbackPriceResponse(query, priceData, language);
    }
  }

  /**
   * Generate AI-powered conversational response for any user input
   */
  async generateConversationalResponse(
    userInput: string,
    language: SupportedLanguage,
    context?: {
      crop?: string;
      mandi?: string;
      priceData?: PriceData;
      previousConversation?: string[];
    }
  ): Promise<string> {
    try {
      console.log('Attempting to generate AI response with model:', this.model);
      console.log('API Key (first 10 chars):', config.googleAI.apiKey.substring(0, 10));
      
      const prompt = this.createConversationalPrompt(userInput, language, context);
      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      if (!response || response.trim().length === 0) {
        console.warn('AI returned empty response, using fallback');
        return this.getFallbackConversationalResponse(userInput, language);
      }
      
      console.log('AI response generated successfully');
      return response.trim();
    } catch (error) {
      console.error('AI conversational response generation failed:', error);
      
      // Detailed error analysis
      if (error instanceof Error) {
        console.error('Error name:', error.name);
        console.error('Error message:', error.message);
        
        if (error.message.includes('404')) {
          console.error('404 Error - Model not found. This could mean:');
          console.error('1. The model name "gemini-2.5-flash" is not available');
          console.error('2. Your API key doesn\'t have access to this model');
          console.error('3. The API endpoint has changed');
        } else if (error.message.includes('403')) {
          console.error('403 Error - Access denied. Check your API key permissions');
        } else if (error.message.includes('429')) {
          console.error('429 Error - Rate limit or quota exceeded');
        } else if (error.message.includes('API key')) {
          console.error('API Key Error - Check VITE_GOOGLE_AI_API_KEY');
        }
      }
      
      return this.getFallbackConversationalResponse(userInput, language);
    }
  }

  /**
   * Generate AI-powered negotiation advice response
   */
  async generateNegotiationResponse(
    userInput: string,
    offer: number,
    marketData: PriceData,
    language: SupportedLanguage
  ): Promise<string> {
    try {
      const prompt = this.createNegotiationResponsePrompt(userInput, offer, marketData, language);
      const result = await this.model.generateContent(prompt);
      return result.response.text().trim();
    } catch (error) {
      console.error('AI negotiation response generation failed:', error);
      return this.getFallbackNegotiationResponse(offer, marketData, language);
    }
  }

  /**
   * Analyze buyer offer against market data
   */
  analyzeOffer(offer: number, marketData: PriceData): OfferAnalysis {
    try {
      return this.getFallbackOfferAnalysis(offer, marketData);
    } catch (error) {
      console.error('Offer analysis failed:', error);
      return this.getFallbackOfferAnalysis(offer, marketData);
    }
  }

  /**
   * Async version for AI-enhanced analysis
   */
  async analyzeOfferWithAI(offer: number, marketData: PriceData): Promise<OfferAnalysis> {
    try {
      const prompt = this.createOfferAnalysisPrompt(offer, marketData);
      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      return this.parseOfferAnalysis(response, offer, marketData);
    } catch (error) {
      console.error('AI offer analysis failed:', error);
      return this.getFallbackOfferAnalysis(offer, marketData);
    }
  }

  /**
   * Generate counter-offer suggestion
   */
  generateCounterOffer(analysis: OfferAnalysis): CounterOfferSuggestion {
    try {
      return this.getFallbackCounterOffer(analysis);
    } catch (error) {
      console.error('Counter-offer generation failed:', error);
      return this.getFallbackCounterOffer(analysis);
    }
  }

  /**
   * Async version for AI-enhanced counter-offer generation
   */
  async generateCounterOfferWithAI(analysis: OfferAnalysis): Promise<CounterOfferSuggestion> {
    try {
      const prompt = this.createCounterOfferPrompt(analysis);
      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      return this.parseCounterOfferSuggestion(response, analysis);
    } catch (error) {
      console.error('AI counter-offer generation failed:', error);
      return this.getFallbackCounterOffer(analysis);
    }
  }

  /**
   * Get market insights for negotiation
   */
  getMarketInsights(_crop: string, _mandi: string): MarketInsights {
    try {
      return this.getFallbackMarketInsights();
    } catch (error) {
      console.error('Market insights failed:', error);
      return this.getFallbackMarketInsights();
    }
  }

  /**
   * Async version for AI-enhanced market insights
   */
  async getMarketInsightsWithAI(crop: string, mandi: string): Promise<MarketInsights> {
    try {
      const prompt = this.createMarketInsightsPrompt(crop, mandi);
      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      return this.parseMarketInsights(response);
    } catch (error) {
      console.error('AI market insights failed:', error);
      return this.getFallbackMarketInsights();
    }
  }

  /**
   * Format negotiation advice for voice output
   */
  formatAdvice(advice: NegotiationAdvice, language: SupportedLanguage): string {
    const templates = this.getNegotiationTemplates(language);
    
    switch (advice.action) {
      case 'accept':
        return templates.accept.replace('{message}', advice.message);
      case 'counter':
        return templates.counter
          .replace('{message}', advice.message)
          .replace('{counterOffer}', advice.counterOffer?.toString() || '');
      case 'reject':
        return templates.reject.replace('{message}', advice.message);
      case 'negotiate':
        return templates.negotiate.replace('{message}', advice.message);
      default:
        return advice.message;
    }
  }

  // Private helper methods for prompt creation

  private createQueryUnderstandingPrompt(query: ParsedQuery): string {
    return `
You are an AI assistant helping Indian mandi vendors understand crop price queries.

Original query: "${query.originalText}"
Language: ${query.language}
Detected crop: ${query.crop || 'unknown'}
Detected mandi: ${query.mandi || 'unknown'}
Intent: ${query.intent}

Please analyze this query and provide:
1. Corrected crop name (if needed)
2. Corrected mandi name (if needed)
3. Confirmed intent
4. Confidence level (0-1)

Respond in JSON format:
{
  "crop": "corrected_crop_id",
  "mandi": "corrected_mandi_id", 
  "intent": "price_check|negotiation_help|trend_analysis",
  "confidence": 0.95
}
`;
  }

  private createPriceResponsePrompt(
    query: ParsedQuery, 
    priceData: PriceData, 
    language: SupportedLanguage
  ): string {
    const languageNames = {
      'hi': 'Hindi',
      'en': 'English', 
      'ta': 'Tamil',
      'bn': 'Bengali',
      'te': 'Telugu',
      'mr': 'Marathi'
    };

    return `
You are a helpful AI assistant for Indian mandi vendors. You help farmers and vendors get fair crop prices and market information.

User asked: "${query.originalText}"
Language: ${languageNames[language]}
Crop: ${query.crop}
Mandi: ${query.mandi}

Current Market Data:
- Current Price: ₹${priceData.modal} per ${priceData.unit}
- Price Range: ₹${priceData.minimum} - ₹${priceData.maximum} per ${priceData.unit}
- Last Updated: ${new Date(priceData.lastUpdated).toLocaleDateString('en-IN')}
- Source: ${priceData.source}
- Reliability: ${Math.round(priceData.reliability * 100)}%

Instructions:
1. Respond ONLY in ${languageNames[language]} language
2. Be conversational and natural, like talking to a friend
3. Include the current price information clearly
4. Give practical advice for the vendor
5. Keep response under 100 words for voice synthesis
6. Use simple language that farmers understand
7. Be encouraging and supportive

Generate a natural, helpful response that sounds like a knowledgeable friend helping with market prices.
`;
  }

  private createConversationalPrompt(
    userInput: string,
    language: SupportedLanguage,
    context?: {
      crop?: string;
      mandi?: string;
      priceData?: PriceData;
      previousConversation?: string[];
    }
  ): string {
    const languageNames = {
      'hi': 'Hindi',
      'en': 'English', 
      'ta': 'Tamil',
      'bn': 'Bengali',
      'te': 'Telugu',
      'mr': 'Marathi'
    };

    let contextInfo = '';
    if (context?.priceData) {
      contextInfo = `
Current Market Context:
- Crop: ${context.crop}
- Mandi: ${context.mandi}
- Current Price: ₹${context.priceData.modal} per ${context.priceData.unit}
- Price Range: ₹${context.priceData.minimum} - ₹${context.priceData.maximum}
`;
    }

    return `
You are a helpful AI assistant for Indian mandi vendors and farmers. You help with crop prices, market information, and agricultural advice.

User said: "${userInput}"
Language: ${languageNames[language]}
${contextInfo}

Instructions:
1. Respond ONLY in ${languageNames[language]} language
2. Be conversational, natural, and friendly
3. If user asks about crop prices, help them identify crop and mandi
4. If information is unclear, ask clarifying questions politely
5. Keep responses under 80 words for voice synthesis
6. Use simple language that farmers understand
7. Be encouraging and supportive
8. If you don't have specific price data, guide them to provide crop and mandi names

Generate a natural, helpful response that sounds like a knowledgeable friend helping with agricultural markets.
`;
  }

  private createNegotiationResponsePrompt(
    userInput: string,
    offer: number,
    marketData: PriceData,
    language: SupportedLanguage
  ): string {
    const languageNames = {
      'hi': 'Hindi',
      'en': 'English', 
      'ta': 'Tamil',
      'bn': 'Bengali',
      'te': 'Telugu',
      'mr': 'Marathi'
    };

    const difference = ((offer - marketData.modal) / marketData.modal) * 100;

    return `
You are helping an Indian mandi vendor with negotiation advice.

User said: "${userInput}"
Language: ${languageNames[language]}

Negotiation Context:
- Buyer's Offer: ₹${offer} per ${marketData.unit}
- Current Market Rate: ₹${marketData.modal} per ${marketData.unit}
- Market Range: ₹${marketData.minimum} - ₹${marketData.maximum}
- Offer vs Market: ${difference.toFixed(1)}% ${difference >= 0 ? 'above' : 'below'} market rate

Instructions:
1. Respond ONLY in ${languageNames[language]} language
2. Be conversational and supportive
3. Give practical negotiation advice
4. Suggest specific counter-offers if needed
5. Explain your reasoning simply
6. Keep response under 100 words for voice synthesis
7. Be encouraging and help them get fair prices

Generate natural negotiation advice that helps the vendor make the best decision.
`;
  }

  private createOfferAnalysisPrompt(offer: number, marketData: PriceData): string {
    return `
Analyze this buyer offer for an Indian mandi vendor:

Buyer Offer: ₹${offer} per ${marketData.unit}
Current Market Rate: ₹${marketData.modal} per ${marketData.unit}
Price Range: ₹${marketData.minimum} - ₹${marketData.maximum}

Provide analysis in JSON format:
{
  "offerVsMarket": percentage_difference,
  "recommendation": "accept|counter|reject|negotiate",
  "reasoning": ["reason1", "reason2"],
  "confidence": 0.85
}

Consider:
- Market volatility
- Seasonal factors
- Quality considerations
- Negotiation room
`;
  }

  private createCounterOfferPrompt(analysis: OfferAnalysis): string {
    return `
Generate a counter-offer suggestion based on this analysis:

Offer vs Market: ${analysis.offerVsMarket}%
Recommendation: ${analysis.recommendation}
Reasoning: ${analysis.reasoning.join(', ')}

Provide counter-offer in JSON format:
{
  "suggestedPrice": recommended_price,
  "reasoning": "explanation_for_vendor",
  "fallbackPrices": [price1, price2, price3]
}

Make the counter-offer realistic and negotiable.
`;
  }

  private createMarketInsightsPrompt(crop: string, mandi: string): string {
    return `
Provide market insights for negotiation:

Crop: ${crop}
Mandi: ${mandi}
Current Date: ${new Date().toISOString().split('T')[0]}

Respond in JSON format:
{
  "demandLevel": "low|medium|high",
  "supplyLevel": "low|medium|high", 
  "seasonalFactor": 0.8_to_1.2,
  "qualityPremium": 0.05_to_0.15
}

Base insights on typical Indian agricultural patterns.
`;
  }

  // Private helper methods for parsing AI responses

  private parseEnhancedQuery(response: string, originalQuery: ParsedQuery): ParsedQuery {
    try {
      const parsed = JSON.parse(response);
      return {
        ...originalQuery,
        crop: parsed.crop || originalQuery.crop,
        mandi: parsed.mandi || originalQuery.mandi,
        intent: parsed.intent || originalQuery.intent,
        confidence: Math.max(parsed.confidence || 0, originalQuery.confidence)
      };
    } catch (error) {
      console.warn('Failed to parse enhanced query response:', error);
      return originalQuery;
    }
  }

  private parseOfferAnalysis(response: string, offer: number, marketData: PriceData): OfferAnalysis {
    try {
      const parsed = JSON.parse(response);
      return {
        offerVsMarket: parsed.offerVsMarket || ((offer - marketData.modal) / marketData.modal * 100),
        recommendation: parsed.recommendation || 'negotiate',
        reasoning: parsed.reasoning || ['AI analysis unavailable'],
        confidence: parsed.confidence || 0.7
      };
    } catch (error) {
      console.warn('Failed to parse offer analysis response:', error);
      return this.getFallbackOfferAnalysis(offer, marketData);
    }
  }

  private parseCounterOfferSuggestion(response: string, analysis: OfferAnalysis): CounterOfferSuggestion {
    try {
      const parsed = JSON.parse(response);
      return {
        suggestedPrice: parsed.suggestedPrice || 0,
        reasoning: parsed.reasoning || 'AI suggestion unavailable',
        fallbackPrices: parsed.fallbackPrices || []
      };
    } catch (error) {
      console.warn('Failed to parse counter-offer response:', error);
      return this.getFallbackCounterOffer(analysis);
    }
  }

  private parseMarketInsights(response: string): MarketInsights {
    try {
      const parsed = JSON.parse(response);
      return {
        demandLevel: parsed.demandLevel || 'medium',
        supplyLevel: parsed.supplyLevel || 'medium',
        seasonalFactor: parsed.seasonalFactor || 1.0,
        qualityPremium: parsed.qualityPremium || 0.1
      };
    } catch (error) {
      console.warn('Failed to parse market insights response:', error);
      return this.getFallbackMarketInsights();
    }
  }

  // Fallback methods when AI fails

  private getFallbackPriceResponse(
    query: ParsedQuery, 
    priceData: PriceData, 
    language: SupportedLanguage
  ): string {
    const templates = {
      'hi': `${query.crop} का आज का भाव ${priceData.modal} रुपये प्रति ${priceData.unit} है। यह ${priceData.minimum} से ${priceData.maximum} रुपये के बीच चल रहा है।`,
      'en': `Today's rate for ${query.crop} is ₹${priceData.modal} per ${priceData.unit}. It's trading between ₹${priceData.minimum} to ₹${priceData.maximum}.`,
      'ta': `${query.crop} இன் இன்றைய விலை ${priceData.modal} ரூபாய் ஒரு ${priceData.unit} க்கு. இது ${priceData.minimum} முதல் ${priceData.maximum} ரூபாய் வரை வர்த்தகமாகிறது.`,
      'bn': `${query.crop} এর আজকের দাম ${priceData.modal} টাকা প্রতি ${priceData.unit}। এটি ${priceData.minimum} থেকে ${priceData.maximum} টাকার মধ্যে চলছে।`,
      'te': `${query.crop} యొక్క నేటి ధర ${priceData.modal} రూপాయలు ప্রতি ${priceData.unit}. ఇది ${priceData.minimum} నుండి ${priceData.maximum} రూపాయల మధ్య వర్తకం అవుతోంది.`,
      'mr': `${query.crop} चा आजचा भाव ${priceData.modal} रुपये प्रति ${priceData.unit} आहे. हे ${priceData.minimum} ते ${priceData.maximum} रुपयांच्या दरम्यान चालू आहे.`
    };
    
    return templates[language] || templates['hi'];
  }

  private getFallbackConversationalResponse(_userInput: string, language: SupportedLanguage): string {
    const templates = {
      'hi': 'मुझे समझने में थोड़ी समस्या हुई। कृपया फसल और मंडी का नाम स्पष्ट रूप से बताएं।',
      'en': 'I had some trouble understanding. Please clearly tell me the crop and mandi name.',
      'ta': 'எனக்கு புரிந்துகொள்வதில் சிறிது சிக்கல் ஏற்பட்டது. தயவுசெய்து பயிர் மற்றும் மண்டி பெயரை தெளிவாகச் சொல்லுங்கள்.',
      'bn': 'আমার বুঝতে একটু সমস্যা হয়েছে। অনুগ্রহ করে ফসল এবং মান্ডির নাম স্পষ্টভাবে বলুন।',
      'te': 'నాకు అర్థం చేసుకోవడంలో కొంచెం సమস্య వచ্চింది। దయచేసি పంట మరియు మార్కెట్ పేరు స్పష్టంగా చెప్పండి।',
      'mr': 'मला समजण्यात थोडी अडचण आली. कृपया पीक आणि मंडीचे नाव स्पष्टपणe सांगा.'
    };
    
    return templates[language] || templates['hi'];
  }

  private getFallbackNegotiationResponse(offer: number, marketData: PriceData, language: SupportedLanguage): string {
    const difference = ((offer - marketData.modal) / marketData.modal) * 100;
    
    const templates = {
      'hi': difference >= 0 
        ? `यह ऑफर अच्छा है। ₹${offer} बाजार भाव से ${difference.toFixed(1)}% ज्यादा है।`
        : `यह ऑफर कम है। ₹${offer} बाजार भाव से ${Math.abs(difference).toFixed(1)}% कम है। आप ₹${Math.round(marketData.modal * 0.95)} मांग सकते हैं।`,
      'en': difference >= 0
        ? `This offer is good. ₹${offer} is ${difference.toFixed(1)}% above market rate.`
        : `This offer is low. ₹${offer} is ${Math.abs(difference).toFixed(1)}% below market rate. You can ask for ₹${Math.round(marketData.modal * 0.95)}.`,
      'ta': difference >= 0
        ? `இந்த சலுகை நல்லது. ₹${offer} சந்தை விலையை விட ${difference.toFixed(1)}% அதிகம்.`
        : `இந்த சலுகை குறைவு. ₹${offer} சந்தை விலையை விட ${Math.abs(difference).toFixed(1)}% குறைவு. நீங்கள் ₹${Math.round(marketData.modal * 0.95)} கேட்கலாம்.`,
      'bn': difference >= 0
        ? `এই অফারটি ভাল। ₹${offer} বাজার দরের চেয়ে ${difference.toFixed(1)}% বেশি।`
        : `এই অফারটি কম। ₹${offer} বাজার দরের চেয়ে ${Math.abs(difference).toFixed(1)}% কম। আপনি ₹${Math.round(marketData.modal * 0.95)} চাইতে পারেন।`,
      'te': difference >= 0
        ? `ఈ ఆఫర్ మంచిది. ₹${offer} మార్కెట్ రేట్ కంటే ${difference.toFixed(1)}% ఎక్కువ.`
        : `ఈ ఆఫర్ తక్కువ. ₹${offer} మార్కెట్ రేట్ కంటే ${Math.abs(difference).toFixed(1)}% తక్కువ. మీరు ₹${Math.round(marketData.modal * 0.95)} అడగవచ్చు.`,
      'mr': difference >= 0
        ? `हा ऑफर चांगला आहे. ₹${offer} बाजार भावापेक्षा ${difference.toFixed(1)}% जास्त आहे.`
        : `हा ऑफर कमी आहे. ₹${offer} बाजार भावापेक्षा ${Math.abs(difference).toFixed(1)}% कमी आहे. तुम्ही ₹${Math.round(marketData.modal * 0.95)} मागू शकता.`
    };
    
    return templates[language] || templates['hi'];
  }

  private getFallbackOfferAnalysis(offer: number, marketData: PriceData): OfferAnalysis {
    const difference = ((offer - marketData.modal) / marketData.modal) * 100;
    
    let recommendation: NegotiationAction;
    let reasoning: string[];
    
    if (difference >= 0) {
      recommendation = 'accept';
      reasoning = ['Offer is at or above market rate'];
    } else if (difference >= -10) {
      recommendation = 'negotiate';
      reasoning = ['Offer is slightly below market rate', 'Room for negotiation'];
    } else if (difference >= -20) {
      recommendation = 'counter';
      reasoning = ['Offer is significantly below market rate', 'Counter-offer recommended'];
    } else {
      recommendation = 'reject';
      reasoning = ['Offer is too low', 'Consider other buyers'];
    }
    
    return {
      offerVsMarket: difference,
      recommendation,
      reasoning,
      confidence: 0.8
    };
  }

  private getFallbackCounterOffer(analysis: OfferAnalysis): CounterOfferSuggestion {
    // Simple counter-offer logic based on market analysis
    const basePrice = 100; // This would come from actual market data
    const adjustment = Math.abs(analysis.offerVsMarket) * 0.5;
    
    return {
      suggestedPrice: basePrice + adjustment,
      reasoning: 'Based on current market conditions',
      fallbackPrices: [basePrice + adjustment - 5, basePrice + adjustment - 10, basePrice + adjustment - 15]
    };
  }

  private getFallbackMarketInsights(): MarketInsights {
    return {
      demandLevel: 'medium',
      supplyLevel: 'medium',
      seasonalFactor: 1.0,
      qualityPremium: 0.1
    };
  }

  private getNegotiationTemplates(language: SupportedLanguage) {
    const templates = {
      'hi': {
        accept: 'यह अच्छा ऑफर है। {message}',
        counter: 'मैं {counterOffer} रुपये का काउंटर ऑफर सुझाता हूं। {message}',
        reject: 'यह ऑफर बहुत कम है। {message}',
        negotiate: 'आप बातचीत कर सकते हैं। {message}'
      },
      'en': {
        accept: 'This is a good offer. {message}',
        counter: 'I suggest a counter-offer of ₹{counterOffer}. {message}',
        reject: 'This offer is too low. {message}',
        negotiate: 'You can negotiate. {message}'
      },
      'ta': {
        accept: 'இது நல்ல சலுகை. {message}',
        counter: 'நான் ₹{counterOffer} எதிர் சலுகையை பரிந்துரைக்கிறேன். {message}',
        reject: 'இந்த சலுகை மிகவும் குறைவு. {message}',
        negotiate: 'நீங்கள் பேச்சுவார்த்தை நடத்தலாம். {message}'
      },
      'bn': {
        accept: 'এটি একটি ভাল অফার। {message}',
        counter: 'আমি ₹{counterOffer} এর কাউন্টার অফার সুপারিশ করি। {message}',
        reject: 'এই অফারটি খুবই কম। {message}',
        negotiate: 'আপনি দরদাম করতে পারেন। {message}'
      },
      'te': {
        accept: 'ఇది మంచి ఆఫర్. {message}',
        counter: 'నేను ₹{counterOffer} కౌంటర్ ఆఫర్ సూచిస్తున్నాను. {message}',
        reject: 'ఈ ఆఫర్ చాలా తక్కువ. {message}',
        negotiate: 'మీరు చర్చలు జరపవచ్చు. {message}'
      },
      'mr': {
        accept: 'हा चांगला ऑफर आहे. {message}',
        counter: 'मी ₹{counterOffer} चा काउंटर ऑफर सुचवतो. {message}',
        reject: 'हा ऑफर खूप कमी आहे. {message}',
        negotiate: 'तुम्ही वाटाघाटी करू शकता. {message}'
      }
    };
    
    return templates[language] || templates['hi'];
  }
}