import { initializeApp } from "firebase/app";
import {
    getFirestore,
    doc,
    setDoc,
    onSnapshot,
    getDoc,
    getDocFromServer,
    runTransaction
} from "firebase/firestore";
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut } from "firebase/auth";
import firebaseConfig from "../firebase-applet-config.json";

// Inicializa o Firebase com o projeto do usuário: plataformadeestudo-e44a9
export const app = initializeApp(firebaseConfig);

// Banco padrão (default) visível no console Firebase do usuário
export const defaultDb = getFirestore(app);

// Banco com identificador nomeado se configurado pelo runner
export const namedDb = (firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)')
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : null;

// Exporta db primário (padrão)
export const db = defaultDb;
export const auth = getAuth(app);
const provider = new GoogleAuthProvider();

const MAIN_DOC_WARN_THRESHOLD_BYTES = 900 * 1024; // 900 KB (próximo ao limite de 1 MB do Firestore)
let currentUser = null;
let unsubscribeSnapshot = null;
let unsubscribeRedacoesSnapshot = null;
let unsubscribeMetaSnapshot = null;
let saveDebounceTimer = null;
let lastSyncTimestamp = null;
let lastSizeWarningTimestamp = 0;

// Rastreamento do último updatedAt visto na nuvem por usuário/perfil neste aparelho
const lastSeenUpdatedAtByKey = {};

function getStateKey(uid, profileKey) {
    return `${uid}::${profileKey}`;
}

function parseIsoTimeMs(isoString) {
    if (!isoString || typeof isoString !== 'string') return 0;
    const ms = Date.parse(isoString);
    return Number.isFinite(ms) ? ms : 0;
}

function getNewestIso(isoA, isoB) {
    const msA = parseIsoTimeMs(isoA);
    const msB = parseIsoTimeMs(isoB);
    if (msA === 0 && msB === 0) return null;
    return msA >= msB ? isoA : isoB;
}

function recordLastSeenUpdatedAt(uid, profileKey, isoString) {
    if (!uid || !profileKey || !isoString) return;
    const key = getStateKey(uid, profileKey);
    const nextMs = parseIsoTimeMs(isoString);
    const prevMs = parseIsoTimeMs(lastSeenUpdatedAtByKey[key]);
    if (nextMs > prevMs) {
        lastSeenUpdatedAtByKey[key] = isoString;
    }
}

function getLastSeenUpdatedAtMs(uid, profileKey) {
    if (!uid || !profileKey) return 0;
    return parseIsoTimeMs(lastSeenUpdatedAtByKey[getStateKey(uid, profileKey)]);
}

function getUtf8ByteLength(str) {
    if (typeof TextEncoder !== 'undefined') {
        return new TextEncoder().encode(str).length;
    }
    return new Blob([str]).size;
}

function showStorageSizeWarning(byteLength) {
    const now = Date.now();
    if (now - lastSizeWarningTimestamp < 60000) return;
    lastSizeWarningTimestamp = now;

    const kb = Math.round(byteLength / 1024);
    const msg = `⚠️ Atenção ao tamanho dos seus dados na nuvem (${kb} KB de 1.024 KB permitidos pelo Firestore).\n\nPara evitar perda de dados caso o limite de 1 MB seja atingido, recomendamos exportar um backup em JSON agora pelo menu de perfil/backup.`;
    if (typeof window.customAlert === 'function') {
        window.customAlert(msg);
    } else {
        console.warn(msg);
    }
}

function splitProfileData(fullData) {
    const source = (fullData && typeof fullData === 'object') ? fullData : {};
    const redacoes = Array.isArray(source.redacoes) ? source.redacoes : [];
    const mainObj = { ...source };
    delete mainObj.redacoes;
    return { mainObj, redacoes };
}

