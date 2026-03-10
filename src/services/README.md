# AI Services Documentation

## Overview

This directory contains the Google AI Studio integration for the Multilingual Mandi application. The AI services provide enhanced query understanding, natural language price responses, and intelligent negotiation assistance.

## Services

### AIService (`aiService.ts`)

Core AI service that integrates with Google AI Studio using the Gemini 1.5 Flash model.

**Key Features:**
- Enhanced query understanding with AI
- Natural language price response generation
- Intelligent offer analysis and negotiation advice
- Multilingual response formatting
- Robust fallback mechanisms

**Usage:**
```typescript
import { AIService } from './aiService';

const aiService = new AIService();

// Enhance query understanding
const enhancedQuery = await aiService.enhanceQueryUnderstanding(parsedQuery);

// Generate natural price response
const response = await aiService.generatePriceResponse(query, priceData, 'hi');

// Analyze buyer offers
const analysis = aiService.analyzeOffer(2500, priceData);

// Format negotiation advice
const advice = aiService.formatAdvice(negotiationAdvice, 'hi');
```

### AIIntegrationService (`aiIntegrationService.ts`)

High-level service that combines NLP processing with AI enhancement.

**Key Features:**
- Integrated voice query processing
- Comprehensive price response generation
- Negotiation assistance workflow
- Market insights for decision making

**Usage:**
```typescript
import { AIIntegrationService } from './aiIntegrationService';

const aiIntegration = new AIIntegrationService();

// Process voice input with AI enhancement
const query = await aiIntegration.processVoiceQuery(transcript, 'hi');

// Generate comprehensive price response
const response = await aiIntegration.generatePriceResponse(query, priceData, 'hi');

// Get negotiation assistance
const advice = await aiIntegration.provideNegotiationAssistance(offer, priceData, 'hi');
```

## Configuration

The AI services are configured through the main config file:

```typescript
// src/config/index.ts
export const config = {
  googleAI: {
    apiKey: import.meta.env.VITE_GOOGLE_AI_API_KEY,
    model: 'gemini-1.5-flash',
    maxTokens: 1000,
    temperature: 0.7
  }
};
```

### Environment Variables

Set up your environment variables:

```bash
# .env
VITE_GOOGLE_AI_API_KEY=your_google_ai_studio_api_key_here
```

## Prompt Templates

The AI service uses carefully crafted prompt templates for different use cases:

### Query Understanding
- Analyzes voice input to extract crop, mandi, and intent
- Corrects recognition errors and improves confidence
- Returns structured query data

### Price Response Generation
- Creates natural, conversational responses in the user's language
- Includes market context and helpful advice
- Optimized for voice synthesis

### Offer Analysis
- Compares buyer offers against current market rates
- Considers market volatility and seasonal factors
- Provides actionable negotiation recommendations

### Negotiation Advice
- Generates culturally appropriate negotiation strategies
- Adapts to Indian market practices
- Provides counter-offer suggestions with reasoning

## Multilingual Support

The AI services support four languages:

- **Hindi (hi)**: Primary language for Indian mandi vendors
- **English (en)**: Fallback and urban market support
- **Punjabi (pa)**: Regional support for Punjab markets
- **Bengali (bn)**: Regional support for West Bengal markets

Each service method accepts a `SupportedLanguage` parameter and formats responses appropriately.

## Error Handling and Fallbacks

The AI services implement robust error handling:

1. **API Failures**: Graceful fallback to rule-based responses
2. **Network Issues**: Cached responses and offline indicators
3. **Invalid Responses**: Parsing error recovery with sensible defaults
4. **Rate Limiting**: Exponential backoff and request queuing

## Performance Considerations

- **Response Time**: Target 3-second response time for price queries
- **API Quotas**: Optimized prompts to stay within free tier limits
- **Caching**: Intelligent caching of AI responses for common queries
- **Fallbacks**: Fast fallback responses when AI is unavailable

## Future Enhancements

Planned improvements for the AI integration:

1. **Advanced NLP**: Better entity extraction and intent recognition
2. **Context Awareness**: Multi-turn conversation support
3. **Market Prediction**: AI-powered price trend forecasting
4. **Voice Optimization**: Better speech synthesis and pronunciation
5. **Regional Dialects**: Support for more Indian language variants

## Troubleshooting

Common issues and solutions:

### API Key Issues
```
Error: Google AI API key is required
```
**Solution**: Set `VITE_GOOGLE_AI_API_KEY` in your environment variables.

### Model Errors
```
Error: Model not found
```
**Solution**: Verify the model name in config matches available Gemini models.

### Rate Limiting
```
Error: Quota exceeded
```
**Solution**: Implement request queuing or upgrade to paid tier.

### Network Timeouts
```
Error: Request timeout
```
**Solution**: The service automatically falls back to cached responses.