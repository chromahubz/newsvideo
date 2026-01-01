/**
 * Professional News Video Renderer
 * Browser-based video assembly using FFmpeg.wasm
 * Supports brand customization, multi-format output, and professional captions
 */

class NewsVideoRenderer {
  constructor() {
    this.ffmpeg = null;
    this.loaded = false;
    this.progressCallback = null;
  }

  /**
   * Load FFmpeg.wasm from CDN
   * @param {function} onProgress - Progress callback (0-100)
   */
  async load(onProgress = null) {
    if (this.loaded) return;

    this.progressCallback = onProgress;

    try {
      // Use older stable version 0.11.x that doesn't have CORS worker issues
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/@ffmpeg/ffmpeg@0.11.6/dist/ffmpeg.min.js';

      await new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });

      // FFmpeg is now available globally
      const { createFFmpeg, fetchFile } = window.FFmpeg;

      this.ffmpeg = createFFmpeg({
        log: true,
        corePath: 'https://unpkg.com/@ffmpeg/core@0.11.0/dist/ffmpeg-core.js',
        progress: (p) => {
          if (this.progressCallback) {
            this.progressCallback(Math.round(p.ratio * 100));
          }
        }
      });

      this.fetchFile = fetchFile;

      // Load FFmpeg (v0.11.x is stable and works without CORS issues)
      await this.ffmpeg.load();

