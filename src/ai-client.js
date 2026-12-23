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

// Erro com código e texto simples para o aluno. Códigos: offline, cota, chave, appcheck, tempo, cancelado, json, fora, pedido
const MENSAGENS = {
  offline: 'Sem internet. O que você já gerou continua disponível neste aparelho.',
  cota: 'A IA atingiu o limite de agora. Tente mais tarde; seus materiais e flashcards continuam funcionando.',
  chave: 'A IA não está configurada neste site.',
  appcheck: 'O navegador não passou na verificação de segurança da IA (App Check). Desative bloqueadores para este site, recarregue a página e tente de novo.',
  tempo: 'A IA demorou demais para responder. Tente de novo; se repetir, desative bloqueadores para este site.',
  cancelado: 'Pedido cancelado.',
  json: 'A resposta da IA veio incompleta. Tente de novo.',
  fora: 'A IA está fora do ar. Tente de novo em alguns minutos.',
  pedido: 'Pedido muito curto para a IA.',
};

export class ErroIA extends Error {
  constructor(codigo, detalhe) {
    super(MENSAGENS[codigo] || MENSAGENS.fora);
    this.name = 'ErroIA';
    this.codigo = codigo;
    this.detalhe = detalhe ? String(detalhe).slice(0, 300) : '';
  }
}

function classificarErro(err) {
  if (err instanceof ErroIA) return err;
  const status = Number(err?.status || err?.customErrorData?.status) || 0;
  const texto = `${err?.code || ''} ${err?.message || String(err)}`;
  if (err?.name === 'AbortError') return new ErroIA('cancelado', texto);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return new ErroIA('offline', texto);
  if (status === 429 || /\b429\b|quota|RESOURCE_EXHAUSTED|limite de requisi/i.test(texto)) return new ErroIA('cota', texto);
  if (/app.?check|recaptcha|unauthenticated|\b401\b/i.test(texto)) return new ErroIA('appcheck', texto);
  if (/api.?key|API_KEY|no-api-key|api-not-enabled|SERVICE_DISABLED/i.test(texto)) return new ErroIA('chave', texto);
  if (status === 403 || /\b403\b|PERMISSION_DENIED/i.test(texto)) return new ErroIA('appcheck', texto);
  if (/timeout|timed out/i.test(texto)) return new ErroIA('tempo', texto);
  return new ErroIA('fora', texto);
}

function getFirebaseAppInstance() {
  if (syncedFirebaseApp) return syncedFirebaseApp;
  return getApp();
}

