/**
 * Style Preset System for Professional News Videos
 * Defines visual themes, background types, and subtitle styles
 *
 * 4 Themes × 4 Background Types = 16 total preset combinations
 */

const StylePresets = {
  // ============================================================
  // THEME DEFINITIONS
  // ============================================================

  themes: {
    professional: {
      name: 'Professional/Corporate',
      description: 'Clean, trustworthy, blue-toned',
      colors: {
        primary: '#1e3a8a',      // Deep blue
        secondary: '#3b82f6',    // Bright blue
        accent: '#60a5fa',       // Light blue
        text: '#ffffff',         // White
        background: '#1a1a2e',   // Dark navy
        subtitleText: '#ffffff',
        subtitleOutline: '#000000'
      },
      subtitle: {
        fontSize: 32,            // Height divisor (height/32)
        fontWeight: 'bold',
        outlineWidth: 'auto',    // Auto-calculate as fontSize/10
        bottomMargin: 0.12       // 12% from bottom
      }
    },

    dynamic: {
      name: 'Dynamic/Modern',
      description: 'Vibrant, energetic, bold colors',
      colors: {
        primary: '#dc2626',      // Red
        secondary: '#f59e0b',    // Orange
        accent: '#fbbf24',       // Yellow
        text: '#ffffff',
        background: '#0f172a',   // Slate 900
        subtitleText: '#fbbf24', // Yellow text
        subtitleOutline: '#dc2626' // Red outline
      },
      subtitle: {
        fontSize: 28,            // Slightly larger
        fontWeight: 'bold',
        outlineWidth: 4,         // Thicker outline
        bottomMargin: 0.15       // 15% from bottom
      }
    },

    cinematic: {
      name: 'Cinematic/Dramatic',
      description: 'Dark, high contrast, theatrical',
      colors: {
        primary: '#000000',      // Black
        secondary: '#404040',    // Dark gray
        accent: '#b91c1c',       // Deep red
        text: '#ffffff',
        background: '#000000',   // Pure black
        subtitleText: '#e5e5e5', // Light gray
        subtitleOutline: '#000000' // Black outline
      },
      subtitle: {
        fontSize: 30,
        fontWeight: 'bold',
        outlineWidth: 5,         // Very thick outline
        bottomMargin: 0.10       // 10% from bottom
      }
    },

    minimal: {
      name: 'Minimal/Clean',
      description: 'Light, simple, airy',
      colors: {
        primary: '#ffffff',      // White
        secondary: '#f3f4f6',    // Gray 100
        accent: '#2563eb',       // Blue 600
        text: '#1f2937',         // Gray 800
        background: '#f9fafb',   // Gray 50
        subtitleText: '#1f2937', // Dark text
        subtitleOutline: '#ffffff' // White outline
      },
      subtitle: {
        fontSize: 32,
        fontWeight: 'normal',    // Not bold
        outlineWidth: 3,
        bottomMargin: 0.12
      }
    }
  },

  // ============================================================
  // BACKGROUND TYPE DEFINITIONS
  // ============================================================

  backgroundTypes: {
    gradient: {
      name: 'Gradient',
      description: 'Smooth color transition',
      type: 'canvas-gradient'
    },

    textured: {
      name: 'Textured',
      description: 'Noise/grain effect',
      type: 'canvas-texture'
    },

    themed: {
      name: 'Themed Image',
      description: 'Static background image',
      type: 'image-url',

      // Curated Unsplash images for each theme
      images: {
        professional: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=1920&q=80&fit=crop', // Newsroom
        dynamic: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=1920&q=80&fit=crop',     // City lights
        cinematic: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1920&q=80&fit=crop',  // World map
        minimal: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=1920&q=80&fit=crop'        // Clean gradient
      }
    },

    blurred_news: {
      name: 'Blurred News Image',
      description: 'Darkened/blurred article image',
      type: 'blur-filter'
    }
  },

  // ============================================================
  // HELPER METHODS
  // ============================================================

  /**
   * Get a preset configuration by theme and background type
   * @param {string} themeKey - Theme name (professional, dynamic, cinematic, minimal)
   * @param {string} backgroundKey - Background type (gradient, textured, themed, blurred_news)
   * @returns {Object} Complete preset configuration
   */
  getPreset(themeKey, backgroundKey) {
    // Validate and fallback to defaults
    if (!this.themes[themeKey]) {
      console.warn(`Unknown theme: ${themeKey}, using professional`);
      themeKey = 'professional';
    }

    if (!this.backgroundTypes[backgroundKey]) {
      console.warn(`Unknown background: ${backgroundKey}, using gradient`);
      backgroundKey = 'gradient';
    }

    return {
      theme: this.themes[themeKey],
      backgroundType: this.backgroundTypes[backgroundKey],
      themeKey: themeKey,
      backgroundKey: backgroundKey
    };
  },

  /**
   * Get all available theme keys
   * @returns {Array} Array of theme keys
   */
  getThemeKeys() {
    return Object.keys(this.themes);
  },

  /**
   * Get all available background type keys
   * @returns {Array} Array of background type keys
   */
  getBackgroundKeys() {
    return Object.keys(this.backgroundTypes);
  },

  /**
   * Get themed image URL for a specific theme
   * @param {string} themeKey - Theme name
   * @returns {string|null} Image URL or null
   */
  getThemedImageUrl(themeKey) {
    if (this.backgroundTypes.themed.images[themeKey]) {
      return this.backgroundTypes.themed.images[themeKey];
    }
    console.warn(`No themed image for theme: ${themeKey}`);
    return null;
  },

  /**
   * Merge custom colors with preset colors
   * @param {string} themeKey - Theme name
   * @param {Object} customColors - Custom color overrides
   * @returns {Object} Merged color configuration
   */
  mergeCustomColors(themeKey, customColors) {
    const baseColors = this.themes[themeKey]?.colors || this.themes.professional.colors;
    return { ...baseColors, ...customColors };
  }
};

// ============================================================
// COLOR UTILITY FUNCTIONS
// ============================================================

/**
 * Convert hex color to RGB components
 * @param {string} hex - Hex color code (e.g., '#1e3a8a')
 * @returns {Object} RGB components {r, g, b}
 */
function hexToRGB(hex) {
  const r = parseInt(hex.substring(1, 3), 16);
  const g = parseInt(hex.substring(3, 5), 16);
  const b = parseInt(hex.substring(5, 7), 16);
  return { r, g, b };
}

/**
 * Extract red component from hex
 */
function hexToR(hex) {
  return parseInt(hex.substring(1, 3), 16);
}

/**
 * Extract green component from hex
 */
function hexToG(hex) {
  return parseInt(hex.substring(3, 5), 16);
}

/**
 * Extract blue component from hex
 */
function hexToB(hex) {
  return parseInt(hex.substring(5, 7), 16);
}

/**
 * Convert hex to 0xRRGGBB format for FFmpeg
 * @param {string} hex - Hex color code
 * @returns {string} FFmpeg color format
 */
function hexToFFmpegColor(hex) {
  return '0x' + hex.substring(1);
}

// ============================================================
// EXPORT FOR BROWSER
// ============================================================

if (typeof window !== 'undefined') {
  window.StylePresets = StylePresets;
  window.hexToRGB = hexToRGB;
  window.hexToR = hexToR;
  window.hexToG = hexToG;
  window.hexToB = hexToB;
  window.hexToFFmpegColor = hexToFFmpegColor;
}
