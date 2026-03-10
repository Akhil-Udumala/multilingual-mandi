import type { SupportedLanguage } from '../types/voice';
import type { PriceData } from '../types/price';
import type { ParsedQuery } from '../types/nlp';
import type { NegotiationAdvice } from '../types/ai';

export interface VoiceResponseFormatter {
  formatPriceResponse(query: ParsedQuery, priceData: PriceData, language: SupportedLanguage): string;
  formatNegotiationResponse(advice: NegotiationAdvice, language: SupportedLanguage): string;
  formatErrorResponse(error: string, language: SupportedLanguage): string;
  formatNumberInHindi(number: number): string;
  formatNumberInLanguage(number: number, language: SupportedLanguage): string;
  formatCurrencyInHindi(amount: number): string;
  formatCurrencyInLanguage(amount: number, language: SupportedLanguage): string;
}

export class VoiceResponseService implements VoiceResponseFormatter {
  
  /**
   * Format price information for voice synthesis
   */
  formatPriceResponse(query: ParsedQuery, priceData: PriceData, language: SupportedLanguage): string {
    const templates = this.getPriceResponseTemplates(language);
    const cropName = this.getCropNameInLanguage(query.crop || 'unknown', language);
    const mandiName = this.getMandiNameInLanguage(query.mandi || 'unknown', language);
    
    let response = templates.basic
      .replace('{crop}', cropName)
      .replace('{mandi}', mandiName)
      .replace('{price}', this.formatPriceInLanguage(priceData.modal, language))
      .replace('{unit}', this.getUnitInLanguage(priceData.unit, language));

    // Add trend information if available
    if (priceData.trend) {
      const trendText = this.formatTrendInLanguage(priceData.trend, language);
      response += ` ${templates.trend.replace('{trend}', trendText)}`;
    }

    // Add price range information
    if (priceData.minimum && priceData.maximum) {
      const rangeText = templates.range
        .replace('{min}', this.formatPriceInLanguage(priceData.minimum, language))
        .replace('{max}', this.formatPriceInLanguage(priceData.maximum, language));
      response += ` ${rangeText}`;
    }

    return this.optimizeForSpeech(response, language);
  }

  /**
   * Format negotiation advice for voice synthesis
   */
  formatNegotiationResponse(advice: NegotiationAdvice, language: SupportedLanguage): string {
    const templates = this.getNegotiationTemplates(language);
    
    let response = templates[advice.action] || templates.negotiate;
    response = response.replace('{message}', advice.message);
    
    if (advice.counterOffer) {
      response = response.replace('{counterOffer}', this.formatPriceInLanguage(advice.counterOffer, language));
    }

    // Add reasoning if available
    if (advice.reasoning && advice.reasoning.length > 0) {
      const reasoningText = this.formatReasoningInLanguage(advice.reasoning, language);
      response += ` ${reasoningText}`;
    }

    return this.optimizeForSpeech(response, language);
  }

  /**
   * Format error messages for voice synthesis
   */
  formatErrorResponse(error: string, language: SupportedLanguage): string {
    const templates = this.getErrorTemplates(language);
    
    // Map common errors to user-friendly messages
    if (error.includes('network') || error.includes('connection')) {
      return templates.network;
    } else if (error.includes('recognition') || error.includes('speech')) {
      return templates.speech;
    } else if (error.includes('not found') || error.includes('invalid')) {
      return templates.notFound;
    } else {
      return templates.generic.replace('{error}', error);
    }
  }

