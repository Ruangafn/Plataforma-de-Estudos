import { getApp } from 'firebase/app';
import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import firebaseConfig from '../firebase-applet-config.json';
import { app as syncedFirebaseApp } from './firebase-sync.js';
import {
  buildTemaPrompt,
  buildCorrecaoPrompt,
  computeEssayStats,
  parseJsonFromModel,
  normalizeTemaResponse,
  getFallbackTemaResponse,
  normalizeCorrecaoResponse,
  gerarCorrecaoCalibrada,
} from './ai-prompts.js';

const BROWSER_CANDIDATE_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash'];
const HEALTH_CHECK_TIMEOUT_MS = 1500;

let serverAvailableMemo = null;
let serverCheckInFlight = null;
let appCheckInitialized = false;
let browserAIInstance = null;

function notifyUser(msg) {
  if (typeof window !== 'undefined' && typeof window.customAlert === 'function') {
    window.customAlert(msg);
  } else if (typeof alert === 'function') {
    alert(msg);
  } else {
    console.warn(msg);
  }
}

function getFirebaseAppInstance() {
  if (syncedFirebaseApp) return syncedFirebaseApp;
  return getApp();
}

function ensureAppCheckForBrowserAI() {
  if (appCheckInitialized) return true;

  const configMap = /** @type {Record<string, any>} */ (firebaseConfig);
  const siteKey =
    typeof configMap?.recaptchaEnterpriseSiteKey === 'string'
      ? configMap.recaptchaEnterpriseSiteKey.trim()
      : '';

  if (!siteKey) {
    notifyUser(
      'A IA no navegador precisa ser ativada com Firebase App Check.\n\n' +
        'Configure a chave "recaptchaEnterpriseSiteKey" no arquivo firebase-applet-config.json e ative o Firebase AI Logic + App Check no console do projeto para usar a IA sem servidor.'
    );
    return false;
  }

  const fbApp = getFirebaseAppInstance();
  initializeAppCheck(fbApp, {
    provider: new ReCaptchaEnterpriseProvider(siteKey),
    isTokenAutoRefreshEnabled: true,
  });
  appCheckInitialized = true;
  return true;
}

function getBrowserAI() {
  if (!browserAIInstance) {
    const fbApp = getFirebaseAppInstance();
    browserAIInstance = getAI(fbApp, { backend: new GoogleAIBackend() });
  }
  return browserAIInstance;
}

async function generateWithBrowserAI(prompt) {
  ensureAppCheckForBrowserAI();
  const ai = getBrowserAI();

  for (const modelName of BROWSER_CANDIDATE_MODELS) {
    try {
      const model = getGenerativeModel(ai, {
        model: modelName,
        generationConfig: { responseMimeType: 'application/json' },
      });
      const result = await model.generateContent(prompt);
      const text = result?.response?.text?.();
      if (text) {
        return { text, model: modelName };
      }
      console.warn(`[IA Navegador] Modelo ${modelName} falhou: resposta vazia recebida.`);
    } catch (err) {
      console.warn(`[IA Navegador] Modelo ${modelName} falhou: ${err?.message || String(err)}`);
    }
  }

  throw new Error('Serviço de IA no navegador indisponível temporariamente.');
}

async function isServerAvailable() {
  if (serverAvailableMemo !== null) {
    return serverAvailableMemo;
  }
  if (serverCheckInFlight) {
    return serverCheckInFlight;
  }

  serverCheckInFlight = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), HEALTH_CHECK_TIMEOUT_MS);

    try {
      const resp = await fetch('/api/health', {
        method: 'GET',
        signal: controller.signal,
        cache: 'no-store',
      });

      if (!resp.ok) {
        serverAvailableMemo = false;
        return false;
      }

      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        serverAvailableMemo = false;
        return false;
      }

      const data = await resp.json().catch(() => null);
      const ok = Boolean(data && data.status === 'ok');
      serverAvailableMemo = ok;
      return ok;
    } catch {
      serverAvailableMemo = false;
      return false;
    } finally {
      clearTimeout(timer);
      serverCheckInFlight = null;
    }
  })();

  return serverCheckInFlight;
}

