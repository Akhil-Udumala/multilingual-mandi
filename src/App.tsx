import { useState, useRef } from 'react'
import { VoiceInterface } from './components/VoiceInterface'
import type { VoiceInterfaceRef } from './components/VoiceInterface'
import { PriceDiscoveryService } from './services/priceDiscoveryService'
import type { SupportedLanguage } from './types/voice'
import type { ParsedQuery } from './types/nlp'
import type { PriceData, MarketData } from './types/price'
import type { NegotiationAdvice } from './types/ai'
import './App.css'
import './components/VoiceInterface.css'

function App() {
  const [showSplash, setShowSplash] = useState(true)
  const [parsedQuery, setParsedQuery] = useState<ParsedQuery | null>(null)
  const [error, setError] = useState<string>('')
  const [priceData, setPriceData] = useState<PriceData | null>(null)
  const [marketData, setMarketData] = useState<MarketData | null>(null)
  const [negotiationAdvice, setNegotiationAdvice] = useState<NegotiationAdvice | null>(null)
  const [isProcessingPrice, setIsProcessingPrice] = useState(false)
  
  const voiceInterfaceRef = useRef<VoiceInterfaceRef>(null)

  const handleTranscript = (newTranscript: string, lang: SupportedLanguage) => {
    setError('') // Clear any previous errors
    console.log(`Received transcript in ${lang}:`, newTranscript)
  }

  const handleParsedQuery = async (query: ParsedQuery) => {
    setParsedQuery(query)
    console.log('Parsed query:', query)
    
    // If we have crop, fetch price data (use default mandi if not specified)
    if (query.crop) {
      setIsProcessingPrice(true)
      try {
        let actualMandi = query.mandi;
        
        // If no mandi specified, use default mandi for the crop
        if (!actualMandi) {
          actualMandi = PriceDiscoveryService.getDefaultMandiForCrop(query.crop);
          console.log(`No mandi specified, using default: ${actualMandi} for crop: ${query.crop}`);
        }
        
        if (actualMandi) {
          const currentPrice = PriceDiscoveryService.getCurrentPrice(query.crop, actualMandi)
          const fullMarketData = PriceDiscoveryService.getMarketData(query.crop, actualMandi)
          
          if (currentPrice && fullMarketData) {
            setPriceData(currentPrice)
            setMarketData(fullMarketData)
            
            // Update the query with the actual mandi used for context
            const updatedQuery = { ...query, mandi: actualMandi };
            setParsedQuery(updatedQuery);
            
            // Trigger AI price response through VoiceInterface
            if (voiceInterfaceRef.current) {
              voiceInterfaceRef.current.handlePriceResponse(currentPrice);
            }
          } else {
            setError(`Price data not available for ${query.crop} in ${actualMandi}`)
          }
        } else {
          setError(`No price data available for ${query.crop} in any mandi`)
        }
      } catch (err) {
        setError('Failed to fetch price data')
        console.error('Price fetch error:', err)
      } finally {
        setIsProcessingPrice(false)
      }
    }
  }

  const handleError = (errorMessage: string) => {
    // Don't show interruption or timeout errors to the user - they're normal
    if (errorMessage.includes('interrupted') || errorMessage.includes('timeout')) {
      console.log('Speech issue handled gracefully:', errorMessage);
      return;
    }
    
    setError(errorMessage)
    console.error('Voice error:', errorMessage)
  }

  const handlePriceData = (data: PriceData) => {
    setPriceData(data)
  }

  const handleNegotiationAdvice = (advice: NegotiationAdvice) => {
    setNegotiationAdvice(advice)
  }

  const clearResults = () => {
    setParsedQuery(null)
    setPriceData(null)
    setMarketData(null)
    setNegotiationAdvice(null)
    setError('')
  }

  const handleSplashDismiss = async () => {
    setShowSplash(false)
    // playWelcome runs inside a user-gesture callback — speech synthesis is allowed
    if (voiceInterfaceRef.current) {
      await voiceInterfaceRef.current.playWelcome()
    }
  }

  if (showSplash) {
    return (
      <div className="app-splash" onClick={handleSplashDismiss}>
        <div className="app-splash__content">
          <div className="app-splash__icon">🌾</div>
          <h2 className="app-splash__title">Multilingual Mandi</h2>
          <p className="app-splash__subtitle">किसानों और व्यापारियों के लिए</p>
          <button className="app-splash__button">👋 Tap to Start</button>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header-content">
          <h1>🌾 Multilingual Mandi</h1>
          <p className="subtitle">Voice-powered price discovery for Indian agricultural markets</p>
          <p className="description">
            Multilingual price discovery & AI-powered negotiation for farmers and vendors. Get 
            fair prices, smart advice, and trade with confidence.
          </p>
          <p className="hindi-text">
            किसानों और व्यापारियों के लिए बहुभाषी मूल्य खोज और AI-संचालित बातचीत
          </p>
        </div>
      </header>

      <main className="app-main">
        <div className="app-hero-section">
          <h2 className="app-hero-title">
            Empowering Local Markets <span className="highlight">with AI</span>
          </h2>
          <p className="app-hero-subtitle">
            स्थानीय बाजारों को AI से सशक्त बनाना
          </p>
          <p className="app-hero-description">
            Get fair crop prices instantly using voice commands in your native language. 
            Perfect for farmers, vendors, and agricultural traders across India.
          </p>
          <div className="app-hero-instructions">
            <div className="app-instruction">
              <span className="app-instruction-step">1</span>
              <span className="app-instruction-text">Select your language</span>
            </div>
            <div className="app-instruction">
              <span className="app-instruction-step">2</span>
              <span className="app-instruction-text">Click "Start Voice Input"</span>
            </div>
            <div className="app-instruction">
              <span className="app-instruction-step">3</span>
              <span className="app-instruction-text">Say "Delhi mein tomato ka rate"</span>
            </div>
          </div>

          <div className="app-features">
            <div className="app-feature">
              <div className="app-feature-icon app-feature-icon--voice">
                🎤
              </div>
              <h3 className="app-feature-title">Voice Support</h3>
              <p className="app-feature-description">
                Speak in your language, get instant results
              </p>
              <p className="app-feature-languages">
                आपकी भाषा में बोलें, तुरंत परिणाम पाएं
              </p>
            </div>

            <div className="app-feature">
              <div className="app-feature-icon app-feature-icon--pricing">
                📊
              </div>
              <h3 className="app-feature-title">Smart Pricing</h3>
              <p className="app-feature-description">
                AI-driven real-time market analysis and price trends
              </p>
              <p className="app-feature-languages">
                वास्तविक समय बाजार विश्लेषण और मूल्य रुझान
              </p>
            </div>

            <div className="app-feature">
              <div className="app-feature-icon app-feature-icon--languages">
                🌐
              </div>
              <h3 className="app-feature-title">6 Languages</h3>
              <p className="app-feature-description">
                Hindi, Telugu, Marathi, Tamil, Bengali & English
              </p>
              <p className="app-feature-languages">
                हिंदी, तेलुगु, मराठी, तमिल, बंगाली और अंग्रेजी
              </p>
            </div>
          </div>
        </div>

        <div className="app-controls">
          {(parsedQuery || priceData || marketData) && (
            <button 
              className="app-clear-button"
              onClick={clearResults}
            >
              🗑️ Clear Results
            </button>
          )}
        </div>

        <VoiceInterface 
          ref={voiceInterfaceRef}
          onTranscript={handleTranscript}
          onParsedQuery={handleParsedQuery}
          onError={handleError}
          onPriceData={handlePriceData}
          onNegotiationAdvice={handleNegotiationAdvice}
        />

        {error && (
          <div className="app-error">
            <p>❌ Error: {error}</p>
          </div>
        )}

        {isProcessingPrice && (
          <div className="app-loading">
            <p>🔍 Fetching price data...</p>
          </div>
        )}

        {priceData && marketData && (
          <div className="app-price-display">
            <h3>💰 Current Market Prices</h3>
            <div className="app-price-main">
              <div className="app-price-current">
                <span className="app-price-label">Current Rate:</span>
                <span className="app-price-value">
                  ₹{priceData.minimum} - ₹{priceData.maximum} per {priceData.unit}
                </span>
                <span className="app-price-modal">
                  Modal: ₹{priceData.modal}
                </span>
              </div>
              
              {marketData.fairPriceRange && (
                <div className="app-price-fair">
                  <span className="app-price-label">Fair Price Range:</span>
                  <span className="app-price-value">
                    ₹{marketData.fairPriceRange.minimum} - ₹{marketData.fairPriceRange.maximum}
                  </span>
                  <span className="app-price-recommended">
                    Recommended: ₹{marketData.fairPriceRange.recommended}
                  </span>
                </div>
              )}
            </div>

            {marketData.weeklyTrend && marketData.weeklyTrend.length > 0 && (
              <div className="app-trend-display">
                <h4>📈 7-Day Trend</h4>
                <div className="app-trend-indicator">
                  <span className={`app-trend-direction app-trend-direction--${marketData.trendIndicators.direction}`}>
                    {marketData.trendIndicators.direction === 'rising' ? '📈 Rising' : 
                     marketData.trendIndicators.direction === 'declining' ? '📉 Declining' : 
                     '➡️ Stable'}
                  </span>
                  <span className="app-trend-demand">
                    Demand: {marketData.trendIndicators.demandLevel}
                  </span>
                </div>
                
                <div className="app-trend-chart">
                  {marketData.weeklyTrend.slice(-7).map((day) => (
                    <div key={day.date} className="app-trend-bar">
                      <div className="app-trend-bar-value">₹{day.modal}</div>
                      <div 
                        className="app-trend-bar-visual"
                        style={{
                          height: `${Math.max(20, (day.modal / Math.max(...marketData.weeklyTrend.map(d => d.modal))) * 60)}px`
                        }}
                      ></div>
                      <div className="app-trend-bar-date">
                        {new Date(day.date).toLocaleDateString('en-IN', { weekday: 'short' })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="app-price-meta">
              <small>
                Last updated: {new Date(priceData.lastUpdated).toLocaleString('en-IN')} | 
                Source: {priceData.source} | 
                Reliability: {Math.round(priceData.reliability * 100)}%
              </small>
            </div>
          </div>
        )}

        {negotiationAdvice && (
          <div className="app-negotiation-display">
            <h3>🤝 Negotiation Advice</h3>
            <div className={`app-negotiation-action app-negotiation-action--${negotiationAdvice.action}`}>
              <strong>Recommendation: {negotiationAdvice.action.toUpperCase()}</strong>
            </div>
            <div className="app-negotiation-message">
              <p>{negotiationAdvice.message}</p>
            </div>
            {negotiationAdvice.counterOffer && (
              <div className="app-negotiation-counter">
                <strong>Suggested Counter Offer: ₹{negotiationAdvice.counterOffer}</strong>
              </div>
            )}
            {negotiationAdvice.reasoning && negotiationAdvice.reasoning.length > 0 && (
              <div className="app-negotiation-reasoning">
                <h4>Reasoning:</h4>
                <ul>
                  {negotiationAdvice.reasoning.map((reason, index) => (
                    <li key={index}>{reason}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {parsedQuery && (
          <div className="app-result">
            <h3>🧠 Voice Processing Results:</h3>
            <div className="app-result-grid">
              <div className="app-result-item">
                <strong>Original Text:</strong> "{parsedQuery.originalText}"
              </div>
              <div className="app-result-item">
                <strong>Language:</strong> {parsedQuery.language}
              </div>
              <div className="app-result-item">
                <strong>Detected Crop:</strong> {parsedQuery.crop || 'None detected'}
              </div>
              <div className="app-result-item">
                <strong>Detected Mandi:</strong> {parsedQuery.mandi || 'None detected'}
              </div>
              <div className="app-result-item">
                <strong>Intent:</strong> {parsedQuery.intent}
              </div>
              <div className="app-result-item">
                <strong>Confidence:</strong> {Math.round(parsedQuery.confidence * 100)}%
              </div>
            </div>
            {!priceData && parsedQuery.crop && parsedQuery.mandi && (
              <small>Price data lookup in progress...</small>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

export default App
