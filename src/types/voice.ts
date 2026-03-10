// Voice processing interfaces
export type SupportedLanguage = 'hi' | 'en' | 'ta' | 'bn' | 'te' | 'mr';

export interface VoiceInterface {
  startListening(language: SupportedLanguage): Promise<string>;
  speak(text: string, language: SupportedLanguage): Promise<void>;
  stopListening(): void;
  isListening(): boolean;
}

export interface SpeechResult {
  transcript: string;
  confidence: number;
  language: SupportedLanguage;
}

export interface VoiceConfig {
  language: SupportedLanguage;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
}