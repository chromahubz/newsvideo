const express = require('express');
const router = express.Router();

const PEXELS_API_KEY = process.env.PEXELS_API_KEY;

/**
 * Smart keyword extraction for news headlines
 * Extracts meaningful search terms from news headlines
 */
function extractNewsKeywords(headline, category = 'general') {
  if (!headline) return getCategorySearchTerms(category);

  // Remove quotes, colons, and special punctuation
  let clean = headline
    .replace(/['"":–—]/g, '')
    .replace(/[.!?;,]/g, ' ')
    .toLowerCase()
    .trim();

  // Extended stopwords list (words to remove)
  const stopwords = new Set([
    'the', 'a', 'an', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from',
    'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
    'do', 'does', 'did', 'will', 'would', 'should', 'could', 'may', 'might',
    'it', 'its', 'this', 'that', 'these', 'those', 'as', 'and', 'or', 'but',
    'not', 'no', 'nor', 'so', 'than', 'too', 'very', 'can', 'just', 'dont',
    'said', 'says', 'after', 'how', 'what', 'when', 'where', 'who', 'why',
    'hellscape', 'strives', 'shake', 'off'
  ]);

  // Split into words and filter
  const words = clean
    .split(/\s+/)
    .filter(word => word.length > 2) // Remove very short words
    .filter(word => !stopwords.has(word))
    .filter(word => !/^\d+$/.test(word)); // Remove pure numbers

  // Prioritize capitalized words (proper nouns: places, names, organizations)
  const properNouns = headline
    .split(/\s+/)
    .filter(word => /^[A-Z][a-z]+/.test(word)) // Starts with capital
    .filter(word => !['The', 'A', 'An', 'In', 'On', 'At'].includes(word))
    .slice(0, 2); // Take first 2 proper nouns

  // Combine proper nouns + meaningful words
  let keywords = [];

  if (properNouns.length > 0) {
    keywords.push(...properNouns.map(w => w.toLowerCase()));
  }

  // Add meaningful words to reach 3-4 keywords total
  const remaining = 4 - keywords.length;
  if (remaining > 0) {
    keywords.push(...words.slice(0, remaining));
  }

  // If still no good keywords, use category
  if (keywords.length === 0) {
    return getCategorySearchTerms(category);
  }

  // Build final query
  const searchQuery = keywords.slice(0, 3).join(' ');

  // Fallback: If query is too short or weird, use category + first keyword
  if (searchQuery.length < 5 || !searchQuery.match(/[a-z]{3,}/)) {
    const categoryTerm = getCategorySearchTerms(category);
    return keywords.length > 0 ? `${categoryTerm} ${keywords[0]}` : categoryTerm;
  }

  return searchQuery;
}

/**
 * POST /api/footage/search
 * Search for stock video footage on Pexels
 *
 * Body:
 * {
 *   query: "technology innovation",
 *   category: "tech", // optional, for category-specific searches
 *   orientation: "landscape" | "portrait" | "square",
 *   size: "medium" | "large", // video quality
 *   perPage: 5 // number of results
 * }
 */
router.post('/search', async (req, res) => {
  try {
    const {
      query,
      category,
      orientation = 'landscape',
      size = 'medium',
      perPage = 5
    } = req.body;

    if (!query && !category) {
      return res.status(400).json({ error: 'Query or category is required' });
    }

    // Build search query
    const searchQuery = query || getCategorySearchTerms(category);

    // Check if API key is configured
    if (!PEXELS_API_KEY) {
      return res.status(503).json({
        error: 'Pexels API key not configured',
        message: 'Please add PEXELS_API_KEY to your .env file'
      });
    }

    // Fetch from Pexels API
    const response = await fetch(
      `https://api.pexels.com/videos/search?query=${encodeURIComponent(searchQuery)}&orientation=${orientation}&per_page=${perPage}`,
      {
        headers: {
          'Authorization': PEXELS_API_KEY
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Pexels API error: ${response.statusText}`);
    }

    const data = await response.json();

    // Format response
    const videos = data.videos.map(video => {
      // Find the best quality file
      const videoFile = size === 'large'
        ? video.video_files.find(f => f.quality === 'hd') || video.video_files[0]
        : video.video_files.find(f => f.quality === 'sd') || video.video_files[0];

      return {
        id: video.id,
        url: videoFile.link,
        width: video.width,
        height: video.height,
        duration: video.duration,
        thumbnail: video.image,
        photographer: video.user.name,
        quality: videoFile.quality,
        fileType: videoFile.file_type
      };
    });

    res.json({
      success: true,
      count: videos.length,
      videos,
      query: searchQuery
    });

  } catch (error) {
    console.error('Footage search error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/footage/search-images
 * Search for stock PHOTOS on Pexels (for more images related to article)
 *
 * Body:
 * {
 *   query: "technology innovation",
 *   headline: "Article headline here",
 *   category: "tech",
 *   orientation: "landscape" | "portrait" | "square",
 *   perPage: 10
 * }
 */
router.post('/search-images', async (req, res) => {
  try {
    const {
      query,
      headline,
      category,
      orientation = 'landscape',
      perPage = 10
    } = req.body;

    // Build search query from headline or category
    let searchQuery = query;
    if (!searchQuery && headline) {
      // Smart keyword extraction for news headlines
      searchQuery = extractNewsKeywords(headline, category);
    }
    if (!searchQuery) {
      searchQuery = getCategorySearchTerms(category);
    }

    // Check if API key is configured
    if (!PEXELS_API_KEY) {
      return res.status(503).json({
        error: 'Pexels API key not configured',
        message: 'Please add PEXELS_API_KEY to your .env file'
      });
    }

    console.log(`📸 Searching Pexels for images: "${searchQuery}"`);
    if (headline) {
      console.log(`   Original headline: "${headline.substring(0, 60)}..."`);
    }

    // Fetch from Pexels PHOTOS API (not videos)
    const response = await fetch(
      `https://api.pexels.com/v1/search?query=${encodeURIComponent(searchQuery)}&orientation=${orientation}&per_page=${perPage}`,
      {
        headers: {
          'Authorization': PEXELS_API_KEY
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Pexels API error: ${response.statusText}`);
    }

    const data = await response.json();

    // Format response
    const images = data.photos.map(photo => ({
      id: photo.id,
      url: photo.src.large2x || photo.src.large, // High-res version
      original: photo.src.original, // Original full resolution
      width: photo.width,
      height: photo.height,
      photographer: photo.photographer,
      alt: photo.alt,
      source: 'pexels'
    }));

    console.log(`✓ Found ${images.length} images`);

    res.json({
      success: true,
      count: images.length,
      images,
      query: searchQuery
    });

  } catch (error) {
    console.error('Image search error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/footage/categories
 * Get suggested search terms for each news category
 */
router.get('/categories', (req, res) => {
  res.json({
    politics: ['government building', 'capitol', 'voting', 'politician speech'],
    world: ['world map', 'globe', 'international flags', 'travel'],
    tech: ['technology', 'computer', 'innovation', 'data center', 'AI'],
    health: ['hospital', 'doctor', 'medical', 'healthcare', 'wellness'],
    economy: ['stock market', 'business', 'finance', 'money', 'charts'],
    science: ['laboratory', 'research', 'microscope', 'experiment', 'discovery'],
    climate: ['nature', 'environment', 'earth', 'renewable energy', 'forest'],
    general: ['news', 'breaking news', 'newsroom', 'journalism']
  });
});

// ========== HELPER FUNCTIONS ==========

function getCategorySearchTerms(category) {
  const categoryTerms = {
    politics: 'government building capitol',
    world: 'world map globe earth',
    tech: 'technology innovation computer',
    health: 'hospital medical doctor',
    economy: 'stock market business',
    science: 'laboratory research science',
    climate: 'nature environment earth'
  };

  return categoryTerms[category] || 'news breaking';
}

module.exports = router;