  /**
   * Convert numbers to Hindi pronunciation
   */
  formatNumberInHindi(number: number): string {
    if (number === 0) return 'शून्य';
    
    const ones = ['', 'एक', 'दो', 'तीन', 'चार', 'पांच', 'छह', 'सात', 'आठ', 'नौ'];
    const teens = ['दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस'];
    const tens = ['', '', 'बीस', 'तीस', 'चालीस', 'पचास', 'साठ', 'सत्तर', 'अस्सी', 'नब्बे'];
    const hundreds = 'सौ';
    const thousands = 'हजार';
    const lakhs = 'लाख';
    const crores = 'करोड़';

    if (number < 0) {
      return 'माइनस ' + this.formatNumberInHindi(Math.abs(number));
    }

    if (number < 10) {
      return ones[number];
    }

    if (number < 20) {
      return teens[number - 10];
    }

    if (number < 100) {
      const ten = Math.floor(number / 10);
      const one = number % 10;
      return tens[ten] + (one > 0 ? ' ' + ones[one] : '');
    }

    if (number < 1000) {
      const hundred = Math.floor(number / 100);
      const remainder = number % 100;
      return ones[hundred] + ' ' + hundreds + (remainder > 0 ? ' ' + this.formatNumberInHindi(remainder) : '');
    }

    if (number < 100000) {
      const thousand = Math.floor(number / 1000);
      const remainder = number % 1000;
      return this.formatNumberInHindi(thousand) + ' ' + thousands + (remainder > 0 ? ' ' + this.formatNumberInHindi(remainder) : '');
    }

    if (number < 10000000) {
      const lakh = Math.floor(number / 100000);
      const remainder = number % 100000;
      return this.formatNumberInHindi(lakh) + ' ' + lakhs + (remainder > 0 ? ' ' + this.formatNumberInHindi(remainder) : '');
    }

    const crore = Math.floor(number / 10000000);
    const remainder = number % 10000000;
    return this.formatNumberInHindi(crore) + ' ' + crores + (remainder > 0 ? ' ' + this.formatNumberInHindi(remainder) : '');
  }

  /**
   * Convert numbers to Tamil pronunciation
   */
  formatNumberInTamil(number: number): string {
    if (number === 0) return 'பூஜ்யம்';
    
    const ones = ['', 'ஒன்று', 'இரண்டு', 'மூன்று', 'நான்கு', 'ஐந்து', 'ஆறு', 'ஏழு', 'எட்டு', 'ஒன்பது'];
    const teens = ['பத்து', 'பதினொன்று', 'பன்னிரண்டு', 'பதின்மூன்று', 'பதினான்கு', 'பதினைந்து', 'பதினாறு', 'பதினேழு', 'பதினெட்டு', 'பத்தொன்பது'];
    const tens = ['', '', 'இருபது', 'முப்பது', 'நாற்பது', 'ஐம்பது', 'அறுபது', 'எழுபது', 'எண்பது', 'தொண்ணூறு'];
    const hundreds = 'நூறு';
    const thousands = 'ஆயிரம்';
    const lakhs = 'லட்சம்';

    if (number < 0) {
      return 'மைனஸ் ' + this.formatNumberInTamil(Math.abs(number));
    }

    if (number < 10) {
      return ones[number];
    }

    if (number < 20) {
      return teens[number - 10];
    }

    if (number < 100) {
      const ten = Math.floor(number / 10);
      const one = number % 10;
      return tens[ten] + (one > 0 ? ' ' + ones[one] : '');
    }

    if (number < 1000) {
      const hundred = Math.floor(number / 100);
      const remainder = number % 100;
      return ones[hundred] + ' ' + hundreds + (remainder > 0 ? ' ' + this.formatNumberInTamil(remainder) : '');
    }

    if (number < 100000) {
      const thousand = Math.floor(number / 1000);
      const remainder = number % 1000;
      return this.formatNumberInTamil(thousand) + ' ' + thousands + (remainder > 0 ? ' ' + this.formatNumberInTamil(remainder) : '');
    }

    const lakh = Math.floor(number / 100000);
    const remainder = number % 100000;
    return this.formatNumberInTamil(lakh) + ' ' + lakhs + (remainder > 0 ? ' ' + this.formatNumberInTamil(remainder) : '');
  }