function ensureAppCheckForBrowserAI(silencioso = false) {
  if (appCheckInitialized) return true;

  const configMap = /** @type {Record<string, any>} */ (firebaseConfig);
  const siteKey =
    typeof configMap?.recaptchaEnterpriseSiteKey === 'string'
      ? configMap.recaptchaEnterpriseSiteKey.trim()
      : '';

  if (!siteKey) {
    if (!silencioso) notifyUser(
      'A IA no navegador precisa ser ativada com Firebase App Check.\n\n' +
        'Configure a chave "recaptchaEnterpriseSiteKey" no arquivo firebase-applet-config.json e ative o Firebase AI Logic + App Check no console do projeto para usar a IA sem servidor.'
    );
    return false;
  }

  const fbApp = getFirebaseAppInstance();
  try {
    initializeAppCheck(fbApp, {
      provider: new ReCaptchaEnterpriseProvider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    if (!/already/i.test(`${err?.code || ''} ${err?.message || ''}`)) throw new ErroIA('appcheck', err?.message);
  }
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

async function generateWithBrowserAI(prompt, { signal, silencioso = false } = {}) {
  if (!ensureAppCheckForBrowserAI(silencioso)) throw new ErroIA('chave', 'recaptchaEnterpriseSiteKey ausente');
  const ai = getBrowserAI();
  let ultimoErro = null;

  for (const modelName of BROWSER_CANDIDATE_MODELS) {
    try {
      const model = getGenerativeModel(ai, {
        model: modelName,
        generationConfig: { responseMimeType: 'application/json' },
      });
      const result = await model.generateContent(prompt, signal ? { signal } : undefined);
      const text = result?.response?.text?.();
      if (text) {
        return { text, model: modelName };
      }
      ultimoErro = ultimoErro || new ErroIA('json', 'resposta vazia');
      console.warn(`[IA Navegador] Modelo ${modelName} falhou: resposta vazia recebida.`);
    } catch (err) {
      console.warn(`[IA Navegador] Modelo ${modelName} falhou: ${err?.message || String(err)}`);
      if (signal?.aborted) throw new ErroIA('cancelado');
      const erro = classificarErro(err);
      // o motivo mais útil para o aluno é a cota; os demais ficam com o primeiro erro visto
      if (!ultimoErro || erro.codigo === 'cota') ultimoErro = erro;
      if (erro.codigo === 'offline' || erro.codigo === 'appcheck' || erro.codigo === 'chave') break;
    }
  }

  throw ultimoErro || new ErroIA('fora');
}

// Tema e correção de redação: sem resposta em 45 s, desiste e usa o plano B (catálogo / analisador), em vez de esperar para sempre.
async function comTempo(promessa, ms = 45000) {
  let relogio;
  try {
    return await Promise.race([promessa, new Promise((_, reject) => { relogio = setTimeout(() => reject(new ErroIA('tempo')), ms); })]);
  } finally {
    clearTimeout(relogio);
  }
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
      // Sem chave no servidor ele responde "ok", mas não gera nada: nesse caso usa a IA do navegador.
      const ok = Boolean(data && data.status === 'ok' && data.geminiConfigured === true);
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

async function postJsonToServer(url, body, signal) {
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
    ...(signal ? { signal } : {}),
  });

  if (!resp.ok) {
    const errJson = await resp.json().catch(() => ({}));
    const err = new Error(errJson.error || `Erro HTTP ${resp.status}`);
    err.status = resp.status;
    throw err;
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
    const { text, model } = await comTempo(generateWithBrowserAI(prompt));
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

    const { text, model } = await comTempo(generateWithBrowserAI(prompt));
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

async function textoDaIA(prompt, signal) {
  if (await isServerAvailable()) {
    try {
      const r = await postJsonToServer('/api/gerar-estudo', { prompt }, signal);
      if (r && r.text) return r.text;
      console.warn('[IA] Servidor respondeu vazio; tentando a IA do navegador.');
    } catch (err) {
      if (signal?.aborted) throw err;
      console.warn(`[IA] Servidor falhou (${err?.message || err}); tentando a IA do navegador.`);
    }
  }
  return (await generateWithBrowserAI(prompt, { signal, silencioso: true })).text;
}

// Ponto único para conteúdo de estudo (resumo, questões, flashcards, mapa, dúvida) em JSON.
// No GitHub Pages usa a IA do navegador (Firebase AI Logic); com servidor e chave, usa o servidor.
// opcoes: { signal, tempoMs = 45000, validar(dados) -> dados limpos | null }
// Falhas chegam como ErroIA (campo codigo). Se o JSON vier ruim, tenta mais uma vez dentro do mesmo tempo.
export async function gerarEstudo(prompt = '', { signal, tempoMs = 45000, validar } = {}) {
  const texto = String(prompt || '').slice(0, 12000);
  if (texto.trim().length < 20) throw new ErroIA('pedido');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new ErroIA('offline');
  if (signal?.aborted) throw new ErroIA('cancelado');

  const controle = new AbortController();
  let motivo = null;
  let interromper;
  const parada = new Promise((_, reject) => {
    interromper = (codigo) => {
      motivo = codigo;
      reject(new ErroIA(codigo));
      controle.abort();
    };
  });
  const cancelar = () => interromper('cancelado');
  signal?.addEventListener('abort', cancelar, { once: true });
  const relogio = setTimeout(() => interromper('tempo'), tempoMs);

  const trabalho = (async () => {
    for (let tentativa = 0; tentativa < 2; tentativa++) {
      const pedido = tentativa ? `${texto}\n\nATENÇÃO: responda SOMENTE com JSON válido e completo, no formato pedido, sem texto fora do JSON.` : texto;
      const bruto = await textoDaIA(pedido, controle.signal);
      try {
        const dados = parseJsonFromModel(bruto);
        const limpo = validar ? validar(dados) : dados;
        if (limpo) return limpo;
        console.warn('[IA] Resposta fora do formato esperado.');
      } catch (err) {
        console.warn(`[IA] JSON inválido: ${err?.message || err}`);
      }
    }
    throw new ErroIA('json');
  })();
  trabalho.catch(() => {}); // se o tempo acabar antes, a falha tardia não vira erro solto no console

  try {
    return await Promise.race([trabalho, parada]);
  } catch (err) {
    throw motivo ? new ErroIA(motivo) : classificarErro(err);
  } finally {
    clearTimeout(relogio);
    signal?.removeEventListener('abort', cancelar);
  }
}

export const studyAI = {
  gerarTema,
  corrigirRedacao,
  gerarEstudo,
};

if (typeof window !== 'undefined') {
  window.studyAI = studyAI;
}
