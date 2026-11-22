/**
 * Arena Gamificada de Memorização de Redação (Estilo Duolingo & Flashcard)
 * Integrada à aba Redação Cesgranrio com persistência via appData + Firebase Sync.
 */

// ============================================================================
// 1. MODELOS NOTA 100 PRONTOS (CESGRANRIO / POLÍCIA CIVIL)
// ============================================================================
const PRESET_ESSAY_MODELS = [
    {
        id: 'preset_coringa_cesgranrio',
        title: 'Modelo Coringa Universal — Nota 100 Cesgranrio',
        category: 'Estrutura Coringa · Eixo Geral',
        isPreset: true,
        sections: {
            introducao:
                'A Constituição Federal de 1988 assegura direitos fundamentais indispensáveis à dignidade humana e ao bem-estar coletivo. Contudo, na prática social brasileira, a persistência de desafios estruturais ainda impede a plena efetivação dessas garantias. Nesse cenário, torna-se urgente analisar tanto a ineficiência estatal quanto o déficit educacional como fatores centrais dessa problemática.',
            desenvolvimento1:
                'Sob essa ótica, observa-se que a fragilidade na execução das políticas públicas contribui diretamente para agravar o impasse. Conforme o sociólogo Zygmunt Bauman, as instituições contemporâneas frequentemente apresentam respostas fluidas diante de demandas urgentes da sociedade. Dessa maneira, a carência de fiscalização contínua e de investimentos estratégicos perpetua desigualdades históricas e enfraquece a confiança cidadã no poder público.',
            desenvolvimento2:
                'Ademais, a ausência de ações educativas permanentes dificulta a transformação cultural necessária para superar o problema. Embora o acesso à informação tenha se ampliado nos últimos anos, grande parte da população ainda carece de orientação crítica e preventiva. Logo, sem o fortalecimento da consciência coletiva, medidas pontuais mostram-se insuficientes para produzir resultados duradouros.',
            conclusao:
                'Portanto, medidas integradas são indispensáveis para reverter esse quadro no Brasil. Cabe ao Poder Público, por intermédio dos ministérios competentes e em parceria com estados e municípios, ampliar o financiamento e a fiscalização de programas preventivos, mediante planejamento transparente e metas mensuráveis. Paralelamente, as instituições de ensino devem promover campanhas educativas contínuas, a fim de consolidar a cidadania e cumprir efetivamente os preceitos constitucionais.'
        },
        mastery: { introducao: 0, desenvolvimento1: 0, desenvolvimento2: 0, conclusao: 0 }
    },
    {
        id: 'preset_seguranca_inteligencia_pc',
        title: 'Segurança Pública e Inteligência Policial',
        category: 'Polícia Civil · Segurança Pública',
        isPreset: true,
        sections: {
            introducao:
                'De acordo com o artigo 144 da Constituição Federal, a segurança pública é dever do Estado e direito de todos, exercida para a preservação da ordem pública e da incolumidade das pessoas. Entretanto, o avanço da criminalidade organizada revela entraves operacionais que comprometem a eficiência investigativa no país. Diante disso, impõe-se debater a necessidade de modernização tecnológica e de integração institucional nas forças policiais.',
            desenvolvimento1:
                'Em primeiro plano, destaca-se que o investimento em inteligência policial é decisivo para elevar a taxa de elucidação de delitos. Diferentemente de ações meramente reativas, o trabalho investigativo fundamentado em ciência forense e análise de dados permite desarticular redes criminosas em sua origem financeira. Assim, a valorização da Polícia Judiciária fortalece o devido processo legal e reduz a sensação de impunidade.',
            desenvolvimento2:
                'Outrossim, a desarticulação entre os bancos de dados estaduais e federais ainda representa um obstáculo concreto ao combate ao crime. Quando informações criminais circulam de forma fragmentada, organizações ilícitas aproveitam brechas geográficas para expandir suas atividades. Desse modo, a interoperabilidade de sistemas e a capacitação contínua dos agentes tornam-se pilares indispensáveis para uma resposta estatal coordenada.',
            conclusao:
                'Portanto, aprimorar a segurança pública exige políticas estruturadas e baseadas em evidências. Urge que o Ministério da Justiça e Segurança Pública, em conjunto com as Secretarias Estaduais, amplie o repasse de recursos destinados à tecnologia investigativa, à perícia técnica e à integração nacional de dados criminais. Com isso, será possível assegurar uma atuação policial moderna, eficiente e plenamente alinhada aos direitos fundamentais.'
        },
        mastery: { introducao: 0, desenvolvimento1: 0, desenvolvimento2: 0, conclusao: 0 }
    },
    {
        id: 'preset_crimes_ciberneticos_pc',
        title: 'Crimes Cibernéticos e Proteção de Dados',
        category: 'Polícia Civil · Tecnologia e Direito',
        isPreset: true,
        sections: {
            introducao:
                'A revolução digital transformou profundamente as relações econômicas, comunicacionais e administrativas na sociedade contemporânea. Todavia, a rápida digitalização dos serviços também impulsionou fraudes virtuais, invasões de dispositivos e vazamentos de dados pessoais. Nesse contexto, faz-se necessário examinar tanto a vulnerabilidade informacional dos cidadãos quanto os desafios enfrentados pela investigação criminal no ambiente cibernético.',
            desenvolvimento1:
                'Inicialmente, percebe-se que a baixa educação digital expõe milhões de brasileiros a golpes baseados em engenharia social. Mesmo com o avanço normativo trazido pelo Marco Civil da Internet e pela Lei Geral de Proteção de Dados, muitos usuários ainda desconhecem práticas básicas de segurança virtual. Consequentemente, criminosos exploram essa fragilidade para obter vantagens ilícitas em larga escala e com baixo risco imediato.',
            desenvolvimento2:
                'Somado a isso, a natureza transnacional e anônima da rede impõe complexidades técnicas à persecução penal. O rastreamento de ativos digitais e a preservação de vestígios eletrônicos demandam delegacias especializadas, equipamentos atualizados e cooperação rápida com provedores de aplicação. Portanto, sem estrutura pericial adequada, a responsabilização dos infratores torna-se morosa e pouco efetiva.',
            conclusao:
                'Diante do exposto, combater os delitos cibernéticos requer atuação simultânea nas frentes preventiva e repressiva. Cabe ao Estado expandir delegacias especializadas em crimes digitais, investindo na formação técnica de policiais civis e peritos criminais para agilizar investigações eletrônicas. Simultaneamente, escolas e meios de comunicação devem difundir campanhas de higiene digital, garantindo um ambiente virtual mais seguro e confiável para toda a população.'
        },
        mastery: { introducao: 0, desenvolvimento1: 0, desenvolvimento2: 0, conclusao: 0 }
    }
];

// Banco de conectivos e vocabulário dissertativo Cesgranrio para distratores plausíveis e destaque em flashcards
const CESGRANRIO_CONNECTORS = [
    'Portanto', 'Contudo', 'Entretanto', 'Todavia', 'Outrossim', 'Ademais',
    'Logo', 'Assim', 'Consequentemente', 'Inicialmente', 'Paralelamente',
    'Simultaneamente', 'Embora', 'Conforme', 'Mediante', 'Conquanto',
    'Sob essa ótica', 'Nesse cenário', 'Nesse contexto', 'Diante disso',
    'Diante do exposto', 'Dessa maneira', 'Desse modo', 'Em primeiro plano',
    'Somado a isso', 'De acordo com', 'Com isso', 'Urge que', 'Cabe ao',
    'Em contrapartida', 'Por conseguinte', 'Nesse viés', 'Hodiernamente'
];

const CESGRANRIO_REPERTOIRE_KEYWORDS = [
    'Constituição Federal', 'artigo 144', 'Zygmunt Bauman', 'Marco Civil',
    'Lei Geral de Proteção de Dados', 'Polícia Judiciária', 'direitos fundamentais',
    'dignidade humana', 'devido processo legal', 'persecução penal', 'ciência forense',
    'Ministério da Justiça', 'engenharia social', 'interoperabilidade'
];

const DISTRACTOR_WORDS_POOL = [
    'entretanto', 'portanto', 'outrossim', 'ademais', 'todavia', 'conquanto',
    'hodiernamente', 'mediante', 'conforme', 'embora', 'assim', 'logo',
    'efetividade', 'paradigma', 'vulnerabilidade', 'fiscalização', 'legislação',
    'cidadania', 'prevenção', 'integração', 'transparência', 'estrutural',
    'coletiva', 'institucional', 'democrático', 'garantias', 'sociedade',
    'políticas', 'públicas', 'desafios', 'segurança', 'investigação',
    'estratégicos', 'direitos', 'Estado', 'Brasil', 'sistema', 'processo',
    'recursos', 'controle', 'impacto', 'soluções', 'equilíbrio', 'justiça',
    'contudo', 'cenário', 'contexto', 'medidas', 'eficiente', 'permanente',
    'históricas', 'consciência', 'atuação', 'formação', 'proteção', 'moderna'
];

const DISTRACTOR_CHUNKS_POOL = [
    'Em contrapartida,', 'Por conseguinte,', 'Nesse viés,', 'Sob essa ótica,',
    'Diante desse cenário,', 'Vale ressaltar que', 'É notório que',
    'as políticas públicas', 'o poder público', 'a sociedade brasileira',
    'os direitos fundamentais', 'a segurança jurídica', 'de maneira efetiva',
    'de forma integrada', 'no contexto atual', 'sem a devida',
    'torna-se imprescindível', 'cabe às instituições', 'com o intuito de',
    'a fim de garantir', 'em âmbito nacional', 'além disso,', 'dessa forma,'
];

const SECTION_META = {
    introducao: { key: 'introducao', label: 'Introdução', short: 'Intro', color: '#3b82f6' },
    desenvolvimento1: { key: 'desenvolvimento1', label: 'Desenvolvimento 1', short: 'D1', color: '#10b981' },
    desenvolvimento2: { key: 'desenvolvimento2', label: 'Desenvolvimento 2', short: 'D2', color: '#8b5cf6' },
    conclusao: { key: 'conclusao', label: 'Conclusão', short: 'Conclusão', color: '#f59e0b' },
    completa: { key: 'completa', label: 'Redação Completa', short: 'Completa', color: '#38bdf8' }
};

const DIFFICULTY_CONFIG = {
    facil: {
        id: 'facil',
        label: 'Fácil',
        subtitle: 'Blocos de 2 palavras · 2 distratores',
        chunkSize: 2,
        distractorCount: 2,
        xpPerHit: 10,
        badgeColor: '#10b981'
    },
    medio: {
        id: 'medio',
        label: 'Médio',
        subtitle: 'Palavra por palavra · 3 distratores',
        chunkSize: 1,
        distractorCount: 3,
        xpPerHit: 15,
        badgeColor: '#f59e0b'
    },
    dificil: {
        id: 'dificil',
        label: 'Difícil',
        subtitle: 'Palavra por palavra · 5 distratores · 2x XP',
        chunkSize: 1,
        distractorCount: 5,
        xpPerHit: 25,
        badgeColor: '#ef4444'
    }
};