  /**
   * Convert numbers to Telugu pronunciation
   */
  formatNumberInTelugu(number: number): string {
    if (number === 0) return 'శూన్యం';
    
    const ones = ['', 'ఒకటి', 'రెండు', 'మూడు', 'నాలుగు', 'ఐదు', 'ఆరు', 'ఏడు', 'ఎనిమిది', 'తొమ్మిది'];
    const teens = ['పది', 'పదకొండు', 'పన్నెండు', 'పదమూడు', 'పద్నాలుగు', 'పదిహేను', 'పదహారు', 'పదిహేడు', 'పదిఎనిమిది', 'పందొమ్మిది'];
    const tens = ['', '', 'ఇరవై', 'ముప్పై', 'నలభై', 'యాభై', 'అరవై', 'డెబ్బై', 'ఎనభై', 'తొంభై'];
    const hundreds = 'వంద';
    const thousands = 'వేలు';
    const lakhs = 'లక్ష';

    if (number < 0) {
      return 'మైనస్ ' + this.formatNumberInTelugu(Math.abs(number));
    }

    if (number < 10) {
      return ones[number];
    }

    if (number < 20) {
      return teens[number - 10];
    }

    if (number < 100) {
      const ten = Math.floor(number / 10);
      const one = number % 10;
      return tens[ten] + (one > 0 ? ' ' + ones[one] : '');
    }

    if (number < 1000) {
      const hundred = Math.floor(number / 100);
      const remainder = number % 100;
      return ones[hundred] + ' ' + hundreds + (remainder > 0 ? ' ' + this.formatNumberInTelugu(remainder) : '');
    }

    if (number < 100000) {
      const thousand = Math.floor(number / 1000);
      const remainder = number % 1000;
      return this.formatNumberInTelugu(thousand) + ' ' + thousands + (remainder > 0 ? ' ' + this.formatNumberInTelugu(remainder) : '');
    }

    const lakh = Math.floor(number / 100000);
    const remainder = number % 100000;
    return this.formatNumberInTelugu(lakh) + ' ' + lakhs + (remainder > 0 ? ' ' + this.formatNumberInTelugu(remainder) : '');
  }

  /**
   * Convert numbers to Marathi pronunciation
   */
  formatNumberInMarathi(number: number): string {
    if (number === 0) return 'शून्य';
    
    const ones = ['', 'एक', 'दोन', 'तीन', 'चार', 'पाच', 'सहा', 'सात', 'आठ', 'नऊ'];
    const teens = ['दहा', 'अकरा', 'बारा', 'तेरा', 'चौदा', 'पंधरा', 'सोळा', 'सतरा', 'अठरा', 'एकोणीस'];
    const tens = ['', '', 'वीस', 'तीस', 'चाळीस', 'पन्नास', 'साठ', 'सत्तर', 'ऐंशी', 'नव्वद'];
    const hundreds = 'शंभर';
    const thousands = 'हजार';
    const lakhs = 'लाख';

    if (number < 0) {
      return 'मायनस ' + this.formatNumberInMarathi(Math.abs(number));
    }

    if (number < 10) {
      return ones[number];
    }

    if (number < 20) {
      return teens[number - 10];
    }

    if (number < 100) {
      const ten = Math.floor(number / 10);
      const one = number % 10;
      return tens[ten] + (one > 0 ? ' ' + ones[one] : '');
    }

    if (number < 1000) {
      const hundred = Math.floor(number / 100);
      const remainder = number % 100;
      return ones[hundred] + ' ' + hundreds + (remainder > 0 ? ' ' + this.formatNumberInMarathi(remainder) : '');
    }

    if (number < 100000) {
      const thousand = Math.floor(number / 1000);
      const remainder = number % 1000;
      return this.formatNumberInMarathi(thousand) + ' ' + thousands + (remainder > 0 ? ' ' + this.formatNumberInMarathi(remainder) : '');
    }

    const lakh = Math.floor(number / 100000);
    const remainder = number % 100000;
    return this.formatNumberInMarathi(lakh) + ' ' + lakhs + (remainder > 0 ? ' ' + this.formatNumberInMarathi(remainder) : '');
  }

