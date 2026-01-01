const express = require('express');
const router = express.Router();
const GroqClient = require('../utils/groq-client');

const groqClient = new GroqClient();

// TTS API keys (Groq is primary, ElevenLabs/OpenAI are fallbacks)
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

/**
 * POST /api/tts/generate
 * Generate text-to-speech audio
 *
 * Body:
 * {
 *   text: "The script text to convert to speech",
 *   voice: "professional-male" | "professional-female" | "documentary",
 *   language: "en" | "es" | "fr" | "de",
 *   provider: "elevenlabs" | "openai" (optional, auto-select if not specified)
 * }
 */
router.post('/generate', async (req, res) => {
  try {
    const {
      text,
      voice = 'professional-male',
      language = 'en',
      provider
    } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    // Auto-select provider based on available API keys (Groq first!)
    let selectedProvider = provider;
    if (!selectedProvider) {
      if (GROQ_API_KEY) {
        selectedProvider = 'groq';
      } else if (ELEVENLABS_API_KEY) {
        selectedProvider = 'elevenlabs';
      } else if (OPENAI_API_KEY) {
        selectedProvider = 'openai';
      } else {
        return res.status(503).json({
          error: 'No TTS provider configured',
          message: 'Groq API key is required (includes TTS, LLM, and Whisper)'
        });
      }
    }

    let audioBuffer;

    // Generate TTS based on provider
    if (selectedProvider === 'groq') {
      audioBuffer = await generateGroqTTS(text, voice, language);
    } else if (selectedProvider === 'elevenlabs') {
      audioBuffer = await generateElevenLabsTTS(text, voice, language);
    } else if (selectedProvider === 'openai') {
      audioBuffer = await generateOpenAITTS(text, voice);
    } else {
      return res.status(400).json({ error: 'Invalid provider. Use "groq", "elevenlabs", or "openai"' });
    }

    // Return audio file
    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Length': audioBuffer.length,
      'Content-Disposition': 'attachment; filename="voiceover.mp3"'
    });

    res.send(Buffer.from(audioBuffer));

  } catch (error) {
    console.error('TTS generation error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/tts/voices
 * Get available TTS voices
 */
router.get('/voices', (req, res) => {
  const voices = {
    groq: [
      {
        id: 'Aaliyah-PlayAI',
        name: 'Aaliyah',
        description: 'Professional female voice, clear and natural',
        languages: ['en']
      },
      {
        id: 'Angelo-PlayAI',
        name: 'Angelo',
        description: 'Professional male voice, authoritative',
        languages: ['en']
      },
      {
        id: 'Eleanor-PlayAI',
        name: 'Eleanor',
        description: 'Warm female voice, friendly and engaging',
        languages: ['en']
      },
      {
        id: 'Thunder-PlayAI',
        name: 'Thunder',
        description: 'Deep male voice, news anchor style (recommended)',
        languages: ['en']
      },
      {
        id: 'Mason-PlayAI',
        name: 'Mason',
        description: 'Professional male broadcaster voice',
        languages: ['en']
      },
      {
        id: 'Ruby-PlayAI',
        name: 'Ruby',
        description: 'Clear female news voice',
        languages: ['en']
      }
    ],
    elevenlabs: [
      {
        id: 'professional-male',
        name: 'Professional Male Anchor',
        description: 'Deep, authoritative male voice for news',
        languages: ['en', 'es', 'fr', 'de']
      },
      {
        id: 'professional-female',
        name: 'Professional Female Anchor',
        description: 'Clear, professional female voice',
        languages: ['en', 'es', 'fr', 'de']
      },
      {
        id: 'documentary',
        name: 'Documentary Narrator',
        description: 'British accent, calm and informative',
        languages: ['en']
      }
    ],
    openai: [
      {
        id: 'alloy',
        name: 'Alloy',
        description: 'Neutral, balanced voice',
        languages: ['en']
      },
      {
        id: 'echo',
        name: 'Echo',
        description: 'Male voice',
        languages: ['en']
      },
      {
        id: 'onyx',
        name: 'Onyx',
        description: 'Deep male voice',
        languages: ['en']
      },
      {
        id: 'nova',
        name: 'Nova',
        description: 'Female voice',
        languages: ['en']
      }
    ]
  };

  res.json({
    available: {
      groq: Boolean(GROQ_API_KEY),
      elevenlabs: Boolean(ELEVENLABS_API_KEY),
      openai: Boolean(OPENAI_API_KEY)
    },
    recommended: 'groq',
    voices
  });
});

// ========== TTS PROVIDER FUNCTIONS ==========

async function generateGroqTTS(text, voice, language) {
  // Voice mapping for Groq PlayAI (updated with valid voices)
  const voiceMapping = {
    'professional-male': 'Thunder-PlayAI',
    'professional-female': 'Aaliyah-PlayAI',
    'documentary': 'Angelo-PlayAI'
  };

  const selectedVoice = voiceMapping[voice] || voice || 'Aaliyah-PlayAI';

  try {
    const audioBuffer = await groqClient.generateTTS(text, selectedVoice, language);
    return audioBuffer;
  } catch (error) {
    throw new Error(`Groq TTS error: ${error.message}`);
  }
}

async function generateElevenLabsTTS(text, voice, language) {
  // Voice ID mapping (these are example IDs, replace with actual ElevenLabs voice IDs)
  const voiceIds = {
    'professional-male': '21m00Tcm4TlvDq8ikWAM',
    'professional-female': 'EXAVITQu4vr4xnSDxMaL',
    'documentary': 'pNInz6obpgDQGcFmaJgB'
  };

  const voiceId = voiceIds[voice] || voiceIds['professional-male'];

  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: {
      'Accept': 'audio/mpeg',
      'Content-Type': 'application/json',
      'xi-api-key': ELEVENLABS_API_KEY
    },
    body: JSON.stringify({
      text,
      model_id: 'eleven_monolingual_v1',
      voice_settings: {
        stability: 0.75,
        similarity_boost: 0.85,
        style: 0.5,
        use_speaker_boost: true
      }
    })
  });

  if (!response.ok) {
    throw new Error(`ElevenLabs API error: ${response.statusText}`);
  }

  return await response.arrayBuffer();
}

async function generateOpenAITTS(text, voice) {
  const voiceMapping = {
    'professional-male': 'onyx',
    'professional-female': 'nova',
    'documentary': 'alloy'
  };

  const selectedVoice = voiceMapping[voice] || 'alloy';

  const response = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'tts-1',
      input: text,
      voice: selectedVoice,
      response_format: 'mp3'
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI TTS API error: ${response.statusText}`);
  }

  return await response.arrayBuffer();
}

module.exports = router;