function mergeRedacoesLists(primaryList, legacyList) {
    const result = [];
    const seenIds = new Set();

    if (Array.isArray(primaryList)) {
        for (const item of primaryList) {
            if (!item || typeof item !== 'object') continue;
            if (item.id) {
                if (seenIds.has(item.id)) continue;
                seenIds.add(item.id);
            }
            result.push(item);
        }
    }

    if (Array.isArray(legacyList)) {
        for (const item of legacyList) {
            if (!item || typeof item !== 'object') continue;
            if (item.id && seenIds.has(item.id)) continue;
            if (item.id) seenIds.add(item.id);
            result.push(item);
        }
    }

    return result;
}

function combineCloudProfileDocs(mainDocData, redacoesDocData) {
    if (!mainDocData) return { combined: null, hadLegacyRedacoes: false, latestUpdatedAt: null };

    let parsedMain = null;
    try {
        parsedMain = mainDocData.dataString ? JSON.parse(mainDocData.dataString) : mainDocData.data;
    } catch (e) {
        console.error("Erro ao fazer parse do documento principal:", e);
        return { combined: null, hadLegacyRedacoes: false, latestUpdatedAt: null };
    }

    if (!parsedMain || typeof parsedMain !== 'object') {
        return { combined: null, hadLegacyRedacoes: false, latestUpdatedAt: null };
    }

    const combined = { ...parsedMain };
    const legacyRedacoes = Array.isArray(combined.redacoes) ? combined.redacoes : null;
    let splitRedacoes = null;

    if (redacoesDocData) {
        try {
            if (typeof redacoesDocData.redacoesString === 'string') {
                splitRedacoes = JSON.parse(redacoesDocData.redacoesString);
            } else if (Array.isArray(redacoesDocData.redacoes)) {
                splitRedacoes = redacoesDocData.redacoes;
            }
        } catch (e) {
            console.error("Erro ao fazer parse do documento de redações:", e);
        }
    }

    if (Array.isArray(splitRedacoes)) {
        combined.redacoes = legacyRedacoes && legacyRedacoes.length > 0
            ? mergeRedacoesLists(splitRedacoes, legacyRedacoes)
            : splitRedacoes;
    } else if (legacyRedacoes) {
        combined.redacoes = legacyRedacoes;
    } else {
        combined.redacoes = [];
    }

    const hadLegacyRedacoes = Boolean(!redacoesDocData && legacyRedacoes && legacyRedacoes.length > 0);
    const latestUpdatedAt = getNewestIso(mainDocData.updatedAt, redacoesDocData?.updatedAt);

    return { combined, hadLegacyRedacoes, latestUpdatedAt };
}

// Testa a conectividade com o Firestore
async function testConnection() {
    try {
        await getDocFromServer(doc(defaultDb, 'test', 'connection'));
    } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
            console.error("Firebase offline:", error);
            updateSyncStatus('offline');
        }
    }
}
testConnection();

function updateSyncStatus(status, detail) {
    const badge = document.getElementById('fb-sync-badge');
    if (!badge) return;

    if (status === 'saving') {
        badge.innerHTML = `<span style="color: #60a5fa;">🔄 Salvando na Nuvem...</span>`;
        badge.style.display = 'inline-flex';
    } else if (status === 'saved') {
        lastSyncTimestamp = new Date();
        const timeStr = lastSyncTimestamp.toLocaleTimeString('pt-BR');
        badge.innerHTML = `<span style="color: #34d399;" title="Salvo em plataformadeestudo-e44a9 às ${timeStr}">☁️ Salvo na Nuvem (${timeStr})</span>`;
        badge.style.display = 'inline-flex';
        setTimeout(() => {
            if (badge && currentUser) {
                badge.innerHTML = `<span style="color: #10b981;" title="Projeto: ${firebaseConfig.projectId}">🟢 Nuvem Ativa</span>`;
            }
        }, 3000);
    } else if (status === 'error') {
        badge.innerHTML = `<span style="color: #f87171;" title="${detail || ''}">⚠️ Falha na Nuvem</span>`;
        badge.style.display = 'inline-flex';
    } else if (status === 'offline') {
        badge.innerHTML = `<span style="color: #fbbf24;">⚠️ Offline</span>`;
        badge.style.display = 'inline-flex';
    } else if (status === 'local') {
        badge.innerHTML = `<span style="color: var(--text-secondary);" title="Armazenado apenas neste navegador">💾 Modo Local</span>`;
        badge.style.display = 'inline-flex';
    }
}

