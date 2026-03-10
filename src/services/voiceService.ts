import type { VoiceInterface, SupportedLanguage } from '../types/voice';
import { AIService } from './aiService';
import type { PriceData } from '../types/price';
import type { ParsedQuery } from '../types/nlp';
import type { NegotiationAdvice } from '../types/ai';
import '../types/webSpeech.d.ts';

export class VoiceService implements VoiceInterface {
  private recognition: SpeechRecognition | null = null;
  private synthesis: SpeechSynthesis;
  private isCurrentlyListening = false;
  private aiService: AIService;

  constructor() {
    this.synthesis = window.speechSynthesis;
    this.aiService = new AIService();
    this.initializeSpeechRecognition();
  }

  private initializeSpeechRecognition(): void {
    // Check for browser support
    const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      console.warn('Speech Recognition not supported in this browser');
      return;
    }

    this.recognition = new SpeechRecognition();
  }

  private getLanguageCode(language: SupportedLanguage): string {
    const languageMap: Record<SupportedLanguage, string> = {
      'hi': 'hi-IN',
      'en': 'en-US', // Changed from en-IN to en-US for better browser support
      'ta': 'ta-IN',
      'bn': 'bn-IN',
      'te': 'te-IN',
      'mr': 'mr-IN'
    };
    return languageMap[language];
  }

  /**
   * Get available voices for a language
   */
  private getVoiceForLanguage(language: SupportedLanguage): SpeechSynthesisVoice | null {
    const voices = this.synthesis.getVoices();
    const langCode = this.getLanguageCode(language);
    
    console.log(`Looking for voice for language: ${language} (${langCode})`);
    console.log(`Available voices: ${voices.length}`);
    
    // Try to find exact match first
    let voice = voices.find(v => v.lang === langCode);
    if (voice) {
      console.log(`Found exact match: ${voice.name} (${voice.lang})`);
      return voice;
    }
    
    // If no exact match, try language prefix (e.g., 'hi' for 'hi-IN')
    if (!voice) {
      const langPrefix = langCode.split('-')[0];
      voice = voices.find(v => v.lang.startsWith(langPrefix));
      if (voice) {
        console.log(`Found prefix match: ${voice.name} (${voice.lang})`);
        return voice;
      }
    }
    
    // Special handling for specific languages
    if (!voice) {
      switch (language) {
        case 'hi':
          // Look for Hindi voices (sometimes labeled differently)
          voice = voices.find(v => 
            v.lang.includes('hi') || 
            v.name.toLowerCase().includes('hindi') ||
            v.name.toLowerCase().includes('heera')
          );
          break;
        case 'bn':
          // Look for Bengali/Bangla voices
          voice = voices.find(v => 
            v.lang.includes('bn') || 
            v.name.toLowerCase().includes('bangla') ||
            v.name.toLowerCase().includes('bengali') ||
            v.name.toLowerCase().includes('bashkar') ||
            v.name.toLowerCase().includes('tanishaa')
          );
          break;
        case 'ta':
          // Look for Tamil voices
          console.log(`Searching for Tamil voices...`);
          voice = voices.find(v => {
            const match = v.lang.includes('ta') || v.name.toLowerCase().includes('tamil');
            if (match) {
              console.log(`Found Tamil voice candidate: ${v.name} (${v.lang})`);
            }
            return match;
          });
          break;
        case 'te':
          // Look for Telugu voices
          console.log(`Searching for Telugu voices...`);
          voice = voices.find(v => {
            const match = v.lang.includes('te') || v.name.toLowerCase().includes('telugu');
            if (match) {
              console.log(`Found Telugu voice candidate: ${v.name} (${v.lang})`);
            }
            return match;
          });
          break;
        case 'mr':
          // Look for Marathi voices
          console.log(`Searching for Marathi voices...`);
          voice = voices.find(v => {
            const match = v.lang.includes('mr') || v.name.toLowerCase().includes('marathi');
            if (match) {
              console.log(`Found Marathi voice candidate: ${v.name} (${v.lang})`);
            }
            return match;
          });
          break;
      }
      
      if (voice) {
        console.log(`Found special match: ${voice.name} (${voice.lang})`);
        return voice;
      }
    }
    
    // If still no match for non-English, try language-specific fallbacks
    if (!voice && language !== 'en') {
      switch (language) {
        case 'ta':
          // For Tamil, try Hindi as fallback (better phonetic match)
          voice = voices.find(v => 
            v.lang.includes('hi') || 
            v.name.toLowerCase().includes('hindi')
          );
          if (voice) {
            console.log(`Using Hindi fallback for Tamil: ${voice.name} (${voice.lang})`);
          }
          break;
        case 'te':
          // For Telugu, try Hindi as fallback (better phonetic match)
          voice = voices.find(v => 
            v.lang.includes('hi') || 
            v.name.toLowerCase().includes('hindi')
          );
          if (voice) {
            console.log(`Using Hindi fallback for Telugu: ${voice.name} (${voice.lang})`);
          }
          break;
        case 'mr':
          // For Marathi, try Hindi as fallback (better phonetic match)
          voice = voices.find(v => 
            v.lang.includes('hi') || 
            v.name.toLowerCase().includes('hindi')
          );
          if (voice) {
            console.log(`Using Hindi fallback for Marathi: ${voice.name} (${voice.lang})`);
          }
          break;
        case 'bn':
          // For Bengali, try Hindi as fallback
          voice = voices.find(v => 
            v.lang.includes('hi') || 
            v.name.toLowerCase().includes('hindi')
          );
          if (voice) {
            console.log(`Using Hindi fallback for Bengali: ${voice.name} (${voice.lang})`);
          }
          break;
        default:
          // For other languages, use English fallback
          voice = voices.find(v => v.lang.startsWith('en'));
          if (voice) {
            console.log(`Using English fallback: ${voice.name} (${voice.lang}) for language: ${language}`);
          }
          break;
      }
    }
    
    // Final fallback to English if nothing else works
    if (!voice) {
      voice = voices.find(v => v.lang.startsWith('en'));
      if (voice) {
        console.log(`Using final English fallback: ${voice.name} (${voice.lang}) for language: ${language}`);
      }
    }
    
    if (!voice) {
      console.log(`No voice found for language: ${language}`);
    }
    
    return voice || null;
  }

  async startListening(language: SupportedLanguage): Promise<string> {
    if (!this.recognition) {
      throw new Error('Speech recognition not supported');
    }

    if (this.isCurrentlyListening) {
      this.stopListening();
    }

    this.isCurrentlyListening = true;

    return new Promise((resolve, reject) => {
      if (!this.recognition) {
        reject(new Error('Speech recognition not available'));
        return;
      }

      // Configure recognition
      this.recognition.lang = this.getLanguageCode(language);
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
      this.recognition.maxAlternatives = 1;

      // Set up event handlers
      this.recognition.onresult = (event: SpeechRecognitionEvent) => {
        const result = event.results[0];
        if (result.isFinal) {
          const transcript = result[0].transcript;
          
          this.isCurrentlyListening = false;
          resolve(transcript);
        }
      };

      this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        this.isCurrentlyListening = false;
        reject(new Error(`Speech recognition error: ${event.error}`));
      };

      this.recognition.onend = () => {
        this.isCurrentlyListening = false;
      };

      // Start recognition
      try {
        this.recognition.start();
      } catch (error) {
        this.isCurrentlyListening = false;
        reject(error);
      }
    });
  }

  async speak(text: string, language: SupportedLanguage): Promise<void> {
    // For shorter text, don't break into chunks - speak as one piece
    const maxLength = 150; // Reduced chunk size for better completion
    if (text.length > maxLength) {
      return this.speakInChunks(text, language, maxLength);
    }

    return new Promise((resolve, reject) => {
      if (!this.synthesis) {
        reject(new Error('Speech synthesis not supported'));
        return;
      }

      // Cancel any ongoing speech and wait for it to fully stop
      this.synthesis.cancel();

      const startSpeech = () => {
        // Final check that synthesis is ready
        if (this.synthesis.speaking || this.synthesis.pending) {
          console.log('Synthesis still busy, waiting...');
          setTimeout(startSpeech, 100);
          return;
        }

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = this.getLanguageCode(language);
        
        // Try to use the best available voice for the language
        const voice = this.getVoiceForLanguage(language);
        if (voice) {
          utterance.voice = voice;
          console.log(`Using voice: ${voice.name} (${voice.lang}) for language: ${language}`);
        } else {
          console.log(`No specific voice found for ${language}, using default`);
        }
        
        // Optimize speech settings for natural speed
        utterance.rate = 1.0; // Natural rate for clear speech
        utterance.pitch = language === 'hi' ? 1.1 : 1.0;
        utterance.volume = 1.0;
        
        let hasResolved = false;
        
        utterance.onerror = (event) => {
          if (hasResolved) return;
          console.log(`Speech synthesis error: ${event.error}`);
          clearTimeout(timeout);
          
          // Handle interrupted error gracefully - it's usually not a real error
          if (event.error === 'interrupted' || event.error === 'canceled') {
            console.log('Speech was interrupted/canceled - resolving gracefully');
            hasResolved = true;
            resolve();
          } else {
            hasResolved = true;
            reject(new Error(`Speech synthesis error: ${event.error}`));
          }
        };

        utterance.onstart = () => {
          console.log('Speech synthesis started');
        };

        utterance.onend = () => {
          if (hasResolved) return;
          console.log('Speech synthesis ended successfully');
          clearTimeout(timeout);
          hasResolved = true;
          resolve();
        };

        // Shorter timeout for faster speech
        const timeout = setTimeout(() => {
          if (hasResolved) return;
          console.log('Speech synthesis timeout reached - cancelling');
          this.synthesis.cancel();
          hasResolved = true;
          resolve(); // Resolve silently to avoid showing error to user
        }, 20000); // 20 seconds timeout (reduced from 30s)

        console.log(`About to speak: "${text}"`);
        this.synthesis.speak(utterance);
      };

      // Longer delay to ensure complete cancellation before starting new speech
      setTimeout(startSpeech, 300); // Increased delay for better cancellation
    });
  }

  /**
   * Speak price information with AI-generated response
   */
  async speakPriceResponse(query: ParsedQuery, priceData: PriceData, language: SupportedLanguage): Promise<void> {
    try {
      console.log('Generating AI price response...');
      const aiResponse = await this.aiService.generatePriceResponse(query, priceData, language);
      console.log('AI price response:', aiResponse);
      return this.speak(aiResponse, language);
    } catch (error) {
      console.error('Failed to generate AI price response:', error);
      // Fallback to simple response
      const fallbackResponse = this.getFallbackPriceResponse(query, priceData, language);
      return this.speak(fallbackResponse, language);
    }
  }

  /**
   * Speak negotiation advice with AI-generated response
   */
  async speakNegotiationAdvice(advice: NegotiationAdvice, language: SupportedLanguage): Promise<void> {
    try {
      console.log('Generating AI negotiation response...');
      // Generate AI response based on the advice
      const aiResponse = await this.generateNegotiationResponseFromAdvice(advice, language);
      console.log('AI negotiation response:', aiResponse);
      return this.speak(aiResponse, language);
    } catch (error) {
      console.error('Failed to generate AI negotiation response:', error);
      // Fallback to simple response
      const fallbackResponse = this.getFallbackNegotiationResponse(advice, language);
      return this.speak(fallbackResponse, language);
    }
  }

  /**
   * Speak error messages with AI-generated response
   */
  async speakError(error: string, language: SupportedLanguage): Promise<void> {
    try {
      console.log('Generating AI error response...');
      const aiResponse = await this.aiService.generateConversationalResponse(
        `Error: ${error}`, 
        language,
        { previousConversation: [`User encountered error: ${error}`] }
      );
      console.log('AI error response:', aiResponse);
      return this.speak(aiResponse, language);
    } catch (aiError) {
      console.error('Failed to generate AI error response:', aiError);
      // Fallback to simple response
      const fallbackResponse = this.getFallbackErrorResponse(error, language);
      return this.speak(fallbackResponse, language);
    }
  }

  /**
   * Generate conversational response for any user input
   */
  async speakConversationalResponse(
    userInput: string, 
    language: SupportedLanguage,
    context?: {
      crop?: string;
      mandi?: string;
      priceData?: PriceData;
      previousConversation?: string[];
    }
  ): Promise<void> {
    try {
      console.log('Generating AI conversational response...');
      const aiResponse = await this.aiService.generateConversationalResponse(userInput, language, context);
      console.log('AI conversational response:', aiResponse);
      return this.speak(aiResponse, language);
    } catch (error) {
      console.error('Failed to generate AI conversational response:', error);
      // Fallback to simple response
      const fallbackResponse = this.getFallbackConversationalResponse(userInput, language);
      return this.speak(fallbackResponse, language);
    }
  }

  stopListening(): void {
    if (this.recognition && this.isCurrentlyListening) {
      this.recognition.stop();
      this.isCurrentlyListening = false;
    }
  }

  /**
   * Stop any ongoing speech synthesis
   */
  stopSpeaking(): void {
    if (this.synthesis) {
      this.synthesis.cancel();
    }
  }

  /**
   * Speak long text in smaller chunks to prevent timeouts
   */
  private async speakInChunks(text: string, language: SupportedLanguage, maxLength: number): Promise<void> {
    // Split by sentences first, then by length if needed
    const sentences = text.split(/[.!?।]/);
    const chunks: string[] = [];
    let currentChunk = '';
    
    for (const sentence of sentences) {
      const trimmedSentence = sentence.trim();
      if (!trimmedSentence) continue;
      
      if (currentChunk.length + trimmedSentence.length > maxLength && currentChunk.length > 0) {
        // Add current chunk and start new one
        chunks.push(currentChunk.trim());
        currentChunk = trimmedSentence;
      } else {
        currentChunk += (currentChunk ? '. ' : '') + trimmedSentence;
      }
    }
    
    // Add remaining chunk
    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }
    
    console.log(`Speaking in ${chunks.length} chunks:`, chunks);
    
    // Speak each chunk sequentially with longer pauses
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      console.log(`Speaking chunk ${i + 1}/${chunks.length}: "${chunk}"`);
      
      try {
        await this.speakSingleChunk(chunk, language);
        
        // Shorter pause between chunks for faster overall speech
        if (i < chunks.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500)); // Reduced from 800ms to 500ms
        }
      } catch (error) {
        console.error(`Error speaking chunk ${i + 1}:`, error);
        // Continue with next chunk instead of failing completely
      }
    }
  }

  /**
   * Speak a single chunk of text (internal method)
   */
  private async speakSingleChunk(text: string, language: SupportedLanguage): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.synthesis) {
        reject(new Error('Speech synthesis not supported'));
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = this.getLanguageCode(language);
      
      // Try to use the best available voice for the language
      const voice = this.getVoiceForLanguage(language);
      if (voice) {
        utterance.voice = voice;
      }
      
      // Natural speech rate for chunks
      utterance.rate = 1.0; // Natural rate for chunks too
      utterance.pitch = language === 'hi' ? 1.1 : 1.0;
      utterance.volume = 1.0;

      let hasResolved = false;

      utterance.onerror = (event) => {
        if (hasResolved) return;
        clearTimeout(timeout);
        
        if (event.error === 'interrupted' || event.error === 'canceled') {
          console.log(`Speech chunk ${event.error} - continuing gracefully`);
          hasResolved = true;
          resolve(); // Resolve instead of rejecting for interruptions/cancellations
        } else {
          console.error(`Speech chunk error: ${event.error}`);
          hasResolved = true;
          reject(new Error(`Speech synthesis error: ${event.error}`));
        }
      };

      utterance.onend = () => {
        if (hasResolved) return;
        clearTimeout(timeout);
        hasResolved = true;
        resolve();
      };

      // Shorter timeout for chunks with faster speech
      const timeout = setTimeout(() => {
        if (hasResolved) return;
        console.log('Speech chunk timeout reached - cancelling');
        this.synthesis.cancel();
        hasResolved = true;
        resolve(); // Resolve silently to continue with next chunk
      }, 15000); // 15 seconds for chunks (reduced from 25s)

      this.synthesis.speak(utterance);
    });
  }

  isListening(): boolean {
    return this.isCurrentlyListening;
  }

  // Helper method to check browser support
  static isSupported(): boolean {
    const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
    return !!(SpeechRecognition && window.speechSynthesis);
  }

  /**
   * Get available voices for debugging
   */
  getAvailableVoices(): SpeechSynthesisVoice[] {
    return this.synthesis.getVoices();
  }

  /**
   * Log available voices for debugging
   */
  logAvailableVoices(): void {
    const voices = this.getAvailableVoices();
    console.log('=== VOICE DEBUG INFORMATION ===');
    console.log(`Total available voices: ${voices.length}`);
    console.log('\nAll available voices:');
    voices.forEach((v, index) => {
      console.log(`${index + 1}. ${v.name} (${v.lang}) - Local: ${v.localService}, Default: ${v.default}`);
    });
    
    // Check for specific language patterns
    console.log('\n=== LANGUAGE-SPECIFIC VOICE SEARCH ===');
    
    // Telugu voices
    console.log('\nTelugu voice search:');
    const teluguVoices = voices.filter(v => 
      v.lang.includes('te') || 
      v.name.toLowerCase().includes('telugu')
    );
    if (teluguVoices.length > 0) {
      console.log('Found Telugu voices:');
      teluguVoices.forEach(v => console.log(`  - ${v.name} (${v.lang})`));
    } else {
      console.log('❌ No Telugu voices found');
    }
    
    // Marathi voices
    console.log('\nMarathi voice search:');
    const marathiVoices = voices.filter(v => 
      v.lang.includes('mr') || 
      v.name.toLowerCase().includes('marathi')
    );
    if (marathiVoices.length > 0) {
      console.log('Found Marathi voices:');
      marathiVoices.forEach(v => console.log(`  - ${v.name} (${v.lang})`));
    } else {
      console.log('❌ No Marathi voices found');
    }
    
    // Tamil voices
    console.log('\nTamil voice search:');
    const tamilVoices = voices.filter(v => 
      v.lang.includes('ta') || 
      v.name.toLowerCase().includes('tamil')
    );
    if (tamilVoices.length > 0) {
      console.log('Found Tamil voices:');
      tamilVoices.forEach(v => console.log(`  - ${v.name} (${v.lang})`));
    } else {
      console.log('❌ No Tamil voices found');
    }
    
    // Hindi voices
    console.log('\nHindi voice search:');
    const hindiVoices = voices.filter(v => 
      v.lang.includes('hi') || 
      v.name.toLowerCase().includes('hindi')
    );
    if (hindiVoices.length > 0) {
      console.log('Found Hindi voices:');
      hindiVoices.forEach(v => console.log(`  - ${v.name} (${v.lang})`));
    } else {
      console.log('❌ No Hindi voices found');
    }
    
    // Bengali voices
    console.log('\nBengali voice search:');
    const bengaliVoices = voices.filter(v => 
      v.lang.includes('bn') || 
      v.name.toLowerCase().includes('bengali') ||
      v.name.toLowerCase().includes('bangla')
    );
    if (bengaliVoices.length > 0) {
      console.log('Found Bengali voices:');
      bengaliVoices.forEach(v => console.log(`  - ${v.name} (${v.lang})`));
    } else {
      console.log('❌ No Bengali voices found');
    }
    
    // English voices
    console.log('\nEnglish voice search:');
    const englishVoices = voices.filter(v => v.lang.startsWith('en'));
    if (englishVoices.length > 0) {
      console.log('Found English voices:');
      englishVoices.forEach(v => console.log(`  - ${v.name} (${v.lang})`));
    }
    
    // Also log which voices would be selected for each language
    console.log('\n=== VOICE SELECTION FOR EACH LANGUAGE ===');
    const languages: SupportedLanguage[] = ['hi', 'en', 'ta', 'te', 'mr', 'bn'];
    languages.forEach(lang => {
      const voice = this.getVoiceForLanguage(lang);
      console.log(`${lang}: ${voice ? `${voice.name} (${voice.lang})` : '❌ No voice found'}`);
    });
    
    console.log('=== END VOICE DEBUG ===');
  }

  // Helper method to request microphone permissions
  async requestMicrophonePermission(): Promise<boolean> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop()); // Stop the stream immediately
      return true;
    } catch (error) {
      console.error('Microphone permission denied:', error);
      return false;
    }
  }

  // Helper methods for AI response generation and fallbacks

  private async generateNegotiationResponseFromAdvice(advice: NegotiationAdvice, language: SupportedLanguage): Promise<string> {
    const adviceText = `${advice.action}: ${advice.message}${advice.counterOffer ? ` Counter offer: ₹${advice.counterOffer}` : ''}`;
    return this.aiService.generateConversationalResponse(adviceText, language);
  }

  private getFallbackPriceResponse(query: ParsedQuery, priceData: PriceData, language: SupportedLanguage): string {
    const templates = {
      'hi': `${query.crop} का आज का भाव ${priceData.modal} रुपये प्रति ${priceData.unit} है। यह ${priceData.minimum} से ${priceData.maximum} रुपये के बीच चल रहा है।`,
      'en': `Today's rate for ${query.crop} is ₹${priceData.modal} per ${priceData.unit}. It's trading between ₹${priceData.minimum} to ₹${priceData.maximum}.`,
      'ta': `${query.crop} இன் இன்றைய விலை ${priceData.modal} ரூபாய் ஒரு ${priceData.unit} க்கு. இது ${priceData.minimum} முதல் ${priceData.maximum} ரூபாய் வரை வர்த்தகமாகிறது.`,
      'bn': `${query.crop} এর আজকের দাম ${priceData.modal} টাকা প্রতি ${priceData.unit}। এটি ${priceData.minimum} থেকে ${priceData.maximum} টাকার মধ্যে চলছে।`,
      'te': `${query.crop} యొక్క నేటి ధర ${priceData.modal} రూపాయలు ప্রতি ${priceData.unit}. ఇది ${priceData.minimum} నుండి ${priceData.maximum} రూపాయల మధ్య వర్తకం అవుతోంది.`,
      'mr': `${query.crop} चा आजचा भाव ${priceData.modal} रुपये प्रति ${priceData.unit} आहे. हे ${priceData.minimum} ते ${priceData.maximum} रुपयांच्या दरम्यान चालू आहे.`
    };
    
    return templates[language] || templates['hi'];
  }

  private getFallbackNegotiationResponse(advice: NegotiationAdvice, language: SupportedLanguage): string {
    const templates = {
      'hi': `सलाह: ${advice.action}। ${advice.message}${advice.counterOffer ? ` आप ₹${advice.counterOffer} मांग सकते हैं।` : ''}`,
      'en': `Advice: ${advice.action}. ${advice.message}${advice.counterOffer ? ` You can ask for ₹${advice.counterOffer}.` : ''}`,
      'ta': `ஆலோசனை: ${advice.action}. ${advice.message}${advice.counterOffer ? ` நீங்கள் ₹${advice.counterOffer} கேட்கலாம்.` : ''}`,
      'bn': `পরামর্শ: ${advice.action}। ${advice.message}${advice.counterOffer ? ` আপনি ₹${advice.counterOffer} চাইতে পারেন।` : ''}`,
      'te': `సలహా: ${advice.action}. ${advice.message}${advice.counterOffer ? ` మీరు ₹${advice.counterOffer} అడగవచ్చు.` : ''}`,
      'mr': `सल्ला: ${advice.action}. ${advice.message}${advice.counterOffer ? ` तुम्ही ₹${advice.counterOffer} मागू शकता.` : ''}`
    };
    
    return templates[language] || templates['hi'];
  }

  private getFallbackErrorResponse(_error: string, language: SupportedLanguage): string {
    const templates = {
      'hi': 'कुछ समस्या हुई है। कृपया फिर से कोशिश करें।',
      'en': 'Something went wrong. Please try again.',
      'ta': 'ஏதோ தவறு நடந்துள்ளது. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.',
      'bn': 'কিছু ভুল হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      'te': 'ఏదో తప్పు జరిగింది. దయచేసి మళ్లీ ప్రయత్నించండి।',
      'mr': 'काहीतरी चूक झाली आहे. कृपया पुन्हा प्रयत्न करा.'
    };
    
    return templates[language] || templates['hi'];
  }

  private getFallbackConversationalResponse(_userInput: string, language: SupportedLanguage): string {
    const templates = {
      'hi': 'मुझे समझने में थोड़ी समस्या हुई। कृपया फसल और मंडी का नाम स्पष्ट रूप से बताएं।',
      'en': 'I had some trouble understanding. Please clearly tell me the crop and mandi name.',
      'ta': 'எனக்கு புரிந்துகொள்வதில் சிறிது சிக்கல் ஏற்பட்டது. தயவுசெய்து பயிர் மற்றும் மண்டி பெயரை தெளிவாகச் சொல்லுங்கள்.',
      'bn': 'আমার বুঝতে একটু সমস্যা হয়েছে। অনুগ্রহ করে ফসল এবং মান্ডির নাম স্পষ্টভাবে বলুন।',
      'te': 'నాకు అర్థం చేసుకోవడంలో కొంచెం సమస్య వచ్చింది। దయచేసి పంట మరియు మార్కెట్ పేరు స్పష్టంగా చెప్పండి।',
      'mr': 'मला समजण्यात थोडी अडचण आली. कृपया पीक आणि मंडीचे नाव स्पष्टपणे सांगा.'
    };
    
    return templates[language] || templates['hi'];
  }
}