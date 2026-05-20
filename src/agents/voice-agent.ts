import { logger } from '../utils/logger';

export interface VoiceRequest {
  audio: Buffer;
  userId: string;
  language: 'en' | 'te' | 'hi';
}

export class VoiceAgent {
  async processVoiceCommand(request: VoiceRequest) {
    logger.info(`Voice Agent: Processing voice input from user ${request.userId} in ${request.language}`);

    try {
      // Step 1: Transcribe audio
      const transcript = await this.transcribeAudio(request.audio, request.language);
      logger.info(`Transcribed audio: ${transcript}`);
      
      // Step 2: Detect language
      const detectedLanguage = await this.detectLanguage(transcript);
      
      // Step 3: Extract intent
      const intent = this.extractVoiceIntent(transcript);
      
      // Step 4: Generate response
      const response = await this.generateVoiceResponse(intent, request.language);
      
      return {
        transcript,
        detected_language: detectedLanguage,
        intent,
        response,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Error in voice agent:', error);
      throw error;
    }
  }

  private async transcribeAudio(audio: Buffer, language: string): Promise<string> {
    logger.debug(`Transcribing audio in ${language}`);
    
    // In production, this would call Whisper API
    if (language === 'te') {
      return 'నాకు బిర్యాని కావాలి';
    }
    
    return 'I want biryani';
  }

  private async detectLanguage(text: string): Promise<string> {
    logger.debug('Detecting language');
    
    if (text.includes('ా') || text.includes('ఆ')) return 'te';
    if (text.includes('ी') || text.includes('ा')) return 'hi';
    return 'en';
  }

  private extractVoiceIntent(transcript: string): any {
    logger.debug('Extracting voice intent');
    
    const lowerText = transcript.toLowerCase();
    
    let intent = 'unknown';
    let budget = null;
    let cuisine = null;

    if (lowerText.includes('biryani') || lowerText.includes('బిర్యాని')) {
      cuisine = 'Biryani';
    }
    if (lowerText.includes('100') || lowerText.includes('₹')) {
      budget = 100;
    }

    if (cuisine || budget) {
      intent = 'search_and_order';
    }

    return {
      intent,
      cuisine,
      budget,
      confidence: 0.85
    };
  }

  private async generateVoiceResponse(intent: any, language: string): Promise<string> {
    logger.debug(`Generating voice response in ${language}`);
    
    if (language === 'te') {
      return 'నీకు బిర్యాని కలిపిన రెస్టారెంట్లు కనపడ్డారు';
    }
    
    return 'I found some biryani restaurants for you';
  }

  async generateSpeech(text: string, language: string = 'en'): Promise<Buffer> {
    logger.debug(`Generating speech for: ${text}`);
    
    // In production, this would call TTS API
    return Buffer.from('audio_data');
  }

  async supportedLanguages(): Promise<string[]> {
    return ['en', 'te', 'hi', 'ta', 'kn'];
  }
}
