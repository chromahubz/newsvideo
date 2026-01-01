# Professional News Production Pipeline

Enterprise-grade AI-powered news video production system built with **Groq LLMs** (Llama 3.1 70B + Whisper Large v3) for professional news networks, TV stations, and digital media companies.

---

## 🚀 Features

### Phase 1: Core AI Pipeline (✅ COMPLETE)

- **News Aggregation**
  - RSS feed parsing (AP News, Reuters, BBC)
  - Reddit scraping (r/news, r/worldnews)
  - AI-powered categorization (Politics, World, Tech, Health, Economy, Science, Climate)

- **Groq-Powered Script Generation**
  - Llama 3.1 70B for broadcast-quality news scripts
  - 10x faster than OpenAI GPT-4
  - 37x cheaper than GPT-4
  - Real-time streaming support
  - Multiple templates: Breaking News, News Summary, Investigative Report, Interview, Feature Story
  - Multi-language support (English, Spanish, French, German, Italian, Portuguese)

- **Groq Whisper Transcription**
  - Lightning-fast audio/video transcription (< 0.1x real-time)
  - Word-level timestamps
  - SRT/VTT subtitle generation
  - Auto language detection

- **Professional Dashboard**
  - News Monitoring: Live feed aggregation with filters
  - Script Studio: AI script generation with real-time preview
  - Transcription: Upload audio/video for instant transcription
  - Production Settings: Brand customization (coming in Phase 2)
  - Archive: Video library management (coming in Phase 3)

### Phase 2: Video Rendering (Coming Soon)
- FFmpeg-based video assembly
- Brand customization (logos, colors, lower-thirds)
- Multi-format export (16:9, 9:16, 4:3, 1:1)
- HD/4K quality output
- Professional audio mixing

### Phase 3: Enterprise Features (Planned)
- White-label customization
- Client management portal
- API access for newsroom integration
- Batch video generation
- Multi-language TTS dubbing

---

## 📦 Installation

