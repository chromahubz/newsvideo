// Professional News Production Pipeline - Main JavaScript
const API_BASE = window.location.hostname === 'localhost'
  ? 'http://localhost:3000/api'
  : '/api';

let currentNews = [];
let selectedArticle = null;

// ========== Tab Management ==========
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tabId = btn.dataset.tab;

    // Update buttons
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Update content
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.remove('active');
      content.classList.add('hidden');
    });

    document.getElementById(tabId).classList.remove('hidden');
    document.getElementById(tabId).classList.add('active');
  });
});

// ========== News Monitoring Tab ==========

// Fetch News
document.getElementById('fetch-news-btn').addEventListener('click', async () => {
  const loadingIndicator = document.getElementById('loading-indicator');
  const newsGrid = document.getElementById('news-grid');
  const emptyState = document.getElementById('empty-state');
  const fetchBtn = document.getElementById('fetch-news-btn');

  try {
    // Show loading
    loadingIndicator.classList.remove('hidden');
    emptyState.classList.add('hidden');
    newsGrid.innerHTML = '';
    fetchBtn.disabled = true;
    fetchBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Fetching...';

    // Get filter values
    const sources = [];
    if (document.getElementById('source-rss').checked) sources.push('rss');
    if (document.getElementById('source-reddit').checked) sources.push('reddit');

    // Fetch news
    const response = await fetch(`${API_BASE}/news/scrape`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache'
      },
      body: JSON.stringify({ sources, limit: 500 })
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch news: ${response.statusText}`);
    }

    const data = await response.json();
    currentNews = data.articles;

    // Debug: Show source distribution
    const sourceCount = {};
    currentNews.forEach(article => {
      sourceCount[article.source] = (sourceCount[article.source] || 0) + 1;
    });
    console.log('📊 Articles by source:', sourceCount);
    console.log(`📰 Total articles loaded: ${currentNews.length}`);
    console.log(`🖼️ Articles with images: ${currentNews.filter(a => a.image).length}`);

    // Render news cards
    renderNewsCards(currentNews);

    // Update stats
    document.getElementById('total-articles').textContent = currentNews.length;
    document.getElementById('last-updated').textContent = new Date().toLocaleTimeString();

  } catch (error) {
    console.error('Error fetching news:', error);
    newsGrid.innerHTML = `
      <div class="col-span-2 bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <i class="fas fa-exclamation-triangle text-red-500 text-3xl mb-2"></i>
        <p class="text-red-700 font-medium">${error.message}</p>
      </div>
    `;
  } finally {
    loadingIndicator.classList.add('hidden');
    fetchBtn.disabled = false;
    fetchBtn.innerHTML = '<i class="fas fa-sync mr-2"></i>Fetch Latest News';
  }
});

function renderNewsCards(articles) {
  const newsGrid = document.getElementById('news-grid');
  const categoryFilter = document.getElementById('category-filter').value;

  // Filter by category
  let filtered = articles;
  if (categoryFilter !== 'all') {
    filtered = articles.filter(article => article.category === categoryFilter);
  }

  if (filtered.length === 0) {
    newsGrid.innerHTML = '<div class="col-span-2 text-center text-gray-500 py-12">No articles match your filters</div>';
    return;
  }

  // DIVERSIFY by source to avoid showing only one source
  // Group by source, take max 20 per source, then mix them
  const bySource = {};
  filtered.forEach(article => {
    if (!bySource[article.source]) bySource[article.source] = [];
    if (bySource[article.source].length < 20) {
      bySource[article.source].push(article);
    }
  });

  // Flatten and mix sources
  const diversified = [];
  const sources = Object.keys(bySource);
  let index = 0;
  while (diversified.length < Math.min(150, filtered.length)) {
    for (const source of sources) {
      if (bySource[source][index]) {
        diversified.push(bySource[source][index]);
      }
    }
    index++;
  }

  const toDisplay = diversified.slice(0, 150);

  console.log(`🎨 Rendering ${toDisplay.length} articles from ${sources.length} sources`);
  console.log(`📊 Sources in view:`, sources.join(', '));

  newsGrid.innerHTML = toDisplay.map(article => `
    <div class="news-card" data-article-id="${article.id}" onclick="selectArticle('${article.id}')">
      ${article.image ? `<img src="${article.image}" class="news-card-image" alt="" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
      <div class="news-card-image flex items-center justify-center" style="display:none;"><i class="fas fa-newspaper text-4xl text-gray-300"></i></div>` : '<div class="news-card-image flex items-center justify-center"><i class="fas fa-newspaper text-4xl text-gray-300"></i></div>'}
      <div class="news-card-content">
        <h3 class="news-card-title">${article.title}</h3>
        <p class="text-sm text-gray-600 mt-2 line-clamp-2">${article.summary.substring(0, 120)}...</p>
        <div class="news-card-meta">
          <span class="category-badge category-${article.category}">${article.category}</span>
          <span class="text-xs">${formatTimeAgo(article.pubDate || article.timestamp)}</span>
        </div>
        <div class="flex items-center justify-between mt-3 text-xs text-gray-500">
          <span><i class="fas fa-globe mr-1"></i>${article.source}</span>
          ${article.upvotes ? `<span><i class="fas fa-arrow-up mr-1"></i>${article.upvotes}</span>` : ''}
        </div>
      </div>
    </div>
  `).join('');
}

// Category filter
document.getElementById('category-filter').addEventListener('change', () => {
  if (currentNews.length > 0) {
    renderNewsCards(currentNews);
  }
});

// ========== Script Studio Tab ==========

window.selectArticle = function(articleId) {
  const article = currentNews.find(a => a.id === articleId);
  if (!article) return;

  selectedArticle = article;

  // Populate fields - USE FULL CONTENT for better script generation
  document.getElementById('script-headline').value = article.title;
  // Use full content if available, fallback to summary
  const fullText = article.content || article.summary || '';
  document.getElementById('script-summary').value = fullText;

  // Switch to Script Studio tab
  document.querySelector('[data-tab="script-studio"]').click();

  // Show article info with image source warning if needed
  const isReddit = article.source.toLowerCase().includes('reddit');
  const imageWarning = isReddit && article.image
    ? '<p class="text-xs text-yellow-600 mt-1">⚠️ Reddit images may fail due to hotlink protection - will use fallback if needed</p>'
    : article.image
    ? '<p class="text-xs text-green-600 mt-1">✓ News image available for video</p>'
    : '<p class="text-xs text-gray-600 mt-1">ℹ️ No image - will use colored background</p>';

  document.getElementById('selected-article').innerHTML = `
    <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
      <p class="text-sm font-medium text-blue-900">${article.title}</p>
      <p class="text-xs text-blue-600 mt-1">${article.source} • ${article.category}</p>
      <p class="text-xs text-green-600 mt-1">✓ Using full article content for better scripts</p>
      ${imageWarning}
    </div>
  `;
};

// Generate Script
document.getElementById('generate-script-btn').addEventListener('click', async () => {
  const headline = document.getElementById('script-headline').value.trim();
  const summary = document.getElementById('script-summary').value.trim();
  const template = document.getElementById('script-template').value;
  const language = document.getElementById('script-language').value;

  if (!headline) {
    alert('Please enter a headline');
    return;
  }

  const generateBtn = document.getElementById('generate-script-btn');
  const scriptOutput = document.getElementById('script-output');

  try {
    // Disable button
    generateBtn.disabled = true;
    generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Generating with Groq AI...';

    scriptOutput.textContent = 'Generating...';
    scriptOutput.classList.add('streaming');

    // Log what we're sending to verify full content
    console.log('📤 Sending to Groq AI:');
    console.log('   Headline:', headline.substring(0, 80) + '...');
    console.log('   Content length:', summary.length, 'chars');
    console.log('   First 200 chars:', summary.substring(0, 200));

    // Call API
    const response = await fetch(`${API_BASE}/script/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        headline,
        summary,
        template,
        language,
        duration: template === 'breaking' ? 30 : template === 'summary' ? 60 : 90
      })
    });

    if (!response.ok) {
      throw new Error(`Script generation failed: ${response.statusText}`);
    }

    const data = await response.json();

    // Display script
    scriptOutput.textContent = data.script;
    scriptOutput.classList.remove('streaming');

    // Update stats
    document.getElementById('script-word-count').textContent = data.wordCount;
    document.getElementById('script-duration').textContent = `${data.estimatedDuration}s`;
    document.getElementById('script-lang-display').textContent = language;

  } catch (error) {
    console.error('Script generation error:', error);
    scriptOutput.textContent = `Error: ${error.message}`;
    scriptOutput.classList.remove('streaming');
  } finally {
    generateBtn.disabled = false;
    generateBtn.innerHTML = '<i class="fas fa-wand-magic-sparkles mr-2"></i>Generate Script with Groq AI';
  }
});

