import type { 
  NLPEngine, 
  ParsedQuery, 
  EntityExtractionResult, 
  ExtractedEntity, 
  CropData,
  MandiData
} from '../types/nlp';
import { QueryIntent } from '../types/nlp';
import type { SupportedLanguage } from '../types/voice';

// Import data
import cropsData from '../data/crops.json';
import mandisData from '../data/mandis.json';

export class NLPService implements NLPEngine {
  private crops: CropData[];
  private mandis: MandiData[];
  private priceKeywords: Record<SupportedLanguage, string[]>;
  private negotiationKeywords: Record<SupportedLanguage, string[]>;
  private trendKeywords: Record<SupportedLanguage, string[]>;

  constructor() {
    this.crops = cropsData.crops;
    this.mandis = mandisData.mandis;
    
    // Define intent keywords for different languages
    this.priceKeywords = {
      'hi': ['भाव', 'दाम', 'कीमत', 'रेट', 'प्राइस', 'क्या है', 'कितना', 'बताओ'],
      'en': ['price', 'rate', 'cost', 'what is', 'how much', 'tell me'],
      'ta': ['விலை', 'ரேட்', 'எவ்வளவு', 'என்ன', 'சொல்லுங்கள்', 'தெரிந்துகொள்ள'],
      'te': ['ధర', 'రేటు', 'ఎంత', 'ఏమిటి', 'చెప్పండి', 'తెలుసుకోవాలి'],
      'mr': ['दर', 'किंमत', 'रेट', 'किती', 'काय', 'सांगा'],
      'bn': ['দাম', 'মূল্য', 'রেট', 'কত', 'কি', 'বলো']
    };

    this.negotiationKeywords = {
      'hi': ['मोलभाव', 'बातचीत', 'सौदा', 'डील', 'कम', 'ज्यादा'],
      'en': ['negotiate', 'bargain', 'deal', 'offer', 'less', 'more'],
      'ta': ['பேரம்', 'ஒப்பந்தம்', 'குறைவு', 'அதிகம்', 'பேச்சுவார்த்தை'],
      'te': ['బేరం', 'ఒప్పందం', 'తక్కువ', 'ఎక్కువ', 'చర్చలు'],
      'mr': ['सौदा', 'वाटाघाटी', 'कमी', 'जास्त', 'डील'],
      'bn': ['দরদাম', 'দর', 'কম', 'বেশি']
    };

    this.trendKeywords = {
      'hi': ['ट्रेंड', 'रुझान', 'बढ़ रहा', 'घट रहा', 'कल', 'कैसा चल रहा'],
      'en': ['trend', 'trending', 'going up', 'going down', 'yesterday', 'market trend'],
      'ta': ['ட்ரெண்ட்', 'போக்கு', 'அதிகரித்து', 'குறைந்து', 'நேற்று'],
      'te': ['ట్రెండ్', 'ధోరణి', 'పెరుగుతున్న', 'తగ్గుతున్న', 'నిన్న'],
      'mr': ['ट्रेंड', 'प्रवृत्ती', 'वाढत', 'कमी होत', 'काल'],
      'bn': ['ট্রেন্ড', 'বাড়ছে', 'কমছে']
    };
  }

  normalizeInput(rawInput: string): string {
    return rawInput
      .toLowerCase()
      .trim()
      // Remove extra spaces
      .replace(/\s+/g, ' ')
      // Remove common punctuation
      .replace(/[।,!?\.]/g, ' ')
      .trim();
  }

  parseQuery(transcript: string, language: SupportedLanguage): ParsedQuery {
    const normalizedText = this.normalizeInput(transcript);
    
    console.log(`NLP Debug - Original: "${transcript}"`);
    console.log(`NLP Debug - Normalized: "${normalizedText}"`);
    console.log(`NLP Debug - Language: ${language}`);
    
    // Extract entities
    const entities = this.extractEntities(normalizedText, language);
    
    console.log(`NLP Debug - Extracted crops:`, entities.crops);
    console.log(`NLP Debug - Extracted mandis:`, entities.mandis);
    
    // Determine intent
    const intent = this.determineIntent(normalizedText, language);
    
    console.log(`NLP Debug - Detected intent: ${intent}`);
    
    // Calculate overall confidence
    const confidence = this.calculateConfidence(entities, intent, normalizedText);
    
    console.log(`NLP Debug - Overall confidence: ${confidence}`);
    
    const result = {
      crop: entities.crops.length > 0 ? entities.crops[0].id : null,
      mandi: entities.mandis.length > 0 ? entities.mandis[0].id : null,
      intent,
      confidence,
      originalText: transcript,
      language
    };
    
    console.log(`NLP Debug - Final result:`, result);
    
    return result;
  }

