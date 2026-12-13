// Datos de la app: se guardan siempre en el dispositivo y, si iniciaste
// sesión, se sincronizan con Firebase (Firestore) entre todos tus equipos.
import { firebaseConfig as builtInConfig } from './firebase-config.js';

const LS_KEY = 'verso:data';
const LS_FB = 'verso:firebaseConfig';
const MAX_VERSIONS = 40;

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const listeners = new Set();
let data = load();
let fb = null; // { db, auth, user, api }
let unsub = [];

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(LS_KEY));
    if (d && d.folders && d.poems) return d;
  } catch {}
  const f = { id: uid(), name: 'Mis poemas', updatedAt: Date.now(), deleted: false };
  return {
    folders: [f],
    poems: [
      {
        id: uid(),
        folderId: f.id,
        title: 'Bienvenida',
        html:
          '<p>Este es tu cuaderno.</p><p>Escribí sin miedo, que todo se guarda solo;</p><p>abrí el panel de métrica para contar las sílabas</p><p>y preguntale a Claude cuando quieras una segunda mirada.</p>',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deleted: false,
        versions: [],
      },
    ],
  };
}

function persist() {
  localStorage.setItem(LS_KEY, JSON.stringify(data));
}

function emit() {
  persist();
  listeners.forEach((fn) => fn(data));
}

export const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));
export const getData = () => data;

// ---------- Carpetas ----------
export function addFolder(name) {
  const f = { id: uid(), name, updatedAt: Date.now(), deleted: false };
  data.folders.push(f);
  emit();
  remotePut('folders', f);
  return f;
}
export function updateFolder(id, patch) {
  const f = data.folders.find((x) => x.id === id);
  if (!f) return;
  Object.assign(f, patch, { updatedAt: Date.now() });
  emit();
  remotePut('folders', f);
}
export function deleteFolder(id) {
  data.poems.filter((p) => p.folderId === id).forEach((p) => updatePoem(p.id, { folderId: null }, { silent: true }));
  updateFolder(id, { deleted: true });
}

// ---------- Poemas ----------
export function addPoem(folderId) {
  const p = {
    id: uid(),
    folderId: folderId || null,
    title: '',
    html: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    deleted: false,
    versions: [],
  };
  data.poems.unshift(p);
  emit();
  remotePut('poems', p);
  return p;
}

let remoteTimers = {};
export function updatePoem(id, patch, { silent = false, debounce = false } = {}) {
  const p = data.poems.find((x) => x.id === id);
  if (!p) return;
  Object.assign(p, patch, { updatedAt: Date.now() });
  if (silent) persist();
  else emit();
  if (debounce) {
    clearTimeout(remoteTimers[id]);
    remoteTimers[id] = setTimeout(() => remotePut('poems', p), 1500);
  } else remotePut('poems', p);
}

export function saveVersion(id, label = '') {
  const p = data.poems.find((x) => x.id === id);
  if (!p) return;
  const last = p.versions[0];
  if (last && last.html === p.html && last.title === p.title && !label) return;
  p.versions.unshift({ at: Date.now(), title: p.title, html: p.html, label });
  p.versions = p.versions.slice(0, MAX_VERSIONS);
  updatePoem(id, {});
}

export function purgePoem(id) {
  data.poems = data.poems.filter((p) => p.id !== id);
  emit();
  remoteDelete('poems', id);
}

// ---------- Copia de seguridad ----------
export function exportJSON() {
  return JSON.stringify({ app: 'verso', version: 1, exportedAt: new Date().toISOString(), ...data }, null, 2);
}
export function importJSON(text) {
  const d = JSON.parse(text);
  if (!d.folders || !d.poems) throw new Error('El archivo no es una copia de Verso');
  const merge = (list, incoming, col) => {
    incoming.forEach((it) => {
      const cur = list.find((x) => x.id === it.id);
      if (!cur) list.push(it);
      else if ((it.updatedAt || 0) > (cur.updatedAt || 0)) Object.assign(cur, it);
      remotePut(col, it);
    });
  };
  merge(data.folders, d.folders, 'folders');
  d.poems.forEach((p) => (p.versions ||= []));
  merge(data.poems, d.poems, 'poems');
  emit();
}

// ---------- Firebase ----------
export function getFirebaseConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(LS_FB));
    if (saved && saved.apiKey) return saved;
  } catch {}
  return builtInConfig && builtInConfig.apiKey ? builtInConfig : null;
}

