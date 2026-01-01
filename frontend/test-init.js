/**
 * Initialization Test Script
 * Add this to index.html to debug preset system
 */

console.log('🔍 === PRESET SYSTEM DEBUG START ===');

// Test 1: Check if StylePresets loaded
setTimeout(() => {
  console.log('📦 Test 1: StylePresets loaded?',
    typeof StylePresets !== 'undefined' ? '✅ YES' : '❌ NO');

  if (typeof StylePresets !== 'undefined') {
    console.log('   Available themes:', Object.keys(StylePresets.themes));
    console.log('   Available backgrounds:', Object.keys(StylePresets.backgroundTypes));

    // Test getPreset method
    const testPreset = StylePresets.getPreset('dynamic', 'gradient');
    console.log('   Test getPreset("dynamic", "gradient"):', testPreset);
    console.log('   Primary color:', testPreset.theme.colors.primary);
  }
}, 100);

// Test 2: Check if StylePresetUI class loaded
setTimeout(() => {
  console.log('📦 Test 2: StylePresetUI class loaded?',
    typeof StylePresetUI !== 'undefined' ? '✅ YES' : '❌ NO');
}, 200);

// Test 3: Check if window.stylePresetUI instance exists
setTimeout(() => {
  console.log('📦 Test 3: window.stylePresetUI instance?',
    typeof window.stylePresetUI !== 'undefined' ? '✅ YES' : '❌ NO');

  if (window.stylePresetUI) {
    console.log('   Current preset:', window.stylePresetUI.currentPreset);

    // Test getPresetConfig
    const config = window.stylePresetUI.getPresetConfig();
    console.log('   getPresetConfig() returns:', config);
  } else {
    console.error('   ❌ window.stylePresetUI is NOT defined!');
    console.log('   Available window properties with "style":',
      Object.keys(window).filter(k => k.toLowerCase().includes('style')));
  }
}, 500);

// Test 4: Check if UI elements exist
setTimeout(() => {
  console.log('📦 Test 4: UI elements exist?');
  const themeSelect = document.getElementById('style-theme');
  const bgSelect = document.getElementById('style-background');
  const previewPrimary = document.getElementById('preview-primary');

  console.log('   style-theme:', themeSelect ? '✅ Found' : '❌ Missing');
  console.log('   style-background:', bgSelect ? '✅ Found' : '❌ Missing');
  console.log('   preview-primary:', previewPrimary ? '✅ Found' : '❌ Missing');

  if (themeSelect && bgSelect) {
    console.log('   Current theme value:', themeSelect.value);
    console.log('   Current background value:', bgSelect.value);

    // Add change listener
    themeSelect.addEventListener('change', (e) => {
      console.log('🎨 USER CHANGED THEME TO:', e.target.value);
      setTimeout(() => {
        if (window.stylePresetUI) {
          console.log('   stylePresetUI.currentPreset:', window.stylePresetUI.currentPreset);
        }
      }, 100);
    });

    bgSelect.addEventListener('change', (e) => {
      console.log('🖼️ USER CHANGED BACKGROUND TO:', e.target.value);
      setTimeout(() => {
        if (window.stylePresetUI) {
          console.log('   stylePresetUI.currentPreset:', window.stylePresetUI.currentPreset);
        }
      }, 100);
    });
  }
}, 1000);

// Test 5: Monitor app.js integration
setTimeout(() => {
  console.log('📦 Test 5: Checking app.js integration...');
  const generateBtn = document.getElementById('generate-video-btn');
  if (generateBtn) {
    console.log('   generate-video-btn found ✅');

    // Intercept the original click handler
    const originalOnClick = generateBtn.onclick;
    generateBtn.addEventListener('click', () => {
      console.log('🎬 VIDEO GENERATION STARTED');
      if (window.stylePresetUI) {
        const config = window.stylePresetUI.getPresetConfig();
        console.log('   📤 Preset config being used:', config);
      } else {
        console.error('   ❌ window.stylePresetUI not available!');
      }
    }, true); // Use capture to run before app.js handler
  }
}, 1500);

console.log('🔍 === PRESET SYSTEM DEBUG END ===');