// Salva nos bancos (default e runner se houver) para documentos simples (ex.: meta/info)
async function writeToFirestore(pathSegments, data, options = { merge: false }) {
    const promises = [];
    const docRefDefault = doc(defaultDb, ...pathSegments);
    promises.push(setDoc(docRefDefault, data, options));

    if (namedDb) {
        try {
            const docRefNamed = doc(namedDb, ...pathSegments);
            promises.push(setDoc(docRefNamed, data, options));
        } catch (e) {
            console.warn("Aviso ao salvar no banco secundário:", e);
        }
    }

    const results = await Promise.allSettled(promises);
    const fulfilled = results.filter(r => r.status === 'fulfilled');
    if (fulfilled.length === 0) {
        const error = results[0].reason || new Error("Falha ao salvar no Firestore");
        throw error;
    }
    return fulfilled;
}

// Espelha os documentos divididos no banco secundário (quando configurado) sem bloquear o fluxo principal
async function mirrorProfileToNamedDb(uid, profileKey, mainPayload, redacoesPayload) {
    if (!namedDb) return;
    try {
        const namedMainRef = doc(namedDb, "users", uid, "profiles", profileKey);
        const namedRedacoesRef = doc(namedDb, "users", uid, "profiles", `${profileKey}__redacoes`);
        await Promise.allSettled([
            setDoc(namedMainRef, mainPayload, { merge: false }),
            setDoc(namedRedacoesRef, redacoesPayload, { merge: false })
        ]);
    } catch (e) {
        console.warn("Aviso ao espelhar perfil no banco secundário:", e);
    }
}

