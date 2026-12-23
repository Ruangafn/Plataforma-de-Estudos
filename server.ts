import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  buildTemaPrompt,
  buildCorrecaoPrompt,
  computeEssayStats,
  parseJsonFromModel,
  normalizeTemaResponse,
  getFallbackTemaResponse,
  normalizeCorrecaoResponse,
  gerarCorrecaoCalibrada,
} from './src/ai-prompts.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

// Limitador de taxa por IP em memória para rotas de IA (máximo 10 requisições/minuto)
const AI_RATE_LIMIT_WINDOW_MS = 60 * 1000;
const AI_RATE_LIMIT_MAX = 10;
const aiRateLimitHits = new Map<string, number[]>();

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const rawForwarded = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0]
      : '';
  return (rawForwarded || req.ip || req.socket?.remoteAddress || 'unknown').trim();
}

function aiRateLimiter(req: express.Request, res: express.Response, next: express.NextFunction) {
  const now = Date.now();
  const windowStart = now - AI_RATE_LIMIT_WINDOW_MS;
  const ip = getClientIp(req);

  if (aiRateLimitHits.size > 1000) {
    for (const [key, timestamps] of aiRateLimitHits.entries()) {
      const recent = timestamps.filter((ts) => ts >= windowStart);
      if (recent.length === 0) {
        aiRateLimitHits.delete(key);
      } else {
        aiRateLimitHits.set(key, recent);
      }
    }
  }

  const hits = (aiRateLimitHits.get(ip) || []).filter((ts) => ts >= windowStart);
  if (hits.length >= AI_RATE_LIMIT_MAX) {
    return res.status(429).json({
      error: 'Limite de requisições excedido (máximo de 10 requisições por minuto por IP). Aguarde alguns segundos e tente novamente.',
    });
  }

  hits.push(now);
  aiRateLimitHits.set(ip, hits);
  return next();
}

// Shared Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Modelos prioritários: gemini-3.1-flash-lite (alta velocidade, ampla cota) com fallback para gemini-3.8-flash
const GEMINI_CANDIDATE_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.8-flash'];

async function generateWithGemini(
  contents: string,
  timeoutMs = 8500,
  responseMimeType = 'application/json'
): Promise<{ text: string; model: string }> {
  let cota = false;
  for (const modelName of GEMINI_CANDIDATE_MODELS) {
    let timer: NodeJS.Timeout | null = null;
    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), timeoutMs);
      });

      const requestPromise = ai.models.generateContent({
        model: modelName,
        contents,
        config: responseMimeType ? { responseMimeType } : undefined,
      });

      const res: any = await Promise.race([requestPromise, timeoutPromise]);
      if (res && res.text) {
        return { text: res.text, model: modelName };
      }
      console.warn(`[IA Servidor] Modelo ${modelName} falhou: resposta vazia recebida.`);
    } catch (err: any) {
      if (err?.status === 429 || /\b429\b|quota|RESOURCE_EXHAUSTED/i.test(String(err?.message))) cota = true;
      console.warn(`[IA Servidor] Modelo ${modelName} falhou: ${err?.message || String(err)}`);
      continue;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  const falha: any = new Error(cota ? 'Limite de uso da IA atingido.' : 'Serviço de IA indisponível temporariamente');
  falha.cota = cota;
  throw falha;
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// Endpoint para gerar novo tema inédito (banca escolhida pelo aluno)
app.post('/api/gerar-tema-redacao', aiRateLimiter, async (req, res) => {
  const { area = 'Concursos públicos', eixo, banca = 'Geral' } = req.body || {};

  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY ausente.');
    }

    const promptGeracao = buildTemaPrompt({ area, eixo, banca });
    const { text, model } = await generateWithGemini(promptGeracao, 6500, 'application/json');
    const temaGerado = normalizeTemaResponse(parseJsonFromModel(text));

    return res.json({
      success: true,
      origem: model,
      tema: temaGerado,
    });
  } catch (err: any) {
    console.warn(`[IA Servidor] Fallback para catálogo em /api/gerar-tema-redacao: ${err?.message || String(err)}`);
    return res.json(getFallbackTemaResponse());
  }
});

// Endpoint genérico para conteúdo de estudo (resumos e flashcards) em JSON
app.post('/api/gerar-estudo', aiRateLimiter, async (req, res) => {
  const prompt = String((req.body || {}).prompt || '').slice(0, 12000);
  if (prompt.trim().length < 20) return res.status(400).json({ error: 'Pedido muito curto.' });
  try {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY ausente.');
    const { text, model } = await generateWithGemini(prompt, 20000, 'application/json');
    return res.json({ success: true, origem: model, text });
  } catch (err: any) {
    return res.status(err?.cota ? 429 : 503).json({ error: err?.message || 'IA indisponível' });
  }
});

// Endpoint de Correção de Redação (banca escolhida) & Treino Modular
app.post('/api/corrigir-redacao', aiRateLimiter, async (req, res) => {
  const {
    tema,
    texto,
    titulo,
    banca = 'Geral',
    concurso = 'Concursos públicos',
    modo = 'completa', // 'completa' | 'introducao' | 'desenvolvimento' | 'conclusao' | 'livre'
    tempoGastoMinutos = 0,
  } = req.body || {};

  if (!texto || typeof texto !== 'string' || texto.trim().length < 25) {
    return res.status(400).json({
      error: 'O texto deve conter pelo menos 25 caracteres para análise.',
    });
  }

  if (texto.length > 15000) {
    return res.status(400).json({
      error: 'A redação excede o limite máximo permitido de 15.000 caracteres.',
    });
  }

  const temaFinal = tema && typeof tema === 'string' && tema.trim() ? tema.trim() : 'Tema livre / Não especificado';
  const tituloFinal = titulo && typeof titulo === 'string' && titulo.trim() ? titulo.trim() : 'Sem título';
  const { totalPalavras, estimativaLinhas } = computeEssayStats(texto);

  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY não configurada no servidor.');
    }

    const promptSistema = buildCorrecaoPrompt({
      tema: temaFinal,
      texto,
      titulo: tituloFinal,
      banca,
      concurso,
      modo,
      tempoGastoMinutos,
    });

    const { text, model } = await generateWithGemini(promptSistema, 9000, 'application/json');
    const resultadoJson = normalizeCorrecaoResponse(parseJsonFromModel(text), {
      tituloFinal,
      estimativaLinhas,
      totalPalavras,
    });

    return res.json({
      success: true,
      origem: model,
      resultado: resultadoJson,
    });
  } catch (err: any) {
    console.warn(`[IA Servidor] Fallback para motor calibrado em /api/corrigir-redacao: ${err?.message || String(err)}`);

    // Motor heurístico calibrado de alta fidelidade
    const fallbackResultado = gerarCorrecaoCalibrada({
      tema: temaFinal,
      titulo: tituloFinal,
      texto,
      modo,
      totalLinhas: estimativaLinhas,
      totalPalavras,
    });

    return res.json({
      success: true,
      origem: 'analisador-calibrado-cesgranrio',
      resultado: fallbackResultado,
    });
  }
});

// Inicia servidor com Vite middleware
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudyPlanner PRO server rodando em http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Falha ao iniciar servidor:', err);
  process.exit(1);
});
