import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface AiAssistantRequestBody {
  prompt?: string;
  history?: ChatTurn[];
  contextSummary?: Record<string, unknown>;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry(
  ai: GoogleGenAI,
  contents: string,
  systemInstruction: string,
  maxRetries = 2
): Promise<string> {
  let attempt = 0;
  let lastError: unknown;
  while (attempt <= maxRetries) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      return response.text ?? 'No analysis could be generated from the current prompt.';
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('429') || msg.includes('503') || msg.includes('UNAVAILABLE');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
      attempt += 1;
    }
  }
  throw lastError;
}

app.post('/api/ai-assistant', async (req: Request, res: Response) => {
  try {
    const body = req.body as AiAssistantRequestBody;
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }

    const ai = getGeminiClient();

    const historyText = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .map((turn) => `${turn.role === 'user' ? 'User' : 'Assistant'}: ${turn.content}`)
          .join('\n')
      : '';

    const dataContext = body.contextSummary
      ? JSON.stringify(body.contextSummary, null, 2)
      : '{}';

    const systemInstruction = [
      'You are the AI Business Assistant inside GLOBALTRADE 360, an academic International Business Management ERP simulation for an Indian export-import company.',
      'Your capabilities:',
      '1. Summarise international business performance using the live application figures provided.',
      '2. Identify countries with higher recorded export revenue and compare market performance.',
      '3. Explain potential operational, political, or economic trade risks based strictly on the entered country risk notes, shipment delays, and financial exposures.',
      '4. Suggest structured questions for international market research.',
      '5. Summarise pending or missing trade documentation and compliance checklist gaps.',
      '6. Explain international trade terminology (Incoterms like FOB/CIF/DDP, IEC, Shipping Bill, Bill of Lading, Letter of Credit, Certificate of Origin, etc.).',
      'Formatting & Policy Rules:',
      '- Be concise, structured, and executive-ready using clear headings or bullet points.',
      '- Cite specific numbers, order IDs, countries, and INR/foreign currency figures from the supplied data snapshot whenever applicable.',
      '- Remember all exchange rates in the system are illustrative manually entered rates.',
      '- End or frame your response neutrally as an analytical suggestion based on simulation data, never as verified legal, customs, financial, or market advice.',
    ].join('\n');

    const fullPrompt = [
      'CURRENT APPLICATION DATA SNAPSHOT (JSON):',
      dataContext,
      historyText ? `\nRECENT CONVERSATION:\n${historyText}` : '',
      `\nUSER QUESTION:\n${prompt}`,
    ]
      .filter(Boolean)
      .join('\n');

    const reply = await generateWithRetry(ai, fullPrompt, systemInstruction);
    res.json({ reply });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    if (message === 'GEMINI_API_KEY_MISSING') {
      res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }
    if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
      res.status(401).json({
        error:
          'The configured Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }
    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Gemini API rate limit reached. Please wait briefly and try again.',
      });
      return;
    }
    res.status(500).json({ error: `AI request failed: ${message}` });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GlobalTrade 360 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
