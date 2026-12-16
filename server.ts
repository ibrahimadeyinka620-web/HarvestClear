import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  GoogleGenAI,
  Modality,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';
import { WebSocketServer } from 'ws';
import {
  addDaysIso,
  parseAndNormalizeExtractedCrop,
} from './src/utils/voiceExtraction.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const TEXT_EXTRACTION_MODEL = 'gemini-3.5-flash-lite';
const AUDIO_TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';
const LIVE_VOICE_MODEL = 'gemini-4-live';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Audio transcription and Live API require v1beta (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const CROP_EXTRACTION_SCHEMA = {
  type: 'object',
  properties: {
    crop: {
      type: 'string',
      description: 'Name of the crop or produce.',
    },
    quantity: {
      type: 'number',
      description: 'Numeric quantity of the crop.',
    },
    unit: {
      type: 'string',
      description:
        'Unit of measurement (e.g., baskets, kg, crates, bags, tonnes, lbs).',
    },
    location: {
      type: 'string',
      description: 'Pickup, road, market, or farm location.',
    },
    harvestDate: {
      type: 'string',
      description: 'Resolved harvest date in YYYY-MM-DD format.',
    },
    expectedPrice: {
      type: 'number',
      description: 'Numeric expected price without currency symbol.',
    },
  },
  required: [
    'crop',
    'quantity',
    'unit',
    'location',
    'harvestDate',
    'expectedPrice',
  ],
};

async function extractCropFromTranscript(transcript: string, referenceDate: string) {
  const tomorrowDate = addDaysIso(referenceDate, 1);

  const interaction = await ai.interactions.create({
    model: TEXT_EXTRACTION_MODEL,
    store: false,
    system_instruction: [
      'You extract structured agricultural crop listing fields from a farmer voice-note transcript.',
      `Today's reference date is ${referenceDate} (tomorrow is ${tomorrowDate}).`,
      'Always resolve relative harvest dates (such as "today", "tomorrow", or weekday names) to an exact YYYY-MM-DD date.',
      'Strip currency symbols (such as ₦, $, NGN, USD) and commas so expectedPrice is a clean positive number.',
      'Return crop in clean title or natural case (e.g., "Tomatoes"). Preserve the spoken unit cleanly (e.g., "baskets", "kg", "crates", "bags", "tonnes", "lbs").',
    ].join(' '),
    input: `Extract crop listing fields from this voice note:\n"${transcript}"`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: CROP_EXTRACTION_SCHEMA,
    },
  });

  const rawOutput = interaction.output_text?.trim();
  if (!rawOutput) {
    throw new Error('Gemini returned an empty response. Please try again.');
  }

  return parseAndNormalizeExtractedCrop(rawOutput, referenceDate);
}

