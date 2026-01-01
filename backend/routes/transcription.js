const express = require('express');
const router = express.Router();
const multer = require('multer');
const GroqClient = require('../utils/groq-client');

const groqClient = new GroqClient();

// Configure multer for file uploads (50MB limit)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB
  },
  fileFilter: (req, file, cb) => {
    // Accept audio and video files
    const allowedMimes = [
      'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/m4a', 'audio/ogg',
      'video/mp4', 'video/mpeg', 'video/quicktime', 'video/x-msvideo'
    ];

    if (allowedMimes.includes(file.mimetype) || file.mimetype.startsWith('audio/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only audio and video files are allowed'));
    }
  }
});

/**
 * POST /api/transcribe
 * Transcribe audio/video file using Groq Whisper Large v3
 *
 * Content-Type: multipart/form-data
 * Fields:
 * - file: Audio/video file (required)
 * - language: Language code (optional, auto-detect if not provided)
 * - format: "text" | "srt" | "vtt" (default: "text")
 */
router.post('/', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const {
      language = null,
      format = 'text'
    } = req.body;

    console.log(`🎤 Transcribing file: ${req.file.originalname} (${(req.file.size / 1024 / 1024).toFixed(2)}MB)`);

    const result = await groqClient.transcribeAudio(req.file.buffer, {
      language,
      format
    });

    res.json({
      success: true,
      filename: req.file.originalname,
      fileSize: req.file.size,
      ...result,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Transcription error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/transcribe/generate-subtitles
 * Generate subtitle files (SRT/VTT) from transcription
 *
 * Body:
 * {
 *   transcription: { text, segments, ... },
 *   format: "srt" | "vtt",
 *   language: "en"
 * }
 */
router.post('/generate-subtitles', async (req, res) => {
  try {
    const { transcription, format = 'srt', language = 'en' } = req.body;

    if (!transcription || !transcription.segments) {
      return res.status(400).json({
        error: 'Transcription with segments is required'
      });
    }

    const subtitles = format === 'srt'
      ? generateSRT(transcription.segments)
      : generateVTT(transcription.segments);

    res.json({
      success: true,
      format,
      language,
      subtitles,
      segmentCount: transcription.segments.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Subtitle generation error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ========== HELPER FUNCTIONS ==========

function generateSRT(segments) {
  let srt = '';

  segments.forEach((segment, index) => {
    const startTime = formatTimestamp(segment.start, 'srt');
    const endTime = formatTimestamp(segment.end, 'srt');
    const text = segment.text.trim();

    srt += `${index + 1}\n`;
    srt += `${startTime} --> ${endTime}\n`;
    srt += `${text}\n\n`;
  });

  return srt;
}

function generateVTT(segments) {
  let vtt = 'WEBVTT\n\n';

  segments.forEach((segment) => {
    const startTime = formatTimestamp(segment.start, 'vtt');
    const endTime = formatTimestamp(segment.end, 'vtt');
    const text = segment.text.trim();

    vtt += `${startTime} --> ${endTime}\n`;
    vtt += `${text}\n\n`;
  });

  return vtt;
}

function formatTimestamp(seconds, format) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);

  const h = hours.toString().padStart(2, '0');
  const m = minutes.toString().padStart(2, '0');
  const s = secs.toString().padStart(2, '0');
  const milliseconds = ms.toString().padStart(3, '0');

  if (format === 'srt') {
    return `${h}:${m}:${s},${milliseconds}`;
  } else {
    return `${h}:${m}:${s}.${milliseconds}`;
  }
}

module.exports = router;