// Export Teleprompter
document.getElementById('export-teleprompter-btn').addEventListener('click', () => {
  const script = document.getElementById('script-output').textContent;

  if (!script || script === 'Your generated script will appear here...') {
    alert('No script to export');
    return;
  }

  // Create download
  const blob = new Blob([script], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `teleprompter-script-${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
});

// Translate Script
document.getElementById('translate-script-btn').addEventListener('click', async () => {
  const script = document.getElementById('script-output').textContent;
  const sourceLang = document.getElementById('script-language').value;

  if (!script || script === 'Your generated script will appear here...') {
    alert('No script to translate');
    return;
  }

  const targetLang = prompt('Enter target language code (es, fr, de, it, pt):');
  if (!targetLang) return;

  try {
    const response = await fetch(`${API_BASE}/script/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        script,
        sourceLanguage: sourceLang,
        targetLanguage: targetLang
      })
    });

    if (!response.ok) {
      throw new Error('Translation failed');
    }

    const data = await response.json();

    // Update output
    document.getElementById('script-output').textContent = data.translatedScript;
    document.getElementById('script-lang-display').textContent = targetLang;

  } catch (error) {
    console.error('Translation error:', error);
    alert(`Translation failed: ${error.message}`);
  }
});

// ========== Video Production ==========

