/**
 * Style Preset UI Controller
 * Handles preset selection, advanced customization, and localStorage persistence
 */

class StylePresetUI {
  constructor() {
    this.currentPreset = {
      theme: 'professional',
      backgroundType: 'gradient',
      customizations: null  // Custom color overrides
    };

    this.init();
  }

  init() {
    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.bindEvents());
    } else {
      this.bindEvents();
    }
  }

  bindEvents() {
    // Theme selector
    const themeSelect = document.getElementById('style-theme');
    const bgSelect = document.getElementById('style-background');

    if (themeSelect) {
      themeSelect.addEventListener('change', (e) => {
        this.currentPreset.theme = e.target.value;
        console.log('🎨 Theme changed to:', this.currentPreset.theme);
        this.updatePreview();
        this.updateDescriptions();
      });
    }

    if (bgSelect) {
      bgSelect.addEventListener('change', (e) => {
        this.currentPreset.backgroundType = e.target.value;
        console.log('🖼️ Background changed to:', this.currentPreset.backgroundType);
        this.updatePreview();
        this.updateDescriptions();
      });
    }

    // Advanced customizer toggle
    const advancedBtn = document.getElementById('advanced-customize-btn');
    const closeAdvancedBtn = document.getElementById('close-advanced-btn');
    const advancedPanel = document.getElementById('advanced-customizer');

    if (advancedBtn && advancedPanel) {
      advancedBtn.addEventListener('click', () => {
        advancedPanel.classList.toggle('hidden');
      });
    }

    if (closeAdvancedBtn && advancedPanel) {
      closeAdvancedBtn.addEventListener('click', () => {
        advancedPanel.classList.add('hidden');
      });
    }

    // Color pickers
    const colorInputs = [
      'custom-primary',
      'custom-secondary',
      'custom-background',
      'custom-subtitle-text',
      'custom-subtitle-outline'
    ];

    colorInputs.forEach(id => {
      const input = document.getElementById(id);
      if (input) {
        input.addEventListener('change', () => {
          this.saveCustomization();
          this.updatePreview();
        });
      }
    });

    // Save/Reset buttons
    const saveBtn = document.getElementById('save-custom-preset-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => this.saveToLocalStorage());
    }

    const resetBtn = document.getElementById('reset-preset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => this.resetToDefault());
    }

    // Load saved preset from localStorage
    this.loadFromLocalStorage();

    // Initial preview update
    this.updatePreview();
    this.updateDescriptions();
  }

  updatePreview() {
    if (typeof StylePresets === 'undefined') {
      console.warn('StylePresets not loaded yet');
      return;
    }

    const preset = StylePresets.getPreset(this.currentPreset.theme, this.currentPreset.backgroundType);
    const colors = this.currentPreset.customizations || preset.theme.colors;

    // Update preview swatches
    const primaryDiv = document.getElementById('preview-primary');
    const secondaryDiv = document.getElementById('preview-secondary');
    const backgroundDiv = document.getElementById('preview-background');

    if (primaryDiv) primaryDiv.style.backgroundColor = colors.primary;
    if (secondaryDiv) secondaryDiv.style.backgroundColor = colors.secondary;
    if (backgroundDiv) backgroundDiv.style.backgroundColor = colors.background;

    // Update color pickers in advanced panel
    const primaryInput = document.getElementById('custom-primary');
    const secondaryInput = document.getElementById('custom-secondary');
    const backgroundInput = document.getElementById('custom-background');
    const subtitleTextInput = document.getElementById('custom-subtitle-text');
    const subtitleOutlineInput = document.getElementById('custom-subtitle-outline');

    if (primaryInput) primaryInput.value = colors.primary;
    if (secondaryInput) secondaryInput.value = colors.secondary;
    if (backgroundInput) backgroundInput.value = colors.background;
    if (subtitleTextInput) subtitleTextInput.value = colors.subtitleText;
    if (subtitleOutlineInput) subtitleOutlineInput.value = colors.subtitleOutline;
  }

  updateDescriptions() {
    if (typeof StylePresets === 'undefined') return;

    const preset = StylePresets.getPreset(this.currentPreset.theme, this.currentPreset.backgroundType);

    const themeDesc = document.getElementById('theme-description');
    const bgDesc = document.getElementById('background-description');

    if (themeDesc) {
      themeDesc.textContent = preset.theme.description;
    }

    if (bgDesc) {
      bgDesc.textContent = preset.backgroundType.description;
    }
  }

  saveCustomization() {
    this.currentPreset.customizations = {
      primary: document.getElementById('custom-primary').value,
      secondary: document.getElementById('custom-secondary').value,
      background: document.getElementById('custom-background').value,
      subtitleText: document.getElementById('custom-subtitle-text').value,
      subtitleOutline: document.getElementById('custom-subtitle-outline').value
    };
  }

  saveToLocalStorage() {
    localStorage.setItem('newsVideoPreset', JSON.stringify(this.currentPreset));
    alert('✅ Custom preset saved! It will be used for future videos.');
  }

  loadFromLocalStorage() {
    const saved = localStorage.getItem('newsVideoPreset');
    if (saved) {
      try {
        this.currentPreset = JSON.parse(saved);

        // Update UI selectors
        const themeSelect = document.getElementById('style-theme');
        const bgSelect = document.getElementById('style-background');

        if (themeSelect) themeSelect.value = this.currentPreset.theme;
        if (bgSelect) bgSelect.value = this.currentPreset.backgroundType;

        console.log('✅ Loaded saved preset from localStorage');
        this.updatePreview();
        this.updateDescriptions();
      } catch (e) {
        console.warn('Failed to load saved preset:', e);
      }
    }
  }

  resetToDefault() {
    this.currentPreset = {
      theme: 'professional',
      backgroundType: 'gradient',
      customizations: null
    };

    const themeSelect = document.getElementById('style-theme');
    const bgSelect = document.getElementById('style-background');

    if (themeSelect) themeSelect.value = 'professional';
    if (bgSelect) bgSelect.value = 'gradient';

    this.updatePreview();
    this.updateDescriptions();

    localStorage.removeItem('newsVideoPreset');

    alert('✅ Preset reset to default (Professional + Gradient)');
  }

  /**
   * Get current preset configuration for video production
   * @returns {Object} Preset config with theme, backgroundType, and optional custom colors
   */
  getPresetConfig() {
    const config = {
      theme: this.currentPreset.theme,
      backgroundType: this.currentPreset.backgroundType,
      customColors: this.currentPreset.customizations
    };
    console.log('📤 getPresetConfig() called, returning:', config);
    return config;
  }
}

// Export class for use in video production
if (typeof window !== 'undefined') {
  window.StylePresetUI = StylePresetUI;
}

// Initialize on page load and export instance
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.stylePresetUI = new StylePresetUI();
    console.log('✅ StylePresetUI initialized:', window.stylePresetUI.currentPreset);
  });
} else {
  window.stylePresetUI = new StylePresetUI();
  console.log('✅ StylePresetUI initialized:', window.stylePresetUI.currentPreset);
}