### Prerequisites
- Node.js 18+ (recommended: Node.js 20)
- Groq API key ([Get one here](https://console.groq.com/keys))

### Setup

1. **Clone/Navigate to the project**
   ```bash
   cd professional-news-pipeline
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```

4. **Edit `.env` and add your Groq API key**
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   PORT=3000
   NODE_ENV=development
   ```

5. **Start the server**
   ```bash
   npm start
   ```

6. **Open your browser**
   ```
   http://localhost:3000
   ```

---

## 🎯 Quick Start Guide

### 1. Fetch News Headlines
1. Open the **News Monitoring** tab
2. Select sources (RSS feeds, Reddit)
3. Click **"Fetch Latest News"**
4. Browse articles by category

### 2. Generate News Scripts
1. Click on any news article (or switch to **Script Studio** tab)
2. Select template (Breaking News, Summary, Investigative)
3. Choose language (EN, ES, FR, DE, IT, PT)
4. Click **"Generate Script with Groq AI"**
5. Script appears in ~2-3 seconds (10x faster than GPT-4!)

### 3. Transcribe Audio/Video
1. Go to **Transcription** tab
2. Upload audio/video file (MP3, WAV, MP4, etc.)
3. Choose output format (Text, SRT, VTT)
4. Click **"Transcribe with Groq Whisper"**
5. Get accurate transcription with timestamps

---

## 🏗️ Project Structure

```
professional-news-pipeline/
├── backend/
│   ├── server.js                 # Express.js server
│   ├── routes/
│   │   ├── news-scraper.js       # News aggregation API
│   │   ├── script-generator.js   # Groq script generation
│   │   └── transcription.js      # Groq Whisper transcription
│   ├── config/
│   │   ├── news-sources.json     # RSS & Reddit sources
│   │   ├── script-templates.json # News script templates
│   │   ├── categories.json       # News categories
│   │   └── languages.json        # Supported languages
│   └── utils/
│       ├── groq-client.js        # Groq API client (Llama + Whisper)
│       ├── rss-parser.js         # RSS feed parser
│       └── reddit-api.js         # Reddit scraper
├── frontend/
│   ├── index.html                # Main dashboard
│   ├── css/dashboard.css         # Styles
│   └── js/app.js                 # Frontend logic
├── .env.example                  # Environment variables template
├── package.json
└── README.md
```

---

## 🔧 API Endpoints

### News Scraping
```http
POST /api/news/scrape
Content-Type: application/json

{
  "sources": ["rss", "reddit"],
  "limit": 50
}
```

### Script Generation
```http
POST /api/script/generate
Content-Type: application/json

{
  "headline": "Breaking: Major event happening",
  "summary": "Details about the event...",
  "template": "breaking",
  "language": "en",
  "duration": 30
}
```

### Script Translation
```http
POST /api/script/translate
Content-Type: application/json

{
  "script": "The script text...",
  "sourceLanguage": "en",
  "targetLanguage": "es"
}
```

### Transcription
```http
POST /api/transcribe
Content-Type: multipart/form-data

file: [audio/video file]
language: "en" (optional)
format: "srt" (optional: text|srt|vtt)
```

### Health Check
```http
GET /api/health
```

---

## 💰 Cost Analysis (Groq vs OpenAI)

| Component | Groq | OpenAI | Savings |
|-----------|------|--------|---------|
| Script (500 tokens) | $0.0004 | $0.015 (GPT-4) | **37x cheaper** |
| Transcription (1 hour) | $0.111 | $0.36 (Whisper API) | **3x cheaper** |
| Speed | **10x faster** | Baseline | - |

**Per video (30s news)**:
- Groq: ~$0.085
- OpenAI: ~$0.095
- **100 videos**: ~$8.50 (Groq) vs ~$9.50 (OpenAI)

---

## 🎨 Script Templates

### 1. Breaking News (30s)
- Hook (3s): Breaking news alert
- Headline (5s): State the main headline
- Context (10s): Essential background
- Key Facts (8s): 3-5 crucial facts
- Impact (4s): Why this matters

### 2. News Summary (60s)
- Intro (5s): Opening statement
- Story 1-3 (15s each): Headlines + facts
- Outro (10s): Closing statement

### 3. Investigative Report (90s)
- Question (5s): Pose central question
- Background (20s): Context
- Evidence (30s): Key findings
- Analysis (20s): Expert insights
- Conclusion (15s): What we know

### 4. Interview Segment (60s)
- Intro (10s): Introduce guest
- Questions 1-3 (15s each)
- Outro (5s): Thank and wrap up

### 5. Feature Story (90s)
- Hook (10s): Engaging opening
- Introduction (15s): Subject intro
- Development (40s): Tell the story
- Perspective (15s): Expert view
- Conclusion (10s): Takeaway

---

## 🌍 Supported Languages

- 🇬🇧 English (en)
- 🇪🇸 Spanish (es)
- 🇫🇷 French (fr)
- 🇩🇪 German (de)
- 🇮🇹 Italian (it)
- 🇵🇹 Portuguese (pt)
- More languages coming soon!

---

## 🚀 Performance

### Groq Llama 3.1 70B (Script Generation)
- **Speed**: 300+ tokens/sec (10x faster than GPT-4)
- **Latency**: ~2-3 seconds for 30s script
- **Quality**: Comparable to GPT-4 for news writing
- **Cost**: $0.79/1M tokens (37x cheaper than GPT-4)

### Groq Whisper Large v3 (Transcription)
- **Speed**: < 0.1x real-time (e.g., 5 min audio → 30 seconds)
- **Accuracy**: State-of-the-art word error rate
- **Languages**: 90+ languages auto-detected
- **Cost**: $0.111/hour (3x cheaper than OpenAI Whisper)

---

## 🛠️ Development

### Run in development mode (auto-reload)
```bash
npm run dev
```

### Directory structure
```bash
mkdir -p backend/{routes,config,utils,lib}
mkdir -p frontend/{css,js,lib}
```

---

## 📝 TODO / Roadmap

### Phase 2: Video Rendering (Weeks 2-3)
- [ ] FFmpeg.wasm integration for browser-based rendering
- [ ] Server-side FFmpeg for 4K quality
- [ ] Brand customization system (logos, colors, lower-thirds)
- [ ] Pexels stock footage integration
- [ ] Professional audio mixing (voiceover + music + ducking)
- [ ] Multi-format export (9:16, 16:9, 4:3, 1:1)

### Phase 3: Enterprise Features (Week 4-5)
- [ ] TTS integration (ElevenLabs or OpenAI TTS)
- [ ] Multi-language video dubbing
- [ ] Client management portal
- [ ] White-label customization
- [ ] Video archive & library
- [ ] Batch video generation (10-100 videos)
- [ ] API for newsroom integration

### Phase 4: Deployment (Week 5)
- [ ] Production server deployment (Railway/Heroku/DigitalOcean)
- [ ] CDN for static assets
- [ ] Redis for caching
- [ ] Monitoring & analytics (Sentry)
- [ ] Documentation site
- [ ] Sales demo preparation

---

## 🎯 Target Market

- **Local news stations** - Cost-effective video production
- **Digital media companies** - Scale content creation
- **Corporate communications** - Internal news distribution
- **Educational institutions** - News broadcasting programs
- **Content agencies** - Client video production

---

## 💼 B2B Pricing Model (Planned)

**Tier 1: Starter** ($299/month)
- 100 videos/month
- HD quality (1080p)
- 5 languages
- Basic branding

**Tier 2: Professional** ($799/month)
- 500 videos/month
- HD + 4K quality
- 15 languages
- White-label + API access

**Tier 3: Enterprise** ($2,499/month)
- Unlimited videos
- 4K quality
- 30+ languages
- Dedicated support + SLA

---

## 📄 License

ISC License

---

## 🙏 Powered By

- **Groq** - Ultra-fast LLM inference (Llama 3.1 70B + Whisper Large v3)
- **Express.js** - Backend API server
- **RSS Parser** - News feed aggregation
- **Tailwind CSS** - Professional UI styling

---

## 📞 Support

For issues or questions:
1. Check the [API documentation](#-api-endpoints)
2. Review [troubleshooting guide](#) (coming soon)
3. Create an issue on GitHub (coming soon)

---

**Built for professional news production. Powered by Groq AI. Ready for broadcast.**
# newsvideo