  private formatNumberInBengali(number: number): string {
    if (number === 0) return 'শূন্য';
    
    const ones = ['', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়'];
    const teens = ['দশ', 'এগারো', 'বারো', 'তেরো', 'চৌদ্দ', 'পনেরো', 'ষোলো', 'সতেরো', 'আঠারো', 'উনিশ'];
    const tens = ['', '', 'বিশ', 'ত্রিশ', 'চল্লিশ', 'পঞ্চাশ', 'ষাট', 'সত্তর', 'আশি', 'নব্বই'];
    const hundreds = 'শত';
    const thousands = 'হাজার';
    const lakhs = 'লাখ';

    if (number < 0) {
      return 'মাইনাস ' + this.formatNumberInBengali(Math.abs(number));
    }

    if (number < 10) {
      return ones[number];
    }

    if (number < 20) {
      return teens[number - 10];
    }

    if (number < 100) {
      const ten = Math.floor(number / 10);
      const one = number % 10;
      return tens[ten] + (one > 0 ? ' ' + ones[one] : '');
    }

    if (number < 1000) {
      const hundred = Math.floor(number / 100);
      const remainder = number % 100;
      return ones[hundred] + ' ' + hundreds + (remainder > 0 ? ' ' + this.formatNumberInBengali(remainder) : '');
    }

    if (number < 100000) {
      const thousand = Math.floor(number / 1000);
      const remainder = number % 1000;
      return this.formatNumberInBengali(thousand) + ' ' + thousands + (remainder > 0 ? ' ' + this.formatNumberInBengali(remainder) : '');
    }

    const lakh = Math.floor(number / 100000);
    const remainder = number % 100000;
    return this.formatNumberInBengali(lakh) + ' ' + lakhs + (remainder > 0 ? ' ' + this.formatNumberInBengali(remainder) : '');
  }

  /**
   * Format number in any supported language
   */
  formatNumberInLanguage(number: number, language: SupportedLanguage): string {
    switch (language) {
      case 'hi':
        return this.formatNumberInHindi(number);
      case 'ta':
        return this.formatNumberInTamil(number);
      case 'te':
        return this.formatNumberInTelugu(number);
      case 'mr':
        return this.formatNumberInMarathi(number);
      case 'bn':
        return this.formatNumberInBengali(number);
      case 'en':
      default:
        return number.toString();
    }
  }

  /**
   * Format currency amounts in Hindi
   */
  formatCurrencyInHindi(amount: number): string {
    const numberText = this.formatNumberInHindi(amount);
    return `${numberText} रुपये`;
  }

  /**
   * Format currency in any supported language
   */
  formatCurrencyInLanguage(amount: number, language: SupportedLanguage): string {
    const numberText = this.formatNumberInLanguage(amount, language);
    
    switch (language) {
      case 'hi':
        return `${numberText} रुपये`;
      case 'ta':
        return `${numberText} ரூபாய்`;
      case 'te':
        return `${numberText} రూపాయలు`;
      case 'mr':
        return `${numberText} रुपये`;
      case 'bn':
        return `${numberText} টাকা`;
      case 'en':
      default:
        return `₹${numberText}`;
    }
  }

  /**
   * Format price in the specified language
   */
  private formatPriceInLanguage(price: number, language: SupportedLanguage): string {
    return this.formatCurrencyInLanguage(price, language);
  }

  /**
   * Get crop name in the specified language
   */
  private getCropNameInLanguage(cropId: string, language: SupportedLanguage): string {
    const cropNames: Record<string, Record<SupportedLanguage, string>> = {
      'tomato': {
        'hi': 'टमाटर',
        'en': 'tomato',
        'ta': 'தக்காளி',
        'te': 'టమాటో',
        'mr': 'टमाटर',
        'bn': 'টমেটো'
      },
      'onion': {
        'hi': 'प्याज',
        'en': 'onion',
        'ta': 'வெங்காயம்',
        'te': 'ఉల్లిపాయ',
        'mr': 'कांदा',
        'bn': 'পেঁয়াজ'
      },
      'potato': {
        'hi': 'आलू',
        'en': 'potato',
        'ta': 'உருளைக்கிழங்கு',
        'te': 'బంగాళాదుంప',
        'mr': 'बटाटा',
        'bn': 'আলু'
      },
      'wheat': {
        'hi': 'गेहूं',
        'en': 'wheat',
        'ta': 'கோதுமை',
        'te': 'గోధుమ',
        'mr': 'गहू',
        'bn': 'গম'
      },
      'rice': {
        'hi': 'चावल',
        'en': 'rice',
        'ta': 'அரிசி',
        'te': 'బియ్యం',
        'mr': 'तांदूळ',
        'bn': 'চাল'
      }
    };

    return cropNames[cropId]?.[language] || cropId;
  }

  /**
   * Get mandi name in the specified language
   */
  private getMandiNameInLanguage(mandiId: string, language: SupportedLanguage): string {
    const mandiNames: Record<string, Record<SupportedLanguage, string>> = {
      'azadpur': {
        'hi': 'आजादपुर',
        'en': 'Azadpur',
        'ta': 'ஆசாத்பூர்',
        'te': 'ఆజాద్‌పూర్',
        'mr': 'आझादपूर',
        'bn': 'আজাদপুর'
      },
      'vashi': {
        'hi': 'वाशी',
        'en': 'Vashi',
        'ta': 'வாஷி',
        'te': 'వాషి',
        'mr': 'वाशी',
        'bn': 'বাশি'
      },
      'koyambedu': {
        'hi': 'कोयंबेडु',
        'en': 'Koyambedu',
        'ta': 'கோயம்பேடு',
        'te': 'కోయంబేడు',
        'mr': 'कोयंबेडू',
        'bn': 'কোয়াম্বেদু'
      }
    };

    return mandiNames[mandiId]?.[language] || mandiId;
  }

  /**
   * Get unit name in the specified language
   */
  private getUnitInLanguage(unit: string, language: SupportedLanguage): string {
    const unitNames: Record<string, Record<SupportedLanguage, string>> = {
      'quintal': {
        'hi': 'क्विंटल',
        'en': 'quintal',
        'ta': 'குவிண்டல்',
        'te': 'క్వింటల్',
        'mr': 'क्विंटल',
        'bn': 'কুইন্টাল'
      },
      'kg': {
        'hi': 'किलो',
        'en': 'kg',
        'ta': 'கிலோ',
        'te': 'కిలో',
        'mr': 'किलो',
        'bn': 'কেজি'
      }
    };

    return unitNames[unit]?.[language] || unit;
  }

  /**
   * Format trend information in the specified language
   */
  private formatTrendInLanguage(trend: string, language: SupportedLanguage): string {
    const trendTemplates: Record<SupportedLanguage, Record<string, string>> = {
      'hi': {
        'up': 'भाव बढ़ रहा है',
        'down': 'भाव गिर रहा है',
        'stable': 'भाव स्थिर है'
      },
      'en': {
        'up': 'prices are rising',
        'down': 'prices are falling',
        'stable': 'prices are stable'
      },
      'ta': {
        'up': 'விலை அதிகரித்துக்கொண்டிருக்கிறது',
        'down': 'விலை குறைந்துக்கொண்டிருக்கிறது',
        'stable': 'விலைகள் நிலையாக உள்ளன'
      },
      'te': {
        'up': 'ధరలు పెరుగుతున్నాయి',
        'down': 'ధరలు తగ్గుతున్నాయి',
        'stable': 'ధరలు స్థిరంగా ఉన్నాయి'
      },
      'mr': {
        'up': 'किंमती वाढत आहेत',
        'down': 'किंमती कमी होत आहेत',
        'stable': 'किंमती स्थिर आहेत'
      },
      'bn': {
        'up': 'দাম বাড়ছে',
        'down': 'দাম কমছে',
        'stable': 'দাম স্থিতিশীল'
      }
    };

    return trendTemplates[language]?.[trend] || trend;
  }

  /**
   * Format reasoning text in the specified language
   */
  private formatReasoningInLanguage(reasoning: string[], language: SupportedLanguage): string {
    const templates: Record<SupportedLanguage, string> = {
      'hi': 'कारण: {reasons}',
      'en': 'Reason: {reasons}',
      'ta': 'காரணம்: {reasons}',
      'te': 'కారణం: {reasons}',
      'mr': 'कारण: {reasons}',
      'bn': 'কারণ: {reasons}'
    };

    const reasonText = reasoning.join(', ');
    return templates[language].replace('{reasons}', reasonText);
  }

  /**
   * Get price response templates for each language
   */
  private getPriceResponseTemplates(language: SupportedLanguage) {
    const templates: Record<SupportedLanguage, any> = {
      'hi': {
        basic: '{mandi} में {crop} का आज का भाव {price} प्रति {unit} है।',
        trend: '{trend}।',
        range: 'आज का रेंज {min} से {max} तक है।'
      },
      'en': {
        basic: 'Today\'s rate for {crop} in {mandi} is {price} per {unit}.',
        trend: '{trend}.',
        range: 'Today\'s range is {min} to {max}.'
      },
      'ta': {
        basic: '{mandi} இல் {crop} இன் இன்றைய விலை {price} ஒரு {unit} க்கு.',
        trend: '{trend}.',
        range: 'இன்றைய வரம்பு {min} முதல் {max} வரை.'
      },
      'te': {
        basic: '{mandi} లో {crop} యొక్క నేటి ధర {price} ప్రతి {unit} కు.',
        trend: '{trend}.',
        range: 'నేటి పరిధి {min} నుండి {max} వరకు.'
      },
      'mr': {
        basic: '{mandi} मध्ये {crop} चा आजचा दर {price} प्रति {unit} आहे.',
        trend: '{trend}.',
        range: 'आजची श्रेणी {min} ते {max} पर्यंत आहे.'
      },
      'bn': {
        basic: '{mandi} এ {crop} এর আজকের দাম {price} প্রতি {unit}।',
        trend: '{trend}।',
        range: 'আজকের রেঞ্জ {min} থেকে {max} পর্যন্ত।'
      }
    };

    return templates[language] || templates['hi'];
  }

  /**
   * Get negotiation response templates for each language
   */
  private getNegotiationTemplates(language: SupportedLanguage) {
    const templates: Record<SupportedLanguage, any> = {
      'hi': {
        accept: 'यह अच्छा ऑफर है। {message}',
        counter: 'मैं {counterOffer} का काउंटर ऑफर सुझाता हूं। {message}',
        reject: 'यह ऑफर बहुत कम है। {message}',
        negotiate: 'आप बातचीत कर सकते हैं। {message}'
      },
      'en': {
        accept: 'This is a good offer. {message}',
        counter: 'I suggest a counter-offer of {counterOffer}. {message}',
        reject: 'This offer is too low. {message}',
        negotiate: 'You can negotiate. {message}'
      },
      'ta': {
        accept: 'இது நல்ல சலுகை. {message}',
        counter: 'நான் {counterOffer} ரூபாய் எதிர் சலுகையை பரிந்துரைக்கிறேன். {message}',
        reject: 'இந்த சலுகை மிகவும் குறைவு. {message}',
        negotiate: 'நீங்கள் பேச்சுவார்த்தை நடத்தலாம். {message}'
      },
      'te': {
        accept: 'ఇది మంచి ఆఫర్. {message}',
        counter: 'నేను {counterOffer} రూపాయల కౌంటర్ ఆఫర్ సూచిస్తున్నాను. {message}',
        reject: 'ఈ ఆఫర్ చాలా తక్కువ. {message}',
        negotiate: 'మీరు చర్చలు జరపవచ్చు. {message}'
      },
      'mr': {
        accept: 'हा चांगला ऑफर आहे. {message}',
        counter: 'मी {counterOffer} रुपयांचा काउंटर ऑफर सुचवतो. {message}',
        reject: 'हा ऑफर खूप कमी आहे. {message}',
        negotiate: 'तुम्ही वाटाघाटी करू शकता. {message}'
      },
      'bn': {
        accept: 'এটি একটি ভাল অফার। {message}',
        counter: 'আমি {counterOffer} এর কাউন্টার অফার সুপারিশ করি। {message}',
        reject: 'এই অফারটি খুবই কম। {message}',
        negotiate: 'আপনি দরদাম করতে পারেন। {message}'
      }
    };

    return templates[language] || templates['hi'];
  }

  /**
   * Get error message templates for each language
   */
  private getErrorTemplates(language: SupportedLanguage) {
    const templates: Record<SupportedLanguage, any> = {
      'hi': {
        network: 'नेटवर्क की समस्या है। कृपया बाद में कोशिश करें।',
        speech: 'आवाज समझने में समस्या हुई। कृपया फिर से बोलें।',
        notFound: 'यह जानकारी उपलब्ध नहीं है। कृपया दूसरी फसल या मंडी की कोशिश करें।',
        generic: 'कुछ गलत हुआ है। {error}'
      },
      'en': {
        network: 'Network problem. Please try again later.',
        speech: 'Could not understand speech. Please speak again.',
        notFound: 'Information not available. Please try another crop or mandi.',
        generic: 'Something went wrong. {error}'
      },
      'ta': {
        network: 'நெட்வொர்க் பிரச்சனை. தயவுசெய்து பின்னர் முயற்சிக்கவும்.',
        speech: 'பேச்சு அடையாளம் காணுவதில் சிக்கல். தயவுசெய்து மீண்டும் பேசுங்கள்.',
        notFound: 'இந்த தகவல் கிடைக்கவில்லை. தயவுசெய்து வேறு பயிர் அல்லது மண்டியை முயற்சிக்கவும்.',
        generic: 'ஏதோ தவறு நடந்துள்ளது. {error}'
      },
      'te': {
        network: 'నెట్‌వర్క్ సమస్య. దయచేసి తర్వాత ప్రయత్నించండి.',
        speech: 'మాట గుర్తింపులో సమస్య. దయచేసి మళ్లీ మాట్లాడండి.',
        notFound: 'ఈ సమాచారం అందుబాటులో లేదు. దయచేసి వేరే పంట లేదా మార్కెట్ ప్రయత్నించండి.',
        generic: 'ఏదో తప్పు జరిగింది. {error}'
      },
      'mr': {
        network: 'नेटवर्क समस्या. कृपया नंतर प्रयत्न करा.',
        speech: 'आवाज ओळखण्यात समस्या. कृपया पुन्हा बोला.',
        notFound: 'ही माहिती उपलब्ध नाही. कृपया दुसरे पीक किंवा मंडी प्रयत्न करा.',
        generic: 'काहीतरी चूक झाली आहे. {error}'
      },
      'bn': {
        network: 'নেটওয়ার্ক সমস্যা। অনুগ্রহ করে পরে চেষ্টা করুন।',
        speech: 'কণ্ঠস্বর বুঝতে সমস্যা হয়েছে। অনুগ্রহ করে আবার বলুন।',
        notFound: 'এই তথ্য উপলব্ধ নেই। অনুগ্রহ করে অন্য ফসল বা মান্ডি চেষ্টা করুন।',
        generic: 'কিছু ভুল হয়েছে। {error}'
      }
    };

    return templates[language] || templates['hi'];
  }

  /**
   * Optimize text for speech synthesis
   */
  private optimizeForSpeech(text: string, _language: SupportedLanguage): string {
    // Remove special characters that might cause issues with TTS
    let optimized = text.replace(/[^\w\s\u0900-\u097F\u0A00-\u0A7F\u0980-\u09FF।,.-]/g, '');
    
    // Add pauses for better speech flow
    optimized = optimized.replace(/\./g, '।');
    optimized = optimized.replace(/,/g, ', ');
    
    // Ensure proper spacing
    optimized = optimized.replace(/\s+/g, ' ').trim();
    
    return optimized;
  }
}