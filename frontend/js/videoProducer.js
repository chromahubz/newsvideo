/**
 * Video Production Module
 * Handles the complete video production workflow
 */

class VideoProducer {
  constructor() {
    this.renderer = null;
    this.currentScript = null;
    this.currentConfig = {
      aspectRatio: '16:9',
      quality: 'hd',
      voice: 'professional-male',
      language: 'en',
      brandingEnabled: false,
      captionsEnabled: true,
      musicEnabled: false
    };
  }

  /**
   * Initialize video renderer
   */
  async initialize() {
    if (this.renderer) return;

    try {
      console.log('🎬 Initializing video renderer...');

      // Load renderer module
      if (typeof NewsVideoRenderer === 'undefined') {
        throw new Error('NewsVideoRenderer not loaded. Include newsRenderer.js first.');
      }

      this.renderer = new NewsVideoRenderer();

      // Load FFmpeg
      await this.renderer.load((progress) => {
        console.log(`Loading FFmpeg: ${progress}%`);
        this.updateProgress('ffmpeg-load', progress);
      });

      console.log('✅ Video renderer ready');
      return true;

    } catch (error) {
      console.error('Failed to initialize video renderer:', error);
      throw error;
    }
  }

  /**
   * Produce complete video from script
   * @param {Object} options - Production options
   */
  async produceVideo(options) {
    const {
      script,
      headline,
      category = 'general',
      aspectRatio = '16:9',
      voice = 'professional-male',
      language = 'en',
      branding = null,
      backgroundMusic = null,
      newsImages = [],  // Array of image URLs from news article
      stylePreset = null  // NEW: Style preset configuration
    } = options;

    if (!script) {
      throw new Error('Script is required');
    }

    try {
      this.updateStatus('Starting video production...');

      // Step 1: Generate voiceover
      this.updateStatus('Generating voiceover with TTS...');
      const audioBlob = await this.generateVoiceover(script, voice, language);
      this.updateProgress('voiceover', 100);

      // Step 2: Fetch footage (prioritize news images, fallback to stock)
      this.updateStatus('Preparing visual content...');
      const stockFootage = await this.fetchStockFootage(headline, category, 3, newsImages);
      this.updateProgress('footage', 100);

      // Step 3: Generate captions
      this.updateStatus('Generating captions...');
      const captions = this.generateCaptions(script, audioBlob);
      this.updateProgress('captions', 100);

      // Step 4: Render video
      this.updateStatus('Rendering video (this may take 2-5 minutes)...');

      const videoBlob = await this.renderer.renderVideo({
        audioFile: audioBlob,
        stockFootage,
        script,
        captions,
        aspectRatio,
        branding,
        backgroundMusic,
        stylePreset  // Forward style preset to renderer
      });

      this.updateProgress('render', 100);
      this.updateStatus('Video production complete!');

      return videoBlob;

    } catch (error) {
      console.error('Video production failed:', error);
      this.updateStatus(`Error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Generate voiceover using TTS API
   */
  async generateVoiceover(text, voice, language) {
    try {
      console.log('🎤 Attempting Groq TTS...');
      const response = await fetch(`${API_BASE}/tts/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice, language })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.warn(`⚠️ Groq TTS failed (${response.status}): ${errorText.substring(0, 100)}`);

        // Check if it's a rate limit error
        if (response.status === 500 && errorText.includes('rate_limit')) {
          console.warn('⚠️ Groq TTS rate limit reached - falling back to Browser TTS');
        }

        throw new Error(`TTS generation failed: ${response.statusText}`);
      }