// Envio de dados para o Firestore usando runTransaction e separando appData.redacoes
export function pushDataToFirebase(immediate = false) {
    if (!currentUser || !window.appData || !window.currentProfileKey) return;

    if (saveDebounceTimer) {
        clearTimeout(saveDebounceTimer);
        saveDebounceTimer = null;
    }

    const doSave = async () => {
        if (!currentUser || !window.appData || !window.currentProfileKey) return;
        const uid = currentUser.uid;
        const profileKey = window.currentProfileKey;
        const localSnapshotClone = JSON.parse(JSON.stringify(window.appData));
        updateSyncStatus('saving');

        try {
            const mainRef = doc(defaultDb, "users", uid, "profiles", profileKey);
            const redacoesRef = doc(defaultDb, "users", uid, "profiles", `${profileKey}__redacoes`);
            const lastSeenMs = getLastSeenUpdatedAtMs(uid, profileKey);

            const txResult = await runTransaction(defaultDb, async (transaction) => {
                // Todas as leituras devem ocorrer antes das escritas na transação do Firestore
                const [mainSnap, redacoesSnap] = await Promise.all([
                    transaction.get(mainRef),
                    transaction.get(redacoesRef)
                ]);

                let dataToWrite = localSnapshotClone;
                let mergedWithCloud = false;

                if (mainSnap.exists()) {
                    const mainCloudData = mainSnap.data();
                    const redacoesCloudData = redacoesSnap.exists() ? redacoesSnap.data() : null;
                    const { combined: cloudCombined, latestUpdatedAt } = combineCloudProfileDocs(
                        mainCloudData,
                        redacoesCloudData
                    );
                    const cloudMs = parseIsoTimeMs(latestUpdatedAt);

                    if (cloudCombined && cloudMs > 0 && cloudMs > lastSeenMs) {
                        if (typeof window.normalizeAndMergeAppData === 'function') {
                            dataToWrite = window.normalizeAndMergeAppData(cloudCombined, localSnapshotClone);
                        } else {
                            dataToWrite = cloudCombined;
                        }
                        mergedWithCloud = true;
                    }
                }

                const { mainObj, redacoes } = splitProfileData(dataToWrite);
                const mainDataString = JSON.stringify(mainObj);
                const redacoesString = JSON.stringify(redacoes);
                const mainByteLength = getUtf8ByteLength(mainDataString);
                const newUpdatedAt = new Date().toISOString();

                const mainPayload = {
                    dataString: mainDataString,
                    updatedAt: newUpdatedAt,
                    projectId: firebaseConfig.projectId
                };

                const redacoesPayload = {
                    redacoesString,
                    updatedAt: newUpdatedAt,
                    projectId: firebaseConfig.projectId
                };

                transaction.set(mainRef, mainPayload);
                transaction.set(redacoesRef, redacoesPayload);

                return {
                    newUpdatedAt,
                    mainByteLength,
                    mergedWithCloud,
                    finalData: dataToWrite,
                    mainPayload,
                    redacoesPayload
                };
            });

            recordLastSeenUpdatedAt(uid, profileKey, txResult.newUpdatedAt);

            if (txResult.mergedWithCloud && txResult.finalData) {
                window.appData = txResult.finalData;
                try {
                    localStorage.setItem(`studyPlannerData_${profileKey}`, JSON.stringify(txResult.finalData));
                } catch (e) {}
                if (typeof window.renderAll === 'function') {
                    window.renderAll();
                }
            }

            if (txResult.mainByteLength > MAIN_DOC_WARN_THRESHOLD_BYTES) {
                showStorageSizeWarning(txResult.mainByteLength);
            }

            // Espelha de forma assíncrona no banco nomeado, se existir
            void mirrorProfileToNamedDb(uid, profileKey, txResult.mainPayload, txResult.redacoesPayload);

            updateSyncStatus('saved');
        } catch (err) {
            console.error("Firebase sync error:", err);
            updateSyncStatus('error', err.message);
        }
    };

    if (immediate) {
        void doSave();
    } else {
        saveDebounceTimer = setTimeout(doSave, 500);
    }
}

// Expõe globalmente para que qualquer ação em index.html possa sincronizar
window.triggerFirebaseSync = () => pushDataToFirebase(false);
window.pushDataToFirebaseImmediate = () => pushDataToFirebase(true);

