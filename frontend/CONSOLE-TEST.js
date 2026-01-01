/**
 * PASTE THIS INTO BROWSER CONSOLE TO TEST PRESET SYSTEM
 *
 * Instructions:
 * 1. Open http://localhost:3000 in browser
 * 2. Press F12 to open Developer Tools
 * 3. Click "Console" tab
 * 4. Copy and paste this entire file
 * 5. Press Enter
 * 6. Look for ✅ or ❌ results
 */

console.clear();
console.log('%c🧪 PRESET SYSTEM DIAGNOSTIC TEST', 'color: blue; font-size: 20px; font-weight: bold');
console.log('='.repeat(60));

// Test 1: Check if StylePresets is loaded
console.log('\n📦 Test 1: StylePresets loaded?');
if (typeof StylePresets !== 'undefined') {
  console.log('%c✅ PASS - StylePresets is loaded', 'color: green; font-weight: bold');
  console.log('   Themes:', Object.keys(StylePresets.themes));
  console.log('   Backgrounds:', Object.keys(StylePresets.backgroundTypes));
} else {
  console.log('%c❌ FAIL - StylePresets is NOT loaded', 'color: red; font-weight: bold');
  console.log('   ACTION: Check if lib/stylePresets.js is included in index.html');
}

// Test 2: Check if StylePresetUI class is loaded
console.log('\n📦 Test 2: StylePresetUI class loaded?');
if (typeof StylePresetUI !== 'undefined') {
  console.log('%c✅ PASS - StylePresetUI class is loaded', 'color: green; font-weight: bold');
} else {
  console.log('%c❌ FAIL - StylePresetUI class is NOT loaded', 'color: red; font-weight: bold');
  console.log('   ACTION: Check if js/stylePresetUI.js is included in index.html');
}

// Test 3: Check if window.stylePresetUI instance exists
console.log('\n📦 Test 3: window.stylePresetUI instance exists?');
if (typeof window.stylePresetUI !== 'undefined') {
  console.log('%c✅ PASS - window.stylePresetUI instance exists', 'color: green; font-weight: bold');
  console.log('   Current preset:', window.stylePresetUI.currentPreset);

  // Test getPresetConfig
  const config = window.stylePresetUI.getPresetConfig();
  console.log('   getPresetConfig() returns:', config);
} else {
  console.log('%c❌ FAIL - window.stylePresetUI instance NOT found', 'color: red; font-weight: bold');
  console.log('   ACTION: Check browser console for initialization errors');
}

// Test 4: Check if UI elements exist
console.log('\n📦 Test 4: UI elements exist?');
const themeSelect = document.getElementById('style-theme');
const bgSelect = document.getElementById('style-background');
const aspectSelect = document.getElementById('aspect-ratio-select');

if (themeSelect) {
  console.log('   ✅ style-theme found, current value:', themeSelect.value);
} else {
  console.log('   ❌ style-theme NOT found');
}

if (bgSelect) {
  console.log('   ✅ style-background found, current value:', bgSelect.value);
} else {
  console.log('   ❌ style-background NOT found');
}

if (aspectSelect) {
  console.log('   ✅ aspect-ratio-select found, current value:', aspectSelect.value);
} else {
  console.log('   ❌ aspect-ratio-select NOT found');
}

// Test 5: Test preset retrieval
console.log('\n📦 Test 5: Test preset retrieval');
if (typeof StylePresets !== 'undefined') {
  try {
    const testPreset = StylePresets.getPreset('dynamic', 'gradient');
    console.log('%c✅ PASS - getPreset() works', 'color: green; font-weight: bold');
    console.log('   Theme:', testPreset.themeKey);
    console.log('   Background:', testPreset.backgroundKey);
    console.log('   Primary color:', testPreset.theme.colors.primary);
    console.log('   Secondary color:', testPreset.theme.colors.secondary);
    console.log('   Background color:', testPreset.theme.colors.background);
  } catch (error) {
    console.log('%c❌ FAIL - getPreset() error:', 'color: red; font-weight: bold', error);
  }
}

// Test 6: Test gradient generation in Canvas
console.log('\n📦 Test 6: Test Canvas gradient generation');
try {
  const testCanvas = document.createElement('canvas');
  testCanvas.width = 200;
  testCanvas.height = 100;
  const ctx = testCanvas.getContext('2d');

  const preset = StylePresets.getPreset('dynamic', 'gradient');
  const gradient = ctx.createLinearGradient(0, 0, 0, testCanvas.height);
  gradient.addColorStop(0, preset.theme.colors.primary);
  gradient.addColorStop(1, preset.theme.colors.background);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, testCanvas.width, testCanvas.height);

  console.log('%c✅ PASS - Canvas gradient generation works', 'color: green; font-weight: bold');
  console.log('   Gradient created with colors:', preset.theme.colors.primary, '→', preset.theme.colors.background);
} catch (error) {
  console.log('%c❌ FAIL - Canvas gradient error:', 'color: red; font-weight: bold', error);
}

// Test 7: Verify VideoProducer integration
console.log('\n📦 Test 7: VideoProducer integration');
if (typeof VideoProducer !== 'undefined') {
  console.log('   ✅ VideoProducer class loaded');
} else {
  console.log('   ❌ VideoProducer class NOT loaded');
}

if (typeof NewsVideoRenderer !== 'undefined') {
  console.log('   ✅ NewsVideoRenderer class loaded');
} else {
  console.log('   ❌ NewsVideoRenderer class NOT loaded');
}

// Summary
console.log('\n' + '='.repeat(60));
console.log('%c📋 DIAGNOSTIC SUMMARY', 'color: blue; font-size: 16px; font-weight: bold');
console.log('If you see any ❌ FAIL, copy the error message and send to developer');
console.log('\n💡 NEXT STEPS:');
console.log('1. Change theme to "Dynamic" in Production tab');
console.log('2. Watch console for: "🎨 Theme changed to: dynamic"');
console.log('3. Generate a video and watch for background generation logs');
console.log('='.repeat(60));
