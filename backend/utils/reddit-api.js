class RedditScraper {
  constructor() {
    this.baseUrl = 'https://www.reddit.com';
    // Use browser-like User-Agent to avoid 403 blocks
    this.userAgent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
  }

  /**
   * Scrape posts from a subreddit
   * @param {string} subreddit - Subreddit name (without 'r/')
   * @param {Object} options - Scraping options
   * @param {number} options.limit - Number of posts to fetch (default: 25)
   * @param {string} options.sort - Sort method: hot|new|rising|top (default: hot)
   * @param {string} options.time - Time filter for 'top': hour|day|week|month|year|all
   * @returns {Promise<Array>} Array of normalized posts
   */
  async scrapePosts(subreddit, options = {}) {
    const {
      limit = 25,
      sort = 'hot',
      time = 'day'
    } = options;

    // Construct URL
    const url = `${this.baseUrl}/r/${subreddit}/${sort}.json?limit=${limit}${sort === 'top' ? `&t=${time}` : ''}`;

    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': this.userAgent
        }
      });

      if (!response.ok) {
        throw new Error(`Reddit API returned ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const posts = data.data.children.map(child => this._normalizePost(child.data, subreddit));

      return posts.filter(post => this._isNewsPost(post));
    } catch (error) {
      console.error(`Reddit scrape error for r/${subreddit}:`, error.message);
      throw new Error(`Failed to scrape Reddit: ${error.message}`);
    }
  }

  /**
   * Scrape multiple subreddits in parallel
   * @param {Array} subreddits - Array of subreddit configurations
   * @returns {Promise<Array>} Combined array of posts
   */
  async scrapeMultiple(subreddits) {
    const results = await Promise.allSettled(
      subreddits.filter(s => s.enabled).map(sub =>
        this.scrapePosts(sub.subreddit, { limit: sub.limit || 25 })
      )
    );

    const posts = [];
    for (const result of results) {
      if (result.status === 'fulfilled') {
        posts.push(...result.value);
      } else {
        console.error('Reddit scrape failed:', result.reason);
      }
    }

    // Sort by score (upvotes) and recency
    return posts.sort((a, b) => {
      const scoreWeight = 0.7;
      const recencyWeight = 0.3;

      const aScore = (a.upvotes * scoreWeight) + (a.timestamp.getTime() / 1000000 * recencyWeight);
      const bScore = (b.upvotes * scoreWeight) + (b.timestamp.getTime() / 1000000 * recencyWeight);

      return bScore - aScore;
    });
  }

  // ========== HELPER METHODS ==========

  _normalizePost(post, subreddit) {
    return {
      id: post.id,
      title: post.title,
      summary: post.selftext ? post.selftext.substring(0, 500) : '',
      content: post.selftext || '',
      link: post.url,
      redditUrl: `https://www.reddit.com${post.permalink}`,
      timestamp: new Date(post.created_utc * 1000),
      source: `Reddit: r/${subreddit}`,
      sourceUrl: `https://www.reddit.com/r/${subreddit}`,
      category: 'general', // Will be auto-categorized later
      upvotes: post.ups,
      comments: post.num_comments,
      author: post.author,
      image: this._extractImage(post),
      tags: post.link_flair_text ? [post.link_flair_text] : [],
      isVideo: post.is_video || false,
      scrapedAt: new Date()
    };
  }

  _extractImage(post) {
    // Try thumbnail first
    if (post.thumbnail && post.thumbnail !== 'self' && post.thumbnail.startsWith('http')) {
      return post.thumbnail;
    }

    // Try preview images
    if (post.preview && post.preview.images && post.preview.images[0]) {
      const image = post.preview.images[0].source;
      return image.url.replace(/&amp;/g, '&');
    }

    return null;
  }

  _isNewsPost(post) {
    // Filter out low-quality posts
    if (post.upvotes < 10) return false;
    if (post.title.length < 20) return false;

    // Filter out question posts and discussions
    const questionIndicators = ['?', 'eli5', 'can someone explain', 'why do', 'how do', 'what is'];
    const titleLower = post.title.toLowerCase();
    if (questionIndicators.some(indicator => titleLower.includes(indicator))) {
      return false;
    }

    // Filter out self-promotion and meta posts
    const spamIndicators = ['i made', 'i created', 'check out my', 'my website', '[meta]'];
    if (spamIndicators.some(indicator => titleLower.includes(indicator))) {
      return false;
    }

    return true;
  }
}

module.exports = RedditScraper;