// Modal de status e diagnóstico do Firebase
function showFirebaseStatusModal() {
    let modal = document.getElementById('modal-firebase-status');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-firebase-status';
        modal.className = 'modal-overlay';
        modal.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.7); display:flex; align-items:center; justify-content:center; z-index:99999; backdrop-filter:blur(4px);';
        document.body.appendChild(modal);
    }

    const currentHost = window.location.hostname;
    const userEmail = currentUser ? currentUser.email : 'Não autenticado (Modo Local)';
    const statusText = currentUser ? '🟢 Conectado e Sincronizando' : '⚪ Desconectado (Dados apenas locais)';
    const lastSyncText = lastSyncTimestamp ? lastSyncTimestamp.toLocaleString('pt-BR') : 'Ainda não sincronizado nesta sessão';

    modal.innerHTML = `
        <div style="background:var(--bg-card, #1e293b); color:var(--text-primary, #f8fafc); border-radius:12px; padding:24px; max-width:520px; width:90%; border:1px solid var(--border-color, #334155); box-shadow:0 20px 25px -5px rgba(0,0,0,0.5);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                <h3 style="margin:0; font-size:18px; display:flex; align-items:center; gap:8px;">
                    <span>☁️</span> Status do Firebase
                </h3>
                <button id="fb-modal-close" style="background:none; border:none; color:#94a3b8; font-size:20px; cursor:pointer;">&times;</button>
            </div>
            
            <div style="display:flex; flex-direction:column; gap:12px; font-size:13px; line-height:1.5;">
                <div style="background:rgba(255,255,255,0.03); padding:10px 14px; border-radius:8px; border:1px solid rgba(255,255,255,0.08);">
                    <div style="font-size:11px; color:#94a3b8; text-transform:uppercase; font-weight:700;">Projeto Ativo</div>
                    <div style="font-family:monospace; font-size:14px; color:#38bdf8; font-weight:bold; margin-top:2px;">
                        ${firebaseConfig.projectId}
                    </div>
                </div>

                <div style="background:rgba(255,255,255,0.03); padding:10px 14px; border-radius:8px; border:1px solid rgba(255,255,255,0.08);">
                    <div style="font-size:11px; color:#94a3b8; text-transform:uppercase; font-weight:700;">Conta Conectada</div>
                    <div style="font-size:13px; font-weight:600; margin-top:2px;">
                        ${userEmail}
                    </div>
                    <div style="font-size:12px; color:#10b981; margin-top:2px;">
                        ${statusText}
                    </div>
                </div>

                <div style="background:rgba(255,255,255,0.03); padding:10px 14px; border-radius:8px; border:1px solid rgba(255,255,255,0.08);">
                    <div style="font-size:11px; color:#94a3b8; text-transform:uppercase; font-weight:700;">Último Envio para Nuvem</div>
                    <div style="font-size:13px; margin-top:2px; color:#cbd5e1;">
                        ${lastSyncText}
                    </div>
                </div>

                <div style="background:rgba(255,255,255,0.03); padding:10px 14px; border-radius:8px; border:1px solid rgba(255,255,255,0.08);">
                    <div style="font-size:11px; color:#94a3b8; text-transform:uppercase; font-weight:700;">Domínio deste Navegador</div>
                    <div style="display:flex; align-items:center; justify-content:space-between; margin-top:4px; gap:8px;">
                        <code style="font-size:11px; background:#0f172a; padding:4px 8px; border-radius:4px; color:#e2e8f0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;">
                            ${currentHost}
                        </code>
                        <button id="fb-btn-copy-domain" style="padding:4px 8px; font-size:11px; background:#334155; border:none; border-radius:4px; color:#fff; cursor:pointer; white-space:nowrap;">
                            Copiar
                        </button>
                    </div>
                </div>
            </div>

            <div style="margin-top:20px; display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
                ${currentUser ? `
                    <button id="fb-modal-sync-now" class="btn btn-primary" style="font-size:12px; padding:6px 14px;">
                        🔄 Forçar Sincronização Agora
                    </button>
                    <button id="fb-modal-signout" class="btn btn-outline" style="font-size:12px; padding:6px 14px; color:#f87171; border-color:#f87171;">
                        🚪 Sair da Nuvem
                    </button>
                ` : `
                    <button id="fb-modal-login" class="btn btn-primary" style="font-size:12px; padding:6px 14px;">
                        ☁️ Fazer Login com o Google
                    </button>
                `}
                <button id="fb-modal-ok" class="btn btn-outline" style="font-size:12px; padding:6px 14px;">
                    Fechar
                </button>
            </div>
        </div>
    `;

    modal.style.display = 'flex';

    document.getElementById('fb-modal-close').onclick = () => modal.style.display = 'none';
    document.getElementById('fb-modal-ok').onclick = () => modal.style.display = 'none';

    const copyBtn = document.getElementById('fb-btn-copy-domain');
    if (copyBtn) {
        copyBtn.onclick = () => {
            navigator.clipboard.writeText(currentHost);
            copyBtn.innerText = "Copiado!";
            setTimeout(() => { copyBtn.innerText = "Copiar"; }, 2000);
        };
    }

    const syncBtn = document.getElementById('fb-modal-sync-now');
    if (syncBtn) {
        syncBtn.onclick = async () => {
            syncBtn.disabled = true;
            syncBtn.innerText = "Sincronizando...";
            pushDataToFirebase(true);
            if (window.getProfilesList && window.saveProfilesList) {
                window.saveProfilesList(window.getProfilesList());
            }
            setTimeout(() => {
                syncBtn.innerText = "✅ Sincronizado!";
                setTimeout(() => {
                    modal.style.display = 'none';
                }, 800);
            }, 600);
        };
    }

    const signoutBtn = document.getElementById('fb-modal-signout');
    if (signoutBtn) {
        signoutBtn.onclick = async () => {
            if (confirm("Deseja realmente desconectar da nuvem? As próximas alterações ficarão salvas apenas neste navegador.")) {
                await signOut(auth);
                modal.style.display = 'none';
            }
        };
    }

    const modalLoginBtn = document.getElementById('fb-modal-login');
    if (modalLoginBtn) {
        modalLoginBtn.onclick = () => {
            modal.style.display = 'none';
            handleLoginFlow();
        };
    }
}