      this.loaded = true;
      console.log('✅ FFmpeg.wasm v0.11.x loaded successfully (stable version)');

    } catch (error) {
      console.error('Failed to load FFmpeg:', error);
      throw new Error(`FFmpeg initialization failed: ${error.message}`);
    }
  }

  /**
   * Render professional news video
   * @param {Object} config - Video configuration
   * @returns {Promise<Blob>} Video blob
   */
  async renderVideo(config) {
    const {
      audioFile,          // Voiceover audio (Blob/File)
      stockFootage = [],  // Array of video clips [{url, duration}]
      script,             // Full script text
      captions = [],      // Array of caption segments [{text, start, end}]
      aspectRatio = '16:9', // '16:9', '9:16', '1:1', '4:3'
      branding = {},      // {logo, colors, lowerThird}
      backgroundMusic = null, // Background music file (optional)
      musicVolume = 0.2   // Background music volume (0-1)
    } = config;

    if (!this.loaded) {
      throw new Error('FFmpeg not loaded. Call load() first.');
    }

    try {
      console.log('🎬 Starting video render...');

      // 1. Write audio file
      console.log('📝 Writing audio file...');
      await this.ffmpeg.FS('writeFile', 'audio.mp3', await this.fetchFile(audioFile));

      // 2. Download and write stock footage
      console.log('📥 Downloading stock footage...');
      const clips = await this.downloadStockFootage(stockFootage);

      // 3. Get aspect ratio dimensions
      const dimensions = this.getAspectRatioDimensions(aspectRatio);

      // 4. Process video clips
      console.log('🎞️ Processing video clips...');
      await this.processVideoClips(clips, dimensions);

      // 5. Concatenate clips
      console.log('🔗 Concatenating clips...');
      await this.concatenateClips(clips.length);

      // 6. Add branding (logo, lower-thirds)
      console.log('🎨 Adding branding...');
      await this.addBranding(branding, dimensions);

      // 7. Add captions
      console.log('💬 Adding captions...');
      await this.addCaptions(captions, dimensions);

      // 8. Mix audio (voiceover + background music)
      console.log('🔊 Mixing audio...');
      await this.mixAudio(backgroundMusic, musicVolume);

      // 9. Final render
      console.log('🎥 Rendering final video...');
      await this.ffmpeg.exec([
        '-i', 'video_with_branding.mp4',
        '-i', 'final_audio.mp3',
        '-c:v', 'libx264',
        '-preset', 'ultrafast',
        '-crf', '23',
        '-c:a', 'aac',
        '-b:a', '192k',
        '-pix_fmt', 'yuv420p',
        '-shortest',
        '-y',
        'output.mp4'
      ]);

      // 10. Read output
      console.log('📦 Reading output...');
      const data = await this.ffmpeg.readFile('output.mp4');

      // 11. Cleanup
      await this.cleanup();

      console.log('✅ Video render complete!');
      return new Blob([data.buffer], { type: 'video/mp4' });

    } catch (error) {
      console.error('Video render error:', error);
      throw new Error(`Video rendering failed: ${error.message}`);
    }
  }

  /**
   * Download stock footage clips (supports both videos and images)
   */
  async downloadStockFootage(footage) {
    const clips = [];

    for (let i = 0; i < footage.length; i++) {
      const clip = footage[i];
      const isImage = this.isImageUrl(clip.url);
      const extension = isImage ? this.getImageExtension(clip.url) : 'mp4';
      const filename = `clip_${i}.${extension}`;

      try {
        const data = await this.fetchFile(clip.url);
        await this.ffmpeg.writeFile(filename, data);

        clips.push({
          filename,
          duration: clip.duration || 5,
          url: clip.url,
          isImage
        });
      } catch (error) {
        console.error(`Failed to download clip ${i}:`, error);
      }
    }

    return clips;
  }

  /**
   * Check if URL is an image
   */
  isImageUrl(url) {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const urlLower = url.toLowerCase();
    return imageExtensions.some(ext => urlLower.includes(ext));
  }

  /**
   * Get image extension from URL
   */
  getImageExtension(url) {
    const urlLower = url.toLowerCase();
    if (urlLower.includes('.png')) return 'png';
    if (urlLower.includes('.webp')) return 'webp';
    if (urlLower.includes('.gif')) return 'gif';
    return 'jpg';
  }

  /**
   * Process video clips (scale, crop, trim) and convert images to video
   */
  async processVideoClips(clips, dimensions) {
    for (let i = 0; i < clips.length; i++) {
      const clip = clips[i];

      if (clip.isImage) {
        // Convert image to video with Ken Burns zoom effect
        const zoomStart = 1.0;
        const zoomEnd = 1.2;
        const kenBurnsFilter = `scale=${dimensions.width * 1.3}:${dimensions.height * 1.3}:force_original_aspect_ratio=increase,zoompan=z='min(zoom+0.0015,${zoomEnd})':d=${clip.duration * 30}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=${dimensions.width}x${dimensions.height}:fps=30`;

        await this.ffmpeg.exec([
          '-loop', '1',
          '-i', clip.filename,
          '-vf', kenBurnsFilter,
          '-t', clip.duration.toString(),
          '-c:v', 'libx264',
          '-preset', 'ultrafast',
          '-pix_fmt', 'yuv420p',
          '-y',
          `processed_clip_${i}.mp4`
        ]);
      } else {
        // Process video clip normally
        await this.ffmpeg.exec([
          '-i', clip.filename,
          '-vf', `scale=${dimensions.width}:${dimensions.height}:force_original_aspect_ratio=increase,crop=${dimensions.width}:${dimensions.height},setsar=1,fps=30`,
          '-t', clip.duration.toString(),
          '-c:v', 'libx264',
          '-preset', 'ultrafast',
          '-an',
          '-y',
          `processed_clip_${i}.mp4`
        ]);
      }
    }
  }

  /**
   * Concatenate video clips
   */
  async concatenateClips(clipCount) {
    // Create concat file
    let concatContent = '';
    for (let i = 0; i < clipCount; i++) {
      concatContent += `file 'processed_clip_${i}.mp4'\n`;
    }

    await this.ffmpeg.writeFile('concat.txt', new TextEncoder().encode(concatContent));

    // Concatenate
    await this.ffmpeg.exec([
      '-f', 'concat',
      '-safe', '0',
      '-i', 'concat.txt',
      '-c', 'copy',
      '-y',
      'concatenated.mp4'
    ]);
  }

  /**
   * Add branding (logo, lower-thirds, colors)
   */
  async addBranding(branding, dimensions) {
    const { logo, lowerThird, colors } = branding;

    let filterComplex = '[0:v]';

    // Add logo overlay
    if (logo && logo.file) {
      await this.ffmpeg.writeFile('logo.png', await this.fetchFile(logo.file));

      const logoPosition = this.getLogoPosition(logo.position || 'top-right', dimensions);

      filterComplex += `overlay=${logoPosition.x}:${logoPosition.y}`;
    }

    // Add lower-third bar
    if (lowerThird && lowerThird.text) {
      const lowerThirdFilter = this.buildLowerThird(lowerThird, dimensions, colors);
      filterComplex += lowerThirdFilter;
    }

    filterComplex += '[vout]';

    await this.ffmpeg.exec([
      '-i', 'concatenated.mp4',
      ...(logo && logo.file ? ['-i', 'logo.png'] : []),
      '-filter_complex', filterComplex,
      '-map', '[vout]',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-y',
      'video_with_branding.mp4'
    ]);
  }

  /**
   * Add captions to video
   */
  async addCaptions(captions, dimensions) {
    if (!captions || captions.length === 0) return;

    // Generate SRT file
    const srtContent = this.generateSRT(captions);
    await this.ffmpeg.writeFile('captions.srt', new TextEncoder().encode(srtContent));

    // Apply captions using subtitles filter
    await this.ffmpeg.exec([
      '-i', 'video_with_branding.mp4',
      '-vf', `subtitles=captions.srt:force_style='FontSize=${Math.floor(dimensions.height * 0.05)},PrimaryColour=&HFFFFFF&,OutlineColour=&H000000&,BorderStyle=3,Outline=2,Shadow=0,MarginV=50'`,
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-y',
      'video_with_captions.mp4'
    ]);

    // Replace
    await this.ffmpeg.exec([
      '-i', 'video_with_captions.mp4',
      '-c', 'copy',
      '-y',
      'video_with_branding.mp4'
    ]);
  }

  /**
   * Mix audio (voiceover + background music)
   */
  async mixAudio(backgroundMusic, musicVolume) {
    if (!backgroundMusic) {
      // No background music, just use voiceover
      await this.ffmpeg.exec([
        '-i', 'audio.mp3',
        '-c:a', 'aac',
        '-b:a', '192k',
        '-y',
        'final_audio.mp3'
      ]);
      return;
    }

    // Write background music
    await this.ffmpeg.writeFile('music.mp3', await this.fetchFile(backgroundMusic));

    // Mix with ducking (music quieter when voice speaks)
    await this.ffmpeg.exec([
      '-i', 'audio.mp3',
      '-i', 'music.mp3',
      '-filter_complex', `[1:a]volume=${musicVolume}[music];[0:a][music]amix=inputs=2:duration=first`,
      '-c:a', 'aac',
      '-b:a', '192k',
      '-y',
      'final_audio.mp3'
    ]);
  }

  /**
   * Generate SRT subtitle file from captions
   */
  generateSRT(captions) {
    let srt = '';

    captions.forEach((caption, index) => {
      const startTime = this.formatSRTTimestamp(caption.start);
      const endTime = this.formatSRTTimestamp(caption.end);

      srt += `${index + 1}\n`;
      srt += `${startTime} --> ${endTime}\n`;
      srt += `${caption.text}\n\n`;
    });

    return srt;
  }

  /**
   * Format timestamp for SRT (HH:MM:SS,mmm)
   */
  formatSRTTimestamp(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')},${ms.toString().padStart(3, '0')}`;
  }

  /**
   * Get aspect ratio dimensions
   */
  getAspectRatioDimensions(aspectRatio) {
    const ratios = {
      '16:9': { width: 1920, height: 1080 },   // HD Landscape
      '9:16': { width: 1080, height: 1920 },   // Vertical (Shorts/Reels)
      '1:1': { width: 1080, height: 1080 },    // Square
      '4:3': { width: 1440, height: 1080 },    // Legacy TV
      '21:9': { width: 2560, height: 1080 }    // Ultrawide
    };

    return ratios[aspectRatio] || ratios['16:9'];
  }

  /**
   * Get logo position coordinates
   */
  getLogoPosition(position, dimensions) {
    const padding = 20;
    const logoSize = 150;

    const positions = {
      'top-left': { x: padding, y: padding },
      'top-right': { x: dimensions.width - logoSize - padding, y: padding },
      'bottom-left': { x: padding, y: dimensions.height - logoSize - padding },
      'bottom-right': { x: dimensions.width - logoSize - padding, y: dimensions.height - logoSize - padding },
      'center': { x: (dimensions.width - logoSize) / 2, y: (dimensions.height - logoSize) / 2 }
    };

    return positions[position] || positions['top-right'];
  }

  /**
   * Build lower-third graphics filter
   */
  buildLowerThird(lowerThird, dimensions, colors) {
    const backgroundColor = colors?.primary || '#0066cc';
    const textColor = '#FFFFFF';
    const height = 80;
    const yPosition = dimensions.height - height;

    return `,drawbox=x=0:y=${yPosition}:w=${dimensions.width}:h=${height}:color=${backgroundColor}@0.9:t=fill,drawtext=text='${this.escapeFFmpegText(lowerThird.text)}':fontsize=24:fontcolor=${textColor}:x=20:y=${yPosition + 30}`;
  }

  /**
   * Escape text for FFmpeg
   */
  escapeFFmpegText(text) {
    return text
      .replace(/\\/g, '\\\\\\\\')
      .replace(/'/g, "'\\\\\\''")
      .replace(/:/g, '\\:')
      .replace(/"/g, '\\\\"')
      .trim();
  }

  /**
   * Cleanup temporary files
   */
  async cleanup() {
    try {
      const files = await this.ffmpeg.listDir('/');
      for (const file of files) {
        if (file.isFile && file.name.endsWith('.mp4') || file.name.endsWith('.mp3') || file.name.endsWith('.txt')) {
          await this.ffmpeg.deleteFile(file.name);
        }
      }
    } catch (error) {
      console.warn('Cleanup failed:', error);
    }
  }

  /**
   * Check if FFmpeg is loaded
   */
  isLoaded() {
    return this.loaded;
  }
}

// Export for use in browser
if (typeof window !== 'undefined') {
  window.NewsVideoRenderer = NewsVideoRenderer;
}
