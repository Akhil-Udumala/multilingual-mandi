// Application configuration
export const config = {
  // Google AI Studio configuration
  googleAI: {
    apiKey: import.meta.env.VITE_GOOGLE_AI_API_KEY || '',
    model: 'gemini-pro', // Using Gemini Pro model for reliable responses
    maxTokens: 1000,
    temperature: 0.7
  },

  // Voice configuration
  voice: {
    defaultLanguage: 'hi' as const,
    supportedLanguages: ['hi', 'en', 'pa', 'bn'] as const,
    speechRecognition: {
      continuous: false,
      interimResults: true,
      maxAlternatives: 3
    },
    speechSynthesis: {
      rate: 0.9,
      pitch: 1.0,
      volume: 1.0
    }
  },

  // Cache configuration
  cache: {
    maxSize: 50, // Store 50 most common crop-mandi combinations
    defaultTTL: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
    cleanupInterval: 60 * 60 * 1000, // 1 hour cleanup interval
    evictionPolicy: 'LRU' as const
  },

  // Performance configuration
  performance: {
    maxResponseTime: 3000, // 3 seconds as per requirements
    voiceProcessingTimeout: 1000, // 1 second for voice activation
    retryAttempts: 3,
    retryDelay: 1000
  },

  // PWA configuration
  pwa: {
    name: 'Multilingual Mandi',
    shortName: 'Mandi',
    description: 'Voice-first AI price discovery platform for Indian agricultural markets',
    themeColor: '#4CAF50',
    backgroundColor: '#ffffff'
  }
};

export type Config = typeof config;