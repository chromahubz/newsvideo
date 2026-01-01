# ✅ Multiple Related Images Feature

## 🎯 What's New

Now fetches **multiple related images** for each article automatically!

### Image Priority System:

```
1. News Article Image (from RSS feed)
   ↓ if not enough
2. Pexels Image Search (based on headline keywords)
   ↓ if not enough
3. FFmpeg Colored Background (fallback)
```

---

## 🔍 How It Works

### Step 1: Extract Keywords from Headline
```javascript
Headline: "Ukraine Receives New Military Aid From NATO"
Keywords extracted: "ukraine military aid"
```

### Step 2: Search Pexels for Related Images
- Searches Pexels photo library
- Filters by orientation (vertical/horizontal)
- Returns high-resolution images (large2x quality)
- Maximum 10 images per search

### Step 3: Combine with News Images
```
Sources:
1. RSS feed image (if available)
2. Pexels search results (2-10 images)
3. Total: Multiple related images per article
```

---

## 📊 API Endpoints Added

### `POST /api/footage/search-images`

**Request**:
```json
{
  "headline": "Technology Innovation Breakthrough",
  "category": "tech",
  "orientation": "landscape",
  "perPage": 10
}
```

**Response**:
```json
{
  "success": true,
  "count": 10,
  "query": "technology innovation breakthrough",
  "images": [
    {
      "id": 123456,
      "url": "https://images.pexels.com/photos/.../large2x.jpg",
      "original": "https://images.pexels.com/photos/.../original.jpg",
      "width": 1920,
      "height": 1080,
      "photographer": "John Doe",
      "alt": "Technology innovation",
      "source": "pexels"
    }
  ]
}
```

---

## 🧪 How to Test

### 1. Check Pexels API Key

Make sure you have Pexels API key in `.env`:
```bash
PEXELS_API_KEY=your_key_here
```

Get free key at: https://www.pexels.com/api/

### 2. Generate Video

**Expected Console Output**:
```
📰 Using 1 news article image(s)
🔍 Searching for 2 related image(s)...
📸 Searching Pexels for images: "ukraine military aid"
✓ Found 10 related images
✓ Total images: 3
```

### 3. Check What Images Are Used

```
Image 1: News article (RSS feed)
Image 2: Pexels search result
Image 3: Pexels search result
```

---

## ✅ Benefits

1. **More Visual Variety**
   - Not stuck with single news thumbnail
   - Professional stock photos
   - High resolution (1920px+)

2. **Better Context**
   - Images match article topic
   - Keyword-based search
   - Category-specific fallbacks

3. **Professional Quality**
   - Pexels curated photos
   - High-resolution originals
   - Proper licensing

---

## 🎨 Example Image Sources

### Article: "SpaceX Launches New Satellite"

**Images fetched**:
1. **RSS feed**: SpaceX rocket on launchpad
2. **Pexels search** ("spacex launches satellite"):
   - Space rocket launch
   - Satellite in orbit
   - Mission control room
   - Earth from space

### Article: "Stock Market Hits Record High"

**Images fetched**:
1. **RSS feed**: Stock chart graphic
2. **Pexels search** ("stock market record"):
   - Trading floor
   - Stock ticker displays
   - Business charts
   - Financial data

---

## 🔧 Configuration

### Change Number of Images

In `videoProducer.js`:
```javascript
// Fetch 5 images instead of 3
const stockFootage = await this.fetchStockFootage(
  headline,
  category,
  5,  // <-- Change this number
  newsImages
);
```

### Change Image Quality

In `footage.js` backend route:
```javascript
url: photo.src.original,  // Original (highest quality)
// or
url: photo.src.large2x,   // Large 2x (default)
// or
url: photo.src.large,     // Large
```

---

## 📈 Performance

**Request Times**:
- Pexels API: 200-500ms
- Image download: 100-300ms per image
- Total: ~1-2 seconds for image fetch

**Caching**:
- No caching yet (could add Redis later)
- Fresh images for each article

---

## 🚀 Future Enhancements

### Possible Improvements:
1. **Unsplash API** - Alternative image source
2. **Google Images** - More variety (requires API key)
3. **Article Scraping** - Extract images from article page
4. **Image Caching** - Cache search results (Redis)
5. **Smart Selection** - AI to pick best matching images
6. **Duplicate Detection** - Avoid similar images

---

## ✅ Testing Checklist

- [x] Backend route created (`/api/footage/search-images`)
- [x] Frontend integration (videoProducer.js)
- [x] Keyword extraction from headlines
- [x] High-res image selection (large2x)
- [x] Orientation support (vertical/horizontal)
- [x] Error handling (API failures)
- [x] Fallback system (no images found)

---

## 🎯 Current Status

**Working**:
- ✅ Keyword extraction from headlines
- ✅ Pexels image search
- ✅ High-resolution image URLs
- ✅ Multi-image support (1-10 images)
- ✅ Source attribution (photographer credit)

**Limitations**:
- ⚠️ Requires Pexels API key
- ⚠️ Rate limits: 200 requests/hour (free tier)
- ⚠️ No image caching (fetches fresh each time)

---

## 💡 Pro Tips

1. **Best Keywords**: Keep headlines descriptive
   - Good: "SpaceX Launches Mars Satellite"
   - Bad: "It Happened Again"

2. **Category Matters**: Helps with fallback search
   - Tech → "technology innovation"
   - Politics → "government capitol"
   - Science → "laboratory research"

3. **Vertical Videos**: Use portrait orientation
   - Automatically selected for 9:16 videos
   - Better mobile-optimized results

---

**Last Updated**: 2025-12-30
**Status**: ✅ Ready to use
**Pexels API**: Free tier (200 req/hour)
**Next**: Add Unsplash as backup source