const fillHarvestFieldsTool: FunctionDeclaration = {
  name: 'fillHarvestFields',
  description:
    'Extracts and displays structured crop listing fields from the farmer voice conversation for confirmation before submitting.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      crop: {
        type: Type.STRING,
        description: 'Name of the crop or produce.',
      },
      quantity: {
        type: Type.NUMBER,
        description: 'Numeric quantity of the crop.',
      },
      unit: {
        type: Type.STRING,
        description: 'Unit such as baskets, kg, crates, bags, tonnes, or lbs.',
      },
      location: {
        type: Type.STRING,
        description: 'Farm, road, market, or pickup location.',
      },
      harvestDate: {
        type: Type.STRING,
        description: 'Resolved harvest date formatted as YYYY-MM-DD.',
      },
      expectedPrice: {
        type: Type.NUMBER,
        description: 'Numeric expected total price without currency symbols.',
      },
    },
    required: [
      'crop',
      'quantity',
      'unit',
      'location',
      'harvestDate',
      'expectedPrice',
    ],
  },
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'HarvestClear',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      models: {
        textExtraction: TEXT_EXTRACTION_MODEL,
        audioTranscription: AUDIO_TRANSCRIBE_MODEL,
        liveVoice: LIVE_VOICE_MODEL,
      },
    });
  });

  app.post('/api/extract-crop', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.',
      });
      return;
    }

    const transcript =
      typeof req.body?.transcript === 'string' ? req.body.transcript.trim() : '';
    if (!transcript) {
      res.status(400).json({
        error: 'Please enter or paste a voice-note crop description first.',
      });
      return;
    }

    if (transcript.length > 1000) {
      res.status(400).json({
        error: 'Voice-note description must be 1,000 characters or fewer.',
      });
      return;
    }

    const clientRefDate =
      typeof req.body?.referenceDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(req.body.referenceDate)
        ? req.body.referenceDate
        : new Date().toISOString().slice(0, 10);

    try {
      const extracted = await extractCropFromTranscript(transcript, clientRefDate);
      res.json({ extracted, model: TEXT_EXTRACTION_MODEL });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to extract crop fields.';
      console.error('Error calling Gemini Interactions API:', err);
      res.status(502).json({
        error: `Could not extract crop details: ${message}`,
      });
    }
  });

  app.post('/api/extract-crop-audio', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.',
      });
      return;
    }

    const audioBase64 =
      typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
    const mimeType =
      typeof req.body?.mimeType === 'string' && req.body.mimeType.trim()
        ? req.body.mimeType.trim().split(';')[0]
        : 'audio/webm';

    if (!audioBase64) {
      res.status(400).json({
        error: 'No audio recording or file payload was provided.',
      });
      return;
    }

    if (audioBase64.length > 10_000_000) {
      res.status(413).json({
        error: 'Audio clip is too large. Please keep recordings under ~7 MB.',
      });
      return;
    }

    const clientRefDate =
      typeof req.body?.referenceDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(req.body.referenceDate)
        ? req.body.referenceDate
        : new Date().toISOString().slice(0, 10);

    try {
      const transcribeInteraction = await audioAi.interactions.create({
        model: AUDIO_TRANSCRIBE_MODEL,
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: 'Transcribe this farmer crop harvest voice note accurately, preserving quantities, units, locations, harvest timing, and prices.',
          },
        ],
        store: false,
      });

      const transcript = transcribeInteraction.output_text?.trim();
      if (!transcript) {
        res.status(502).json({
          error:
            'Could not transcribe speech from the audio clip. Please try speaking closer to the microphone or typing the note.',
        });
        return;
      }

      const extracted = await extractCropFromTranscript(transcript, clientRefDate);
      res.json({
        transcript,
        extracted,
        models: [AUDIO_TRANSCRIBE_MODEL, TEXT_EXTRACTION_MODEL],
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to process audio voice note.';
      console.error('Error processing audio voice note:', err);
      res.status(502).json({
        error: `Could not transcribe and extract audio: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (reqUrl.pathname === '/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (clientWs, request) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          error:
            'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.',
        })
      );
      clientWs.close();
      return;
    }

    const reqUrl = new URL(
      request.url || '/live',
      `http://${request.headers.host || 'localhost'}`
    );
    const paramDate = reqUrl.searchParams.get('referenceDate');
    const referenceDate =
      paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate)
        ? paramDate
        : new Date().toISOString().slice(0, 10);
    const tomorrowDate = addDaysIso(referenceDate, 1);

    let closed = false;
    let sessionRef: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;

    const sessionPromise = liveAi.live.connect({
      model: LIVE_VOICE_MODEL,
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        tools: [{ functionDeclarations: [fillHarvestFieldsTool] }],
        systemInstruction: [
          'You are HarvestClear’s concise agricultural intake assistant.',
          `Today is ${referenceDate} (tomorrow is ${tomorrowDate}).`,
          'Listen to the farmer describe their unsold crop (crop name, quantity, unit, location, harvest date, expected price).',
          'If any of the 6 fields are missing, ask briefly and warmly for only what is missing.',
          'As soon as you have the crop, quantity, unit, location, harvest date, and expected price, call the fillHarvestFields tool so the farmer can review and confirm the extracted fields on screen, then briefly confirm aloud what you captured.',
        ].join(' '),
      },
      callbacks: {
        onmessage: (message: LiveServerMessage) => {
          if (clientWs.readyState !== clientWs.OPEN) return;

          const content = message.serverContent;
          if (content?.inputTranscription?.text) {
            clientWs.send(
              JSON.stringify({
                type: 'inputTranscript',
                text: content.inputTranscription.text,
              })
            );
          }
          if (content?.outputTranscription?.text) {
            clientWs.send(
              JSON.stringify({
                type: 'outputTranscript',
                text: content.outputTranscription.text,
              })
            );
          }
          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              clientWs.send(
                JSON.stringify({
                  type: 'audio',
                  audio: part.inlineData.data,
                })
              );
            }
          }
          if (content?.interrupted) {
            clientWs.send(JSON.stringify({ type: 'interrupted' }));
          }
          if (content?.turnComplete) {
            clientWs.send(JSON.stringify({ type: 'turnComplete' }));
          }

          for (const call of message.toolCall?.functionCalls ?? []) {
            if (call.name === 'fillHarvestFields') {
              try {
                const normalized = parseAndNormalizeExtractedCrop(
                  JSON.stringify(call.args ?? {}),
                  referenceDate
                );
                clientWs.send(
                  JSON.stringify({ type: 'extracted', extracted: normalized })
                );
                sessionRef?.sendToolResponse({
                  functionResponses: [
                    {
                      id: call.id,
                      name: call.name,
                      response: {
                        result:
                          'Fields displayed to the farmer for confirmation.',
                      },
                    },
                  ],
                });
              } catch (toolErr) {
                sessionRef?.sendToolResponse({
                  functionResponses: [
                    {
                      id: call.id,
                      name: call.name,
                      response: {
                        error:
                          toolErr instanceof Error
                            ? toolErr.message
                            : 'Could not validate fields.',
                      },
                    },
                  ],
                });
              }
            }
          }
        },
        onerror: (errEvent) => {
          console.error('Gemini Live session error:', errEvent);
          if (clientWs.readyState === clientWs.OPEN) {
            clientWs.send(
              JSON.stringify({
                type: 'error',
                error: 'Live voice session encountered an upstream error.',
              })
            );
          }
        },
        onclose: () => {
          if (!closed && clientWs.readyState === clientWs.OPEN) {
            clientWs.send(JSON.stringify({ type: 'closed' }));
            clientWs.close();
          }
        },
      },
    });

    sessionPromise
      .then((session) => {
        sessionRef = session;
        if (closed) {
          session.close();
          return;
        }
        if (clientWs.readyState === clientWs.OPEN) {
          clientWs.send(JSON.stringify({ type: 'ready', model: LIVE_VOICE_MODEL }));
        }
      })
      .catch((err: unknown) => {
        const message =
          err instanceof Error ? err.message : 'Unable to start Gemini Live session.';
        console.error('Failed to open Gemini Live session:', err);
        if (clientWs.readyState === clientWs.OPEN) {
          clientWs.send(JSON.stringify({ type: 'error', error: message }));
          clientWs.close();
        }
      });

    clientWs.on('message', (rawData) => {
      let msg: { type?: string; audio?: string; text?: string };
      try {
        msg = JSON.parse(rawData.toString()) as {
          type?: string;
          audio?: string;
          text?: string;
        };
      } catch {
        return;
      }

      sessionPromise
        .then((session) => {
          if (closed) return;
          if (msg.audio) {
            session.sendRealtimeInput({
              audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
            });
          } else if (msg.text && msg.text.trim()) {
            session.sendClientContent({
              turns: [{ role: 'user', parts: [{ text: msg.text.trim() }] }],
              turnComplete: true,
            });
          }
        })
        .catch(() => {
          // Ignore sends if session failed to initialize
        });
    });

    clientWs.on('close', () => {
      closed = true;
      sessionPromise
        .then((session) => {
          session.close();
        })
        .catch(() => {
          // Ignore close errors
        });
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`HarvestClear server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