async function postJsonToServer(url, body) {
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });

  if (!resp.ok) {
    const errJson = await resp.json().catch(() => ({}));
    throw new Error(errJson.error || `Erro HTTP ${resp.status}`);
  }

  return resp.json();
}

function bancaAtual(fallback) {
  try {
    const b = (globalThis.ppBanca && globalThis.ppBanca()) || globalThis.localStorage?.getItem('pp_banca');
    return b || fallback || 'Geral';
  } catch (e) {
    return fallback || 'Geral';
  }
}

export async function gerarTema(body = {}) {
  body = { ...(body || {}), banca: bancaAtual(body && body.banca) };
  if (await isServerAvailable()) {
    return postJsonToServer('/api/gerar-tema-redacao', body);
  }

  try {
    const prompt = buildTemaPrompt(body || {});
    const { text, model } = await generateWithBrowserAI(prompt);
    const temaGerado = normalizeTemaResponse(parseJsonFromModel(text));

    return {
      success: true,
      origem: model,
      tema: temaGerado,
    };
  } catch (err) {
    console.warn(`[IA Navegador] Fallback para catálogo ao gerar tema: ${err?.message || String(err)}`);
    return getFallbackTemaResponse();
  }
}

export async function corrigirRedacao(body = {}) {
  const payload = { ...(body || {}), banca: bancaAtual() };
  const {
    tema,
    texto,
    titulo,
    banca = 'Geral',
    concurso = 'Concursos públicos',
    modo = 'completa',
    tempoGastoMinutos = 0,
  } = payload;

  if (!texto || typeof texto !== 'string' || texto.trim().length < 25) {
    throw new Error('O texto deve conter pelo menos 25 caracteres para análise.');
  }

  if (texto.length > 15000) {
    throw new Error('A redação excede o limite máximo permitido de 15.000 caracteres.');
  }

  if (await isServerAvailable()) {
    return postJsonToServer('/api/corrigir-redacao', payload);
  }

  const temaFinal =
    tema && typeof tema === 'string' && tema.trim() ? tema.trim() : 'Tema livre / Não especificado';
  const tituloFinal =
    titulo && typeof titulo === 'string' && titulo.trim() ? titulo.trim() : 'Sem título';
  const { totalPalavras, estimativaLinhas } = computeEssayStats(texto);

  try {
    const prompt = buildCorrecaoPrompt({
      tema: temaFinal,
      texto,
      titulo: tituloFinal,
      banca,
      concurso,
      modo,
      tempoGastoMinutos,
    });

    const { text, model } = await generateWithBrowserAI(prompt);
    const resultadoJson = normalizeCorrecaoResponse(parseJsonFromModel(text), {
      tituloFinal,
      estimativaLinhas,
      totalPalavras,
    });

    return {
      success: true,
      origem: model,
      resultado: resultadoJson,
    };
  } catch (err) {
    console.warn(`[IA Navegador] Fallback para motor calibrado ao corrigir redação: ${err?.message || String(err)}`);
    const fallbackResultado = gerarCorrecaoCalibrada({
      tema: temaFinal,
      titulo: tituloFinal,
      texto,
      modo,
      totalLinhas: estimativaLinhas,
      totalPalavras,
    });

    return {
      success: true,
      origem: 'analisador-calibrado-cesgranrio',
      resultado: fallbackResultado,
    };
  }
}

// Geração genérica de conteúdo de estudo (resumos, flashcards) em JSON.
// No GitHub Pages usa a IA do navegador (Firebase AI Logic); no AI Studio usa o servidor.
export async function gerarEstudo(prompt = '') {
  const texto = String(prompt || '').slice(0, 12000);
  if (texto.trim().length < 20) throw new Error('Pedido muito curto para a IA.');
  if (await isServerAvailable()) {
    const r = await postJsonToServer('/api/gerar-estudo', { prompt: texto });
    return parseJsonFromModel(r.text || '');
  }
  const { text } = await generateWithBrowserAI(texto);
  return parseJsonFromModel(text);
}

export const studyAI = {
  gerarTema,
  corrigirRedacao,
  gerarEstudo,
};

if (typeof window !== 'undefined') {
  window.studyAI = studyAI;
}
