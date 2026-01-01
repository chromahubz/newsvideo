const Parser = require('rss-parser');
const GroqClient = require('./groq-client');

const parser = new Parser({
  timeout: 10000,
  customFields: {
    item: ['media:content', 'media:thumbnail', 'content:encoded']
  }
});

class RSSFeedParser {
  constructor() {
    this.groqClient = new GroqClient();
  }

  /**
   * Parse RSS feed and return normalized articles
   * @param {string} feedUrl - RSS feed URL
   * @param {Object} metadata - Feed metadata (source, category)
   * @returns {Promise<Array>} Array of normalized articles
   */
  async parseFeed(feedUrl, metadata = {}) {
    try {
      const feed = await parser.parseURL(feedUrl);
      const articles = [];

      for (const item of feed.items) {
        const article = {
          id: this._generateId(item.link || item.guid),
          title: this._cleanText(item.title || ''),
          summary: this._cleanText(item.contentSnippet || item.description || ''),
          content: this._cleanText(item['content:encoded'] || item.content || item.contentSnippet || ''),
          link: item.link || item.guid || '',
          pubDate: item.pubDate ? new Date(item.pubDate) : new Date(),
          source: metadata.source || this._extractSource(feed.title || feedUrl),
          sourceUrl: feedUrl,
          category: metadata.category || 'general',
          image: this._extractImage(item),
          author: item.creator || item.author || null,
          tags: item.categories || [],
          scrapedAt: new Date()
        };

        // Auto-categorize if category is 'general'
        if (article.category === 'general') {
          article.category = await this.groqClient.categorizeNews(
            article.title,
            article.summary.substring(0, 200)
          );
        }

        articles.push(article);
      }

      return articles;
    } catch (error) {
      console.error(`RSS parse error for ${feedUrl}:`, error.message);
      throw new Error(`Failed to parse RSS feed: ${error.message}`);
    }
  }

  /**
   * Parse multiple RSS feeds in parallel
   * @param {Array} feeds - Array of feed configurations
   * @returns {Promise<Array>} Combined array of articles
   */
  async parseMultipleFeeds(feeds) {
    const results = await Promise.allSettled(
      feeds.filter(f => f.enabled).map(feed =>
        this.parseFeed(feed.url, {
          source: feed.name,
          category: feed.category
        })
      )
    );

    const articles = [];
    for (const result of results) {
      if (result.status === 'fulfilled') {
        articles.push(...result.value);
      } else {
        console.error('Feed parse failed:', result.reason);
      }
    }

    // Sort by publication date (newest first)
    return articles.sort((a, b) => b.pubDate - a.pubDate);
  }

  // ========== HELPER METHODS ==========

  _generateId(str) {
    // Simple hash function for generating IDs
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  _cleanText(text) {
    return text
      .replace(/<[^>]*>/g, '') // Remove HTML tags
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  _extractSource(feedTitle) {
    if (feedTitle.includes('AP News')) return 'AP News';
    if (feedTitle.includes('Reuters')) return 'Reuters';
    if (feedTitle.includes('BBC')) return 'BBC';
    return feedTitle.split('-')[0].trim();
  }

  _extractImage(item) {
    const images = [];

    // Try multiple image sources and collect ALL images
    if (item['media:content']) {
      if (Array.isArray(item['media:content'])) {
        images.push(...item['media:content'].map(m => m.$ && m.$.url).filter(Boolean));
      } else if (item['media:content'].$ && item['media:content'].$.url) {
        images.push(item['media:content'].$.url);
      }
    }

    if (item['media:thumbnail']) {
      if (Array.isArray(item['media:thumbnail'])) {
        images.push(...item['media:thumbnail'].map(m => m.$ && m.$.url).filter(Boolean));
      } else if (item['media:thumbnail'].$ && item['media:thumbnail'].$.url) {
        images.push(item['media:thumbnail'].$.url);
      }
    }

    if (item.enclosure && item.enclosure.url) {
      images.push(item.enclosure.url);
    }

    // Return first image (or null if none)
    // Note: We're storing just the first one in the article object for backwards compatibility
    // but the frontend can search for more images using keywords
    return images.length > 0 ? images[0] : null;
  }
}

module.exports = RSSFeedParser;
