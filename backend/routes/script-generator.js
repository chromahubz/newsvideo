const express = require('express');
const router = express.Router();
const GroqClient = require('../utils/groq-client');

const groqClient = new GroqClient();

/**
 * POST /api/script/generate
 * Generate professional news script using Groq Llama 3.1 70B
 *
 * Body:
 * {
 *   headline: "Breaking: Major event happening",
 *   summary: "Details about the event...",
 *   template: "breaking" | "summary" | "investigative" | "interview" | "feature",
 *   language: "en" | "es" | "fr" | "de" | "it" | "pt",
 *   duration: 30 | 60 | 90,
 *   stream: false // set to true for SSE streaming
 * }
 */
router.post('/generate', async (req, res) => {
  try {
    const {
      headline,
      summary = '',
      template = 'breaking',
      language = 'en',
      duration = 30,
      stream = false
    } = req.body;

    // Validation
    if (!headline) {
      return res.status(400).json({ error: 'Headline is required' });
    }

    // Log content length to verify we're receiving full content
    console.log('📰 Script generation request:');
    console.log(`   Headline: ${headline.substring(0, 80)}...`);
    console.log(`   Content length: ${summary.length} chars`);
    console.log(`   Template: ${template}, Language: ${language}, Duration: ${duration}s`);

    if (stream) {
      // Server-Sent Events for streaming
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      const result = await groqClient.generateScript({
        headline,
        summary,
        template,
        language,
        duration,
        onStream: (chunk, fullScript) => {
          res.write(`data: ${JSON.stringify({ chunk, fullScript })}\n\n`);
        }
      });

      // Send final event
      res.write(`data: ${JSON.stringify({ done: true, result })}\n\n`);
      res.end();
    } else {
      // Standard JSON response
      const result = await groqClient.generateScript({
        headline,
        summary,
        template,
        language,
        duration
      });

      res.json({
        success: true,
        ...result,
        timestamp: new Date().toISOString()
      });
    }

  } catch (error) {
    console.error('Script generation error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/script/translate
 * Translate news script to another language
 *
 * Body:
 * {
 *   script: "The script text...",
 *   sourceLanguage: "en",
 *   targetLanguage: "es"
 * }
 */
router.post('/translate', async (req, res) => {
  try {
    const { script, sourceLanguage, targetLanguage } = req.body;

    if (!script || !sourceLanguage || !targetLanguage) {
      return res.status(400).json({
        error: 'script, sourceLanguage, and targetLanguage are required'
      });
    }

    const result = await groqClient.translateScript(script, sourceLanguage, targetLanguage);

    res.json({
      success: true,
      ...result,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Translation error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/script/categorize
 * Categorize news headline using Groq AI
 *
 * Body:
 * {
 *   headline: "The headline text",
 *   summary: "Optional summary text"
 * }
 */
router.post('/categorize', async (req, res) => {
  try {
    const { headline, summary = '' } = req.body;

    if (!headline) {
      return res.status(400).json({ error: 'Headline is required' });
    }

    const category = await groqClient.categorizeNews(headline, summary);

    res.json({
      success: true,
      category,
      headline,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Categorization error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/script/templates
 * Get available script templates
 */
router.get('/templates', (req, res) => {
  const scriptTemplates = require('../config/script-templates.json');
  res.json(scriptTemplates);
});

module.exports = router;
