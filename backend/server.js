const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Add headers for SharedArrayBuffer support (required for FFmpeg.wasm)
// Apply to ALL responses for proper COOP/COEP isolation
app.use((req, res, next) => {
  // These headers enable SharedArrayBuffer in modern browsers
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  // Allow CORS for static resources
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
});

// Serve static frontend files AFTER headers are set
app.use(express.static(path.join(__dirname, '../frontend')));

// API Routes
const newsScraperRouter = require('./routes/news-scraper');
const scriptGeneratorRouter = require('./routes/script-generator');
const transcriptionRouter = require('./routes/transcription');
const footageRouter = require('./routes/footage');
const ttsRouter = require('./routes/tts');

app.use('/api/news', newsScraperRouter);
app.use('/api/script', scriptGeneratorRouter);
app.use('/api/transcribe', transcriptionRouter);
app.use('/api/footage', footageRouter);
app.use('/api/tts', ttsRouter);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);

  // Validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }

  // Rate limit errors
  if (err.message && err.message.includes('rate limit')) {
    return res.status(429).json({
      error: 'Rate limit exceeded. Please wait before making another request.',
      retryAfter: 60
    });
  }

  // Connection errors
  if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') {
    return res.status(503).json({
      error: 'Unable to connect to external service. Please try again later.'
    });
  }

  // Generic error
  res.status(500).json({
    error: 'An internal server error occurred. Please try again later.',
    ...(process.env.NODE_ENV === 'development' && { details: err.message })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Professional News Pipeline Server`);
  console.log(`   Port: ${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`   Time: ${new Date().toISOString()}\n`);
  console.log(`📡 API Endpoints:`);
  console.log(`   GET  /api/health - Health check`);
  console.log(`   POST /api/news/scrape - Scrape news from sources`);
  console.log(`   POST /api/script/generate - Generate news script`);
  console.log(`   POST /api/transcribe - Transcribe audio/video`);
  console.log(`   POST /api/footage/search - Search stock footage`);
  console.log(`   POST /api/footage/search-images - Search Pexels images`);
  console.log(`   POST /api/tts/generate - Generate voiceover\n`);
});

module.exports = app;