// Tratamento detalhado de login com suporte a unauthorized-domain
function handleLoginFlow() {
    signInWithPopup(auth, provider).catch(err => {
        console.error("Erro ao fazer login Firebase:", err);
        const code = err.code || '';
        const currentHost = window.location.hostname;

        if (code === 'auth/unauthorized-domain') {
            const msg = `⚠️ Domínio não autorizado no Firebase!\n\n` +
                `Para permitir login com Google no seu projeto "${firebaseConfig.projectId}":\n\n` +
                `1. Abra o Firebase Console do seu projeto:\n` +
                `   https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings\n\n` +
                `2. Na aba "Configurações" > "Domínios autorizados", clique em "Adicionar domínio".\n\n` +
                `3. Adicione o seguinte domínio:\n   ${currentHost}\n\n` +
                `4. Clique em Adicionar e tente fazer o login novamente!`;

            if (window.customAlert) {
                window.customAlert(msg);
            } else {
                alert(msg);
            }
        } else if (code === 'auth/popup-blocked') {
            const msg = "⚠️ O pop-up de login foi bloqueado pelo seu navegador. Por favor, permita pop-ups nesta página para autenticar com o Google.";
            if (window.customAlert) window.customAlert(msg); else alert(msg);
        } else if (code === 'auth/popup-closed-by-user') {
            console.log("Janela de login fechada pelo usuário.");
        } else {
            const msg = `Erro ao autenticar com o Firebase (${code}): ${err.message}`;
            if (window.customAlert) window.customAlert(msg); else alert(msg);
        }
    });
}

