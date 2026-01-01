/**
 * Professional News Video Renderer - FFmpeg v0.11.x Compatible
 * Browser-based video assembly using stable FFmpeg.wasm
 */

class NewsVideoRenderer {
  constructor() {
    this.ffmpeg = null;
    this.loaded = false;
    this.progressCallback = null;
    this.fetchFile = null;
  }

  /**
   * Load FFmpeg.wasm v0.11.x (stable, no CORS issues)
   */
  async load(onProgress = null) {
    if (this.loaded) return;

    this.progressCallback = onProgress;

    try {
      // Load FFmpeg v0.11.6 (stable version without CORS worker issues)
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

      // Load FFmpeg
      await this.ffmpeg.load();

      // Note: Subtitles rendered as PNG overlays (avoids CORS font issues)
      console.log('ℹ️ Subtitles enabled via PNG overlay (Canvas-rendered)');
      console.log('   Video will render with: letterbox + zoom + PNG captions');

      this.loaded = true;
      console.log('✅ FFmpeg.wasm v0.11.x loaded successfully');

    } catch (error) {
      console.error('Failed to load FFmpeg:', error);
      throw new Error(`FFmpeg initialization failed: ${error.message}`);
    }
  }

  /**
   * Validate downloaded image data
   */
  async validateImageData(data) {
    // Check minimum size (real images are typically > 1KB)
    if (data.byteLength < 1000) {
      console.warn(`⚠️ Downloaded data too small (${data.byteLength} bytes) - likely error page`);
      return false;
    }

    // Check JPEG magic bytes (FF D8 FF)
    const arr = new Uint8Array(data);
    if (arr[0] === 0xFF && arr[1] === 0xD8 && arr[2] === 0xFF) {
      console.log(`✅ Valid JPEG detected (${data.byteLength} bytes)`);
      return true;
    }

    // Check PNG magic bytes (89 50 4E 47)
    if (arr[0] === 0x89 && arr[1] === 0x50 && arr[2] === 0x4E && arr[3] === 0x47) {
      console.log(`✅ Valid PNG detected (${data.byteLength} bytes)`);
      return true;
    }

    // Check WebP magic bytes (RIFF ... WEBP)
    if (arr[0] === 0x52 && arr[1] === 0x49 && arr[2] === 0x46 && arr[3] === 0x46) {
      console.log(`✅ Valid WebP detected (${data.byteLength} bytes)`);
      return true;
    }

    console.warn(`⚠️ Invalid image format - no recognized magic bytes`);
    return false;
  }

