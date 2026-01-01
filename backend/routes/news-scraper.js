const express = require('express');
const router = express.Router();
const RSSFeedParser = require('../utils/rss-parser');
const RedditScraper = require('../utils/reddit-api');

const newsSourcesConfig = require('../config/news-sources.json');

const rssParser = new RSSFeedParser();
const redditScraper = new RedditScraper();

/**
 * POST /api/news/scrape
 * Scrape news from all configured sources
 *
 * Body:
 * {
 *   sources: ['rss', 'reddit', 'custom'], // optional, defaults to all
 *   limit: 50 // optional, max articles to return
 * }
 */
router.post('/scrape', async (req, res) => {
  try {
    const { sources = ['rss', 'reddit'], limit = 500 } = req.body;
    const articles = [];

    // Scrape RSS feeds
    if (sources.includes('rss')) {
      console.log('📰 Scraping RSS feeds...');
      const rssArticles = await rssParser.parseMultipleFeeds(newsSourcesConfig.rss_feeds);
      articles.push(...rssArticles);
      console.log(`✓ Got ${rssArticles.length} articles from RSS`);
    }

    // Scrape Reddit
    if (sources.includes('reddit')) {
      console.log('📱 Scraping Reddit...');
      const redditPosts = await redditScraper.scrapeMultiple(newsSourcesConfig.reddit_sources);
      articles.push(...redditPosts);
      console.log(`✓ Got ${redditPosts.length} posts from Reddit`);
    }

    // Deduplicate based on title similarity
    const uniqueArticles = deduplicateArticles(articles);

    // Sort by date and limit
    const sortedArticles = uniqueArticles
      .sort((a, b) => (b.pubDate || b.timestamp) - (a.pubDate || a.timestamp))
      .slice(0, limit);

    res.json({
      success: true,
      count: sortedArticles.length,
      articles: sortedArticles,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('News scrape error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/news/sources
 * Get list of available news sources
 */
router.get('/sources', (req, res) => {
  res.json({
    rss: newsSourcesConfig.rss_feeds.map(f => ({
      id: f.id,
      name: f.name,
      category: f.category,
      enabled: f.enabled
    })),
    reddit: newsSourcesConfig.reddit_sources.map(s => ({
      id: s.id,
      name: s.name,
      category: s.category,
      enabled: s.enabled
    }))
  });
});

// ========== HELPER FUNCTIONS ==========

function deduplicateArticles(articles) {
  const seen = new Map();

  for (const article of articles) {
    const titleKey = article.title.toLowerCase().replace(/[^a-z0-9]/g, '');

    if (!seen.has(titleKey)) {
      seen.set(titleKey, article);
    } else {
      // Keep the one with higher engagement (upvotes for Reddit, or earlier pub date for RSS)
      const existing = seen.get(titleKey);
      if (article.upvotes && article.upvotes > (existing.upvotes || 0)) {
        seen.set(titleKey, article);
      }
    }
  }

  return Array.from(seen.values());
}

module.exports = router;
