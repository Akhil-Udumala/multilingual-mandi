import type { SupportedLanguage } from '../types/voice';
import type { ParsedQuery } from '../types/nlp';
import type { PriceData } from '../types/price';
import type { NegotiationAdvice } from '../types/ai';

export interface ConversationState {
  currentStep: ConversationStep;
  language: SupportedLanguage;
  lastQuery?: ParsedQuery;
  lastPriceData?: PriceData;
  context: {
    crop?: string;
    mandi?: string;
    priceData?: PriceData;
  };
  errorCount: number;
  sessionId: string;
}

export type ConversationStep = 
  | 'greeting' 
  | 'listening' 
  | 'processing' 
  | 'clarification' 
  | 'price_response' 
  | 'negotiation_response' 
  | 'follow_up' 
  | 'error_recovery'
  | 'reset';

export default class ConversationFlowService {
  private state: ConversationState;

  constructor(language: SupportedLanguage = 'hi') {
    this.state = this.createInitialState();
    this.state.language = language;
  }

  private createInitialState(): ConversationState {
    return {
      currentStep: 'greeting',
      language: 'hi',
      context: {},
      errorCount: 0,
      sessionId: this.generateSessionId()
    };
  }

  private generateSessionId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
  }

  setLanguage(language: SupportedLanguage): string {
    console.log('ConversationFlowService language updated to: ' + language);
    this.state.language = language;
    return this.getContextualPrompt();
  }

  getCurrentState(): ConversationState {
    return { ...this.state };
  }

  shouldClarify(query: ParsedQuery): boolean {
    // Lower confidence threshold for clarification
    if (query.confidence < 0.3) {
      return true;
    }
    
    // For price checks, we need at least a crop (mandi can be optional with default)
    if (query.intent === 'price_check') {
      return !query.crop; // Only require crop, mandi is optional
    }
    
    return false;
  }

  processUserInput(query: ParsedQuery): ConversationStep {
    this.state.lastQuery = query;
    
    if (query.crop) {
      this.state.context.crop = query.crop;
    }
    if (query.mandi) {
      this.state.context.mandi = query.mandi;
    }

    // Lower confidence threshold for processing
    if (query.confidence < 0.3) {
      this.state.currentStep = 'clarification';
      return 'clarification';
    }

    if (query.intent === 'price_check') {
      // Only require crop, mandi can be optional (will use default)
      if (query.crop) {
        this.state.currentStep = 'processing';
        return 'processing';
      } else {
        this.state.currentStep = 'clarification';
        return 'clarification';
      }
    }

    if (query.intent === 'negotiation_help') {
      this.state.currentStep = 'processing';
      return 'processing';
    }

    this.state.currentStep = 'clarification';
    return 'clarification';
  }

  handlePriceResponse(priceData: PriceData): string | null {
    this.state.lastPriceData = priceData;
    this.state.context.priceData = priceData;
    this.state.currentStep = 'price_response';
    this.state.errorCount = 0;
    
    return this.getFollowUpMessage();
  }

  handleNegotiationRequest(advice: NegotiationAdvice): string | null {
    this.state.currentStep = 'negotiation_response';
    this.state.errorCount = 0;
    console.log('Negotiation advice received:', advice);
    
    return this.getFollowUpMessage();
  }

  handleError(error: string): string {
    this.state.errorCount++;
    this.state.currentStep = 'error_recovery';

    if (this.state.errorCount >= 3) {
      this.state.currentStep = 'reset';
      return this.getResetSuggestion();
    }

    return this.getErrorRecoveryMessage(error);
  }

  resetConversation(): void {
    const currentLanguage = this.state.language;
    this.state = this.createInitialState();
    this.state.language = currentLanguage;
  }

  getContextualPrompt(): string {
    const templates = this.getContextualPrompts();
    
    switch (this.state.currentStep) {
      case 'greeting':
        return templates.greeting;
      case 'listening':
        return templates.listening;
      case 'processing':
        return templates.processing;
      case 'error_recovery':
        return templates.error;
      default:
        return templates.ready;
    }
  }

  getClarificationMessage(): string {
    const templates = this.getClarificationTemplates();
    const context = this.state.context;
    
    if (!context.crop && !context.mandi) {
      return templates.cropAndMandi;
    } else if (!context.crop) {
      return templates.crop;
    } else if (!context.mandi) {
      return templates.mandi;
    } else if (this.state.lastQuery?.confidence && this.state.lastQuery.confidence < 0.5) {
      return templates.lowConfidence;
    } else {
      return templates.general;
    }
  }

  private getFollowUpMessage(): string | null {
    const templates = this.getFollowUpTemplates();
    
    switch (this.state.currentStep) {
      case 'price_response':
        return templates.afterPrice;
      case 'negotiation_response':
        return templates.afterNegotiation;
      default:
        return null;
    }
  }

  private getErrorRecoveryMessage(error: string): string {
    const templates = this.getErrorRecoveryTemplates();
    
    if (error.includes('network') || error.includes('Network')) {
      return templates.network;
    } else if (error.includes('speech') || error.includes('voice')) {
      return templates.speech;
    } else {
      return templates.generic;
    }
  }

  private getResetSuggestion(): string {
    const templates = this.getResetTemplates();
    return templates.suggestion;
  }

  private getContextualPrompts() {
    const templates: Record<string, any> = {
      'hi': {
        greeting: 'नमस्ते! मैं आपकी मंडी की कीमतों में मदद कर सकता हूं। कृपया फसल और मंडी का नाम बताएं।',
        listening: 'मैं सुन रहा हूं...',
        processing: 'आपकी जानकारी खोज रहा हूं...',
        ready: 'मैं तैयार हूं। आप क्या जानना चाहते हैं?',
        error: 'कुछ गलत हुआ है। कृपया फिर से कोशिश करें।'
      },
      'en': {
        greeting: 'Hello! I can help you with mandi prices. Please tell me the crop and mandi name.',
        listening: 'I am listening...',
        processing: 'Searching for your information...',
        ready: 'I am ready. What would you like to know?',
        error: 'Something went wrong. Please try again.'
      },
      'ta': {
        greeting: 'வணக்கம்! நான் மண்டி விலைகளில் உங்களுக்கு உதவ முடியும். தயவுசெய்து பயிர் மற்றும் மண்டி பெயரைச் சொல்லுங்கள்.',
        listening: 'நான் கேட்டுக்கொண்டிருக்கிறேன்...',
        processing: 'உங்கள் தகவலைத் தேடுகிறேன்...',
        ready: 'நான் தயாராக இருக்கிறேன். நீங்கள் என்ன தெரிந்துகொள்ள விரும்புகிறீர்கள்?',
        error: 'ஏதோ தவறு நடந்துள்ளது. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.'
      },
      'bn': {
        greeting: 'নমস্কার! আমি মান্ডির দামে আপনাকে সাহায্য করতে পারি। অনুগ্রহ করে ফসল এবং মান্ডির নাম বলুন।',
        listening: 'আমি শুনছি...',
        processing: 'আপনার তথ্য খুঁজছি...',
        ready: 'আমি প্রস্তুত। আপনি কী জানতে চান?',
        error: 'কিছু ভুল হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
      },
      'te': {
        greeting: 'నమస్కారం! నేను మార్కెట్ ధరలలో మీకు సహాయం చేయగలను. దయచేసి పంట మరియు మార్కెట్ పేరు చెప్పండి.',
        listening: 'నేను వింటున్నాను...',
        processing: 'మీ సమాచారం కోసం వెతుకుతున్నాను...',
        ready: 'నేను సిద్ధంగా ఉన్నాను. మీరు ఏమి తెలుసుకోవాలనుకుంటున్నారు?',
        error: 'ఏదో తప్పు జరిగింది. దయచేసి మళ్లీ ప్రయత్నించండి.'
      },
      'mr': {
        greeting: 'नमस्कार! मी मंडी किंमतींमध्ये तुमची मदत करू शकतो. कृपया पीक आणि मंडीचे नाव सांगा.',
        listening: 'मी ऐकत आहे...',
        processing: 'तुमची माहिती शोधत आहे...',
        ready: 'मी तयार आहे. तुम्हाला काय जाणून घ्यायचे आहे?',
        error: 'काहीतरी चूक झाली आहे. कृपया पुन्हा प्रयत्न करा.'
      }
    };

    return templates[this.state.language] || templates['hi'];
  }

  private getFollowUpTemplates() {
    const templates: Record<string, any> = {
      'hi': {
        afterPrice: 'क्या आपको कोई और जानकारी चाहिए? या कोई खरीदार का ऑफर है जिसके बारे में सलाह चाहिए?',
        afterNegotiation: 'क्या आपको कोई और मदद चाहिए? आप दूसरी फसल के बारे में भी पूछ सकते हैं।'
      },
      'en': {
        afterPrice: 'Do you need any other information? Or do you have a buyer\'s offer that you need advice on?',
        afterNegotiation: 'Do you need any other help? You can also ask about other crops.'
      },
      'ta': {
        afterPrice: 'உங்களுக்கு வேறு ஏதேனும் தகவல் தேவையா? அல்லது ஏதேனும் வாங்குபவரின் சலுகை உள்ளதா அதற்கு ஆலோசனை தேவையா?',
        afterNegotiation: 'உங்களுக்கு வேறு ஏதேனும் உதவி தேவையா? நீங்கள் மற்ற பயிர்களைப் பற்றியும் கேட்கலாம்.'
      },
      'bn': {
        afterPrice: 'আপনার কি অন্য কোনো তথ্য দরকার? বা কোনো ক্রেতার অফার আছে যার বিষয়ে পরামর্শ দরকার?',
        afterNegotiation: 'আপনার কি অন্য কোনো সাহায্য দরকার? আপনি অন্য ফসল সম্পর্কেও জিজ্ঞাসা করতে পারেন।'
      },
      'te': {
        afterPrice: 'మీకు వేరే ఏదైనా సమాచారం కావాలా? లేదా కొనుగోలుదారుడి ఆఫర్ గురించి సలహా కావాలా?',
        afterNegotiation: 'మీకు వేరే ఏదైనా సహాయం కావాలా? మీరు ఇతర పంటల గురించి కూడా అడగవచ్చు.'
      },
      'mr': {
        afterPrice: 'तुम्हाला आणखी काही माहिती हवी आहे का? किंवा खरेदीदाराच्या ऑफरबद्दल सल्ला हवा आहे का?',
        afterNegotiation: 'तुम्हाला आणखी काही मदत हवी आहे का? तुम्ही इतर पिकांबद्दल देखील विचारू शकता.'
      }
    };

    return templates[this.state.language] || templates['hi'];
  }

  private getClarificationTemplates() {
    const templates: Record<string, any> = {
      'hi': {
        general: 'मुझे समझने में समस्या हुई। कृपया स्पष्ट रूप से फसल और मंडी का नाम बताएं।',
        crop: 'कृपया फसल का नाम बताएं।',
        mandi: 'कृपया मंडी का नाम बताएं।',
        cropAndMandi: 'कृपया फसल और मंडी दोनों का नाम बताएं।',
        lowConfidence: 'मुझे पूरी तरह समझ नहीं आया। कृपया फिर से बोलें।'
      },
      'en': {
        general: 'I had trouble understanding. Please clearly state the crop and mandi name.',
        crop: 'Please tell me the crop name.',
        mandi: 'Please tell me the mandi name.',
        cropAndMandi: 'Please tell me both crop and mandi names.',
        lowConfidence: 'I didn\'t fully understand. Please speak again.'
      },
      'ta': {
        general: 'எனக்கு புரிந்துகொள்வதில் சிக்கல் ஏற்பட்டது. தயவுசெய்து பயிர் மற்றும் மண்டி பெயரை தெளிவாகச் சொல்லுங்கள்.',
        crop: 'தயவுசெய்து பயிரின் பெயரைச் சொல்லுங்கள்.',
        mandi: 'தயவுசெய்து மண்டி பெயரைச் சொல்லுங்கள்.',
        cropAndMandi: 'தயவுசெய்து பயிர் மற்றும் மண்டி இரண்டின் பெயரையும் சொல்லுங்கள்.',
        lowConfidence: 'எனக்கு முழுமையாக புரியவில்லை. தயவுசெய்து மீண்டும் பேசுங்கள்.'
      },
      'bn': {
        general: 'আমার বুঝতে সমস্যা হয়েছে। অনুগ্রহ করে স্পষ্টভাবে ফসল এবং মান্ডির নাম বলুন।',
        crop: 'অনুগ্রহ করে ফসলের নাম বলুন।',
        mandi: 'অনুগ্রহ করে মান্ডির নাম বলুন।',
        cropAndMandi: 'অনুগ্রহ করে ফসল এবং মান্ডি উভয়ের নাম বলুন।',
        lowConfidence: 'আমি পুরোপুরি বুঝতে পারিনি। অনুগ্রহ করে আবার বলুন।'
      },
      'te': {
        general: 'నాకు అర్థం చేసుకోవడంలో సమస్య వచ్చింది. దయచేసి పంట మరియు మార్కెట్ పేరు స్పష్టంగా చెప్పండి.',
        crop: 'దయచేసి పంట పేరు చెప్పండి.',
        mandi: 'దయచేసి మార్కెట్ పేరు చెప్పండి.',
        cropAndMandi: 'దయచేసి పంట మరియు మార్కెట్ రెండు పేర్లు చెప్పండి.',
        lowConfidence: 'నాకు పూర్తిగా అర్థం కాలేదు. దయచేసి మళ్లీ మాట్లాడండి.'
      },
      'mr': {
        general: 'मला समजण्यात अडचण आली आहे. कृपया पीक आणि मंडीचे नाव स्पष्टपणे सांगा.',
        crop: 'कृपया पिकाचे नाव सांगा.',
        mandi: 'कृपया मंडीचे नाव सांगा.',
        cropAndMandi: 'कृपया पीक आणि मंडी दोन्हीची नावे सांगा.',
        lowConfidence: 'मला पूर्णपणे समजले नाही. कृपया पुन्हा बोला.'
      }
    };

    return templates[this.state.language] || templates['hi'];
  }

  private getErrorRecoveryTemplates() {
    const templates: Record<string, any> = {
      'hi': {
        network: 'नेटवर्क की समस्या है। कृपया कुछ देर बाद कोशिश करें।',
        speech: 'आवाज समझने में समस्या हुई। कृपया धीरे और स्पष्ट रूप से बोलें।',
        generic: 'कुछ गलत हुआ है। कृपया फिर से कोशिश करें।'
      },
      'en': {
        network: 'Network problem. Please try again later.',
        speech: 'Speech recognition problem. Please speak slowly and clearly.',
        generic: 'Something went wrong. Please try again.'
      },
      'ta': {
        network: 'நெட்வொர்க் பிரச்சனை. தயவுசெய்து பின்னர் முயற்சிக்கவும்.',
        speech: 'பேச்சு அடையாளம் காணுவதில் சிக்கல். தயவுசெய்து மெதுவாகவும் தெளிவாகவும் பேசுங்கள்.',
        generic: 'ஏதோ தவறு நடந்துள்ளது. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.'
      },
      'bn': {
        network: 'নেটওয়ার্ক সমস্যা। অনুগ্রহ করে পরে চেষ্টা করুন।',
        speech: 'কণ্ঠস্বর চিনতে সমস্যা হয়েছে। অনুগ্রহ করে ধীরে এবং স্পষ্টভাবে বলুন।',
        generic: 'কিছু ভুল হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
      },
      'te': {
        network: 'నెట్‌వర్క్ సమస్య. దయచేసి తర్వాత ప్రయత్నించండి.',
        speech: 'మాట గుర్తింపులో సమస్య. దయచేసి నెమ్మదిగా మరియు స్పష్టంగా మాట్లాడండి.',
        generic: 'ఏదో తప్పు జరిగింది. దయచేసి మళ్లీ ప్రయత్నించండి.'
      },
      'mr': {
        network: 'नेटवर्क समस्या. कृपया नंतर प्रयत्न करा.',
        speech: 'आवाज ओळखण्यात समस्या. कृपया हळू आणि स्पष्टपणे बोला.',
        generic: 'काहीतरी चूक झाली आहे. कृपया पुन्हा प्रयत्न करा.'
      }
    };

    return templates[this.state.language] || templates['hi'];
  }

  private getResetTemplates() {
    const templates: Record<string, any> = {
      'hi': {
        suggestion: 'बहुत सारी समस्याएं हो रही हैं। क्या आप नई शुरुआत करना चाहते हैं?'
      },
      'en': {
        suggestion: 'Too many problems are occurring. Would you like to start fresh?'
      },
      'ta': {
        suggestion: 'பல சிக்கல்கள் ஏற்பட்டுக்கொண்டிருக்கின்றன. நீங்கள் புதிதாக தொடங்க விரும்புகிறீர்களா?'
      },
      'bn': {
        suggestion: 'অনেক সমস্যা হচ্ছে। আপনি কি নতুন করে শুরু করতে চান?'
      },
      'te': {
        suggestion: 'చాలా సమస్యలు వస్తున్నాయి. మీరు కొత్తగా ప్రారంభించాలనుకుంటున్నారా?'
      },
      'mr': {
        suggestion: 'बरेच प्रश्न येत आहेत. तुम्हाला नव्याने सुरुवात करायची आहे का?'
      }
    };

    return templates[this.state.language] || templates['hi'];
  }
}