// ============================================================================
// 2. MOTOR DE ÁUDIO SINTETIZADO (WEB AUDIO API) + HÁPTICO
// ============================================================================
const GameAudio = {
    ctx: null,

    ensureContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    },

    isEnabled() {
        const state = ensureRedacaoGameState();
        return state.prefs.soundEnabled !== false;
    },

    playTone(freq, duration, type = 'sine', volume = 0.12, delay = 0) {
        if (!this.isEnabled()) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        try {
            const now = ctx.currentTime + delay;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);

            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + duration + 0.02);
        } catch (e) {
            // Silently ignore audio restrictions
        }
    },

    playCorrect(combo = 1) {
        // Escala pentatônica ascendente conforme o combo cresce
        const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
        const idx = Math.min(Math.max(combo - 1, 0), scale.length - 1);
        const base = scale[idx];
        this.playTone(base, 0.14, 'triangle', 0.12, 0);
        this.playTone(base * 1.25, 0.16, 'sine', 0.09, 0.055);
        if (navigator.vibrate) {
            try { navigator.vibrate(12); } catch (e) {}
        }
    },

    playError() {
        this.playTone(230, 0.12, 'sawtooth', 0.07, 0);
        this.playTone(175, 0.18, 'triangle', 0.09, 0.08);
        if (navigator.vibrate) {
            try { navigator.vibrate([30, 25, 30]); } catch (e) {}
        }
    },

    playHint() {
        this.playTone(698.46, 0.11, 'sine', 0.08, 0);
        this.playTone(880.0, 0.14, 'sine', 0.07, 0.07);
    },

    playPeriodComplete() {
        this.playTone(523.25, 0.13, 'triangle', 0.11, 0);
        this.playTone(659.25, 0.13, 'triangle', 0.11, 0.08);
        this.playTone(783.99, 0.22, 'sine', 0.12, 0.16);
    },

    playVictory() {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, i) => {
            this.playTone(n, i === 3 ? 0.42 : 0.16, 'triangle', 0.13, i * 0.1);
        });
        if (navigator.vibrate) {
            try { navigator.vibrate([25, 40, 25, 40, 60]); } catch (e) {}
        }
    },

    playGameOver() {
        this.playTone(349.23, 0.18, 'triangle', 0.1, 0);
        this.playTone(311.13, 0.18, 'triangle', 0.1, 0.15);
        this.playTone(261.63, 0.35, 'sine', 0.1, 0.30);
    }
};

