const Groq = require('groq-sdk');

class GroqClient {
  constructor(apiKey) {
    this.groq = new Groq({
      apiKey: apiKey || process.env.GROQ_API_KEY
    });

    // Model configurations (updated for latest Groq models)
    this.models = {
      // LLMs for script generation
      llama: 'llama-3.3-70b-versatile',    // Latest Llama 3.3 (best for news scripts)
      llamaFast: 'llama-3.1-8b-instant',   // Faster, lower cost
      mixtral: 'mixtral-8x7b-32768',       // Alternative option

      // Whisper for transcription
      whisper: 'whisper-large-v3-turbo',   // Latest Whisper (faster transcription)

      // TTS
      tts: 'playai-tts'                    // PlayAI TTS model
    };
  }

  /**
   * Generate news script using Groq Llama 3.1 70B
   * @param {Object} params - Script generation parameters
   * @param {string} params.headline - News headline
   * @param {string} params.summary - News summary/content
   * @param {string} params.template - Script template type (breaking|summary|investigative)
   * @param {string} params.language - Target language (en|es|fr|de|it|pt)
   * @param {number} params.duration - Video duration in seconds (30|60|90)
   * @param {function} params.onStream - Callback for streaming tokens (optional)
   * @returns {Promise<Object>} Generated script with metadata
   */
  async generateScript({
    headline,
    summary,
    template = 'breaking',
    language = 'en',
    duration = 30,
    onStream = null
  }) {
    const wordCount = this._getWordCount(duration);
    const systemPrompt = this._getScriptSystemPrompt(template, language, wordCount);
    const userPrompt = this._buildScriptUserPrompt(headline, summary, template);

    try {
      const params = {
        model: this.models.llama,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 600,
        top_p: 0.95,
        stream: Boolean(onStream)
      };

      if (onStream) {
        // Streaming mode for real-time UI updates
        const stream = await this.groq.chat.completions.create(params);
        let fullScript = '';

        for await (const chunk of stream) {
          const content = chunk.choices[0]?.delta?.content || '';
          fullScript += content;
          onStream(content, fullScript);
        }

        return {
          script: fullScript,
          wordCount: this._countWords(fullScript),
          estimatedDuration: this._estimateDuration(fullScript),
          language,
          template
        };
      } else {
        // Non-streaming mode
        const completion = await this.groq.chat.completions.create(params);
        const script = completion.choices[0]?.message?.content || '';

        return {
          script,
          wordCount: this._countWords(script),
          estimatedDuration: this._estimateDuration(script),
          language,
          template,
          usage: {
            promptTokens: completion.usage?.prompt_tokens || 0,
            completionTokens: completion.usage?.completion_tokens || 0,
            totalTokens: completion.usage?.total_tokens || 0
          }
        };
      }
    } catch (error) {
      throw new Error(`Groq script generation failed: ${error.message}`);
    }
  }

  /**
   * Transcribe audio/video using Groq Whisper Large v3
   * @param {Buffer|Blob|File} audioFile - Audio file buffer or blob
   * @param {Object} options - Transcription options
   * @param {string} options.language - Audio language (optional, auto-detect if not provided)
   * @param {boolean} options.timestamps - Include word-level timestamps (default: true)
   * @param {string} options.format - Output format: text|srt|vtt (default: text)
   * @returns {Promise<Object>} Transcription result with timestamps
   */
  async transcribeAudio(audioFile, options = {}) {
    const {
      language = null,
      timestamps = true,
      format = 'text'
    } = options;

    try {
      const transcription = await this.groq.audio.transcriptions.create({
        file: audioFile,
        model: this.models.whisper,
        language: language || undefined,
        response_format: format === 'srt' ? 'srt' : format === 'vtt' ? 'vtt' : 'verbose_json',
        temperature: 0.0  // Most accurate transcription
      });

      if (format === 'srt' || format === 'vtt') {
        // Return subtitle file directly
        return {
          subtitles: transcription,
          format,
          language: language || 'auto-detected'
        };
      } else {
        // Return full JSON with timestamps
        return {
          text: transcription.text,
          segments: transcription.segments || [],
          language: transcription.language || language || 'auto-detected',
          duration: transcription.duration || 0,
          words: transcription.words || []  // Word-level timestamps if available
        };
      }
    } catch (error) {
      throw new Error(`Groq Whisper transcription failed: ${error.message}`);
    }
  }