  /**
   * Download and validate image from URL with error handling
   */
  async downloadValidImage(url, retries = 2) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`📥 Downloading image (attempt ${attempt}/${retries})...`);
        console.log(`   URL: ${url.substring(0, 80)}...`);

        // First, try using native fetch to check if URL is accessible
        let response;
        try {
          response = await fetch(url, {
            mode: 'cors',
            credentials: 'omit',
            cache: 'no-cache'
          });

          if (!response.ok) {
            console.warn(`   ❌ HTTP ${response.status}: ${response.statusText}`);
            throw new Error(`HTTP ${response.status}`);
          }

          console.log(`   ✅ HTTP 200 OK`);

          // Check content type
          const contentType = response.headers.get('content-type');
          console.log(`   Content-Type: ${contentType}`);

          if (contentType && !contentType.includes('image')) {
            console.warn(`   ⚠️ Not an image (${contentType})`);
            return null;
          }

          // Get the blob
          const blob = await response.blob();
          console.log(`   Downloaded: ${blob.size} bytes`);

          if (blob.size < 1000) {
            console.warn(`   ⚠️ File too small (${blob.size} bytes)`);
            return null;
          }

          // Convert to Uint8Array for FFmpeg
          const arrayBuffer = await blob.arrayBuffer();
          const data = new Uint8Array(arrayBuffer);

          // Validate it's actually an image
          const isValid = await this.validateImageData(data);

          if (isValid) {
            return data;
          } else {
            console.warn(`   ⚠️ Invalid image format`);
            return null;
          }
        } catch (fetchError) {
          console.warn(`   ⚠️ Fetch failed: ${fetchError.message}`);

          // Fallback: try FFmpeg's fetchFile (works with some URLs)
          console.log(`   🔄 Trying FFmpeg fetchFile...`);
          const data = await this.fetchFile(url);

          if (data && data.byteLength > 1000) {
            const isValid = await this.validateImageData(data);
            if (isValid) {
              console.log(`   ✅ FFmpeg fetchFile succeeded`);
              return data;
            }
          }

          return null;
        }
      } catch (error) {
        console.warn(`⚠️ Image download failed (attempt ${attempt}): ${error.message}`);
        if (attempt === retries) {
          return null;
        }
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    return null;
  }

  /**
   * Create fallback colored background
   */
  async createFallbackBackground(text, dimensions) {
    console.log('🎨 Creating fallback colored background...');

    // Create a simple colored frame using FFmpeg
    // lavfi with color source
    await this.ffmpeg.run(
      '-f', 'lavfi',
      '-i', `color=c=0x1a1a2e:s=${dimensions.width}x${dimensions.height}:d=30`,
      '-pix_fmt', 'yuv420p',
      'input.jpg'
    );

    console.log('✅ Fallback background created');
  }

  /**
   * Generate styled background based on preset configuration
   * @param {Object} preset - Style preset from StylePresets.getPreset()
   * @param {Object} dimensions - Video dimensions {width, height}
   * @param {number} duration - Duration in seconds
   * @param {string} newsImageFilename - Filename of news image (for blurred_news type)
   * @returns {Promise<string>} Filename of generated background
   */
  async generateStyledBackground(preset, dimensions, duration, newsImageFilename = null) {
    console.log(`🎨 Generating ${preset.backgroundKey} background for ${preset.themeKey} theme...`);

    switch (preset.backgroundType.type) {
      case 'canvas-gradient':
        return await this.generateCanvasGradient(preset, dimensions);

      case 'canvas-texture':
        return await this.generateCanvasTexture(preset, dimensions);

      case 'image-url':
        const imageUrl = StylePresets.getThemedImageUrl(preset.themeKey);
        if (imageUrl) {
          return await this.downloadThemedImage(imageUrl);
        } else {
          console.warn('⚠️ No themed image URL, falling back to solid color');
          return await this.generateSolidBackground(preset.theme.colors.background, dimensions, duration);
        }

      case 'blur-filter':
        if (!newsImageFilename) {
          console.warn('⚠️ No news image provided for blurred_news background, using fallback');
          return await this.generateSolidBackground(preset.theme.colors.background, dimensions, duration);
        }
        return await this.applyBlurFilter(newsImageFilename, dimensions);

      default:
        console.error(`❌ Unknown background type: ${preset.backgroundType.type}, using fallback`);
        return await this.generateSolidBackground(preset.theme.colors.background, dimensions, duration);
    }
  }

  /**
   * Generate gradient background using HTML5 Canvas
   * @param {Object} preset - Style preset configuration
   * @param {Object} dimensions - Video dimensions
   * @returns {Promise<string>} Filename of generated gradient
   */
  async generateCanvasGradient(preset, dimensions) {
    console.log(`   🌈 Generating gradient from ${preset.theme.colors.primary} to ${preset.theme.colors.background}`);

    const canvas = document.createElement('canvas');
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;
    const ctx = canvas.getContext('2d');

    // Create top-to-bottom gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, dimensions.height);
    gradient.addColorStop(0, preset.theme.colors.primary);
    gradient.addColorStop(1, preset.theme.colors.background);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, dimensions.width, dimensions.height);

    // Convert canvas to JPEG
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    const arrayBuffer = await blob.arrayBuffer();
    const data = new Uint8Array(arrayBuffer);

    this.ffmpeg.FS('writeFile', 'bg_gradient.jpg', data);
    console.log(`   ✅ Gradient background created (${data.length} bytes)`);

    return 'bg_gradient.jpg';
  }

  /**
   * Generate textured background with noise using Canvas
   * @param {Object} preset - Style preset configuration
   * @param {Object} dimensions - Video dimensions
   * @returns {Promise<string>} Filename of generated texture
   */
  async generateCanvasTexture(preset, dimensions) {
    console.log(`   🔲 Generating textured background with noise`);

    const canvas = document.createElement('canvas');
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;
    const ctx = canvas.getContext('2d');

    // Fill with base color
    ctx.fillStyle = preset.theme.colors.background;
    ctx.fillRect(0, 0, dimensions.width, dimensions.height);

    // Add noise overlay
    const imageData = ctx.getImageData(0, 0, dimensions.width, dimensions.height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const noise = Math.random() * 40 - 20; // ±20 variation
      data[i] = Math.max(0, Math.min(255, data[i] + noise));       // R
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise)); // G
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise)); // B
    }

    ctx.putImageData(imageData, 0, 0);

    // Convert canvas to JPEG
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    const arrayBuffer = await blob.arrayBuffer();
    const imageBytes = new Uint8Array(arrayBuffer);

    this.ffmpeg.FS('writeFile', 'bg_texture.jpg', imageBytes);
    console.log(`   ✅ Textured background created (${imageBytes.length} bytes)`);

    return 'bg_texture.jpg';
  }

  /**
   * Download themed image from URL
   * @param {string} url - Image URL
   * @returns {Promise<string>} Filename of downloaded image
   */
  async downloadThemedImage(url) {
    console.log(`   📥 Downloading themed image: ${url.substring(0, 50)}...`);

    const imageData = await this.downloadValidImage(url);

    if (imageData) {
      this.ffmpeg.FS('writeFile', 'bg_themed.jpg', imageData);
      console.log(`   ✅ Themed image downloaded (${imageData.length} bytes)`);
      return 'bg_themed.jpg';
    } else {
      throw new Error('Failed to download themed image');
    }
  }

  /**
   * Apply blur + darken filter to news image for background
   * @param {string} newsImageFilename - Filename of news image
   * @param {Object} dimensions - Video dimensions
   * @returns {Promise<string>} Filename of blurred background
   */
  async applyBlurFilter(newsImageFilename, dimensions) {
    console.log(`   🌫️  Applying blur filter to ${newsImageFilename}...`);

    await this.ffmpeg.run(
      '-i', newsImageFilename,
      '-vf',
      `scale=${dimensions.width}:${dimensions.height}:force_original_aspect_ratio=crop,` +
      `crop=${dimensions.width}:${dimensions.height},` +
      `gblur=sigma=40,` +                         // Heavy gaussian blur
      `eq=brightness=-0.4:saturation=0.6`,        // Darken + desaturate
      '-pix_fmt', 'yuv420p',
      'bg_blurred.jpg'
    );

    const blurredData = this.ffmpeg.FS('readFile', 'bg_blurred.jpg');
    console.log(`   ✅ Blurred background created (${blurredData.length} bytes)`);

    return 'bg_blurred.jpg';
  }

  /**
   * Generate solid color background (fallback)
   * @param {string} color - Hex color code
   * @param {Object} dimensions - Video dimensions
   * @param {number} duration - Duration in seconds
   * @returns {Promise<string>} Filename of background
   */
  async generateSolidBackground(color, dimensions, duration) {
    console.log(`   🎨 Generating solid color background: ${color}`);

    await this.ffmpeg.run(
      '-f', 'lavfi',
      '-i', `color=c=${color}:s=${dimensions.width}x${dimensions.height}:d=${duration}`,
      '-pix_fmt', 'yuv420p',
      'bg_solid.jpg'
    );

    console.log(`   ✅ Solid background created`);
    return 'bg_solid.jpg';
  }

  /**
   * Render professional news video - SIMPLIFIED for v0.11.x
   */
  async renderVideo(config) {
    const {
      audioFile,
      stockFootage = [],
      script,
      captions = [],
      aspectRatio = '16:9',
      branding = {},
      backgroundMusic = null,
      musicVolume = 0.2,
      stylePreset = null  // CRITICAL: Extract stylePreset from config!
    } = config;

    console.log('🎬 renderVideo called with stylePreset:', stylePreset);

    if (!this.loaded) {
      throw new Error('FFmpeg not loaded. Call load() first.');
    }

    try {
      console.log('🎬 Starting video render (v0.11.x)...');

      // 1. Write audio file
      console.log('📝 Writing audio...');
      this.ffmpeg.FS('writeFile', 'audio.mp3', await this.fetchFile(audioFile));

      // 2. Get aspect ratio dimensions
      const dimensions = this.getAspectRatioDimensions(aspectRatio);

      // 2b. Define video duration upfront (needed for background generation)
      const videoDuration = 30; // Total video length in seconds

      // 3. Download ALL valid images (not just first one!)
      const validImages = [];

      console.log(`📊 MULTI-IMAGE DEBUG: Received ${stockFootage.length} images from videoProducer`);
      stockFootage.forEach((img, idx) => {
        console.log(`   Image ${idx + 1}: ${img.source} - ${img.url?.substring(0, 50)}`);
      });

      if (stockFootage.length > 0) {
        console.log(`🔍 Downloading ${stockFootage.length} image(s)...`);

        for (let i = 0; i < stockFootage.length; i++) {
          const clip = stockFootage[i];

          // Skip if not an image
          if (!this.isImageUrl(clip.url)) {
            console.log(`⏭️ Skipping non-image source: ${clip.url}`);
            continue;
          }

          console.log(`📸 Downloading image ${i + 1}/${stockFootage.length}: ${clip.url.substring(0, 60)}...`);

          // Upgrade URL to higher resolution
          const upgradedUrl = this.upgradeImageUrl(clip.url);
          if (upgradedUrl !== clip.url) {
            console.log(`   🔼 Upgraded to high-res: ${upgradedUrl.substring(0, 60)}...`);
          }

          const imageData = await this.downloadValidImage(upgradedUrl);

          if (imageData) {
            const imageSource = clip.source || 'stock';
            console.log(`✅ Downloaded image ${i + 1} from ${imageSource}`);
            validImages.push({
              data: imageData,
              source: imageSource,
              filename: `image${i + 1}.jpg`
            });
          } else {
            console.warn(`⚠️ Image ${i + 1} failed validation, skipping...`);
          }
        }
      }

      // 4. If no valid images found, create fallback background
      if (validImages.length === 0) {
        console.error('❌ NO VALID IMAGES FOUND - Using fallback');
        await this.createFallbackBackground(script, dimensions);
        validImages.push({
          data: null,
          source: 'fallback',
          filename: 'input.jpg'
        });
      }

      // Write all images to filesystem
      console.log(`💾 Writing ${validImages.length} image(s) to FFmpeg filesystem...`);
      for (const img of validImages) {
        if (img.data) {
          this.ffmpeg.FS('writeFile', img.filename, img.data);
          console.log(`   ✅ Wrote ${img.filename} (${img.data.byteLength} bytes)`);
        }
      }

      // 5. Generate subtitle PNGs for each image segment
      console.log(`📝 Generating subtitle PNGs...`);
      const scriptChunks = this.splitScriptForImages(script, validImages.length);
      const subtitlePNGs = [];

      for (let i = 0; i < scriptChunks.length; i++) {
        const chunk = scriptChunks[i];
        if (chunk) {
          console.log(`   📝 Subtitle ${i + 1}: "${chunk.substring(0, 50)}..."`);
          const pngData = await this.generateSubtitlePNG(
            chunk,
            dimensions.width,
            dimensions.height,
            config.stylePreset  // Pass preset for custom subtitle styling
          );
          const pngFilename = `subtitle${i + 1}.png`;
          this.ffmpeg.FS('writeFile', pngFilename, pngData);
          subtitlePNGs.push(pngFilename);
          console.log(`   ✅ Wrote ${pngFilename} (${pngData.length} bytes)`);
        }
      }

      // 6. Generate styled background (reuse across all segments)
      let backgroundFilename = null;
      console.log('🎨 Checking for stylePreset:', {
        hasPreset: !!config.stylePreset,
        preset: config.stylePreset,
        stylePresetsLoaded: typeof StylePresets !== 'undefined'
      });

      // TEMPORARILY DISABLED - filter_complex causing FFmpeg crash
      // TODO: Fix filter_complex syntax for custom backgrounds
      console.warn('⚠️ Custom backgrounds temporarily disabled - using default black letterbox');

      /*
      if (config.stylePreset && typeof StylePresets !== 'undefined') {
        try {
          console.log(`🎨 Getting preset: theme="${config.stylePreset.theme}", bg="${config.stylePreset.backgroundType}"`);
          const preset = StylePresets.getPreset(
            config.stylePreset.theme,
            config.stylePreset.backgroundType
          );
          console.log('🎨 Preset retrieved:', preset);

          backgroundFilename = await this.generateStyledBackground(
            preset,
            dimensions,
            videoDuration,
            validImages[0]?.filename  // Use first image for blurred_news type
          );

          console.log(`✅ Background generated: ${backgroundFilename}`);
        } catch (error) {
          console.error(`❌ Background generation failed:`, error);
          console.warn(`⚠️ Falling back to default black background`);
          backgroundFilename = null;
        }
      } else {
        if (!config.stylePreset) {
          console.warn('⚠️ No stylePreset provided in config, using black background');
        }
        if (typeof StylePresets === 'undefined') {
          console.error('❌ StylePresets not loaded! Check if stylePresets.js is included');
        }
      }
      */

      // 7. Create video segments for each image with subtitle overlay
      console.log(`\n🎞️ Creating video segments for ${validImages.length} image(s)...`);

      const durationPerImage = Math.floor(videoDuration / validImages.length);
      console.log(`   Duration per image: ${durationPerImage}s`);

      const videoSegments = [];

      for (let i = 0; i < validImages.length; i++) {
        const img = validImages[i];
        const segmentName = `segment${i + 1}.mp4`;

        console.log(`\n🎬 Processing image ${i + 1}/${validImages.length}:`);
        console.log(`   Source: ${img.source}`);
        console.log(`   Input: ${img.filename}`);
        console.log(`   Output: ${segmentName}`);

        // Build filter chain for this image
        const filters = [];

        // Step 1: Letterbox (fit image with bars - black or custom background)
        let letterboxFilter;
        if (backgroundFilename) {
          // Use custom background - will use -filter_complex instead of -vf
          console.log(`   🎨 Using custom background: ${backgroundFilename}`);
          letterboxFilter = null;  // Will be handled separately with -filter_complex
        } else {
          // Default black letterbox
          letterboxFilter = `scale=${dimensions.width}:${dimensions.height}:force_original_aspect_ratio=decrease,` +
            `pad=${dimensions.width}:${dimensions.height}:(ow-iw)/2:(oh-ih)/2:black`;
          filters.push(letterboxFilter);
        }

        // Step 2: Continuous zoom effect throughout segment duration
        const animation = this.getContinuousZoom(dimensions, durationPerImage);
        filters.push(animation);

        // Step 3: Convert image to video segment (without subtitle first)
        try {
          console.log(`   🎬 Starting FFmpeg render for segment ${i + 1}...`);

          if (backgroundFilename && letterboxFilter === null) {
            // Use -filter_complex for custom background
            const complexFilter =
              `movie=${backgroundFilename}:loop=0[bg];` +
              `[0:v]scale=${dimensions.width}:${dimensions.height}:force_original_aspect_ratio=decrease[img];` +
              `[bg][img]overlay=(W-w)/2:(H-h)/2[composed];` +
              `[composed]${animation}[out]`;

            console.log(`   🎨 Using custom background with filter_complex`);
            await this.ffmpeg.run(
              '-loop', '1',
              '-i', img.filename,
              '-filter_complex', complexFilter,
              '-map', '[out]',
              '-t', String(durationPerImage),
              '-pix_fmt', 'yuv420p',
              '-c:v', 'libx264',
              '-preset', 'ultrafast',
              '-r', '15',  // Lower framerate for faster rendering
              '-an',
              `temp${i + 1}.mp4`
            );
            console.log(`   ✅ FFmpeg completed segment ${i + 1} with custom background`);
          } else {
            // Use -vf for default black letterbox
            const filterChain = filters.join(',');

            console.log(`   ⚫ Using default black letterbox`);
            await this.ffmpeg.run(
              '-loop', '1',
              '-i', img.filename,
              '-vf', filterChain,
              '-t', String(durationPerImage),
              '-pix_fmt', 'yuv420p',
              '-c:v', 'libx264',
              '-preset', 'ultrafast',
              '-r', '15',  // Lower framerate for faster rendering
              '-an',
              `temp${i + 1}.mp4`
            );
            console.log(`   ✅ FFmpeg completed segment ${i + 1}`);
          }

          // Step 4: Overlay subtitle PNG if available
          if (subtitlePNGs[i]) {
            console.log(`   📝 Adding subtitle overlay: ${subtitlePNGs[i]}`);
            await this.ffmpeg.run(
              '-i', `temp${i + 1}.mp4`,
              '-i', subtitlePNGs[i],
              '-filter_complex', '[0:v][1:v]overlay=0:0',
              '-c:v', 'libx264',
              '-preset', 'ultrafast',
              '-pix_fmt', 'yuv420p',
              '-an',
              segmentName
            );

            // Clean up temp file
            this.ffmpeg.FS('unlink', `temp${i + 1}.mp4`);
          } else {
            // No subtitle, just rename temp file
            const tempData = this.ffmpeg.FS('readFile', `temp${i + 1}.mp4`);
            this.ffmpeg.FS('writeFile', segmentName, tempData);
            this.ffmpeg.FS('unlink', `temp${i + 1}.mp4`);
          }

          // Verify segment was created
          const segmentData = this.ffmpeg.FS('readFile', segmentName);
          console.log(`   ✅ Segment ${i + 1} created with subtitles (${segmentData.length} bytes)`);
          videoSegments.push(segmentName);
        } catch (err) {
          console.error(`   ❌ Failed to create segment ${i + 1}:`, err.message);
          throw new Error(`Segment ${i + 1} creation failed: ${err.message}`);
        }
      }

      // 6. Concatenate all video segments
      console.log(`\n🎬 Concatenating ${videoSegments.length} video segment(s)...`);

      if (videoSegments.length === 1) {
        // Only one segment, just rename it
        console.log('   Single segment - no concatenation needed');
        const segmentData = this.ffmpeg.FS('readFile', videoSegments[0]);
        this.ffmpeg.FS('writeFile', 'video.mp4', segmentData);
      } else {
        // Multiple segments - concatenate them
        // Create concat filter input file
        const concatList = videoSegments.map(seg => `file '${seg}'`).join('\n');
        this.ffmpeg.FS('writeFile', 'concat.txt', concatList);
        console.log(`   Concat list:\n${concatList}`);

        await this.ffmpeg.run(
          '-f', 'concat',
          '-safe', '0',
          '-i', 'concat.txt',
          '-c', 'copy',
          'video.mp4'
        );
        console.log('   ✅ Segments concatenated successfully');
      }

      // 7. Merge video + audio
      console.log('🔊 Merging audio...');

      // Check if video.mp4 exists
      try {
        const videoCheck = this.ffmpeg.FS('readFile', 'video.mp4');
        console.log(`   ✓ video.mp4 exists (${videoCheck.length} bytes)`);
      } catch (e) {
        throw new Error('video.mp4 not found after concatenation');
      }

      try {
        await this.ffmpeg.run(
          '-i', 'video.mp4',
          '-i', 'audio.mp3',
          '-c:v', 'copy',
          '-c:a', 'aac',
          '-b:a', '192k',
          '-shortest',
          'output.mp4'
        );
        console.log('   ✅ Audio merged successfully');
      } catch (mergeError) {
        console.error('   ❌ Audio merge failed, trying without audio copy...');
        // Fallback: re-encode video if copy fails
        await this.ffmpeg.run(
          '-i', 'video.mp4',
          '-i', 'audio.mp3',
          '-c:v', 'libx264',
          '-preset', 'ultrafast',
          '-c:a', 'aac',
          '-b:a', '192k',
          '-shortest',
          'output.mp4'
        );
        console.log('   ✅ Audio merged with re-encoding');
      }

      // 8. Read output
      console.log('📦 Reading output...');
      const data = this.ffmpeg.FS('readFile', 'output.mp4');

      // 7. Cleanup
      await this.cleanup();

      console.log('✅ Video render complete!');
      return new Blob([data.buffer], { type: 'video/mp4' });

    } catch (error) {
      console.error('Video render error:', error);
      throw new Error(`Video rendering failed: ${error.message}`);
    }
  }

  /**
   * Check if URL is an image
   */
  isImageUrl(url) {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const urlLower = url.toLowerCase();

    // Check for standard image extensions
    if (imageExtensions.some(ext => urlLower.includes(ext))) {
      return true;
    }

    // Also accept placeholder services (via.placeholder.com)
    if (urlLower.includes('placeholder.com')) {
      return true;
    }

    return false;
  }

  /**
   * Get continuous zoom animation with proper duration
   * Applies smooth zoom-in throughout the entire segment
   * Uses frame-based calculation to avoid accumulation errors (no shake)
   */
  getContinuousZoom(dimensions, durationSeconds) {
    const fps = 30;
    const totalFrames = durationSeconds * fps;

    // Zoom from 1.0 to 1.3 (30% zoom) over the duration
    const startZoom = 1.0;
    const endZoom = 1.3;
    const zoomIncrement = (endZoom - startZoom) / totalFrames;

    // Use frame number (on) instead of accumulating zoom - prevents shake
    // on starts at 0 and increments by 1 each frame
    // Formula: z = startZoom + (increment * frameNumber)
    const zoomAnimation = `zoompan=z='min(${startZoom}+(${zoomIncrement.toFixed(6)}*on),${endZoom})':d=${totalFrames}:s=${dimensions.width}x${dimensions.height}:fps=${fps}`;

    console.log(`   🎬 Animation: Continuous Zoom In (${startZoom} → ${endZoom} over ${durationSeconds}s) - no shake`);
    return zoomAnimation;
  }

  /**
   * Get aspect ratio dimensions
   */
  getAspectRatioDimensions(aspectRatio) {
    const ratios = {
      '16:9': { width: 1920, height: 1080 },
      '9:16': { width: 1080, height: 1920 },  // VERTICAL (TikTok/Reels)
      '1:1': { width: 1080, height: 1080 },
      '4:3': { width: 1440, height: 1080 }
    };
    return ratios[aspectRatio] || ratios['9:16'];  // Default to vertical
  }

  /**
   * Upgrade image URL to higher resolution
   */
  upgradeImageUrl(url) {
    // BBC News images - change size parameters
    if (url.includes('ichef.bbci.co.uk')) {
      // BBC uses /976 or /660 in URLs, upgrade to /1920
      return url.replace(/\/(976|660|480|320|240)/, '/1920');
    }

    // Reddit preview images - upgrade resolution
    if (url.includes('preview.redd.it') || url.includes('external-preview.redd.it')) {
      // Remove width/height params to get full size
      return url.split('?')[0];
    }

    return url;
  }

  /**
   * Split script into chunks for multiple images
   * Each image gets a portion of the script
   */
  splitScriptForImages(script, imageCount) {
    if (imageCount <= 1) return [script];

    // Split into sentences
    const sentences = script.match(/[^.!?]+[.!?]+/g) || [script];

    // Distribute sentences evenly across images
    const chunks = [];
    const sentencesPerImage = Math.ceil(sentences.length / imageCount);

    for (let i = 0; i < imageCount; i++) {
      const start = i * sentencesPerImage;
      const end = start + sentencesPerImage;
      const chunk = sentences.slice(start, end).join(' ').trim();
      if (chunk) chunks.push(chunk);
    }

    return chunks.length > 0 ? chunks : [script];
  }

  /**
   * Escape text for FFmpeg drawtext filter
   */
  escapeText(text) {
    return text
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/:/g, '\\:')
      .replace(/\n/g, ' ')
      .trim()
      .substring(0, 100);  // Limit length
  }

  /**
   * Generate subtitle PNG with transparent background using Canvas
   * @param {string} text - Text to render
   * @param {number} width - Video width
   * @param {number} height - Video height
   * @param {number} maxWidth - Maximum text width (percentage of video width)
   * @returns {Promise<Uint8Array>} PNG image data
   */
  async generateSubtitlePNG(text, width, height, stylePreset = null, maxWidth = 0.85) {
    return new Promise((resolve, reject) => {
      try {
        // Create canvas
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // Transparent background
        ctx.clearRect(0, 0, width, height);

        // Get subtitle style from preset or use defaults
        let subtitleStyle = {
          fontSize: Math.floor(height / 32),
          fontWeight: 'bold',
          fillColor: '#FFFFFF',
          strokeColor: '#000000',
          lineWidth: null,  // Auto-calculate
          bottomMargin: 0.12
        };

        if (stylePreset && typeof StylePresets !== 'undefined') {
          try {
            const preset = StylePresets.getPreset(stylePreset.theme, stylePreset.backgroundType);
            const baseFontSize = Math.floor(height / preset.theme.subtitle.fontSize);

            subtitleStyle = {
              fontSize: baseFontSize,
              fontWeight: preset.theme.subtitle.fontWeight,
              fillColor: preset.theme.colors.subtitleText,
              strokeColor: preset.theme.colors.subtitleOutline,
              lineWidth: preset.theme.subtitle.outlineWidth === 'auto'
                ? Math.max(2, baseFontSize / 10)
                : preset.theme.subtitle.outlineWidth,
              bottomMargin: preset.theme.subtitle.bottomMargin
            };
          } catch (error) {
            console.warn('⚠️ Failed to load preset subtitle style, using defaults:', error.message);
          }
        }

        // Apply text styling
        ctx.font = `${subtitleStyle.fontWeight} ${subtitleStyle.fontSize}px Arial, sans-serif`;
        ctx.fillStyle = subtitleStyle.fillColor;
        ctx.strokeStyle = subtitleStyle.strokeColor;
        ctx.lineWidth = subtitleStyle.lineWidth || Math.max(2, subtitleStyle.fontSize / 10);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Calculate maximum text width with horizontal margins
        const maxTextWidth = width * maxWidth; // 85% of video width

        // Smart word wrap based on actual pixel width
        const words = text.split(' ');
        const lines = [];
        let currentLine = '';

        words.forEach(word => {
          const testLine = currentLine + (currentLine ? ' ' : '') + word;
          const testWidth = ctx.measureText(testLine).width;

          if (testWidth > maxTextWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
          } else {
            currentLine = testLine;
          }
        });
        if (currentLine) lines.push(currentLine);

        // Limit to 3 lines max
        const displayLines = lines.slice(0, 3);

        // Calculate starting Y position using preset bottom margin
        const lineHeight = subtitleStyle.fontSize * 1.5;
        const totalHeight = displayLines.length * lineHeight;
        const startY = height - totalHeight - (height * subtitleStyle.bottomMargin);

        // Draw each line
        displayLines.forEach((line, index) => {
          const y = startY + (index * lineHeight);

          // Draw black outline (stroke) - draw multiple times for better visibility
          ctx.strokeText(line, width / 2, y);
          ctx.strokeText(line, width / 2, y); // Double stroke for thicker outline

          // Draw white text (fill)
          ctx.fillText(line, width / 2, y);
        });

        // Convert canvas to PNG blob
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error('Failed to create PNG blob'));
            return;
          }

          // Convert blob to Uint8Array for FFmpeg
          const reader = new FileReader();
          reader.onload = () => {
            const arrayBuffer = reader.result;
            resolve(new Uint8Array(arrayBuffer));
          };
          reader.onerror = reject;
          reader.readAsArrayBuffer(blob);
        }, 'image/png');

      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Cleanup temporary files
   */
  async cleanup() {
    try {
      const files = ['audio.mp3', 'input.jpg', 'input.mp4', 'video.mp4', 'output.mp4'];
      for (const file of files) {
        try {
          this.ffmpeg.FS('unlink', file);
        } catch (e) {
          // File might not exist, ignore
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