// Aguarda o DOM
document.addEventListener("DOMContentLoaded", () => {
    // Injeta o botão e badge de status da Nuvem no cabeçalho
    const headerActions = document.querySelector('.header-actions');
    if (headerActions && !document.getElementById('fb-auth-container')) {
        const authContainer = document.createElement('div');
        authContainer.id = 'fb-auth-container';
        authContainer.className = 'profile-select-wrap';
        authContainer.style.marginLeft = '8px';
        authContainer.style.borderLeft = '1px solid var(--border-color)';
        authContainer.style.paddingLeft = '8px';
        authContainer.style.display = 'flex';
        authContainer.style.alignItems = 'center';
        authContainer.style.gap = '8px';
        authContainer.innerHTML = `
            <span id="fb-sync-badge" style="font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 4px; background: rgba(255,255,255,0.05); border: 1px solid var(--border-color); display: none; cursor:pointer;"></span>
            <button id="fb-login-btn" class="btn btn-outline" style="font-weight:bold; color:var(--color-primary); border-color:var(--color-primary); display:flex; align-items:center; gap:6px;">
                <span>☁️ Salvar na Nuvem (Login)</span>
            </button>
        `;

        headerActions.appendChild(authContainer);

        const badge = document.getElementById('fb-sync-badge');
        if (badge) {
            badge.addEventListener('click', showFirebaseStatusModal);
        }

        const loginBtn = document.getElementById('fb-login-btn');
        loginBtn.addEventListener('click', () => {
            if (currentUser) {
                showFirebaseStatusModal();
            } else {
                handleLoginFlow();
            }
        });

        onAuthStateChanged(auth, (user) => {
            currentUser = user;
            if (user) {
                const emailPrefix = user.email ? user.email.split('@')[0] : 'Conectado';
                loginBtn.innerHTML = `<span>☁️ ${emailPrefix}</span>`;
                loginBtn.classList.remove('btn-outline');
                loginBtn.classList.add('btn-primary');
                loginBtn.style.color = '#fff';
                loginBtn.title = `Conectado ao Firebase (${firebaseConfig.projectId}) como ${user.email} (Clique para opções)`;
                updateSyncStatus('saved');
                syncProfilesListFromFirebase();
                syncFromFirebase();
            } else {
                loginBtn.innerHTML = `<span>☁️ Salvar na Nuvem (Login)</span>`;
                loginBtn.classList.remove('btn-primary');
                loginBtn.classList.add('btn-outline');
                loginBtn.style.color = 'var(--color-primary)';
                loginBtn.title = `Clique para fazer login com o Google e salvar em ${firebaseConfig.projectId}`;
                updateSyncStatus('local');
                if (unsubscribeSnapshot) { unsubscribeSnapshot(); unsubscribeSnapshot = null; }
                if (unsubscribeRedacoesSnapshot) { unsubscribeRedacoesSnapshot(); unsubscribeRedacoesSnapshot = null; }
                if (unsubscribeMetaSnapshot) { unsubscribeMetaSnapshot(); unsubscribeMetaSnapshot = null; }
            }
        });
    }

    // Hook no saveData global caso já exista
    const originalSaveData = window.saveData;
    window.saveData = function() {
        if (originalSaveData) originalSaveData();
        pushDataToFirebase(false);
    };

    // Hook no saveProfilesList global
    const originalSaveProfilesList = window.saveProfilesList;
    window.saveProfilesList = function(list) {
        if (originalSaveProfilesList) originalSaveProfilesList(list);
        if (currentUser && list) {
            writeToFirestore(["users", currentUser.uid, "meta", "info"], {
                profiles: list,
                updatedAt: new Date().toISOString()
            }, { merge: true }).catch(err => console.error("Firebase meta sync error:", err));
        }
    };

    // Hook na troca de perfil
    const originalSwitchProfile = window.switchProfile;
    window.switchProfile = async function(name) {
        if (currentUser) {
            try {
                updateSyncStatus('saving');
                const uid = currentUser.uid;
                const tempRef = doc(defaultDb, "users", uid, "profiles", name);
                const tempRedacoesRef = doc(defaultDb, "users", uid, "profiles", `${name}__redacoes`);
                const [tempSnap, tempRedacoesSnap] = await Promise.all([
                    getDoc(tempRef),
                    getDoc(tempRedacoesRef)
                ]);

                if (tempSnap.exists()) {
                    const { combined: fbData, latestUpdatedAt } = combineCloudProfileDocs(
                        tempSnap.data(),
                        tempRedacoesSnap.exists() ? tempRedacoesSnap.data() : null
                    );

                    if (fbData) {
                        recordLastSeenUpdatedAt(uid, name, latestUpdatedAt);
                        const storageKey = `studyPlannerData_${name}`;
                        let localExisting = null;
                        try {
                            const rawLocal = localStorage.getItem(storageKey);
                            if (rawLocal) localExisting = JSON.parse(rawLocal);
                        } catch (e) {}
                        const merged = (typeof window.normalizeAndMergeAppData === 'function')
                            ? window.normalizeAndMergeAppData(fbData, localExisting)
                            : fbData;
                        localStorage.setItem(storageKey, JSON.stringify(merged));
                    }
                }
                updateSyncStatus('saved');
            } catch (err) {
                console.error("Error fetching profile before switch", err);
            }
        }

        if (originalSwitchProfile) originalSwitchProfile(name);
        syncFromFirebase();
    };
});