export function setFirebaseConfig(text) {
  if (!text.trim()) {
    localStorage.removeItem(LS_FB);
    return null;
  }
  // Acepta el bloque que copia la consola de Firebase (con o sin "const firebaseConfig =")
  const body = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  const json = body.replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:/g, '$1"$2":').replace(/'/g, '"').replace(/,\s*}/g, '}');
  const cfg = JSON.parse(json);
  if (!cfg.apiKey || !cfg.projectId) throw new Error('Falta apiKey o projectId');
  localStorage.setItem(LS_FB, JSON.stringify(cfg));
  return cfg;
}

const syncState = { status: 'off', user: null, error: '' };
const syncListeners = new Set();
export const onSync = (fn) => (syncListeners.add(fn), fn(syncState), () => syncListeners.delete(fn));
function setSync(patch) {
  Object.assign(syncState, patch);
  syncListeners.forEach((fn) => fn(syncState));
}

async function loadFirebase() {
  const cfg = getFirebaseConfig();
  if (!cfg) return null;
  if (fb) return fb;
  const [{ initializeApp }, fa, fs] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]);
  const app = initializeApp(cfg);
  const auth = fa.getAuth(app);
  await fa.setPersistence(auth, fa.browserLocalPersistence);
  let db;
  try {
    db = fs.initializeFirestore(app, {
      localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
    });
  } catch {
    db = fs.getFirestore(app);
  }
  fb = { app, auth, db, fa, fs, user: null };
  try {
    await fa.getRedirectResult(auth);
  } catch (e) {
    setSync({ error: e.message });
  }
  fa.onAuthStateChanged(auth, (user) => {
    fb.user = user;
    if (user) startSync(user);
    else stopSync();
  });
  return fb;
}

export async function initSync() {
  if (!getFirebaseConfig()) return setSync({ status: 'off' });
  setSync({ status: 'connecting' });
  try {
    await loadFirebase();
    if (!fb.user) setSync({ status: 'signedout' });
  } catch (e) {
    setSync({ status: 'error', error: e.message });
  }
}

export async function signIn() {
  await loadFirebase();
  if (!fb) throw new Error('Primero configurá Firebase en Ajustes');
  const provider = new fb.fa.GoogleAuthProvider();
  try {
    await fb.fa.signInWithPopup(fb.auth, provider);
  } catch (e) {
    if (/popup-blocked|operation-not-supported|popup-closed-by-user|cancelled/.test(e.code || '')) {
      if (e.code === 'auth/popup-closed-by-user') return;
      await fb.fa.signInWithRedirect(fb.auth, provider);
    } else throw e;
  }
}

export async function signOut() {
  if (fb) await fb.fa.signOut(fb.auth);
}

function col(name) {
  return fb.fs.collection(fb.db, 'users', fb.user.uid, name);
}

function remotePut(name, item) {
  if (!fb || !fb.user) return;
  fb.fs.setDoc(fb.fs.doc(col(name), item.id), item).catch((e) => setSync({ status: 'error', error: e.message }));
}
function remoteDelete(name, id) {
  if (!fb || !fb.user) return;
  fb.fs.deleteDoc(fb.fs.doc(col(name), id)).catch(() => {});
}

function startSync(user) {
  stopSync();
  setSync({ status: 'syncing', user: { name: user.displayName, email: user.email, photo: user.photoURL }, error: '' });
  let firstLoad = { folders: true, poems: true };
  ['folders', 'poems'].forEach((name) => {
    const u = fb.fs.onSnapshot(
      col(name),
      { includeMetadataChanges: true },
      (snap) => {
        const list = data[name];
        const remoteIds = new Set();
        snap.forEach((d) => {
          const it = d.data();
          remoteIds.add(it.id);
          const cur = list.find((x) => x.id === it.id);
          if (!cur) list.push(it);
          else if ((it.updatedAt || 0) > (cur.updatedAt || 0)) Object.assign(cur, it);
        });
        if (firstLoad[name]) {
          // Primer encuentro con la nube: subir lo local que falte o sea más nuevo
          firstLoad[name] = false;
          list.forEach((it) => {
            const remote = snap.docs.find((d) => d.id === it.id);
            if (!remote || (it.updatedAt || 0) > (remote.data().updatedAt || 0)) remotePut(name, it);
          });
        }
        if (name === 'poems') data.poems.sort((a, b) => b.updatedAt - a.updatedAt);
        emit();
        setSync({ status: snap.metadata.hasPendingWrites ? 'syncing' : navigator.onLine ? 'synced' : 'offline' });
      },
      (e) => setSync({ status: 'error', error: e.message })
    );
    unsub.push(u);
  });
}

function stopSync() {
  unsub.forEach((u) => u());
  unsub = [];
  setSync({ status: getFirebaseConfig() ? 'signedout' : 'off', user: null });
}

window.addEventListener('online', () => syncState.user && setSync({ status: 'synced' }));
window.addEventListener('offline', () => syncState.user && setSync({ status: 'offline' }));
