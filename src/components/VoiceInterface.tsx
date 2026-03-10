import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { VoiceService } from '../services/voiceService';
import { NLPService } from '../services/nlpService';
import ConversationFlowService from '../services/conversationFlowService';
import type { SupportedLanguage } from '../types/voice';
import type { ParsedQuery } from '../types/nlp';
import type { PriceData } from '../types/price';
import type { NegotiationAdvice } from '../types/ai';

interface VoiceInterfaceProps {
  onTranscript?: (transcript: string, language: SupportedLanguage) => void;
  onParsedQuery?: (query: ParsedQuery) => void;
  onError?: (error: string) => void;
  onPriceData?: (priceData: PriceData) => void;
  onNegotiationAdvice?: (advice: NegotiationAdvice) => void;
}

// Expose these functions for external use
export interface VoiceInterfaceRef {
  handlePriceResponse: (priceData: PriceData) => Promise<void>;
  handleNegotiationResponse: (advice: NegotiationAdvice) => Promise<void>;
  resetConversation: () => void;
}

export const VoiceInterface = forwardRef<VoiceInterfaceRef, VoiceInterfaceProps>(({ 
  onTranscript, 
  onParsedQuery,
  onError,
  onPriceData,
  onNegotiationAdvice
}, ref) => {
  const [voiceService] = useState(() => new VoiceService());
  const [nlpService] = useState(() => new NLPService());
  const [conversationFlow] = useState(() => new ConversationFlowService());
  const [isListening, setIsListening] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState<SupportedLanguage>('hi');
  const [isSupported, setIsSupported] = useState(true);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [lastTranscript, setLastTranscript] = useState<string>('');
  const [lastParsedQuery, setLastParsedQuery] = useState<ParsedQuery | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [conversationState, setConversationState] = useState(conversationFlow.getCurrentState());
  const [showSplash, setShowSplash] = useState(true);

  // Expose functions to parent component
  useImperativeHandle(ref, () => ({
    handlePriceResponse,
    handleNegotiationResponse,
    resetConversation: handleResetConversation
  }));

  useEffect(() => {
    // Check browser support on mount
    setIsSupported(VoiceService.isSupported());
  }, []);

  const handleSplashDismiss = async () => {
    setShowSplash(false);
    // Now inside a user gesture — speech synthesis is allowed
    try {
      setIsSpeaking(true);
      await voiceService.speakConversationalResponse(
        'Welcome message for new user',
        currentLanguage,
        { previousConversation: ['First time user, provide welcome and instructions'] }
      );
    } catch (error) {
      console.error('Failed to play welcome message:', error);
    } finally {
      setIsSpeaking(false);
    }
  };

  useEffect(() => {
    // Update conversation flow language when language changes
    conversationFlow.setLanguage(currentLanguage);
    console.log(`Updated conversation flow language to: ${currentLanguage}`);
  }, [currentLanguage]);

  const handleStartListening = async () => {
    try {
      // Request microphone permission if not already granted
      if (hasPermission === null) {
        const permission = await voiceService.requestMicrophonePermission();
        setHasPermission(permission);
        if (!permission) {
          onError?.('Microphone permission is required for voice input');
          return;
        }
      }

      setIsListening(true);
      const transcript = await voiceService.startListening(currentLanguage);
      setLastTranscript(transcript);
      onTranscript?.(transcript, currentLanguage);

      // Process the transcript with NLP
      setIsProcessing(true);
      try {
        const parsedQuery = nlpService.parseQuery(transcript, currentLanguage);
        setLastParsedQuery(parsedQuery);
        onParsedQuery?.(parsedQuery);

        // Update conversation flow
        const nextStep = conversationFlow.processUserInput(parsedQuery);
        setConversationState(conversationFlow.getCurrentState());

        // Handle conversation flow - but only one response at a time
        if (!isSpeaking) { // Only proceed if not already speaking
          setIsSpeaking(true);
          try {
            if (nextStep === 'clarification') {
              // Use AI to generate natural clarification instead of templates
              await voiceService.speakConversationalResponse(
                `User said: "${transcript}" but I need clarification`,
                currentLanguage,
                {
                  crop: parsedQuery.crop || undefined,
                  mandi: parsedQuery.mandi || undefined,
                  previousConversation: [`User input unclear: ${transcript}`]
                }
              );
            } else if (nextStep === 'processing') {
              // Use AI to generate natural processing message instead of templates
              await voiceService.speakConversationalResponse(
                'User provided crop and mandi information, now processing',
                currentLanguage,
                {
                  crop: parsedQuery.crop || undefined,
                  mandi: parsedQuery.mandi || undefined,
                  previousConversation: [`Processing request for ${parsedQuery.crop} in ${parsedQuery.mandi}`]
                }
              );
            }
          } finally {
            setIsSpeaking(false);
          }
        }

      } catch (nlpError) {
        console.error('NLP processing error:', nlpError);
        const errorMessage = 'Failed to process voice input';
        onError?.(errorMessage);
        await handleError(errorMessage);
      } finally {
        setIsProcessing(false);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Voice recognition failed';
      onError?.(errorMessage);
      await handleError(errorMessage);
    } finally {
      setIsListening(false);
    }
  };

  const handleStopListening = () => {
    voiceService.stopListening();
    setIsListening(false);
  };

  const handleSpeak = async (text: string) => {
    try {
      // Prevent overlapping speech
      if (isSpeaking) {
        console.log('Already speaking, skipping new speech request');
        return;
      }
      
      console.log(`handleSpeak called with text: "${text}" in language: ${currentLanguage}`);
      setIsSpeaking(true);
      await voiceService.speak(text, currentLanguage);
      console.log('handleSpeak completed successfully');
    } catch (error) {
      console.error('handleSpeak error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Speech synthesis failed';
      onError?.(errorMessage);
    } finally {
      setIsSpeaking(false);
    }
  };

  const handlePriceResponse = async (priceData: PriceData) => {
    try {
      if (!lastParsedQuery) return;
      
      // Prevent overlapping speech
      if (isSpeaking) {
        console.log('Already speaking, skipping price response');
        return;
      }
      
      setIsSpeaking(true);
      // Use AI-generated price response instead of templates
      await voiceService.speakPriceResponse(lastParsedQuery, priceData, currentLanguage);
      
      // Update conversation flow
      const followUp = conversationFlow.handlePriceResponse(priceData);
      setConversationState(conversationFlow.getCurrentState());
      
      // Generate AI follow-up instead of template (with shorter pause for faster flow)
      if (followUp && !isSpeaking) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // Reduced pause between responses
        
        // Double-check we're still not speaking before follow-up
        if (!isSpeaking) {
          // Use AI to generate a natural follow-up
          await voiceService.speakConversationalResponse(
            'Price information provided, what else can I help with?',
            currentLanguage,
            {
              crop: lastParsedQuery.crop || undefined,
              mandi: lastParsedQuery.mandi || undefined,
              priceData: priceData,
              previousConversation: [`Provided price for ${lastParsedQuery.crop} in ${lastParsedQuery.mandi}`]
            }
          );
        }
      }
      
      onPriceData?.(priceData);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to speak price response';
      onError?.(errorMessage);
      await handleError(errorMessage);
    } finally {
      setIsSpeaking(false);
    }
  };

  const handleNegotiationResponse = async (advice: NegotiationAdvice) => {
    try {
      // Prevent overlapping speech
      if (isSpeaking) {
        console.log('Already speaking, skipping negotiation response');
        return;
      }
      
      setIsSpeaking(true);
      // Use AI-generated negotiation response instead of templates
      await voiceService.speakNegotiationAdvice(advice, currentLanguage);
      
      // Update conversation flow
      const followUp = conversationFlow.handleNegotiationRequest(advice);
      setConversationState(conversationFlow.getCurrentState());
      
      // Generate AI follow-up instead of template (with shorter pause for faster flow)
      if (followUp && !isSpeaking) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // Reduced pause between responses
        
        // Double-check we're still not speaking before follow-up
        if (!isSpeaking) {
          // Use AI to generate a natural follow-up
          await voiceService.speakConversationalResponse(
            'Negotiation advice provided, do you need help with anything else?',
            currentLanguage,
            {
              previousConversation: [`Provided negotiation advice: ${advice.action} - ${advice.message}`]
            }
          );
        }
      }
      
      onNegotiationAdvice?.(advice);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to speak negotiation advice';
      onError?.(errorMessage);
      await handleError(errorMessage);
    } finally {
      setIsSpeaking(false);
    }
  };

  const handleError = async (error: string) => {
    // Don't show interruption or timeout errors to the user - they're normal
    if (error.includes('interrupted') || error.includes('timeout')) {
      console.log('Speech issue handled gracefully:', error);
      return;
    }

    // Prevent overlapping speech
    if (isSpeaking) {
      console.log('Already speaking, skipping error message');
      return;
    }

    try {
      setIsSpeaking(true);
      await voiceService.speakError(error, currentLanguage);
      
      // Update conversation flow
      const recoveryPrompt = conversationFlow.handleError(error);
      setConversationState(conversationFlow.getCurrentState());
      
      // Speak recovery prompt if available (with shorter pause for faster flow)
      if (recoveryPrompt && !isSpeaking) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // Reduced pause between error and recovery
        
        // Double-check we're still not speaking
        if (!isSpeaking) {
          await handleSpeak(recoveryPrompt);
        }
      }
    } catch (speakError) {
      console.error('Failed to speak error message:', speakError);
    } finally {
      setIsSpeaking(false);
    }
  };

  const handleResetConversation = () => {
    conversationFlow.resetConversation();
    setConversationState(conversationFlow.getCurrentState());
    setLastTranscript('');
    setLastParsedQuery(null);
    // Don't play welcome message again on reset - it was already played once
  };

  const handleGreeting = async () => {
    try {
      // Prevent overlapping speech
      if (isSpeaking) {
        console.log('Already speaking, skipping greeting');
        return;
      }
      
      console.log(`Attempting to speak greeting in language: ${currentLanguage}`);
      setIsSpeaking(true);
      
      // Use AI to generate a natural greeting instead of templates
      await voiceService.speakConversationalResponse(
        'User wants to hear welcome message',
        currentLanguage,
        {
          previousConversation: ['User requested greeting/welcome message']
        }
      );
      console.log('Greeting completed successfully');
    } catch (error) {
      console.error('Error speaking greeting:', error);
      onError?.(`Failed to speak greeting: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSpeaking(false);
    }
  };



  const handleStopSpeaking = () => {
    voiceService.stopSpeaking();
    setIsSpeaking(false);
  };

  const getLanguageLabel = (lang: SupportedLanguage): string => {
    const labels: Record<SupportedLanguage, string> = {
      'hi': 'हिंदी',
      'en': 'English',
      'ta': 'தமிழ்',
      'te': 'తెలుగు',
      'mr': 'मराठी',
      'bn': 'বাংলা'
    };
    return labels[lang];
  };

  if (!isSupported) {
    return (
      <div className="voice-interface voice-interface--unsupported">
        <p>Voice features are not supported in this browser.</p>
        <p>Please use Chrome, Edge, or Safari for voice functionality.</p>
      </div>
    );
  }

  if (hasPermission === false) {
    return (
      <div className="voice-interface voice-interface--no-permission">
        <p>Microphone access is required for voice input.</p>
        <button 
          onClick={() => setHasPermission(null)}
          className="voice-interface__retry-button"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="voice-interface">
      {showSplash && (
        <div className="voice-interface__splash" onClick={handleSplashDismiss}>
          <div className="voice-interface__splash-content">
            <div className="voice-interface__splash-icon">🌾</div>
            <h2 className="voice-interface__splash-title">Multilingual Mandi</h2>
            <p className="voice-interface__splash-subtitle">किसानों और व्यापारियों के लिए</p>
            <button className="voice-interface__splash-button">
              👋 Tap to Start
            </button>
          </div>
        </div>
      )}
      <div className="voice-interface__controls">
        <div className="voice-interface__language-selector">
          <label htmlFor="language-select">Language:</label>
          <select
            id="language-select"
            value={currentLanguage}
            onChange={(e) => setCurrentLanguage(e.target.value as SupportedLanguage)}
            disabled={isListening || isSpeaking}
          >
            <option value="hi">हिंदी (Hindi)</option>
            <option value="en">English</option>
            <option value="ta">தமிழ் (Tamil)</option>
            <option value="bn">বাংলা (Bengali)</option>
            <option value="te">తెలుగు (Telugu)</option>
            <option value="mr">मराठी (Marathi)</option>
          </select>
        </div>

        <div className="voice-interface__mode-selector">
          <label>Mode:</label>
          <div className="voice-interface__mode-buttons">
            <button
              className="voice-interface__mode-button voice-interface__mode-button--active"
              disabled={isListening || isSpeaking || isProcessing}
            >
              🤝 Negotiation
            </button>
          </div>
        </div>

        <div className="voice-interface__main-controls">
          <button
            className={`voice-interface__listen-button ${isListening ? 'voice-interface__listen-button--active' : ''}`}
            onClick={isListening ? handleStopListening : handleStartListening}
            disabled={isSpeaking || isProcessing}
          >
            {isListening ? '🛑 Stop Listening' : '🎤 Start Voice Input'}
          </button>

          {isSpeaking && (
            <button
              className="voice-interface__stop-button"
              onClick={handleStopSpeaking}
            >
              🔇 Stop Speaking
            </button>
          )}
        </div>

        <div className="voice-interface__secondary-controls">
          <button
            className="voice-interface__greeting-button"
            onClick={handleGreeting}
            disabled={isListening || isSpeaking || isProcessing}
          >
            👋 Hear Welcome Message
          </button>

          {lastTranscript && (
            <button
              className="voice-interface__speak-button"
              onClick={() => handleSpeak(`You said: ${lastTranscript}`)}
              disabled={isListening || isSpeaking || isProcessing}
            >
              {isSpeaking ? '🔊 Speaking...' : '🔊 Repeat Last'}
            </button>
          )}

          <button
            className="voice-interface__reset-button"
            onClick={handleResetConversation}
            disabled={isListening || isSpeaking || isProcessing}
          >
            🔄 Reset
          </button>
        </div>
      </div>

      <div className="voice-interface__status">
        {isListening && (
          <p className="voice-interface__status-text voice-interface__status-text--listening">
            🎤 Listening in {getLanguageLabel(currentLanguage)}...
          </p>
        )}
        {isProcessing && (
          <p className="voice-interface__status-text voice-interface__status-text--processing">
            🧠 Processing your request...
          </p>
        )}
        {isSpeaking && (
          <p className="voice-interface__status-text voice-interface__status-text--speaking">
            🔊 Speaking...
          </p>
        )}
        
        <div className="voice-interface__conversation-state">
          <p><strong>Current Mode:</strong> 🤝 Negotiation</p>
          <p><strong>Conversation Step:</strong> {conversationState.currentStep}</p>
          <p><strong>Language:</strong> {getLanguageLabel(conversationState.language)}</p>
          {conversationState.context.crop && (
            <p><strong>Current Crop:</strong> {conversationState.context.crop}</p>
          )}
          {conversationState.context.mandi && (
            <p><strong>Current Mandi:</strong> {conversationState.context.mandi}</p>
          )}
        </div>

        {!isListening && !isSpeaking && !isProcessing && lastTranscript && (
          <div className="voice-interface__results">
            <p className="voice-interface__status-text">
              <strong>You said:</strong> "{lastTranscript}"
            </p>
            {lastParsedQuery && (
              <div className="voice-interface__parsed-query">
                <p><strong>Detected:</strong></p>
                <ul>
                  <li><strong>Crop:</strong> {lastParsedQuery.crop || 'Not detected'}</li>
                  <li><strong>Mandi:</strong> {lastParsedQuery.mandi || 'Not detected'}</li>
                  <li><strong>Intent:</strong> {lastParsedQuery.intent}</li>
                  <li><strong>Confidence:</strong> {Math.round(lastParsedQuery.confidence * 100)}%</li>
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
});