function syncProfilesListFromFirebase() {
    if (!currentUser) return;
    const metaRef = doc(defaultDb, "users", currentUser.uid, "meta", "info");

    if (unsubscribeMetaSnapshot) unsubscribeMetaSnapshot();

    unsubscribeMetaSnapshot = onSnapshot(metaRef, (docSnap) => {
        if (docSnap.exists()) {
            const fbList = docSnap.data().profiles;
            if (docSnap.metadata.hasPendingWrites) return; // ignora alterações locais

            if (fbList && Array.isArray(fbList)) {
                localStorage.setItem('studyProfilesList', JSON.stringify(fbList));
                if (window.renderProfileSelector) window.renderProfileSelector();
            }
        } else {
            // Se não existe na nuvem, envia a lista local
            if (window.getProfilesList && window.saveProfilesList) {
                window.saveProfilesList(window.getProfilesList());
            }
        }
    }, (error) => {
        console.error("Firestore error listening to meta/info:", error);
    });
}

function syncFromFirebase() {
    if (!currentUser || !window.currentProfileKey) return;
    const uid = currentUser.uid;
    const profileKey = window.currentProfileKey;
    const docRef = doc(defaultDb, "users", uid, "profiles", profileKey);
    const redacoesRef = doc(defaultDb, "users", uid, "profiles", `${profileKey}__redacoes`);

    if (unsubscribeSnapshot) unsubscribeSnapshot();
    if (unsubscribeRedacoesSnapshot) unsubscribeRedacoesSnapshot();

    let latestMainSnap = null;
    let latestRedacoesSnap = null;
    let mainInitialized = false;

    const applyRemoteSnapshots = () => {
        if (!latestMainSnap || !latestMainSnap.exists()) return;

        const { combined: fbData, hadLegacyRedacoes, latestUpdatedAt } = combineCloudProfileDocs(
            latestMainSnap.data(),
            latestRedacoesSnap && latestRedacoesSnap.exists() ? latestRedacoesSnap.data() : null
        );

        if (!fbData) return;

        recordLastSeenUpdatedAt(uid, profileKey, latestUpdatedAt);

        const cloudLackedGame = !fbData.redacaoGame;
        const previousLocal = window.appData;
        const hydrated = (typeof window.normalizeAndMergeAppData === 'function')
            ? window.normalizeAndMergeAppData(fbData, previousLocal)
            : fbData;

        window.appData = hydrated;
        const storageKey = `studyPlannerData_${profileKey}`;
        try {
            localStorage.setItem(storageKey, JSON.stringify(hydrated));
        } catch (e) {}

        if (window.renderAll) window.renderAll();

        // Se a nuvem ainda era de versão anterior (sem redacaoGame ou com redacoes dentro do doc principal), migra o estado
        if ((cloudLackedGame && hydrated.redacaoGame) || hadLegacyRedacoes) {
            pushDataToFirebase(false);
        } else {
            updateSyncStatus('saved');
        }
    };

    unsubscribeSnapshot = onSnapshot(docRef, async (docSnap) => {
        if (docSnap.metadata.hasPendingWrites) return; // Ignora alterações locais
        mainInitialized = true;
        latestMainSnap = docSnap;

        if (docSnap.exists()) {
            if (latestRedacoesSnap === null) {
                try {
                    latestRedacoesSnap = await getDoc(redacoesRef);
                } catch (err) {
                    console.warn("Aviso ao ler documento separado de redações:", err);
                }
            }
            applyRemoteSnapshots();
        } else {
            // Envia dados locais se a nuvem estiver vazia
            pushDataToFirebase(true);
        }
    }, (error) => {
        console.error("Firestore error listening to profile:", error);
        updateSyncStatus('error', error.message);
    });

    unsubscribeRedacoesSnapshot = onSnapshot(redacoesRef, (redSnap) => {
        if (redSnap.metadata.hasPendingWrites) return; // Ignora alterações locais
        latestRedacoesSnap = redSnap;
        if (mainInitialized && latestMainSnap && latestMainSnap.exists()) {
            applyRemoteSnapshots();
        }
    }, (error) => {
        console.error("Firestore error listening to profile essays:", error);
    });
}
