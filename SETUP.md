# Setup Guide - Professional News Production Pipeline

Complete setup guide to get your professional news production system running.

---

## 📋 Prerequisites

- **Node.js 18+** (recommended: Node.js 20)
  ```bash
  node --version  # Should be v18.0.0 or higher
  ```

- **API Keys** (at minimum, you need Groq):
  - ✅ **Groq API** (Required) - [Get key here](https://console.groq.com/keys)
  - ⚠️ **TTS Provider** (Recommended) - Choose one:
    - [ElevenLabs](https://elevenlabs.io/) (best quality)
    - [OpenAI TTS](https://platform.openai.com/api-keys) (good quality, cheaper)
  - ⚠️ **Pexels** (Recommended for stock footage) - [Get key here](https://www.pexels.com/api/)

---

## 🚀 Quick Start (5 minutes)

### Step 1: Install Dependencies

```bash
cd professional-news-pipeline
npm install
```

### Step 2: Configure Environment

```bash
# Copy example environment file
cp .env.example .env

# Open .env in your editor
nano .env  # or vim, code, etc.
```

### Step 3: Add Your Groq API Key

**Minimum required configuration:**
```env
GROQ_API_KEY=gsk_your_actual_groq_api_key_here
PORT=3000
NODE_ENV=development
```

**To get your Groq API key:**
1. Go to https://console.groq.com/keys
2. Sign in (or create free account)
3. Click "Create API Key"
4. Copy the key and paste it in `.env`

### Step 4: Start the Server

```bash
npm start
```

You should see:
```
🚀 Professional News Pipeline Server
   Port: 3000
   Environment: development
   Time: 2025-12-30T...

📡 API Endpoints:
   GET  /api/health - Health check
   POST /api/news/scrape - Scrape news from sources
   POST /api/script/generate - Generate news script
   POST /api/transcribe - Transcribe audio/video
   POST /api/footage/search - Search stock footage
   POST /api/tts/generate - Generate voiceover
```

### Step 5: Open in Browser

```
http://localhost:3000
```

---

## 🎯 What Works Without Additional API Keys

With just the **Groq API key**, you can:

✅ **News Monitoring**
- Fetch latest headlines from RSS feeds (AP News, Reuters, BBC)
- Scrape trending posts from Reddit (r/news, r/worldnews)
- AI-powered categorization (Politics, World, Tech, Health, etc.)

✅ **Script Studio**
- Generate broadcast-quality news scripts (10x faster than GPT-4!)
- 5 professional templates (Breaking, Summary, Investigative, Interview, Feature)
- Multi-language support (EN, ES, FR, DE, IT, PT)
- Real-time streaming script generation
- Translate scripts between languages
- Export teleprompter-ready scripts

✅ **Transcription**
- Upload audio/video files
- Lightning-fast transcription with Groq Whisper Large v3
- Generate SRT/VTT subtitle files
- Multi-language auto-detection

---

## 🎬 Enable Video Production (Optional)

To unlock full video production capabilities:

### Option A: OpenAI TTS (Recommended for beginners)

1. Get API key: https://platform.openai.com/api-keys
2. Add to `.env`:
   ```env
   OPENAI_API_KEY=sk-your_openai_api_key_here
   ```
3. Restart server: `npm start`

**Pricing**: ~$0.015 per 1,000 characters (~$0.06 per 30s video)

### Option B: ElevenLabs TTS (Best quality)

1. Get API key: https://elevenlabs.io/
2. Add to `.env`:
   ```env
   ELEVENLABS_API_KEY=your_elevenlabs_key_here
   ```
3. Restart server: `npm start`

**Pricing**: ~$0.30 per 1,000 characters (Free tier: 10,000 chars/month)

### Add Stock Footage (Recommended)

1. Get Pexels API key: https://www.pexels.com/api/
2. Add to `.env`:
   ```env
   PEXELS_API_KEY=your_pexels_api_key_here
   ```
3. Restart server

**Pricing**: FREE! (200 requests/hour)

---

## 🔧 Troubleshooting

### "Server Offline" Error

**Cause**: Backend server not running or wrong port

**Fix**:
```bash
# Check if server is running
lsof -i :3000

# If nothing, start server
npm start

# If port in use, change in .env:
PORT=3001
```

### "Groq API Key Not Configured"

**Cause**: Missing or invalid API key in `.env`

**Fix**:
1. Verify `.env` file exists in project root
2. Check `GROQ_API_KEY=` has actual key (starts with `gsk_`)
3. No spaces around `=`
4. Restart server after editing `.env`

### FFmpeg.wasm Not Loading

**Cause**: Browser compatibility or CORS issues

**Fix**:
- Use Chrome 90+, Firefox 88+, or Edge 90+
- Ensure you're accessing via `http://localhost:3000` (not `file://`)
- Check browser console for specific errors

### "No TTS Provider Configured"

**Cause**: Trying to generate video without TTS API key

**Fix**:
- Add either `OPENAI_API_KEY` or `ELEVENLABS_API_KEY` to `.env`
- Restart server
- **Or** use browser fallback (lower quality)

### News Scraping Returns Empty

**Cause**: RSS feeds may be temporarily down or blocked

**Fix**:
- Try different news source (uncheck/check boxes)
- Check internet connection
- Some networks block RSS feeds - try different network

---

## 📊 System Requirements

### Backend (Node.js Server)
- **CPU**: 2+ cores recommended
- **RAM**: 2GB minimum, 4GB recommended
- **Disk**: 500MB for dependencies
- **OS**: macOS, Linux, Windows (WSL recommended)

### Frontend (Browser)
- **Chrome 90+**, Firefox 88+, Safari 14+, Edge 90+
- **RAM**: 4GB+ (for video rendering with FFmpeg.wasm)
- **Modern GPU**: Helpful for faster rendering

---

## 🎓 Testing Your Setup

### 1. Test News Scraping

1. Go to **News Monitoring** tab
2. Click **"Fetch Latest News"**
3. Should see 20-50 articles in ~3-5 seconds

### 2. Test Script Generation

1. Click any news article (or go to **Script Studio**)
2. Select template (e.g., "Breaking News")
3. Click **"Generate Script with Groq AI"**
4. Script should appear in ~2-3 seconds

### 3. Test Transcription

1. Go to **Transcription** tab
2. Upload any audio/video file (MP3, MP4, etc.)
3. Click **"Transcribe with Groq Whisper"**
4. Transcription appears in < 30 seconds (for 5 min audio)

### 4. Test TTS (if configured)

```bash
# Test via curl
curl -X POST http://localhost:3000/api/tts/generate \
  -H "Content-Type: application/json" \
  -d '{"text": "This is a test.", "voice": "professional-male"}' \
  --output test.mp3

# Play the file
open test.mp3  # macOS
# or
xdg-open test.mp3  # Linux
```

---

## 🔐 Security Best Practices

1. **Never commit `.env` file**
   - Already in `.gitignore`
   - Contains sensitive API keys

2. **Use environment-specific keys**
   - Development keys for local testing
   - Production keys for deployment

3. **Rotate keys regularly**
   - Generate new keys every 90 days
   - Revoke old keys after rotation

4. **Monitor usage**
   - Check Groq dashboard: https://console.groq.com/usage
   - Set up billing alerts

---

## 📈 Next Steps

Once your system is running:

1. **Explore Features**
   - Try all 5 script templates
   - Test multi-language generation
   - Experiment with different news categories

2. **Customize Configuration**
   - Edit `backend/config/news-sources.json` to add/remove RSS feeds
   - Modify `backend/config/script-templates.json` for custom templates

3. **Deploy to Production**
   - See `DEPLOYMENT.md` (coming soon)
   - Deploy to Railway, Heroku, or DigitalOcean

4. **Build Phase 3 Features**
   - Batch video generation
   - Client management portal
   - White-label customization

---

## 💬 Getting Help

If you're still stuck:

1. Check server logs for errors
2. Verify all environment variables are set correctly
3. Test API keys individually:
   - Groq: https://console.groq.com/playground
   - OpenAI: https://platform.openai.com/playground
   - ElevenLabs: https://elevenlabs.io/voice-lab

---

## ✅ Setup Checklist

- [ ] Node.js 18+ installed
- [ ] Dependencies installed (`npm install`)
- [ ] `.env` file created from `.env.example`
- [ ] Groq API key added to `.env`
- [ ] Server starts without errors (`npm start`)
- [ ] Can access http://localhost:3000
- [ ] News scraping works
- [ ] Script generation works
- [ ] Transcription works
- [ ] (Optional) TTS configured
- [ ] (Optional) Pexels configured

---

**Ready to go?** Start the server with `npm start` and open http://localhost:3000! 🚀