      console.log('✅ Groq TTS succeeded');
      return await response.blob();

    } catch (error) {
      console.error('❌ Groq TTS error:', error.message);
      console.log('🔄 Falling back to Browser TTS (lower quality)...');

      // Fallback: Use Web Speech API (browser TTS)
      return await this.generateVoiceoverFallback(text, language);
    }
  }

  /**
   * Fallback: Generate silent audio (Groq TTS will be default when not rate limited)
   * Browser TTS can't be easily captured as audio file, so we create silent video
   */
  async generateVoiceoverFallback(text, language) {
    console.warn('⚠️ Generating SILENT video (Groq TTS unavailable)');
    console.log('💡 Tip: Wait ~2 hours for Groq to reset, or add audio later');

    // Create silent WAV file (30 seconds at 44100 Hz)
    const duration = 30; // seconds
    const sampleRate = 44100;
    const numSamples = duration * sampleRate;

    // WAV file format
    const wavHeader = new ArrayBuffer(44);
    const view = new DataView(wavHeader);

    // "RIFF" chunk
    view.setUint32(0, 0x52494646, false); // "RIFF"
    view.setUint32(4, 36 + numSamples * 2, true); // file size - 8
    view.setUint32(8, 0x57415645, false); // "WAVE"

    // "fmt " subchunk
    view.setUint32(12, 0x666d7420, false); // "fmt "
    view.setUint32(16, 16, true); // subchunk size
    view.setUint16(20, 1, true); // audio format (PCM)
    view.setUint16(22, 1, true); // num channels (mono)
    view.setUint32(24, sampleRate, true); // sample rate
    view.setUint32(28, sampleRate * 2, true); // byte rate
    view.setUint16(32, 2, true); // block align
    view.setUint16(34, 16, true); // bits per sample

    // "data" subchunk
    view.setUint32(36, 0x64617461, false); // "data"
    view.setUint32(40, numSamples * 2, true); // data size

    // Silent audio data (all zeros)
    const silentData = new Int16Array(numSamples);

    // Combine header and data
    const wavBlob = new Blob([wavHeader, silentData], { type: 'audio/wav' });

    console.log(`✅ Silent audio created (${duration}s)`);
    return wavBlob;
  }

  /**
   * Fetch stock footage (prioritize news images, then search related images, then fallback)
   */
  async fetchStockFootage(headline, category, count = 3, newsImages = []) {
    console.log(`🎬 fetchStockFootage called:`, { headline, category, count, newsImagesCount: newsImages.length });
    const footage = [];

    // 1. Use news article images first (highest priority)
    if (newsImages && newsImages.length > 0) {
      console.log(`📰 Using ${newsImages.length} news article image(s)`);
      footage.push(...newsImages.slice(0, count).map(url => ({
        url,
        duration: 5,
        width: 1920,
        height: 1080,
        source: 'news-article'
      })));
    }

    // 2. Search for related images on Pexels based on headline
    const remaining = count - footage.length;
    if (remaining > 0) {
      try {
        console.log(`🔍 Searching for ${remaining} related image(s)...`);
        const response = await fetch(`${API_BASE}/footage/search-images`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            headline,
            category,
            orientation: this.getOrientation(this.currentConfig.aspectRatio),
            perPage: remaining * 2 // Request more for variety
          })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.images && data.images.length > 0) {
            console.log(`✓ Found ${data.images.length} related images`);
            footage.push(...data.images.slice(0, remaining).map(img => ({
              url: img.url,
              duration: 5,
              width: img.width,
              height: img.height,
              source: 'pexels'
            })));
          } else {
            console.warn('   No images found for headline');
          }
        } else {
          console.warn('   Pexels image search failed:', response.statusText);
        }
      } catch (error) {
        console.warn('   Pexels image search error:', error.message);
      }
    }

    // 3. If still not enough, no fallback (will use FFmpeg colored background)
    if (footage.length < count) {
      console.log(`⚠️ Only ${footage.length}/${count} images available`);
    }

    console.log(`✅ Returning ${footage.length} images:`, footage.map(f => ({ source: f.source, url: f.url.substring(0, 50) })));
    return footage.slice(0, count);
  }

  /**
   * Get fallback footage (empty array - will trigger FFmpeg colored background)
   */
  getFallbackFootage(count) {
    // Return empty array - newsRenderer will create colored background with FFmpeg
    // This is better than using external placeholder services that may fail
    console.log('⚠️ No fallback images - renderer will create colored background');
    return [];
  }

  /**
   * Generate captions from script
   */
  generateCaptions(script, audioBlob) {
    // Simple caption generation - split script into sentences
    const sentences = script.match(/[^\.!\?]+[\.!\?]+/g) || [script];
    const averageDuration = 5; // seconds per sentence (rough estimate)

    return sentences.map((text, index) => ({
      text: text.trim(),
      start: index * averageDuration,
      end: (index + 1) * averageDuration
    }));
  }

  /**
   * Get video orientation based on aspect ratio
   */
  getOrientation(aspectRatio) {
    if (aspectRatio === '9:16') return 'portrait';
    if (aspectRatio === '1:1') return 'square';
    return 'landscape';
  }

  /**
   * Update production status
   */
  updateStatus(message) {
    const statusElement = document.getElementById('production-status');
    if (statusElement) {
      statusElement.textContent = message;
    }
    console.log('📹', message);
  }

  /**
   * Update progress bar
   */
  updateProgress(step, percentage) {
    const progressElement = document.getElementById(`progress-${step}`);
    if (progressElement) {
      progressElement.style.width = `${percentage}%`;
    }
  }
}

// Export for use in browser
if (typeof window !== 'undefined') {
  window.VideoProducer = VideoProducer;
}