  extractEntities(text: string, language: SupportedLanguage): EntityExtractionResult {
    const extractedCrops = this.extractCrops(text, language);
    const extractedMandis = this.extractMandis(text, language);
    
    // Calculate overall confidence based on entity matches
    const confidence = Math.max(
      extractedCrops.length > 0 ? Math.max(...extractedCrops.map(c => c.confidence)) : 0,
      extractedMandis.length > 0 ? Math.max(...extractedMandis.map(m => m.confidence)) : 0
    );

    return {
      crops: extractedCrops,
      mandis: extractedMandis,
      confidence
    };
  }

  private extractCrops(text: string, language: SupportedLanguage): ExtractedEntity[] {
    const matches: ExtractedEntity[] = [];

    for (const crop of this.crops) {
      const cropNames = this.getCropNames(crop, language);
      
      for (const name of cropNames) {
        const normalizedName = this.normalizeInput(name);
        const confidence = this.calculateMatchConfidence(text, normalizedName);
        
        console.log(`NLP Debug - Checking crop "${name}" (normalized: "${normalizedName}") against text, confidence: ${confidence}`);
        
        if (confidence > 0.2) { // Lowered threshold for crop matching
          const languageKey = this.getLanguageKey(language);
          const displayName = (languageKey && crop.names[languageKey]) || crop.names.english;
          
          matches.push({
            id: crop.id,
            name: typeof displayName === 'string' ? displayName : crop.names.english,
            confidence,
            matchedText: name,
            language
          });
          
          console.log(`NLP Debug - Crop match found: ${crop.id} with confidence ${confidence}`);
        }
      }
    }

    // Sort by confidence and return top matches
    return matches
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 3); // Return top 3 matches
  }

  private extractMandis(text: string, language: SupportedLanguage): ExtractedEntity[] {
    const matches: ExtractedEntity[] = [];

    for (const mandi of this.mandis) {
      const mandiNames = this.getMandiNames(mandi, language);
      
      for (const name of mandiNames) {
        const normalizedName = this.normalizeInput(name);
        const confidence = this.calculateMatchConfidence(text, normalizedName);
        
        console.log(`NLP Debug - Checking mandi "${name}" (normalized: "${normalizedName}") against text, confidence: ${confidence}`);
        
        if (confidence > 0.2) { // Lowered threshold for mandi matching
          const languageKey = this.getLanguageKey(language);
          const displayName = (languageKey && mandi.names[languageKey]) || mandi.names.english;
          
          matches.push({
            id: mandi.id,
            name: typeof displayName === 'string' ? displayName : mandi.names.english,
            confidence,
            matchedText: name,
            language
          });
          
          console.log(`NLP Debug - Mandi match found: ${mandi.id} with confidence ${confidence}`);
        }
      }
    }

    // Sort by confidence and return top matches
    return matches
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 3); // Return top 3 matches
  }

  private getCropNames(crop: CropData, language: SupportedLanguage): string[] {
    const names: string[] = [];
    
    // Add primary name for the language
    const languageKey = this.getLanguageKey(language);
    if (languageKey && crop.names[languageKey]) {
      const name = crop.names[languageKey];
      if (typeof name === 'string') {
        names.push(name);
      }
    }
    
    // Add English name as fallback
    names.push(crop.names.english);
    
    // Add aliases
    names.push(...crop.names.aliases);
    
    return names;
  }

  private getMandiNames(mandi: MandiData, language: SupportedLanguage): string[] {
    const names: string[] = [];
    
    // Add primary name for the language
    const languageKey = this.getLanguageKey(language);
    if (languageKey && mandi.names[languageKey]) {
      const name = mandi.names[languageKey];
      if (typeof name === 'string') {
        names.push(name);
      }
    }
    
    // Add English name as fallback
    names.push(mandi.names.english);
    
    // Add aliases
    names.push(...mandi.names.aliases);
    
    return names;
  }

  private getLanguageKey(language: SupportedLanguage): keyof CropData['names'] | null {
    const languageMap: Record<SupportedLanguage, keyof CropData['names']> = {
      'hi': 'hindi',
      'en': 'english',
      'ta': 'tamil',
      'te': 'telugu',
      'mr': 'marathi',
      'bn': 'bengali'
    };
    return languageMap[language] || null;
  }

  private calculateMatchConfidence(text: string, target: string): number {
    // Normalize characters for better matching (handle ज़/ज variations)
    const normalizedText = this.normalizeCharacters(text);
    const normalizedTarget = this.normalizeCharacters(target);
    
    console.log(`NLP Debug - Matching "${normalizedText}" against "${normalizedTarget}"`);
    
    // Exact match
    if (normalizedText.includes(normalizedTarget)) {
      console.log(`NLP Debug - Exact match found!`);
      return 1.0;
    }

    // Check if target is contained in text (case insensitive)
    if (normalizedText.toLowerCase().includes(normalizedTarget.toLowerCase())) {
      console.log(`NLP Debug - Case-insensitive match found!`);
      return 0.9;
    }

    // Fuzzy matching using simple string similarity
    const similarity = this.calculateStringSimilarity(normalizedText, normalizedTarget);
    console.log(`NLP Debug - String similarity: ${similarity}`);
    
    // Check for partial matches (individual words)
    const textWords = normalizedText.split(' ');
    const targetWords = normalizedTarget.split(' ');
    let partialMatches = 0;
    
    for (const targetWord of targetWords) {
      if (targetWord.length > 2) {
        for (const textWord of textWords) {
          if (textWord.includes(targetWord) || targetWord.includes(textWord)) {
            partialMatches++;
            console.log(`NLP Debug - Partial word match: "${textWord}" ~ "${targetWord}"`);
            break;
          }
        }
      }
    }
    
    const partialScore = targetWords.length > 0 ? partialMatches / targetWords.length : 0;
    console.log(`NLP Debug - Partial score: ${partialScore} (${partialMatches}/${targetWords.length})`);
    
    // Return the best score
    const finalScore = Math.max(similarity, partialScore * 0.7);
    console.log(`NLP Debug - Final confidence: ${finalScore}`);
    
    return finalScore;
  }

  private normalizeCharacters(text: string): string {
    return text
      // Handle ज़/ज variations
      .replace(/ज़/g, 'ज')
      // Handle other common variations
      .replace(/क़/g, 'क')
      .replace(/ख़/g, 'ख')
      .replace(/ग़/g, 'ग')
      .replace(/फ़/g, 'फ');
  }

  private calculateStringSimilarity(str1: string, str2: string): number {
    // Simple Levenshtein distance-based similarity
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) {
      return 1.0;
    }
    
    const distance = this.levenshteinDistance(longer, shorter);
    return (longer.length - distance) / longer.length;
  }

  private levenshteinDistance(str1: string, str2: string): number {
    const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
    
    for (let i = 0; i <= str1.length; i++) {
      matrix[0][i] = i;
    }
    
    for (let j = 0; j <= str2.length; j++) {
      matrix[j][0] = j;
    }
    
    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1, // deletion
          matrix[j - 1][i] + 1, // insertion
          matrix[j - 1][i - 1] + indicator // substitution
        );
      }
    }
    
    return matrix[str2.length][str1.length];
  }

  private determineIntent(text: string, language: SupportedLanguage): QueryIntent {
    const priceScore = this.calculateKeywordScore(text, this.priceKeywords[language]);
    const negotiationScore = this.calculateKeywordScore(text, this.negotiationKeywords[language]);
    const trendScore = this.calculateKeywordScore(text, this.trendKeywords[language]);
    
    const maxScore = Math.max(priceScore, negotiationScore, trendScore);
    
    // Increase threshold to avoid false positives
    if (maxScore < 0.2) {
      return QueryIntent.UNKNOWN;
    }
    
    if (priceScore === maxScore) {
      return QueryIntent.PRICE_CHECK;
    } else if (negotiationScore === maxScore) {
      return QueryIntent.NEGOTIATION_HELP;
    } else {
      return QueryIntent.TREND_ANALYSIS;
    }
  }

  private calculateKeywordScore(text: string, keywords: string[]): number {
    let score = 0;
    let totalKeywords = keywords.length;
    
    for (const keyword of keywords) {
      if (text.includes(keyword.toLowerCase())) {
        score += 1;
      }
    }
    
    return totalKeywords > 0 ? score / totalKeywords : 0;
  }

  private calculateConfidence(entities: EntityExtractionResult, intent: QueryIntent, text: string): number {
    let confidence = 0;
    
    // Entity confidence (40% weight)
    confidence += entities.confidence * 0.4;
    
    // Intent confidence (30% weight)
    const intentConfidence = intent !== QueryIntent.UNKNOWN ? 0.8 : 0.2;
    confidence += intentConfidence * 0.3;
    
    // Text length and completeness (30% weight)
    const textScore = Math.min(text.length / 20, 1.0); // Normalize to text length
    confidence += textScore * 0.3;
    
    return Math.min(confidence, 1.0);
  }
}