document.getElementById('generate-video-btn').addEventListener('click', async () => {
  const script = document.getElementById('script-output').textContent;
  const headline = document.getElementById('script-headline').value.trim();

  if (!script || script === 'Your generated script will appear here...' || script === 'Generating...') {
    alert('Please generate a script first!');
    return;
  }

  if (!headline) {
    alert('Headline is required for video generation');
    return;
  }

  const generateBtn = document.getElementById('generate-video-btn');
  const statusDiv = document.createElement('div');
  statusDiv.id = 'production-status';
  statusDiv.className = 'mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm';
  statusDiv.textContent = 'Initializing...';

  // Insert status below button
  generateBtn.parentElement.insertBefore(statusDiv, generateBtn.nextSibling);

  try {
    // Disable button
    generateBtn.disabled = true;
    generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Generating Video...';

    // Initialize video producer
    statusDiv.textContent = 'Loading FFmpeg.wasm... (this may take a minute on first load)';

    if (typeof VideoProducer === 'undefined') {
      throw new Error('VideoProducer not loaded. Check console for errors.');
    }

    const producer = new VideoProducer();
    await producer.initialize();

    // Collect news images from selected article
    const newsImages = [];
    if (selectedArticle && selectedArticle.image) {
      newsImages.push(selectedArticle.image);
      console.log('📰 Using news article image:', selectedArticle.image);
    }

    // Get production settings
    const category = selectedArticle?.category || 'general';
    const language = document.getElementById('script-language').value;

    // Get aspect ratio from UI
    const aspectRatioSelect = document.getElementById('aspect-ratio-select');
    const aspectRatio = aspectRatioSelect ? aspectRatioSelect.value : '9:16';

    // Get style preset from UI (or use default)
    const stylePreset = window.stylePresetUI ? window.stylePresetUI.getPresetConfig() : {
      theme: 'professional',
      backgroundType: 'gradient',
      customColors: null
    };

    console.log('🎨 Using style preset:', stylePreset);
    console.log('📐 Using aspect ratio:', aspectRatio);

    statusDiv.textContent = 'Starting video production...';

    // Produce video
    const videoBlob = await producer.produceVideo({
      script,
      headline,
      category,
      language,
      newsImages,  // Pass news images (often CORS blocked, so Pexels fills in)
      aspectRatio,  // Use selected aspect ratio
      voice: 'professional-male',  // Can be made configurable
      imageCount: 3,  // Request 3 images total (1 news + 2 Pexels fallback)
      stylePreset  // Pass style preset for custom backgrounds and subtitle styling
    });

    statusDiv.textContent = 'Video complete! Downloading...';

    // Download video
    const url = URL.createObjectURL(videoBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `news-video-${Date.now()}.mp4`;
    a.click();
    URL.revokeObjectURL(url);

    statusDiv.textContent = '✅ Video generated and downloaded successfully!';
    statusDiv.className = 'mt-4 p-4 bg-green-50 border border-green-200 rounded-lg text-sm';

  } catch (error) {
    console.error('Video generation error:', error);
    statusDiv.textContent = `❌ Error: ${error.message}`;
    statusDiv.className = 'mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-sm';
    alert(`Video generation failed: ${error.message}\n\nCheck browser console for details.`);
  } finally {
    generateBtn.disabled = false;
    generateBtn.innerHTML = '<i class="fas fa-video mr-2"></i>Generate Video with News Images';
  }
});

// ========== Transcription Tab ==========

document.getElementById('transcription-file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const transcribeBtn = document.getElementById('transcribe-btn');
  const outputDiv = document.getElementById('transcription-output');

  try {
    transcribeBtn.disabled = true;
    transcribeBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Transcribing with Groq Whisper...';

    const formData = new FormData();
    formData.append('file', file);
    formData.append('language', document.getElementById('transcribe-language').value);
    formData.append('format', document.getElementById('transcribe-format').value);

    const response = await fetch(`${API_BASE}/transcribe`, {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      throw new Error(`Transcription failed: ${response.statusText}`);
    }

    const data = await response.json();

    // Show result
    outputDiv.classList.remove('hidden');
    outputDiv.querySelector('pre').textContent = data.subtitles || data.text || JSON.stringify(data, null, 2);

  } catch (error) {
    console.error('Transcription error:', error);
    alert(`Transcription failed: ${error.message}`);
  } finally {
    transcribeBtn.disabled = false;
    transcribeBtn.innerHTML = '<i class="fas fa-wand-magic-sparkles mr-2"></i>Transcribe with Groq Whisper';
  }
});

// ========== Helper Functions ==========

function formatTimeAgo(date) {
  const now = new Date();
  const diffMs = now - new Date(date);
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(date).toLocaleDateString();
}

// Check server health on load
async function checkServerHealth() {
  try {
    const response = await fetch(`${API_BASE}/health`);
    const data = await response.json();
    console.log('Server health:', data);

    document.getElementById('status-indicator').innerHTML = `
      <div class="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
      <span class="text-sm">System Online</span>
    `;
  } catch (error) {
    console.error('Server health check failed:', error);

    document.getElementById('status-indicator').innerHTML = `
      <div class="w-2 h-2 bg-red-400 rounded-full"></div>
      <span class="text-sm">Server Offline</span>
    `;
  }
}

// Initialize
checkServerHealth();
console.log('%c🚀 Professional News Pipeline Ready', 'color: #2563eb; font-size: 16px; font-weight: bold');
console.log('%cPowered by Groq AI (Llama 3.1 70B + Whisper Large v3)', 'color: #6b7280; font-size: 12px');