// ============================================================================
// 3. UTILITÁRIOS DE TEXTO, TOKENIZAÇÃO E DISTRATORES
// ============================================================================
function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function normalizeToken(tok) {
    return String(tok || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[.,;:!?()"'«»—–-]/g, '')
        .trim();
}

function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

/**
 * Divide uma redação inteira colada pelo usuário em 4 seções automáticas.
 */
function splitFullEssayIntoSections(rawText) {
    const cleaned = String(rawText || '').replace(/\r\n/g, '\n').trim();
    if (!cleaned) {
        return { introducao: '', desenvolvimento1: '', desenvolvimento2: '', conclusao: '' };
    }

    let paragraphs = cleaned
        .split(/\n\s*\n+/)
        .map(p => p.replace(/\s+/g, ' ').trim())
        .filter(Boolean);

    if (paragraphs.length < 2) {
        paragraphs = cleaned
            .split(/\n+/)
            .map(p => p.replace(/\s+/g, ' ').trim())
            .filter(Boolean);
    }

    if (paragraphs.length === 1) {
        return {
            introducao: paragraphs[0],
            desenvolvimento1: '',
            desenvolvimento2: '',
            conclusao: ''
        };
    }
    if (paragraphs.length === 2) {
        return {
            introducao: paragraphs[0],
            desenvolvimento1: paragraphs[1],
            desenvolvimento2: '',
            conclusao: ''
        };
    }
    if (paragraphs.length === 3) {
        return {
            introducao: paragraphs[0],
            desenvolvimento1: paragraphs[1],
            desenvolvimento2: '',
            conclusao: paragraphs[2]
        };
    }

    // 4 ou mais parágrafos
    const intro = paragraphs[0];
    const d1 = paragraphs[1];
    const conc = paragraphs[paragraphs.length - 1];
    const d2 = paragraphs.slice(2, paragraphs.length - 1).join(' ');
    return {
        introducao: intro,
        desenvolvimento1: d1,
        desenvolvimento2: d2,
        conclusao: conc
    };
}

/**
 * Divide um parágrafo em períodos confortáveis para jogar no celular e PC (máx ~15 palavras por turno).
 */
function splitParagraphIntoPeriods(text) {
    const normalized = String(text || '').replace(/\s+/g, ' ').trim();
    if (!normalized) return [];

    // Protege abreviações comuns (art., nº, Dr., etc.)
    const protectedText = normalized
        .replace(/\b(art|nº|no|dr|dra|sr|sra|prof|inc|par|ex|etc)\./gi, '$1§DOT§');

    const rawSentences = protectedText
        .split(/(?<=[.!?])\s+/)
        .map(s => s.replace(/§DOT§/g, '.').trim())
        .filter(Boolean);

    const balanced = [];
    const MAX_WORDS = 15;

    rawSentences.forEach(sentence => {
        const words = sentence.split(/\s+/);
        if (words.length <= MAX_WORDS) {
            balanced.push(sentence);
            return;
        }

        // Tenta quebrar em vírgula/ponto-e-vírgula próximo do meio
        let current = [];
        for (let i = 0; i < words.length; i++) {
            current.push(words[i]);
            const remaining = words.length - (i + 1);
            const endsClause = /[,;:]$/.test(words[i]);

            if (
                (current.length >= 8 && endsClause && remaining >= 5) ||
                (current.length >= 13 && remaining >= 4)
            ) {
                balanced.push(current.join(' '));
                current = [];
            }
        }
        if (current.length > 0) {
            if (current.length <= 3 && balanced.length > 0) {
                balanced[balanced.length - 1] += ' ' + current.join(' ');
            } else {
                balanced.push(current.join(' '));
            }
        }
    });

    return balanced;
}

/**
 * Tokeniza um período conforme a dificuldade:
 * - fácil: blocos de 2 palavras (preservando expressões naturais)
 * - médio / difícil: palavra por palavra
 */
function tokenizePeriod(periodText, difficulty) {
    const words = String(periodText || '').trim().split(/\s+/).filter(Boolean);
    const cfg = DIFFICULTY_CONFIG[difficulty] || DIFFICULTY_CONFIG.medio;

    if (cfg.chunkSize <= 1 || words.length <= 3) {
        return words;
    }

    const chunks = [];
    for (let i = 0; i < words.length; i += 2) {
        if (i + 1 < words.length) {
            // Se sobrar exatamente 1 palavra no final, agrupa em 3
            if (i + 2 === words.length - 1) {
                chunks.push(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
                break;
            }
            chunks.push(`${words[i]} ${words[i + 1]}`);
        } else {
            chunks.push(words[i]);
        }
    }
    return chunks;
}

/**
 * Gera distratores plausíveis combinando palavras de outras frases do mesmo modelo + léxico Cesgranrio.
 */
function generateDistractors(targetTokens, allModelText, difficulty) {
    const cfg = DIFFICULTY_CONFIG[difficulty] || DIFFICULTY_CONFIG.medio;
    const count = cfg.distractorCount;
    const targetNormSet = new Set(targetTokens.map(normalizeToken));
    const chosen = [];
    const chosenNorms = new Set();

    const startsCapRatio = targetTokens.filter(t => /^[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ]/.test(t)).length / Math.max(targetTokens.length, 1);

    const tryAdd = (candidate) => {
        if (chosen.length >= count) return;
        const clean = String(candidate || '').trim();
        if (!clean || clean.length < 2) return;
        const norm = normalizeToken(clean);
        if (!norm || targetNormSet.has(norm) || chosenNorms.has(norm)) return;
        // Evita substring exata de tokens-alvo no modo fácil
        if (cfg.chunkSize > 1) {
            for (const tn of targetNormSet) {
                if (tn.includes(norm) || norm.includes(tn)) return;
            }
        }
        chosen.push(clean);
        chosenNorms.add(norm);
    };

    if (cfg.chunkSize > 1) {
        // Modo fácil: distratores em blocos de 2 palavras de outras partes do texto + pool curado
        const otherWords = String(allModelText || '').split(/\s+/).filter(w => w.length > 2);
        const otherChunks = [];
        for (let i = 0; i < otherWords.length - 1; i += 3) {
            otherChunks.push(`${otherWords[i]} ${otherWords[i + 1]}`);
        }
        shuffleArray(otherChunks).slice(0, 6).forEach(c => {
            if (chosen.length < Math.ceil(count / 2)) tryAdd(c);
        });
        shuffleArray(DISTRACTOR_CHUNKS_POOL).forEach(tryAdd);
    } else {
        // Modo médio / difícil: mistura palavras reais do próprio texto (outras frases) + léxico Cesgranrio
        const essayWords = String(allModelText || '')
            .split(/\s+/)
            .map(w => w.trim())
            .filter(w => normalizeToken(w).length >= 3);

        const fromEssayTarget = Math.max(1, Math.floor(count * 0.55));
        shuffleArray(essayWords).forEach(w => {
            if (chosen.length < fromEssayTarget) tryAdd(w);
        });

        const lexiconShuffled = shuffleArray(DISTRACTOR_WORDS_POOL);
        lexiconShuffled.forEach((w, idx) => {
            if (chosen.length >= count) return;
            let formatted = w;
            // Se houver palavras capitalizadas no período, capitaliza 1 distrator para não entregar a resposta
            if (idx === 0 && startsCapRatio > 0 && /^[a-záàâãéêíóôõúç]/.test(formatted)) {
                formatted = formatted.charAt(0).toUpperCase() + formatted.slice(1);
            }
            tryAdd(formatted);
        });
    }

    return chosen;
}

/**
 * Destaca conectivos e repertórios no texto para o modo Flashcard Pré-Rodada.
 */
function highlightFlashcardText(text) {
    let html = escapeHtml(text);

    // Destaca repertórios em âmbar
    CESGRANRIO_REPERTOIRE_KEYWORDS.forEach(term => {
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b(${escaped})\\b`, 'gi');
        html = html.replace(regex, '<mark class="rg-hl-repertorio">$1</mark>');
    });

    // Destaca conectivos em azul/esmeralda
    CESGRANRIO_CONNECTORS.forEach(conn => {
        const escaped = conn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(^|[\\s(])(${escaped})(?=[\\s,;.:!?)]|$)`, 'gi');
        html = html.replace(regex, '$1<mark class="rg-hl-conector">$2</mark>');
    });

    return html;
}

// ============================================================================
// 4. ESTADO PERSISTENTE E SINCRONIZAÇÃO COM APPDATA / FIREBASE
// ============================================================================
function createDefaultGameState() {
    return {
        models: JSON.parse(JSON.stringify(PRESET_ESSAY_MODELS)),
        stats: {
            totalXp: 0,
            bestCombo: 0,
            roundsCompleted: 0,
            totalWordsMatched: 0,
            streakDays: 0,
            lastPlayedDate: null
        },
        prefs: {
            soundEnabled: true,
            defaultDifficulty: 'medio',
            livesEnabled: false
        }
    };
}

export function ensureRedacaoGameState() {
    if (!window.appData || typeof window.appData !== 'object') {
        return createDefaultGameState();
    }
    if (!window.appData.redacaoGame || typeof window.appData.redacaoGame !== 'object') {
        window.appData.redacaoGame = createDefaultGameState();
    }
    const g = window.appData.redacaoGame;
    if (!Array.isArray(g.models)) {
        g.models = JSON.parse(JSON.stringify(PRESET_ESSAY_MODELS));
    } else {
        // Garante que os 3 presets existam se o usuário não os removeu explicitamente
        if (!g.presetsSeeded) {
            PRESET_ESSAY_MODELS.forEach(preset => {
                if (!g.models.some(m => m.id === preset.id)) {
                    g.models.push(JSON.parse(JSON.stringify(preset)));
                }
            });
            g.presetsSeeded = true;
        }
    }
    if (!g.stats || typeof g.stats !== 'object') {
        g.stats = createDefaultGameState().stats;
    }
    if (!g.prefs || typeof g.prefs !== 'object') {
        g.prefs = createDefaultGameState().prefs;
    }
    return g;
}

function persistGameState() {
    if (typeof window.saveData === 'function') {
        window.saveData();
    }
}

function getModelOverallMastery(model) {
    if (!model || !model.mastery) return 0;
    const keys = ['introducao', 'desenvolvimento1', 'desenvolvimento2', 'conclusao'].filter(
        k => (model.sections && model.sections[k] && model.sections[k].trim().length > 0)
    );
    if (keys.length === 0) return 0;
    const sum = keys.reduce((acc, k) => acc + (Number(model.mastery[k]) || 0), 0);
    return Math.round(sum / keys.length);
}

// ============================================================================
// 5. MÁQUINA DE ESTADOS DA ARENA DE JOGO
// ============================================================================
const GameSession = {
    // 'TITLE_MENU' | 'SETUP_FLASHCARD' | 'PLAYING' | 'ROUND_SUMMARY' | 'GAME_OVER'
    screen: 'TITLE_MENU',
    selectedModelId: null,
    selectedSection: 'introducao',
    difficulty: 'medio',
    livesEnabled: false,
    flashcardRevealed: true,

    // Dados da partida em andamento
    periods: [],              // [{ sectionKey, sectionLabel, text, tokens }]
    currentPeriodIdx: 0,
    currentTokenIdx: 0,
    bankTiles: [],            // [{ id, text, isDistractor, used, targetIndex }]
    builtTokens: [],          // tokens já acertados do período atual
    completedPeriods: [],     // períodos finalizados (para mostrar contexto do parágrafo)
    missedPeriodIndices: [],  // índices dos períodos onde houve erro (para Repescagem)
    isReviewPhase: false,     // true quando está na Rodada de Repescagem Relâmpago
    reviewQueue: [],          // períodos na repescagem
    reviewIdx: 0,

    // Métricas da rodada
    xpEarned: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    mistakes: 0,
    hintsUsed: 0,
    lives: 3,
    maxLives: 3,
    startedAt: 0,
    finishedAt: 0,

    // Feedback efêmero
    feedbackType: null,       // 'correct' | 'error' | 'hint' | 'period_done' | null
    feedbackMessage: '',
    wrongTileId: null,
    hintTileId: null,
    hintLevelForCurrentWord: 0,
    lastXpFloat: null,

    // Modal de criação/edição de modelo
    editingModelId: null,
    modalTab: 'paste'         // 'paste' | 'sections'
};

let keyboardBound = false;

function resetSessionForPlay(model, sectionKey, difficulty, livesEnabled) {
    const sectionsOrder =
        sectionKey === 'completa'
            ? ['introducao', 'desenvolvimento1', 'desenvolvimento2', 'conclusao']
            : [sectionKey];

    const allModelText = Object.values(model.sections || {}).join(' ');
    const periods = [];

    sectionsOrder.forEach(sKey => {
        const text = (model.sections && model.sections[sKey]) ? model.sections[sKey].trim() : '';
        if (!text) return;
        const splitPeriods = splitParagraphIntoPeriods(text);
        splitPeriods.forEach((pText, idx) => {
            const tokens = tokenizePeriod(pText, difficulty);
            if (tokens.length > 0) {
                periods.push({
                    sectionKey: sKey,
                    sectionLabel: SECTION_META[sKey]?.label || sKey,
                    periodNumberInSection: idx + 1,
                    totalPeriodsInSection: splitPeriods.length,
                    text: pText,
                    tokens
                });
            }
        });
    });

    if (periods.length === 0) {
        if (window.customAlert) {
            window.customAlert('Este trecho está vazio. Edite o modelo e adicione o texto desejado antes de iniciar.');
        }
        return false;
    }

    GameSession.screen = 'PLAYING';
    GameSession.selectedModelId = model.id;
    GameSession.selectedSection = sectionKey;
    GameSession.difficulty = difficulty;
    GameSession.livesEnabled = livesEnabled;
    GameSession.periods = periods;
    GameSession.currentPeriodIdx = 0;
    GameSession.currentTokenIdx = 0;
    GameSession.builtTokens = [];
    GameSession.completedPeriods = [];
    GameSession.missedPeriodIndices = [];
    GameSession.isReviewPhase = false;
    GameSession.reviewQueue = [];
    GameSession.reviewIdx = 0;

    GameSession.xpEarned = 0;
    GameSession.combo = 0;
    GameSession.maxCombo = 0;
    GameSession.hits = 0;
    GameSession.mistakes = 0;
    GameSession.hintsUsed = 0;
    GameSession.lives = 3;
    GameSession.maxLives = 3;
    GameSession.startedAt = Date.now();
    GameSession.finishedAt = 0;
    GameSession.feedbackType = null;
    GameSession.feedbackMessage = '';
    GameSession.wrongTileId = null;
    GameSession.hintTileId = null;
    GameSession.hintLevelForCurrentWord = 0;
    GameSession.lastXpFloat = null;

    loadActivePeriodBank(allModelText);
    return true;
}

function getActivePeriodObj() {
    if (GameSession.isReviewPhase) {
        const originalIdx = GameSession.reviewQueue[GameSession.reviewIdx];
        return GameSession.periods[originalIdx] || null;
    }
    return GameSession.periods[GameSession.currentPeriodIdx] || null;
}

function loadActivePeriodBank(allModelTextOverride) {
    const period = getActivePeriodObj();
    if (!period) return;

    const state = ensureRedacaoGameState();
    const model = state.models.find(m => m.id === GameSession.selectedModelId);
    const allModelText = allModelTextOverride || (model ? Object.values(model.sections || {}).join(' ') : period.text);

    GameSession.currentTokenIdx = 0;
    GameSession.builtTokens = [];
    GameSession.hintTileId = null;
    GameSession.hintLevelForCurrentWord = 0;
    GameSession.wrongTileId = null;

    const realTiles = period.tokens.map((tok, idx) => ({
        id: `t_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        text: tok,
        isDistractor: false,
        used: false,
        targetIndex: idx
    }));

    const distractors = generateDistractors(period.tokens, allModelText, GameSession.difficulty);
    const distractorTiles = distractors.map((dTok, idx) => ({
        id: `d_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        text: dTok,
        isDistractor: true,
        used: false,
        targetIndex: -1
    }));

    GameSession.bankTiles = shuffleArray([...realTiles, ...distractorTiles]);
}

function handleTileClick(tileId) {
    if (GameSession.screen !== 'PLAYING') return;
    const period = getActivePeriodObj();
    if (!period) return;

    const tile = GameSession.bankTiles.find(t => t.id === tileId);
    if (!tile || tile.used) return;

    const expectedToken = period.tokens[GameSession.currentTokenIdx];
    const isExactMatch =
        tile.text === expectedToken ||
        normalizeToken(tile.text) === normalizeToken(expectedToken);

    if (isExactMatch && !tile.isDistractor) {
        // ACERTO!
        tile.used = true;
        GameSession.builtTokens.push(expectedToken);
        GameSession.currentTokenIdx++;
        GameSession.hits++;
        GameSession.combo++;
        if (GameSession.combo > GameSession.maxCombo) {
            GameSession.maxCombo = GameSession.combo;
        }

        const cfg = DIFFICULTY_CONFIG[GameSession.difficulty] || DIFFICULTY_CONFIG.medio;
        const comboMult = GameSession.combo >= 10 ? 2 : GameSession.combo >= 5 ? 1.5 : 1;
        const hintPenalty = GameSession.hintLevelForCurrentWord > 0 ? 0.5 : 1;
        const gained = Math.max(5, Math.round(cfg.xpPerHit * comboMult * hintPenalty));

        GameSession.xpEarned += gained;
        GameSession.lastXpFloat = { amount: gained, id: Date.now() };
        GameSession.wrongTileId = null;
        GameSession.hintTileId = null;
        GameSession.hintLevelForCurrentWord = 0;

        if (GameSession.currentTokenIdx >= period.tokens.length) {
            // Período concluído!
            GameAudio.playPeriodComplete();
            GameSession.feedbackType = 'period_done';
            GameSession.feedbackMessage = GameSession.isReviewPhase
                ? '✓ Período recuperado na repescagem! Excelente fixação.'
                : '✓ Período completo! Avançando...';
            renderMemorizeArena();

            setTimeout(() => {
                advanceAfterPeriodComplete();
            }, 520);
        } else {
            GameAudio.playCorrect(GameSession.combo);
            GameSession.feedbackType = 'correct';
            GameSession.feedbackMessage = GameSession.combo >= 4
                ? `✓ Correto! Sequência de ${GameSession.combo} acertos (+${gained} XP)`
                : `✓ Correto! +${gained} XP`;
            renderMemorizeArena();
        }
    } else {
        // ERRO!
        GameAudio.playError();
        GameSession.mistakes++;
        GameSession.combo = 0;
        GameSession.wrongTileId = tile.id;
        GameSession.feedbackType = 'error';

        if (!GameSession.isReviewPhase && !GameSession.missedPeriodIndices.includes(GameSession.currentPeriodIdx)) {
            GameSession.missedPeriodIndices.push(GameSession.currentPeriodIdx);
        }

        if (GameSession.livesEnabled) {
            GameSession.lives = Math.max(0, GameSession.lives - 1);
            if (GameSession.lives <= 0) {
                GameAudio.playGameOver();
                GameSession.screen = 'GAME_OVER';
                GameSession.finishedAt = Date.now();
                savePartialXpOnly();
                renderMemorizeArena();
                return;
            }
            GameSession.feedbackMessage = `✕ Ops! "${tile.text}" não é a próxima palavra. Restam ${GameSession.lives} vida(s) — tente novamente!`;
        } else {
            GameSession.feedbackMessage = `✕ Ops! "${tile.text}" não encaixa agora — tente novamente ou use uma Dica.`;
        }

        renderMemorizeArena();

        // Limpa estado de tremor após a animação
        setTimeout(() => {
            if (GameSession.wrongTileId === tile.id) {
                GameSession.wrongTileId = null;
                const btnEl = document.querySelector(`[data-tile-id="${tile.id}"]`);
                if (btnEl) btnEl.classList.remove('rg-tile-shake');
            }
        }, 420);
    }
}

function advanceAfterPeriodComplete() {
    if (GameSession.screen !== 'PLAYING') return;

    if (!GameSession.isReviewPhase) {
        const finishedPeriod = GameSession.periods[GameSession.currentPeriodIdx];
        GameSession.completedPeriods.push(finishedPeriod);
        GameSession.currentPeriodIdx++;

        if (GameSession.currentPeriodIdx < GameSession.periods.length) {
            GameSession.feedbackType = null;
            GameSession.feedbackMessage = '';
            loadActivePeriodBank();
            renderMemorizeArena();
        } else if (GameSession.missedPeriodIndices.length > 0) {
            // Entra automaticamente na Rodada de Repescagem dos períodos com erro!
            GameSession.isReviewPhase = true;
            GameSession.reviewQueue = [...GameSession.missedPeriodIndices];
            GameSession.reviewIdx = 0;
            GameSession.feedbackType = 'hint';
            GameSession.feedbackMessage = `⚡ Repescagem Relâmpago! Refaça ${GameSession.reviewQueue.length} período(s) onde houve erro para selar a memorização.`;
            loadActivePeriodBank();
            renderMemorizeArena();
        } else {
            finishRoundVictory();
        }
    } else {
        GameSession.reviewIdx++;
        if (GameSession.reviewIdx < GameSession.reviewQueue.length) {
            GameSession.feedbackType = null;
            GameSession.feedbackMessage = '';
            loadActivePeriodBank();
            renderMemorizeArena();
        } else {
            // Bônus de repescagem concluída
            GameSession.xpEarned += 30;
            finishRoundVictory();
        }
    }
}

function skipReviewPhase() {
    if (GameSession.isReviewPhase && GameSession.screen === 'PLAYING') {
        finishRoundVictory();
    }
}

function useHint() {
    if (GameSession.screen !== 'PLAYING') return;
    const period = getActivePeriodObj();
    if (!period) return;

    const expectedToken = period.tokens[GameSession.currentTokenIdx];
    if (!expectedToken) return;

    GameAudio.playHint();
    GameSession.hintsUsed++;
    GameSession.combo = 0;
    GameSession.hintLevelForCurrentWord++;

    // Procura a ficha correspondente ainda não usada
    const targetTile = GameSession.bankTiles.find(
        t => !t.used && !t.isDistractor && (t.text === expectedToken || normalizeToken(t.text) === normalizeToken(expectedToken))
    );

    if (GameSession.hintLevelForCurrentWord === 1) {
        const firstChars = expectedToken.slice(0, Math.min(3, expectedToken.length));
        GameSession.feedbackType = 'hint';
        GameSession.feedbackMessage = `💡 Dica: a próxima peça começa com "${firstChars}..." (${expectedToken.length} caracteres). Clique em Dica novamente para destacá-la.`;
    } else {
        GameSession.hintTileId = targetTile ? targetTile.id : null;
        GameSession.feedbackType = 'hint';
        GameSession.feedbackMessage = `💡 Peça destacada no banco de palavras: "${expectedToken}"`;
    }

    renderMemorizeArena();
}

function savePartialXpOnly() {
    const state = ensureRedacaoGameState();
    state.stats.totalXp = (state.stats.totalXp || 0) + GameSession.xpEarned;
    state.stats.totalWordsMatched = (state.stats.totalWordsMatched || 0) + GameSession.hits;
    if (GameSession.maxCombo > (state.stats.bestCombo || 0)) {
        state.stats.bestCombo = GameSession.maxCombo;
    }
    updateDailyStreak(state);
    persistGameState();
}

function updateDailyStreak(state) {
    const today = new Date().toISOString().slice(0, 10);
    const last = state.stats.lastPlayedDate;
    if (last === today) return;

    if (last) {
        const lastDate = new Date(last + 'T00:00:00');
        const todayDate = new Date(today + 'T00:00:00');
        const diffDays = Math.round((todayDate - lastDate) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
            state.stats.streakDays = (state.stats.streakDays || 0) + 1;
        } else {
            state.stats.streakDays = 1;
        }
    } else {
        state.stats.streakDays = 1;
    }
    state.stats.lastPlayedDate = today;
}

function finishRoundVictory() {
    GameSession.screen = 'ROUND_SUMMARY';
    GameSession.finishedAt = Date.now();
    GameAudio.playVictory();

    const state = ensureRedacaoGameState();
    const totalAttempts = GameSession.hits + GameSession.mistakes;
    const accuracy = totalAttempts > 0 ? Math.round((GameSession.hits / totalAttempts) * 100) : 100;

    // Atualiza estatísticas globais
    state.stats.totalXp = (state.stats.totalXp || 0) + GameSession.xpEarned;
    state.stats.roundsCompleted = (state.stats.roundsCompleted || 0) + 1;
    state.stats.totalWordsMatched = (state.stats.totalWordsMatched || 0) + GameSession.hits;
    if (GameSession.maxCombo > (state.stats.bestCombo || 0)) {
        state.stats.bestCombo = GameSession.maxCombo;
    }
    updateDailyStreak(state);

    // Atualiza maestria do modelo na(s) seção(ões) treinadas
    const model = state.models.find(m => m.id === GameSession.selectedModelId);
    if (model) {
        if (!model.mastery) {
            model.mastery = { introducao: 0, desenvolvimento1: 0, desenvolvimento2: 0, conclusao: 0 };
        }
        const sectionsTrained =
            GameSession.selectedSection === 'completa'
                ? ['introducao', 'desenvolvimento1', 'desenvolvimento2', 'conclusao']
                : [GameSession.selectedSection];

        // Bônus por dificuldade no cálculo de maestria
        const diffCap = GameSession.difficulty === 'facil' ? 85 : 100;
        const earnedMastery = Math.min(diffCap, accuracy);

        sectionsTrained.forEach(sKey => {
            if (model.sections && model.sections[sKey] && model.sections[sKey].trim()) {
                model.mastery[sKey] = Math.max(Number(model.mastery[sKey]) || 0, earnedMastery);
            }
        });
    }

    persistGameState();
    renderMemorizeArena();
}

// ============================================================================
// 6. RENDERIZAÇÃO PRINCIPAL DA ARENA
// ============================================================================
export function renderMemorizeArena(containerOverride) {
    const container = containerOverride || document.getElementById('redacao-dynamic-view');
    if (!container) return;

    const state = ensureRedacaoGameState();
    bindKeyboardShortcutsOnce();

    // Oculta o guia grande do edital quando estiver jogando para foco total (especialmente no celular)
    const editalBox = document.getElementById('box-edital-policia-civil');
    if (editalBox && GameSession.screen === 'PLAYING') {
        editalBox.style.display = 'none';
    }

    if (GameSession.screen === 'TITLE_MENU') {
        renderTitleMenu(container, state);
    } else if (GameSession.screen === 'SETUP_FLASHCARD') {
        renderSetupFlashcard(container, state);
    } else if (GameSession.screen === 'PLAYING') {
        renderPlayingArena(container, state);
    } else if (GameSession.screen === 'ROUND_SUMMARY') {
        renderRoundSummary(container, state);
    } else if (GameSession.screen === 'GAME_OVER') {
        renderGameOver(container, state);
    }
}

function renderTitleMenu(container, state) {
    const stats = state.stats;
    const masteredCount = state.models.filter(m => getModelOverallMastery(m) >= 85).length;

    const modelCardsHtml = state.models.map(model => {
        const overall = getModelOverallMastery(model);
        const sectionsList = ['introducao', 'desenvolvimento1', 'desenvolvimento2', 'conclusao'];
        const sectionMetersHtml = sectionsList.map(k => {
            const hasText = Boolean(model.sections && model.sections[k] && model.sections[k].trim());
            const val = hasText ? (Number(model.mastery?.[k]) || 0) : null;
            const meta = SECTION_META[k];
            return `
                <div class="rg-mini-meter ${hasText ? '' : 'rg-mini-meter-empty'}">
                    <div class="rg-mini-meter-top">
                        <span>${meta.short}</span>
                        <span class="rg-tabular">${val !== null ? val + '%' : '—'}</span>
                    </div>
                    <div class="rg-mini-bar">
                        <div class="rg-mini-bar-fill" style="width:${val || 0}%; background:${meta.color};"></div>
                    </div>
                </div>
            `;
        }).join('');

        const totalWords = sectionsList.reduce((acc, k) => {
            const t = (model.sections && model.sections[k]) ? model.sections[k].trim() : '';
            return acc + (t ? t.split(/\s+/).length : 0);
        }, 0);

        return `
            <div class="rg-model-card">
                <div class="rg-model-card-header">
                    <div style="min-width: 0; flex: 1;">
                        <div class="rg-model-meta-line">
                            <span>${model.isPreset ? 'Modelo Nota 100' : 'Meu Modelo'}</span>
                            <span aria-hidden="true">·</span>
                            <span>${escapeHtml(model.category || 'Dissertação Cesgranrio')}</span>
                            <span aria-hidden="true">·</span>
                            <span class="rg-tabular">${totalWords} palavras</span>
                        </div>
                        <h4 class="rg-model-title">${escapeHtml(model.title)}</h4>
                    </div>
                    <div class="rg-mastery-ring" title="Domínio médio do modelo">
                        <span class="rg-tabular">${overall}%</span>
                    </div>
                </div>

                <div class="rg-mini-meters-grid">
                    ${sectionMetersHtml}
                </div>

                <div class="rg-model-actions">
                    <button class="btn btn-primary rg-touch-btn" style="flex: 1;" onclick="window.RedacaoGame.openSetup('${model.id}')">
                        Iniciar Treino
                    </button>
                    <button class="btn btn-outline rg-touch-btn" title="Editar modelo" onclick="window.RedacaoGame.openModelModal('${model.id}')">
                        Editar
                    </button>
                    ${model.isPreset
                        ? `<button class="btn btn-outline rg-touch-btn" title="Criar cópia editável" onclick="window.RedacaoGame.duplicateModel('${model.id}')">Duplicar</button>`
                        : `<button class="btn btn-outline rg-touch-btn" style="color:#f87171; border-color:rgba(239,68,68,0.35);" title="Excluir modelo" onclick="window.RedacaoGame.deleteModel('${model.id}')">Excluir</button>`
                    }
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = `
        <div class="rg-wrapper">
            <!-- Cabeçalho da Arena -->
            <div class="rg-top-hero">
                <div>
                    <h3 class="rg-hero-title">Arena de Memorização de Redação</h3>
                    <p class="rg-hero-desc">
                        Treine seus modelos de redação como um jogo de sequência de palavras estilo Duolingo — 100% instantâneo, sem limite de cotas e salvo na sua conta Firebase.
                    </p>
                </div>
                <div class="rg-hero-actions">
                    <button class="btn btn-outline rg-touch-btn" onclick="window.RedacaoGame.toggleSound()">
                        ${state.prefs.soundEnabled !== false ? '🔊 Som Ativo' : '🔇 Som Mudo'}
                    </button>
                    <button class="btn btn-primary rg-touch-btn" onclick="window.RedacaoGame.openModelModal(null)">
                        + Novo Modelo de Redação
                    </button>
                </div>
            </div>

            <!-- Faixa de Métricas do Jogador -->
            <div class="rg-stats-strip">
                <div class="rg-stat-item">
                    <span class="rg-stat-label">XP Acumulado</span>
                    <span class="rg-stat-value rg-tabular" style="color:#f59e0b;">${stats.totalXp || 0} XP</span>
                </div>
                <div class="rg-stat-item">
                    <span class="rg-stat-label">Maior Combo</span>
                    <span class="rg-stat-value rg-tabular" style="color:#34d399;">${stats.bestCombo || 0}x</span>
                </div>
                <div class="rg-stat-item">
                    <span class="rg-stat-label">Ofensiva Diária</span>
                    <span class="rg-stat-value rg-tabular" style="color:#60a5fa;">${stats.streakDays || 0} dia(s)</span>
                </div>
                <div class="rg-stat-item">
                    <span class="rg-stat-label">Modelos Dominados</span>
                    <span class="rg-stat-value rg-tabular">${masteredCount} / ${state.models.length}</span>
                </div>
            </div>

            <!-- Biblioteca de Modelos -->
            <div class="rg-section-header">
                <h4>Biblioteca de Modelos (${state.models.length})</h4>
                <span class="rg-subtle-hint">Selecione um modelo para praticar Introdução, D1, D2, Conclusão ou Redação Completa</span>
            </div>

            <div class="rg-models-grid">
                ${modelCardsHtml}
            </div>
        </div>
    `;
}

function renderSetupFlashcard(container, state) {
    const model = state.models.find(m => m.id === GameSession.selectedModelId) || state.models[0];
    if (!model) {
        GameSession.screen = 'TITLE_MENU';
        return renderTitleMenu(container, state);
    }

    const sectionButtons = ['introducao', 'desenvolvimento1', 'desenvolvimento2', 'conclusao', 'completa'].map(sKey => {
        const meta = SECTION_META[sKey];
        const isDisabled = sKey !== 'completa' && !(model.sections && model.sections[sKey] && model.sections[sKey].trim());
        const mastery = sKey === 'completa' ? getModelOverallMastery(model) : (Number(model.mastery?.[sKey]) || 0);
        const active = GameSession.selectedSection === sKey;

        return `
            <button
                class="rg-seg-btn ${active ? 'active' : ''}"
                ${isDisabled ? 'disabled' : ''}
                onclick="window.RedacaoGame.selectSection('${sKey}')"
            >
                <span>${meta.label}</span>
                <span class="rg-seg-sub rg-tabular">${isDisabled ? 'Vazio' : mastery + '%'}</span>
            </button>
        `;
    }).join('');

    const diffButtons = ['facil', 'medio', 'dificil'].map(dKey => {
        const cfg = DIFFICULTY_CONFIG[dKey];
        const active = GameSession.difficulty === dKey;
        return `
            <button
                class="rg-diff-card ${active ? 'active' : ''}"
                onclick="window.RedacaoGame.selectDifficulty('${dKey}')"
            >
                <div class="rg-diff-title">
                    <span>${cfg.label}</span>
                    <span class="rg-tabular" style="color:${cfg.badgeColor}; font-size:12px;">+${cfg.xpPerHit} XP</span>
                </div>
                <div class="rg-diff-sub">${cfg.subtitle}</div>
            </button>
        `;
    }).join('');

    // Monta texto do flashcard pré-rodada
    const previewBlocks =
        GameSession.selectedSection === 'completa'
            ? ['introducao', 'desenvolvimento1', 'desenvolvimento2', 'conclusao']
                  .filter(k => model.sections?.[k]?.trim())
                  .map(k => ({ label: SECTION_META[k].label, text: model.sections[k] }))
            : [{
                  label: SECTION_META[GameSession.selectedSection].label,
                  text: model.sections?.[GameSession.selectedSection] || ''
              }];

    const flashcardBodyHtml = GameSession.flashcardRevealed
        ? previewBlocks.map(b => `
            <div class="rg-flashcard-block">
                <div class="rg-flashcard-block-label">${b.label}</div>
                <p class="rg-flashcard-prose">${highlightFlashcardText(b.text)}</p>
            </div>
        `).join('')
        : `
            <div class="rg-flashcard-hidden">
                <p>Texto ocultado para ativar sua memória.</p>
                <span>Tente recordar mentalmente os conectivos e a tese antes de iniciar!</span>
            </div>
        `;

    container.innerHTML = `
        <div class="rg-setup-shell">
            <div class="rg-setup-topbar">
                <button class="btn btn-outline rg-touch-btn" onclick="window.RedacaoGame.backToMenu()">
                    ← Voltar aos Modelos
                </button>
                <div style="display:flex; gap:8px;">
                    <button class="btn btn-outline rg-touch-btn" onclick="window.RedacaoGame.openModelModal('${model.id}')">
                        Editar Texto
                    </button>
                    <button class="btn btn-outline rg-touch-btn" onclick="window.RedacaoGame.toggleSound()">
                        ${state.prefs.soundEnabled !== false ? '🔊' : '🔇'}
                    </button>
                </div>
            </div>

            <div class="rg-setup-grid">
                <!-- Coluna Esquerda: Configurações da Partida -->
                <div class="rg-setup-panel">
                    <div class="rg-model-meta-line" style="margin-bottom:4px;">
                        <span>${model.isPreset ? 'Modelo Nota 100' : 'Meu Modelo'}</span>
                        <span aria-hidden="true">·</span>
                        <span>${escapeHtml(model.category || 'Cesgranrio')}</span>
                    </div>
                    <h3 class="rg-setup-title">${escapeHtml(model.title)}</h3>

                    <div class="rg-config-group">
                        <label class="rg-config-label">1. Escolha o trecho para treinar</label>
                        <div class="rg-seg-grid">
                            ${sectionButtons}
                        </div>
                    </div>

                    <div class="rg-config-group">
                        <label class="rg-config-label">2. Nível de dificuldade</label>
                        <div class="rg-diff-grid">
                            ${diffButtons}
                        </div>
                    </div>

                    <div class="rg-config-group">
                        <label class="rg-toggle-row" for="rg-lives-toggle">
                            <div>
                                <div class="rg-toggle-title">Modo Desafio com Vidas (3 corações)</div>
                                <div class="rg-toggle-desc">Opcional · Desligue para treino livre sem perder a rodada ao errar</div>
                            </div>
                            <input
                                id="rg-lives-toggle"
                                type="checkbox"
                                class="big-chk"
                                ${GameSession.livesEnabled ? 'checked' : ''}
                                onchange="window.RedacaoGame.toggleLives(this.checked)"
                            >
                        </label>
                    </div>

                    <button class="btn btn-primary rg-start-cta" onclick="window.RedacaoGame.startGame()">
                        Iniciar Desafio Agora →
                    </button>
                </div>

                <!-- Coluna Direita: Flashcard de Memória Pré-Rodada -->
                <div class="rg-flashcard-panel">
                    <div class="rg-flashcard-head">
                        <div>
                            <h4 style="margin:0; font-size:15px;">Flashcard: Espiar Modelo</h4>
                            <span style="font-size:12px; color:var(--text-secondary);">Leia e fixe os conectivos e repertórios antes de esconder</span>
                        </div>
                        <button class="btn btn-outline rg-touch-btn" style="font-size:12px;" onclick="window.RedacaoGame.toggleFlashcardReveal()">
                            ${GameSession.flashcardRevealed ? 'Ocultar Texto' : 'Revelar Texto'}
                        </button>
                    </div>

                    <div class="rg-flashcard-legend">
                        <span><i class="rg-dot-conector"></i> Conectivos coesivos</span>
                        <span aria-hidden="true">·</span>
                        <span><i class="rg-dot-repertorio"></i> Repertório & Leis</span>
                    </div>

                    <div class="rg-flashcard-content">
                        ${flashcardBodyHtml}
                    </div>
                </div>
            </div>
        </div>
    `;
}

function renderPlayingArena(container, state) {
    const period = getActivePeriodObj();
    if (!period) return;

    const totalSteps = GameSession.isReviewPhase
        ? GameSession.reviewQueue.length
        : GameSession.periods.length;
    const completedSteps = GameSession.isReviewPhase
        ? GameSession.reviewIdx
        : GameSession.currentPeriodIdx;

    // Progresso suave incluindo palavras já encaixadas no período atual
    const periodFraction = period.tokens.length > 0 ? GameSession.currentTokenIdx / period.tokens.length : 0;
    const progressPct = Math.min(100, Math.round(((completedSteps + periodFraction) / Math.max(totalSteps, 1)) * 100));

    // Corações (se ativado)
    let livesHtml = '';
    if (GameSession.livesEnabled) {
        let hearts = '';
        for (let i = 0; i < GameSession.maxLives; i++) {
            hearts += i < GameSession.lives
                ? '<span class="rg-heart-full" aria-label="Vida ativa">♥</span>'
                : '<span class="rg-heart-empty" aria-label="Vida perdida">♡</span>';
        }
        livesHtml = `<div class="rg-hud-lives" title="Vidas restantes">${hearts} <span class="rg-tabular">${GameSession.lives}/${GameSession.maxLives}</span></div>`;
    }

    // Contexto das frases anteriores do mesmo parágrafo
    const sameSectionCompleted = GameSession.completedPeriods
        .filter(p => p.sectionKey === period.sectionKey)
        .map(p => p.text)
        .join(' ');

    // Slots da frase em construção
    const builtHtml = GameSession.builtTokens
        .map((tok, idx) => `<span class="rg-built-word ${idx === GameSession.builtTokens.length - 1 ? 'rg-pop-in' : ''}">${escapeHtml(tok)}</span>`)
        .join(' ');

    const remainingCount = Math.max(0, period.tokens.length - GameSession.currentTokenIdx);
    const nextSlotHtml = remainingCount > 0
        ? `<span class="rg-next-slot" aria-label="Próxima palavra">______</span>`
        : '';

    // Banco de fichas de palavras (mantém posições estáveis: usadas ficam como espaço vazio sutil!)
    let availableShortcutNum = 0;
    const bankHtml = GameSession.bankTiles.map(tile => {
        if (tile.used) {
            return `<span class="rg-tile-used-ghost" aria-hidden="true">${escapeHtml(tile.text)}</span>`;
        }
        availableShortcutNum++;
        const shortcutBadge = availableShortcutNum <= 9
            ? `<span class="rg-key-num" aria-hidden="true">${availableShortcutNum}</span>`
            : '';

        const isWrong = GameSession.wrongTileId === tile.id;
        const isHinted = GameSession.hintTileId === tile.id;

        return `
            <button
                type="button"
                data-tile-id="${tile.id}"
                data-shortcut-num="${availableShortcutNum <= 9 ? availableShortcutNum : ''}"
                class="rg-word-tile ${isWrong ? 'rg-tile-shake rg-tile-wrong' : ''} ${isHinted ? 'rg-tile-hinted' : ''}"
                onclick="window.RedacaoGame.pickTile('${tile.id}')"
            >
                ${shortcutBadge}
                <span>${escapeHtml(tile.text)}</span>
            </button>
        `;
    }).join('');

    // Banner de feedback explícito (cor + texto/ícone)
    let feedbackHtml = `
        <div class="rg-feedback-bar rg-feedback-neutral">
            <span>Toque na próxima palavra da sequência correta (${GameSession.currentTokenIdx}/${period.tokens.length})</span>
        </div>
    `;
    if (GameSession.feedbackType === 'correct' || GameSession.feedbackType === 'period_done') {
        feedbackHtml = `<div class="rg-feedback-bar rg-feedback-ok">${escapeHtml(GameSession.feedbackMessage)}</div>`;
    } else if (GameSession.feedbackType === 'error') {
        feedbackHtml = `<div class="rg-feedback-bar rg-feedback-err">${escapeHtml(GameSession.feedbackMessage)}</div>`;
    } else if (GameSession.feedbackType === 'hint') {
        feedbackHtml = `<div class="rg-feedback-bar rg-feedback-hint">${escapeHtml(GameSession.feedbackMessage)}</div>`;
    }

    container.innerHTML = `
        <div class="rg-arena-shell">
            <!-- HUD Superior Compacto -->
            <div class="rg-hud">
                <button class="rg-hud-icon-btn" title="Sair para configuração" onclick="window.RedacaoGame.exitActiveGame()">
                    ✕
                </button>

                <div class="rg-progress-wrap">
                    <div class="rg-progress-track">
                        <div class="rg-progress-fill ${GameSession.isReviewPhase ? 'rg-progress-review' : ''}" style="width:${progressPct}%;"></div>
                    </div>
                    <div class="rg-progress-meta rg-tabular">
                        <span>${GameSession.isReviewPhase ? '⚡ Repescagem Relâmpago' : escapeHtml(period.sectionLabel)}</span>
                        <span aria-hidden="true">·</span>
                        <span>Período ${completedSteps + 1} de ${totalSteps}</span>
                    </div>
                </div>

                <div class="rg-hud-metrics">
                    ${livesHtml}
                    <div class="rg-hud-stat ${GameSession.combo >= 3 ? 'rg-combo-hot' : ''}" title="Combo atual">
                        <span class="rg-tabular">${GameSession.combo}x</span>
                    </div>
                    <div class="rg-hud-stat rg-xp-stat" title="XP ganho nesta rodada">
                        <span class="rg-tabular">+${GameSession.xpEarned} XP</span>
                    </div>
                    <button class="rg-hud-icon-btn" title="Ativar/Silenciar Som (M)" onclick="window.RedacaoGame.toggleSound()">
                        ${state.prefs.soundEnabled !== false ? '🔊' : '🔇'}
                    </button>
                </div>
            </div>

            <!-- Palco de Construção da Redação -->
            <div class="rg-stage-card">
                <div class="rg-stage-header">
                    <span class="rg-stage-kicker">
                        ${GameSession.isReviewPhase ? 'Reforço de Memória' : escapeHtml(period.sectionLabel)}
                        · ${DIFFICULTY_CONFIG[GameSession.difficulty]?.label || 'Médio'}
                    </span>
                    <span class="rg-stage-counter rg-tabular">
                        Faltam ${remainingCount} ${remainingCount === 1 ? 'peça' : 'peças'}
                    </span>
                </div>

                ${sameSectionCompleted && !GameSession.isReviewPhase ? `
                    <div class="rg-context-prose">
                        <span class="rg-context-label">Já construído neste parágrafo:</span>
                        <p>${escapeHtml(sameSectionCompleted)}</p>
                    </div>
                ` : ''}

                <div class="rg-sentence-builder" aria-live="polite">
                    ${builtHtml}
                    ${nextSlotHtml}
                </div>
            </div>

            <!-- Barra de Feedback Imediato -->
            ${feedbackHtml}

            <!-- Banco de Palavras (Zona Natural do Polegar no Mobile) -->
            <div class="rg-word-bank" role="group" aria-label="Opções de palavras">
                ${bankHtml}
            </div>

            <!-- Controles Auxiliares -->
            <div class="rg-arena-footer">
                <div style="display:flex; gap:10px; flex-wrap:wrap;">
                    <button class="btn btn-outline rg-touch-btn" onclick="window.RedacaoGame.useHint()">
                        💡 Dica <span class="rg-kbd-hint">(H)</span>
                    </button>
                    ${GameSession.isReviewPhase ? `
                        <button class="btn btn-outline rg-touch-btn" onclick="window.RedacaoGame.skipReview()">
                            Pular Repescagem →
                        </button>
                    ` : ''}
                </div>
                <span class="rg-desktop-shortcuts">
                    Teclado: <strong>1–9</strong> escolher palavra · <strong>H</strong> dica · <strong>M</strong> som
                </span>
            </div>
        </div>
    `;
}

function renderRoundSummary(container, state) {
    const model = state.models.find(m => m.id === GameSession.selectedModelId);
    const totalAttempts = GameSession.hits + GameSession.mistakes;
    const accuracy = totalAttempts > 0 ? Math.round((GameSession.hits / totalAttempts) * 100) : 100;
    const elapsedSec = Math.max(1, Math.round((GameSession.finishedAt - GameSession.startedAt) / 1000));
    const min = Math.floor(elapsedSec / 60);
    const sec = elapsedSec % 60;
    const timeFormatted = min > 0 ? `${min}m ${String(sec).padStart(2, '0')}s` : `${sec}s`;

    // Determina próxima seção lógica para jogar em sequência
    const order = ['introducao', 'desenvolvimento1', 'desenvolvimento2', 'conclusao'];
    const curIdx = order.indexOf(GameSession.selectedSection);
    let nextSectionKey = null;
    if (curIdx >= 0 && curIdx < order.length - 1 && model) {
        for (let i = curIdx + 1; i < order.length; i++) {
            if (model.sections?.[order[i]]?.trim()) {
                nextSectionKey = order[i];
                break;
            }
        }
    }

    const fullRebuiltText = GameSession.periods.map(p => p.text).join(' ');

    container.innerHTML = `
        <div class="rg-summary-shell">
            <div class="rg-summary-card">
                <div class="rg-summary-header">
                    <div class="rg-victory-badge">✓ Desafio Concluído</div>
                    <h3>${accuracy >= 90 ? 'Memorização de Elite!' : accuracy >= 75 ? 'Excelente Evolução!' : 'Treino Concluído com Reforço!'}</h3>
                    <p class="rg-summary-sub">
                        ${escapeHtml(model?.title || '')} · ${SECTION_META[GameSession.selectedSection]?.label || ''} · Nível ${DIFFICULTY_CONFIG[GameSession.difficulty]?.label || ''}
                    </p>
                </div>

                <div class="rg-summary-metrics">
                    <div class="rg-summary-metric">
                        <span class="rg-stat-label">Precisão</span>
                        <span class="rg-summary-val rg-tabular" style="color:#34d399;">${accuracy}%</span>
                    </div>
                    <div class="rg-summary-metric">
                        <span class="rg-stat-label">XP Ganho</span>
                        <span class="rg-summary-val rg-tabular" style="color:#f59e0b;">+${GameSession.xpEarned} XP</span>
                    </div>
                    <div class="rg-summary-metric">
                        <span class="rg-stat-label">Maior Combo</span>
                        <span class="rg-summary-val rg-tabular" style="color:#60a5fa;">${GameSession.maxCombo}x</span>
                    </div>
                    <div class="rg-summary-metric">
                        <span class="rg-stat-label">Tempo</span>
                        <span class="rg-summary-val rg-tabular">${timeFormatted}</span>
                    </div>
                </div>

                <div class="rg-summary-text-box">
                    <div class="rg-context-label" style="margin-bottom:8px;">Texto Reconstruído (Releitura de Consolidação):</div>
                    <p class="rg-flashcard-prose">${highlightFlashcardText(fullRebuiltText)}</p>
                </div>

                <div class="rg-summary-actions">
                    ${nextSectionKey ? `
                        <button class="btn btn-primary rg-touch-btn" onclick="window.RedacaoGame.playNextSection('${nextSectionKey}')">
                            Próximo: ${SECTION_META[nextSectionKey].label} →
                        </button>
                    ` : ''}
                    <button class="btn ${nextSectionKey ? 'btn-outline' : 'btn-primary'} rg-touch-btn" onclick="window.RedacaoGame.startGame()">
                        Jogar Novamente
                    </button>
                    <button class="btn btn-outline rg-touch-btn" onclick="window.RedacaoGame.openSetup('${GameSession.selectedModelId}')">
                        Mudar Nível / Trecho
                    </button>
                    <button class="btn btn-outline rg-touch-btn" onclick="window.RedacaoGame.backToMenu()">
                        Voltar aos Modelos
                    </button>
                </div>
            </div>
        </div>
    `;
}

function renderGameOver(container, state) {
    const model = state.models.find(m => m.id === GameSession.selectedModelId);

    container.innerHTML = `
        <div class="rg-summary-shell">
            <div class="rg-summary-card">
                <div class="rg-summary-header">
                    <div class="rg-gameover-badge">✕ Suas vidas acabaram</div>
                    <h3>Quase lá! Não desanime.</h3>
                    <p class="rg-summary-sub">
                        Você acertou ${GameSession.hits} palavra(s) e garantiu +${GameSession.xpEarned} XP nesta tentativa de "${escapeHtml(model?.title || '')}".
                    </p>
                </div>

                <div class="rg-summary-actions" style="justify-content:center; margin-top:8px;">
                    <button class="btn btn-primary rg-touch-btn" onclick="window.RedacaoGame.startGame()">
                        Tentar Novamente (3 Vidas)
                    </button>
                    <button class="btn btn-outline rg-touch-btn" onclick="window.RedacaoGame.continueWithoutLives()">
                        Treinar Sem Vidas
                    </button>
                    <button class="btn btn-outline rg-touch-btn" onclick="window.RedacaoGame.openSetup('${GameSession.selectedModelId}')">
                        Espiar Flashcard
                    </button>
                </div>
            </div>
        </div>
    `;
}

// ============================================================================
// 7. MODAL DE CRIAÇÃO / EDIÇÃO DE MODELO (+ IMPORTAÇÃO DO HISTÓRICO)
// ============================================================================
function renderModelEditorModal() {
    let modal = document.getElementById('modal-redacao-game-model');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-redacao-game-model';
        modal.className = 'modal-overlay';
        document.body.appendChild(modal);
    }

    const state = ensureRedacaoGameState();
    const editing = GameSession.editingModelId
        ? state.models.find(m => m.id === GameSession.editingModelId)
        : null;

    const existingRedacoes = Array.isArray(window.appData?.redacoes) ? window.appData.redacoes : [];
    const importOptionsHtml = existingRedacoes.length > 0
        ? existingRedacoes.map(r => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.tema || 'Redação sem título')} (${r.notaTotal || '--'} pts)</option>`).join('')
        : '';

    const sec = editing?.sections || { introducao: '', desenvolvimento1: '', desenvolvimento2: '', conclusao: '' };
    const fullConcat = [sec.introducao, sec.desenvolvimento1, sec.desenvolvimento2, sec.conclusao].filter(Boolean).join('\n\n');

    modal.innerHTML = `
        <div class="modal-content large" style="max-width:780px; overflow-y:auto;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
                <h3 style="margin:0;">${editing ? 'Editar Modelo de Redação' : 'Novo Modelo de Redação'}</h3>
                <button class="btn btn-outline btn-icon" onclick="window.RedacaoGame.closeModelModal()">✕</button>
            </div>

            <div class="rg-modal-row-2">
                <div class="rg-field">
                    <label for="rg-input-title">Título do Modelo</label>
                    <input id="rg-input-title" type="text" placeholder="Ex.: Meu Modelo Coringa Polícia Civil" value="${escapeHtml(editing?.title || '')}">
                </div>
                <div class="rg-field">
                    <label for="rg-input-category">Eixo / Categoria</label>
                    <input id="rg-input-category" type="text" placeholder="Ex.: Segurança Pública · Coringa" value="${escapeHtml(editing?.category || 'Personalizado')}">
                </div>
            </div>

            ${existingRedacoes.length > 0 ? `
                <div class="rg-import-bar">
                    <span style="font-size:12px; color:var(--text-secondary);">Importar do seu Histórico de Redações:</span>
                    <div style="display:flex; gap:8px; flex:1; min-width:220px;">
                        <select id="rg-import-select" style="flex:1;">
                            <option value="">Selecione uma redação salva...</option>
                            ${importOptionsHtml}
                        </select>
                        <button type="button" class="btn btn-outline" onclick="window.RedacaoGame.importFromHistory()">Importar</button>
                    </div>
                </div>
            ` : ''}

            <div class="rg-modal-tabs">
                <button type="button" class="rg-modal-tab ${GameSession.modalTab === 'paste' ? 'active' : ''}" onclick="window.RedacaoGame.switchModalTab('paste')">
                    Colar Redação Completa (Divisão Automática)
                </button>
                <button type="button" class="rg-modal-tab ${GameSession.modalTab === 'sections' ? 'active' : ''}" onclick="window.RedacaoGame.switchModalTab('sections')">
                    Preencher por Parágrafo (Intro / D1 / D2 / Conclusão)
                </button>
            </div>

            <div id="rg-tab-paste" style="display:${GameSession.modalTab === 'paste' ? 'flex' : 'none'}; flex-direction:column; gap:10px;">
                <p style="font-size:12px; color:var(--text-secondary); line-height:1.5;">
                    Cole sua redação inteira separando os parágrafos com uma linha em branco (Enter). O sistema distribui automaticamente em Introdução, D1, D2 e Conclusão.
                </p>
                <textarea id="rg-input-full" class="rg-textarea" rows="10" placeholder="Cole aqui os parágrafos do seu modelo de redação...">${escapeHtml(fullConcat)}</textarea>
                <div style="display:flex; justify-content:flex-end;">
                    <button type="button" class="btn btn-outline" onclick="window.RedacaoGame.autoSplitIntoSectionFields()">
                        Dividir nos 4 Parágrafos e Revisar →
                    </button>
                </div>
            </div>

            <div id="rg-tab-sections" style="display:${GameSession.modalTab === 'sections' ? 'flex' : 'none'}; flex-direction:column; gap:12px;">
                <div class="rg-field">
                    <label for="rg-sec-intro">Introdução</label>
                    <textarea id="rg-sec-intro" class="rg-textarea" rows="3" placeholder="Contextualização + Tese...">${escapeHtml(sec.introducao)}</textarea>
                </div>
                <div class="rg-field">
                    <label for="rg-sec-d1">Desenvolvimento 1</label>
                    <textarea id="rg-sec-d1" class="rg-textarea" rows="3" placeholder="Tópico frasal + Repertório + Argumento 1...">${escapeHtml(sec.desenvolvimento1)}</textarea>
                </div>
                <div class="rg-field">
                    <label for="rg-sec-d2">Desenvolvimento 2</label>
                    <textarea id="rg-sec-d2" class="rg-textarea" rows="3" placeholder="Conectivo aditivo + Argumento 2...">${escapeHtml(sec.desenvolvimento2)}</textarea>
                </div>
                <div class="rg-field">
                    <label for="rg-sec-conc">Conclusão</label>
                    <textarea id="rg-sec-conc" class="rg-textarea" rows="3" placeholder="Retomada da tese + Proposta de intervenção...">${escapeHtml(sec.conclusao)}</textarea>
                </div>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:6px; border-top:1px solid var(--border-color); padding-top:14px;">
                <button type="button" class="btn btn-outline rg-touch-btn" onclick="window.RedacaoGame.closeModelModal()">Cancelar</button>
                <button type="button" class="btn btn-primary rg-touch-btn" onclick="window.RedacaoGame.saveModelFromModal()">
                    ${editing ? 'Salvar Alterações' : 'Salvar Modelo e Jogar'}
                </button>
            </div>
        </div>
    `;

    modal.style.display = 'flex';
}

// ============================================================================
// 8. ATALHOS DE TECLADO (PC)
// ============================================================================
function bindKeyboardShortcutsOnce() {
    if (keyboardBound) return;
    keyboardBound = true;

    document.addEventListener('keydown', (e) => {
        // Só atua se a aba de redação estiver visível e o jogo estiver em andamento
        const viewRedacao = document.getElementById('view-redacao');
        if (!viewRedacao || !viewRedacao.classList.contains('active')) return;
        if (GameSession.screen !== 'PLAYING') return;

        // Ignora quando algum campo de texto ou modal estiver aberto
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        const modal = document.getElementById('modal-redacao-game-model');
        if (modal && modal.style.display === 'flex') return;

        if (e.key >= '1' && e.key <= '9') {
            const btn = document.querySelector(`.rg-word-tile[data-shortcut-num="${e.key}"]`);
            if (btn) {
                e.preventDefault();
                const tileId = btn.getAttribute('data-tile-id');
                if (tileId) handleTileClick(tileId);
            }
        } else if (e.key === 'h' || e.key === 'H') {
            e.preventDefault();
            useHint();
        } else if (e.key === 'm' || e.key === 'M') {
            e.preventDefault();
            window.RedacaoGame.toggleSound();
        }
    });
}

// ============================================================================
// 9. API PÚBLICA EXPOSTA NO WINDOW PARA HANDLERS DO HTML
// ============================================================================
window.RedacaoGame = {
    ensureState: ensureRedacaoGameState,

    render(container) {
        renderMemorizeArena(container);
    },

    openHome() {
        GameSession.screen = 'TITLE_MENU';
        renderMemorizeArena();
    },

    openSetup(modelId) {
        const state = ensureRedacaoGameState();
        const model = state.models.find(m => m.id === modelId) || state.models[0];
        if (!model) return;

        GameSession.selectedModelId = model.id;
        GameSession.difficulty = state.prefs.defaultDifficulty || 'medio';
        GameSession.livesEnabled = Boolean(state.prefs.livesEnabled);
        GameSession.flashcardRevealed = true;

        // Seleciona primeira seção preenchida disponível
        const firstFilled = ['introducao', 'desenvolvimento1', 'desenvolvimento2', 'conclusao']
            .find(k => model.sections?.[k]?.trim());
        GameSession.selectedSection = firstFilled || 'introducao';
        GameSession.screen = 'SETUP_FLASHCARD';
        renderMemorizeArena();
    },

    backToMenu() {
        GameSession.screen = 'TITLE_MENU';
        renderMemorizeArena();
    },

    selectSection(sectionKey) {
        GameSession.selectedSection = sectionKey;
        renderMemorizeArena();
    },

    selectDifficulty(diffKey) {
        if (!DIFFICULTY_CONFIG[diffKey]) return;
        GameSession.difficulty = diffKey;
        const state = ensureRedacaoGameState();
        state.prefs.defaultDifficulty = diffKey;
        persistGameState();
        renderMemorizeArena();
    },

    toggleLives(enabled) {
        GameSession.livesEnabled = Boolean(enabled);
        const state = ensureRedacaoGameState();
        state.prefs.livesEnabled = GameSession.livesEnabled;
        persistGameState();
    },

    toggleFlashcardReveal() {
        GameSession.flashcardRevealed = !GameSession.flashcardRevealed;
        renderMemorizeArena();
    },

    toggleSound() {
        const state = ensureRedacaoGameState();
        state.prefs.soundEnabled = !(state.prefs.soundEnabled !== false);
        persistGameState();
        if (state.prefs.soundEnabled) {
            GameAudio.playCorrect(1);
        }
        renderMemorizeArena();
    },

    startGame() {
        const state = ensureRedacaoGameState();
        const model = state.models.find(m => m.id === GameSession.selectedModelId);
        if (!model) return;
        if (resetSessionForPlay(model, GameSession.selectedSection, GameSession.difficulty, GameSession.livesEnabled)) {
            GameAudio.playHint();
            renderMemorizeArena();
        }
    },

    continueWithoutLives() {
        GameSession.livesEnabled = false;
        const state = ensureRedacaoGameState();
        state.prefs.livesEnabled = false;
        persistGameState();
        this.startGame();
    },

    playNextSection(sectionKey) {
        GameSession.selectedSection = sectionKey;
        this.startGame();
    },

    exitActiveGame() {
        if (GameSession.hits > 0 && window.customConfirm) {
            window.customConfirm('Deseja encerrar o desafio atual e voltar à tela de configuração? O XP acumulado até agora será mantido.', () => {
                savePartialXpOnly();
                GameSession.screen = 'SETUP_FLASHCARD';
                renderMemorizeArena();
            });
        } else {
            GameSession.screen = 'SETUP_FLASHCARD';
            renderMemorizeArena();
        }
    },

    pickTile(tileId) {
        handleTileClick(tileId);
    },

    useHint() {
        useHint();
    },

    skipReview() {
        skipReviewPhase();
    },

    openModelModal(modelId) {
        GameSession.editingModelId = modelId || null;
        GameSession.modalTab = modelId ? 'sections' : 'paste';
        renderModelEditorModal();
    },

    closeModelModal() {
        const modal = document.getElementById('modal-redacao-game-model');
        if (modal) modal.style.display = 'none';
    },

    switchModalTab(tab) {
        // Antes de alternar de "paste" para "sections", sincroniza se sections estiver vazio
        if (GameSession.modalTab === 'paste' && tab === 'sections') {
            const fullVal = document.getElementById('rg-input-full')?.value || '';
            const introEl = document.getElementById('rg-sec-intro');
            const d1El = document.getElementById('rg-sec-d1');
            const d2El = document.getElementById('rg-sec-d2');
            const concEl = document.getElementById('rg-sec-conc');
            const sectionsEmpty = !introEl?.value.trim() && !d1El?.value.trim() && !d2El?.value.trim() && !concEl?.value.trim();
            if (fullVal.trim() && sectionsEmpty) {
                const split = splitFullEssayIntoSections(fullVal);
                if (introEl) introEl.value = split.introducao;
                if (d1El) d1El.value = split.desenvolvimento1;
                if (d2El) d2El.value = split.desenvolvimento2;
                if (concEl) concEl.value = split.conclusao;
            }
        }
        GameSession.modalTab = tab;
        const pasteEl = document.getElementById('rg-tab-paste');
        const secEl = document.getElementById('rg-tab-sections');
        if (pasteEl) pasteEl.style.display = tab === 'paste' ? 'flex' : 'none';
        if (secEl) secEl.style.display = tab === 'sections' ? 'flex' : 'none';
        document.querySelectorAll('.rg-modal-tab').forEach((btn, idx) => {
            btn.classList.toggle('active', (idx === 0 && tab === 'paste') || (idx === 1 && tab === 'sections'));
        });
    },

    autoSplitIntoSectionFields() {
        const fullVal = document.getElementById('rg-input-full')?.value || '';
        if (!fullVal.trim()) {
            if (window.customAlert) window.customAlert('Cole primeiro o texto da redação no campo acima.');
            return;
        }
        const split = splitFullEssayIntoSections(fullVal);
        const introEl = document.getElementById('rg-sec-intro');
        const d1El = document.getElementById('rg-sec-d1');
        const d2El = document.getElementById('rg-sec-d2');
        const concEl = document.getElementById('rg-sec-conc');
        if (introEl) introEl.value = split.introducao;
        if (d1El) d1El.value = split.desenvolvimento1;
        if (d2El) d2El.value = split.desenvolvimento2;
        if (concEl) concEl.value = split.conclusao;

        this.switchModalTab('sections');
    },

    importFromHistory() {
        const sel = document.getElementById('rg-import-select');
        const id = sel?.value;
        if (!id) return;
        const redacao = (window.appData?.redacoes || []).find(r => r.id === id);
        if (!redacao) return;

        const titleEl = document.getElementById('rg-input-title');
        const catEl = document.getElementById('rg-input-category');
        const fullEl = document.getElementById('rg-input-full');
        if (titleEl && !titleEl.value.trim()) titleEl.value = redacao.tema || 'Redação Importada';
        if (catEl) catEl.value = 'Importada do Histórico';
        if (fullEl) fullEl.value = redacao.texto || '';

        const split = splitFullEssayIntoSections(redacao.texto || '');
        const introEl = document.getElementById('rg-sec-intro');
        const d1El = document.getElementById('rg-sec-d1');
        const d2El = document.getElementById('rg-sec-d2');
        const concEl = document.getElementById('rg-sec-conc');
        if (introEl) introEl.value = split.introducao;
        if (d1El) d1El.value = split.desenvolvimento1;
        if (d2El) d2El.value = split.desenvolvimento2;
        if (concEl) concEl.value = split.conclusao;

        this.switchModalTab('sections');
    },

    saveModelFromModal() {
        const title = (document.getElementById('rg-input-title')?.value || '').trim();
        const category = (document.getElementById('rg-input-category')?.value || '').trim() || 'Personalizado';

        let sections;
        if (GameSession.modalTab === 'paste') {
            const fullVal = (document.getElementById('rg-input-full')?.value || '').trim();
            sections = splitFullEssayIntoSections(fullVal);
        } else {
            sections = {
                introducao: (document.getElementById('rg-sec-intro')?.value || '').trim(),
                desenvolvimento1: (document.getElementById('rg-sec-d1')?.value || '').trim(),
                desenvolvimento2: (document.getElementById('rg-sec-d2')?.value || '').trim(),
                conclusao: (document.getElementById('rg-sec-conc')?.value || '').trim()
            };
        }

        const hasAnyText = Object.values(sections).some(v => v.length > 0);
        if (!title) {
            if (window.customAlert) window.customAlert('Informe um título para o modelo de redação.');
            return;
        }
        if (!hasAnyText) {
            if (window.customAlert) window.customAlert('Adicione pelo menos um parágrafo de texto para gerar o desafio.');
            return;
        }

        const state = ensureRedacaoGameState();
        let savedId = GameSession.editingModelId;

        if (savedId) {
            const idx = state.models.findIndex(m => m.id === savedId);
            if (idx >= 0) {
                state.models[idx] = {
                    ...state.models[idx],
                    title,
                    category,
                    sections
                };
            }
        } else {
            savedId = 'model_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
            state.models.unshift({
                id: savedId,
                title,
                category,
                isPreset: false,
                sections,
                mastery: { introducao: 0, desenvolvimento1: 0, desenvolvimento2: 0, conclusao: 0 }
            });
        }

        persistGameState();
        this.closeModelModal();
        this.openSetup(savedId);
    },

    duplicateModel(modelId) {
        const state = ensureRedacaoGameState();
        const orig = state.models.find(m => m.id === modelId);
        if (!orig) return;

        const clone = {
            id: 'model_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            title: orig.title + ' (Minha Versão)',
            category: orig.category,
            isPreset: false,
            sections: { ...orig.sections },
            mastery: { introducao: 0, desenvolvimento1: 0, desenvolvimento2: 0, conclusao: 0 }
        };
        state.models.unshift(clone);
        persistGameState();
        renderMemorizeArena();
        this.openModelModal(clone.id);
    },

    deleteModel(modelId) {
        const state = ensureRedacaoGameState();
        const target = state.models.find(m => m.id === modelId);
        if (!target) return;

        const doDelete = () => {
            state.models = state.models.filter(m => m.id !== modelId);
            persistGameState();
            if (GameSession.selectedModelId === modelId) {
                GameSession.screen = 'TITLE_MENU';
            }
            renderMemorizeArena();
        };

        if (window.customConfirm) {
            window.customConfirm(`Excluir permanentemente o modelo "${target.title}"?`, doDelete);
        } else {
            doDelete();
        }
    },

    mergeStates(incomingGame, localGame) {
        const base = createDefaultGameState();
        const inc = (incomingGame && typeof incomingGame === 'object') ? incomingGame : null;
        const loc = (localGame && typeof localGame === 'object') ? localGame : null;

        if (!inc && !loc) return base;
        if (!inc) return JSON.parse(JSON.stringify(loc));
        if (!loc) return JSON.parse(JSON.stringify(inc));

        // Mescla modelos por id (preservando modelos personalizados de ambos e maior maestria)
        const byId = new Map();
        const addOrMerge = (m) => {
            if (!m || !m.id) return;
            const existing = byId.get(m.id);
            if (!existing) {
                byId.set(m.id, JSON.parse(JSON.stringify(m)));
            } else {
                const mergedMastery = { ...(existing.mastery || {}) };
                ['introducao', 'desenvolvimento1', 'desenvolvimento2', 'conclusao'].forEach(k => {
                    mergedMastery[k] = Math.max(Number(existing.mastery?.[k]) || 0, Number(m.mastery?.[k]) || 0);
                });
                byId.set(m.id, { ...existing, ...m, mastery: mergedMastery });
            }
        };

        (Array.isArray(loc.models) ? loc.models : []).forEach(addOrMerge);
        (Array.isArray(inc.models) ? inc.models : []).forEach(addOrMerge);

        const incStats = inc.stats || {};
        const locStats = loc.stats || {};

        return {
            presetsSeeded: Boolean(inc.presetsSeeded || loc.presetsSeeded),
            models: Array.from(byId.values()),
            stats: {
                totalXp: Math.max(Number(incStats.totalXp) || 0, Number(locStats.totalXp) || 0),
                bestCombo: Math.max(Number(incStats.bestCombo) || 0, Number(locStats.bestCombo) || 0),
                roundsCompleted: Math.max(Number(incStats.roundsCompleted) || 0, Number(locStats.roundsCompleted) || 0),
                totalWordsMatched: Math.max(Number(incStats.totalWordsMatched) || 0, Number(locStats.totalWordsMatched) || 0),
                streakDays: Math.max(Number(incStats.streakDays) || 0, Number(locStats.streakDays) || 0),
                lastPlayedDate: incStats.lastPlayedDate || locStats.lastPlayedDate || null
            },
            prefs: {
                ...base.prefs,
                ...(loc.prefs || {}),
                ...(inc.prefs || {})
            }
        };
    }
};

// Se a aba de memorização já estiver selecionada quando o módulo carregar, renderiza imediatamente
if (typeof window !== 'undefined' && window.currentRedacaoView === 'memorize') {
    ensureRedacaoGameState();
    renderMemorizeArena();
}