  /**
   * Translate news script to target language using Groq Llama
   * @param {string} script - Original script
   * @param {string} sourceLanguage - Source language code (en|es|fr|de)
   * @param {string} targetLanguage - Target language code
   * @returns {Promise<Object>} Translated script
   */
  async translateScript(script, sourceLanguage, targetLanguage) {
    const systemPrompt = `You are a professional translator specializing in broadcast news.
Translate the following news script from ${this._getLanguageName(sourceLanguage)} to ${this._getLanguageName(targetLanguage)}.

CRITICAL REQUIREMENTS:
- Preserve journalistic tone and accuracy
- Maintain the same urgency and professionalism
- Keep technical terms consistent
- Preserve formatting and structure
- Ensure natural flow in target language
- Do NOT add or remove information

Output ONLY the translated script, no explanations.`;

    try {
      const completion = await this.groq.chat.completions.create({
        model: this.models.llama,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: script }
        ],
        temperature: 0.3,  // Lower temperature for more accurate translation
        max_tokens: 800
      });

      const translatedScript = completion.choices[0]?.message?.content || '';

      return {
        originalScript: script,
        translatedScript,
        sourceLanguage,
        targetLanguage,
        wordCount: this._countWords(translatedScript)
      };
    } catch (error) {
      throw new Error(`Groq translation failed: ${error.message}`);
    }
  }

  /**
   * Generate TTS audio using Groq PlayAI
   * @param {string} text - Text to convert to speech
   * @param {string} voice - Voice ID (default: Aaliyah-PlayAI)
   * @param {string} language - Language code (en|es|fr|de)
   * @returns {Promise<Buffer>} Audio buffer (WAV format)
   */
  async generateTTS(text, voice = 'Aaliyah-PlayAI', language = 'en') {
    try {
      const response = await this.groq.audio.speech.create({
        model: 'playai-tts',
        voice: voice,
        input: text,
        response_format: 'wav'
      });

      // Convert response to buffer
      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);

    } catch (error) {
      throw new Error(`Groq TTS generation failed: ${error.message}`);
    }
  }

  /**
   * Get available Groq TTS voices
   * @returns {Array} List of available voices
   */
  getAvailableTTSVoices() {
    return [
      {
        id: 'Aaliyah-PlayAI',
        name: 'Aaliyah',
        description: 'Professional female voice, clear and natural',
        language: 'en'
      },
      {
        id: 'Angelo-PlayAI',
        name: 'Angelo',
        description: 'Professional male voice, authoritative',
        language: 'en'
      },
      {
        id: 'Eleanor-PlayAI',
        name: 'Eleanor',
        description: 'Warm female voice, friendly and engaging',
        language: 'en'
      },
      {
        id: 'Thunder-PlayAI',
        name: 'Thunder',
        description: 'Deep male voice, news anchor style',
        language: 'en'
      },
      {
        id: 'Mason-PlayAI',
        name: 'Mason',
        description: 'Professional male broadcaster voice',
        language: 'en'
      },
      {
        id: 'Ruby-PlayAI',
        name: 'Ruby',
        description: 'Clear female news voice',
        language: 'en'
      }
    ];
  }

  /**
   * Categorize news headline using Groq Llama
   * @param {string} headline - News headline
   * @param {string} summary - Brief summary (optional)
   * @returns {Promise<string>} Category (politics|world|tech|health|economy|science|climate|other)
   */
  async categorizeNews(headline, summary = '') {
    const prompt = `Categorize this news headline into ONE category: politics, world, tech, health, economy, science, climate, or other.

Headline: ${headline}
${summary ? `Summary: ${summary}` : ''}

Respond with ONLY the category name, nothing else.`;

    try {
      const completion = await this.groq.chat.completions.create({
        model: this.models.llamaFast,  // Use faster model for simple classification
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1,
        max_tokens: 10
      });

      const category = completion.choices[0]?.message?.content.trim().toLowerCase();
      const validCategories = ['politics', 'world', 'tech', 'health', 'economy', 'science', 'climate'];

      return validCategories.includes(category) ? category : 'other';
    } catch (error) {
      console.error('Categorization failed:', error.message);
      return 'other';
    }
  }

  // ========== PRIVATE HELPER METHODS ==========

  _getWordCount(durationSeconds) {
    // Professional news anchors speak at 150-160 words per minute
    const wordsPerMinute = 155;
    return Math.round((durationSeconds / 60) * wordsPerMinute);
  }

  _countWords(text) {
    return text.trim().split(/\s+/).length;
  }

  _estimateDuration(text) {
    const wordCount = this._countWords(text);
    const wordsPerMinute = 155;
    return Math.round((wordCount / wordsPerMinute) * 60); // in seconds
  }

  _getLanguageName(code) {
    const languages = {
      'en': 'English',
      'es': 'Spanish',
      'fr': 'French',
      'de': 'German',
      'it': 'Italian',
      'pt': 'Portuguese',
      'zh': 'Chinese',
      'ja': 'Japanese',
      'ar': 'Arabic',
      'hi': 'Hindi'
    };
    return languages[code] || code;
  }

  _getScriptSystemPrompt(template, language, wordCount) {
    const languageName = this._getLanguageName(language);

    const basePrompt = `You are a professional broadcast news script writer for ${languageName} television networks.

CRITICAL REQUIREMENTS:
- Write in ${languageName} language
- Use professional broadcast journalism tone
- Target word count: ${wordCount} words (±10%)
- Speak directly to viewers (second person)
- Stick to FACTS only - no speculation or opinions
- Clear, concise, conversational but authoritative
- Suitable for professional news anchors to read

`;

    const templatePrompts = {
      breaking: `BREAKING NEWS FORMAT:
1. HOOK (3 seconds): "Breaking news..." or "We have just learned..."
2. HEADLINE (5 seconds): State the main headline clearly and urgently
3. CONTEXT (10 seconds): Essential background viewers need to know
4. KEY FACTS (8-10 seconds): 3-5 crucial, verified facts
5. IMPACT (4 seconds): Why this matters to viewers

Tone: Urgent, serious, authoritative`,

      summary: `NEWS SUMMARY FORMAT:
1. INTRO (5 seconds): "Here are today's top stories..." or similar
2. STORY 1 (15 seconds): First headline + 2-3 key facts
3. STORY 2 (15 seconds): Second headline + 2-3 key facts
4. STORY 3 (15 seconds): Third headline + 2-3 key facts
5. OUTRO (10 seconds): Brief closing statement

Tone: Professional, balanced, informative`,

      investigative: `INVESTIGATIVE REPORT FORMAT:
1. QUESTION (5 seconds): Pose the central question
2. BACKGROUND (20 seconds): Context and why it matters
3. EVIDENCE (30 seconds): Present key findings and facts
4. ANALYSIS (20 seconds): What experts say, implications
5. CONCLUSION (15 seconds): What we know and don't know

Tone: Thoughtful, analytical, balanced`
    };

    return basePrompt + (templatePrompts[template] || templatePrompts['breaking']);
  }

  _buildScriptUserPrompt(headline, summary, template) {
    return `Write a professional broadcast news script based on this information:

HEADLINE: ${headline}

${summary ? `SUMMARY: ${summary}` : ''}

Remember to write ONLY the script text that the news anchor will read aloud. Do not include stage directions, camera cues, or formatting instructions. Just the spoken words.`;
  }
}

module.exports = GroqClient;
