import './style.css';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { TextAlign } from '@tiptap/extension-text-align';
import { Highlight } from '@tiptap/extension-highlight';
import { TextStyle, Color, FontFamily, FontSize } from '@tiptap/extension-text-style';
import { Placeholder, Focus } from '@tiptap/extensions';
import * as store from './store.js';
import { analyze, meterName } from './poetry.js';
import { THEMES, FONTS, FRAMES, loadFonts, applyAppearance, applyFrame } from './themes.js';
import * as ai from './ai.js';
import { registerSW } from 'virtual:pwa-register';
import { icon, hydrateIcons } from './icons.js';

let swReg = null;
registerSW({
  immediate: true,
  onRegisteredSW(_url, r) {
    swReg = r;
    // Buscar versiones nuevas cada vez que la app vuelve al frente
    document.addEventListener('visibilitychange', () => !document.hidden && r && r.update());
  },
});

// ---------- Utilidades ----------
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const htmlToText = (html) => {
  const d = document.createElement('div');
  d.innerHTML = (html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|h\d|blockquote|li)>/gi, '\n');
  return d.textContent.replace(/\n$/, '');
};
const fmtDate = (t) => {
  const d = new Date(t);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return 'Hoy ' + d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' });
};
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
const isMobile = () => matchMedia('(max-width: 820px)').matches;

// ---------- Preferencias ----------
const PREF_KEY = 'verso:prefs';
const prefs = Object.assign(
  { theme: 'salvia', accent: '', frame: 'none', frameColor: '', frameStyle: 'solid', ruled: false, font: 'Lora', size: 20, leading: 1.7, width: 680, meterLive: true },
  JSON.parse(localStorage.getItem(PREF_KEY) || '{}')
);
const savePrefs = () => (localStorage.setItem(PREF_KEY, JSON.stringify(prefs)), applyAppearance(prefs), applyFrame(prefs));

// ---------- Estado de la UI ----------
const ui = {
  folder: localStorage.getItem('verso:folder') || 'all', // all | none | trash | <id>
  poemId: null,
  query: '',
  panel: null, // meter | versions | ai
  chat: [], // conversación con la IA para el poema actual
  chatPoemId: null,
};

// ---------- Editor ----------
const editor = new Editor({
  element: $('#editor'),
  extensions: [
    StarterKit.configure({ link: false }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Highlight.configure({ multicolor: true }),
    TextStyle,
    Color,
    FontFamily,
    FontSize,
    Focus.configure({ className: 'has-focus', mode: 'shallowest' }),
    Placeholder.configure({ placeholder: 'Escribí tu primer verso…' }),
  ],
  content: '',
  onUpdate: () => onEditorChange(),
  onSelectionUpdate: () => renderToolbarState(),
  onTransaction: () => renderToolbarState(),
});

let lastVersionAt = 0;
function onEditorChange() {
  if (!ui.poemId) return;
  const html = editor.getHTML();
  store.updatePoem(ui.poemId, { html }, { silent: true, debounce: true });
  // Versión automática cada 10 minutos de escritura
  if (Date.now() - lastVersionAt > 10 * 60 * 1000) {
    lastVersionAt = Date.now();
    store.saveVersion(ui.poemId);
  }
  renderStatus();
  renderPoemsSoon();
  if (ui.panel === 'meter') renderMeterSoon();
}

// ---------- Barra de herramientas ----------
const TB = [
  { k: 'undo', label: icon('undo'), title: 'Deshacer', run: (c) => c.undo() },
  { k: 'redo', label: icon('redo'), title: 'Rehacer', run: (c) => c.redo() },
  '|',
  { k: 'bold', label: icon('bold'), title: 'Negrita', run: (c) => c.toggleBold() },
  { k: 'italic', label: icon('italic'), title: 'Cursiva', run: (c) => c.toggleItalic() },
  { k: 'underline', label: icon('underline'), title: 'Subrayado', run: (c) => c.toggleUnderline() },
  { k: 'strike', label: icon('strike'), title: 'Tachado', run: (c) => c.toggleStrike() },
  '|',
  { k: 'font', type: 'font' },
  { k: 'size', type: 'size' },
  { k: 'color', type: 'color', label: icon('color'), title: 'Color del texto' },
  { k: 'highlight', type: 'highlight', label: icon('highlight'), title: 'Resaltar' },
  '|',
  { k: 'left', label: icon('left'), title: 'Alinear a la izquierda', run: (c) => c.setTextAlign('left'), on: () => editor.isActive({ textAlign: 'left' }) },
  { k: 'center', label: icon('center'), title: 'Centrar', run: (c) => c.setTextAlign('center'), on: () => editor.isActive({ textAlign: 'center' }) },
  { k: 'right', label: icon('right'), title: 'Alinear a la derecha', run: (c) => c.setTextAlign('right'), on: () => editor.isActive({ textAlign: 'right' }) },
  '|',
  { k: 'h2', label: icon('heading'), title: 'Subtítulo', run: (c) => c.toggleHeading({ level: 2 }), on: () => editor.isActive('heading', { level: 2 }) },
  { k: 'blockquote', label: icon('quote'), title: 'Cita / epígrafe', run: (c) => c.toggleBlockquote() },
  { k: 'hr', label: icon('divider'), title: 'Separador de estrofas', run: (c) => c.setHorizontalRule() },
  { k: 'clear', label: icon('eraser'), title: 'Quitar formato', run: (c) => c.unsetAllMarks().setTextAlign('left') },
];
const SIZES = ['', '14px', '16px', '18px', '20px', '24px', '28px', '34px', '42px'];

function buildToolbar() {
  const tb = $('#toolbar');
  tb.innerHTML = TB.map((b) => {
    if (b === '|') return '<span class="div"></span>';
    if (b.type === 'font')
      return `<select data-tb="font" title="Fuente de la selección"><option value="">Fuente</option>${FONTS.map((f) => `<option value="${esc(f.css)}" style="font-family:${esc(f.css)}">${f.id}</option>`).join('')}</select>`;
    if (b.type === 'size')
      return `<select data-tb="size" title="Tamaño de la selección">${SIZES.map((s) => `<option value="${s}">${s ? parseInt(s) : 'Tamaño'}</option>`).join('')}</select>`;
    if (b.type === 'color' || b.type === 'highlight')
      return `<label class="color" title="${b.title}"><span>${b.label}</span><input type="color" data-tb="${b.k}" value="${b.type === 'color' ? '#c0392b' : '#fff59d'}"></label>`;
    return `<button data-tb="${b.k}" title="${b.title}">${b.label}</button>`;
  }).join('');
  tb.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-tb]');
    if (!btn) return;
    const b = TB.find((x) => x.k === btn.dataset.tb);
    b.run(editor.chain().focus()).run();
  });
  tb.addEventListener('change', (e) => {
    const k = e.target.dataset.tb;
    const v = e.target.value;
    const c = editor.chain().focus();
    if (k === 'font') (v ? c.setFontFamily(v) : c.unsetFontFamily()).run();
    if (k === 'size') (v ? c.setFontSize(v) : c.unsetFontSize()).run();
    if (k === 'color') c.setColor(v).run();
    if (k === 'highlight') c.toggleHighlight({ color: v }).run();
  });
  // En el celular, que tocar la barra no cierre el teclado
  tb.addEventListener('mousedown', (e) => e.target.closest('button') && e.preventDefault());
}

function renderToolbarState() {
  TB.forEach((b) => {
    if (b === '|' || b.type) return;
    const btn = $(`#toolbar button[data-tb="${b.k}"]`);
    if (!btn) return;
    const on = b.on ? b.on() : editor.isActive(b.k);
    btn.classList.toggle('on', !!on);
  });
  const ts = editor.getAttributes('textStyle');
  const fs = $('#toolbar select[data-tb=font]');
  if (fs && document.activeElement !== fs) fs.value = ts.fontFamily || '';
  const ss = $('#toolbar select[data-tb=size]');
  if (ss && document.activeElement !== ss) ss.value = SIZES.includes(ts.fontSize) ? ts.fontSize : '';
}

// ---------- Carpetas ----------
function visiblePoems() {
  const { poems, folders } = store.getData();
  const live = new Set(folders.filter((f) => !f.deleted).map((f) => f.id));
  let list = poems.filter((p) => (ui.folder === 'trash' ? p.deleted : !p.deleted));
  if (ui.folder === 'none') list = list.filter((p) => !p.folderId || !live.has(p.folderId));
  else if (!['all', 'trash'].includes(ui.folder)) list = list.filter((p) => p.folderId === ui.folder);
  if (ui.query) {
    const q = ui.query.toLowerCase();
    list = list.filter((p) => (p.title + ' ' + htmlToText(p.html)).toLowerCase().includes(q));
  }
  return list.sort((a, b) => b.updatedAt - a.updatedAt);
}

function renderFolders() {
  const { poems, folders } = store.getData();
  const live = folders.filter((f) => !f.deleted).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const liveIds = new Set(live.map((f) => f.id));
  const alive = poems.filter((p) => !p.deleted);
  const count = (fn) => alive.filter(fn).length;
  const item = (id, ico, name, n, editable) =>
    `<button class="folder ${ui.folder === id ? 'active' : ''}" data-folder="${id}">${icon(ico, 17)}<span class="name">${esc(name)}</span>${
      editable ? `<span class="edit" data-edit-folder="${id}" title="Renombrar o borrar">${icon('edit', 14)}</span>` : ''
    }<span class="count">${n ?? ''}</span></button>`;
  const noneCount = count((p) => !p.folderId || !liveIds.has(p.folderId));
  $('#folders').innerHTML =
    item('all', 'all', 'Todos', alive.length) +
    '<div class="sep"></div>' +
    live.map((f) => item(f.id, 'folder', f.name, count((p) => p.folderId === f.id), true)).join('') +
    (noneCount ? item('none', 'loose', 'Sin carpeta', noneCount) : '') +
    '<div class="sep"></div>' +
    item('trash', 'trash', 'Papelera', poems.filter((p) => p.deleted).length || '');
}

function folderName(id) {
  if (id === 'all') return 'Todos';
  if (id === 'none') return 'Sin carpeta';
  if (id === 'trash') return 'Papelera';
  return store.getData().folders.find((f) => f.id === id)?.name || 'Todos';
}

// ---------- Lista de poemas ----------
let poemsTimer;
const renderPoemsSoon = () => (clearTimeout(poemsTimer), (poemsTimer = setTimeout(renderPoems, 400)));
function renderPoems() {
  $('#list-title').textContent = ui.query ? `Buscando “${ui.query}”` : folderName(ui.folder);
  const list = visiblePoems();
  const trash = ui.folder === 'trash';
  $('#poems').innerHTML = list.length
    ? list
        .map((p) => {
          const text = htmlToText(p.html).trim();
          const first = text.split('\n').find((l) => l.trim()) || '';
          return `<div class="poem-item ${p.id === ui.poemId ? 'active' : ''}" data-poem="${p.id}" draggable="${!trash}" role="button" tabindex="0">
            <div class="t">${esc(p.title || first || 'Sin título')}</div>
            <div class="p">${esc(text.replace(/\n+/g, ' / ').slice(0, 160)) || '<i>Vacío</i>'}</div>
            <div class="d">${fmtDate(p.updatedAt)}</div>
            ${trash ? `<div class="trash-actions"><button data-restore="${p.id}">Restaurar</button><button class="danger" data-purge="${p.id}">Borrar para siempre</button></div>` : ''}
          </div>`;
        })
        .join('')
    : `<div class="empty">${ui.query ? 'No encontré nada.' : trash ? 'La papelera está vacía.' : 'Todavía no hay poemas acá.'}</div>`;
}

// ---------- Abrir y editar ----------
function openPoem(id, { focus = false } = {}) {
  if (ui.poemId && ui.poemId !== id) store.saveVersion(ui.poemId);
  const p = store.getData().poems.find((x) => x.id === id);
  ui.poemId = p ? p.id : null;
  localStorage.setItem('verso:poem', ui.poemId || '');
  document.body.classList.toggle('no-poem', !p);
  if (!p) return renderPoems();
  lastVersionAt = Date.now();
  $('#title').value = p.title;
  editor.commands.setContent(p.html || '', { emitUpdate: false });
  editor.setEditable(!p.deleted);
  $('#title').disabled = p.deleted;
  renderFolderSelect();
  renderStatus();
  renderPoems();
  if (ui.chatPoemId !== p.id) (ui.chat = []), (ui.chatPoemId = p.id);
  if (ui.panel) renderPanel();
  if (isMobile()) setView('editor');
  if (focus) editor.commands.focus('end');
}

function renderFolderSelect() {
  const p = currentPoem();
  const folders = store.getData().folders.filter((f) => !f.deleted);
  $('#folder-select').innerHTML =
    `<option value="">Sin carpeta</option>` + folders.map((f) => `<option value="${f.id}">${esc(f.name)}</option>`).join('');
  $('#folder-select').value = p?.folderId && folders.some((f) => f.id === p.folderId) ? p.folderId : '';
}

const currentPoem = () => store.getData().poems.find((p) => p.id === ui.poemId);

function renderStatus() {
  const text = editor.getText({ blockSeparator: '\n' });
  const words = (text.match(/[\p{L}\p{N}’'-]+/gu) || []).length;
  const lines = text.split('\n').filter((l) => l.trim()).length;
  const stanzas = text.split(/\n\s*\n/).filter((s) => s.trim()).length;
  $('#status').innerHTML = `<span>${words} palabras</span><span>${lines} versos</span><span>${stanzas} estrofa${stanzas === 1 ? '' : 's'}</span><span class="saved">${
    navigator.onLine ? 'Guardado' : 'Guardado en este dispositivo'
  }</span>`;
}

function newPoem() {
  const folderId = ['all', 'none', 'trash'].includes(ui.folder) ? null : ui.folder;
  if (ui.folder === 'trash') ui.folder = 'all';
  const p = store.addPoem(folderId);
  openPoem(p.id);
  $('#title').focus();
}

// ---------- Panel derecho ----------
function setPanel(name) {
  ui.panel = ui.panel === name ? null : name;
  document.querySelectorAll('[data-panel]').forEach((b) => b.classList.toggle('on', b.dataset.panel === ui.panel));
  $('#panel').hidden = !ui.panel;
  renderPanel();
}

function renderPanel() {
  if (!ui.panel) return;
  const titles = { meter: 'Métrica y rima', versions: 'Versiones', ai: 'Preguntar a la IA' };
  $('#panel-title').textContent = titles[ui.panel];
  if (ui.panel === 'meter') renderMeter();
  if (ui.panel === 'versions') renderVersions();
  if (ui.panel === 'ai') renderAI();
}

let meterTimer;
const renderMeterSoon = () => (clearTimeout(meterTimer), (meterTimer = setTimeout(renderMeter, 300)));
function renderMeter() {
  if (ui.panel !== 'meter') return;
  const rows = analyze(editor.getText({ blockSeparator: '\n' }));
  const verses = rows.filter((r) => r.syllables);
  const counts = {};
  verses.forEach((r) => (counts[r.syllables] = (counts[r.syllables] || 0) + 1));
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  let summary = 'Escribí algunos versos para ver su medida.';
  if (top) {
    const n = +top[0];
    const regular = top[1] === verses.length;
    summary = regular
      ? `Todos los versos tienen <b>${n} sílabas</b>${meterName(n) ? ` (${meterName(n)}s)` : ''}.`
      : `La medida más frecuente es <b>${n} sílabas</b>${meterName(n) ? ` (${meterName(n)})` : ''}, en ${top[1]} de ${verses.length} versos.`;
    const scheme = rows.map((r) => (r.syllables ? r.rhyme : ' ')).join('').split(/\s+/).filter(Boolean).join(' ');
    if (scheme.replace(/[–\s]/g, '')) summary += `<br>Esquema de rima: <b>${esc(scheme)}</b>`;
  }
  $('#panel-body').innerHTML = `
    <div class="summary">${summary}</div>
    <div>${rows
      .map((r) =>
        r.syllables
          ? `<div class="meter-row" title="Termina en “-${esc(r.ending)}”"><span class="n">${r.syllables}</span><span class="l">${esc(r.text)}</span><span class="r">${r.rhyme}</span></div>`
          : '<div class="meter-row gap"></div>'
      )
      .join('')}</div>
    <p class="hint">Cuento sílabas métricas: uno las vocales entre palabras (sinalefa) y sumo una si el verso termina en aguda o resto una si termina en esdrújula. Es una guía: los hiatos poéticos y las licencias quedan a tu oído.<br>Rima: MAYÚSCULAS = consonante, minúsculas = asonante, – = suelto.</p>`;
}

function renderVersions() {
  const p = currentPoem();
  if (!p) return ($('#panel-body').innerHTML = '<p class="hint">Abrí un poema.</p>');
  $('#panel-body').innerHTML = `
    <button class="secondary" data-action="save-version">Guardar esta versión</button>
    <p class="hint">Se guarda una versión sola cada 10 minutos de escritura y cada vez que cambiás de poema. Se conservan las últimas 40.</p>
    ${
      p.versions.length
        ? p.versions
            .map(
              (v, i) => `<div class="version">
          <div class="vh"><span>${fmtDate(v.at)}${v.label ? ' · ' + esc(v.label) : ''}</span><button data-restore-version="${i}">Restaurar</button></div>
          <div class="vp">${esc(htmlToText(v.html).slice(0, 200))}</div></div>`
            )
            .join('')
        : '<p class="hint">Todavía no hay versiones guardadas.</p>'
    }`;
}

function restoreVersion(i) {
  const p = currentPoem();
  const v = p.versions[i];
  if (!v) return;
  store.saveVersion(p.id, 'antes de restaurar');
  store.updatePoem(p.id, { html: v.html, title: v.title });
  openPoem(p.id);
  toast('Versión restaurada (la anterior quedó guardada)');
}

// ---------- IA ----------
function renderAI() {
  const hasGemini = !!ai.getGeminiKey();
  const p = currentPoem();
  $('#panel-body').innerHTML = `
    <div class="chips">${ai.PRESETS.map((x) => `<button class="chip" data-preset="${x.id}">${x.label}</button>`).join('')}</div>
    <div class="chat">${ui.chat
      .map((m) => `<div class="msg ${m.role}">${esc(m.role === 'user' ? m.display || m.content : m.content)}</div>`)
      .join('')}</div>
    <div class="ask">
      <textarea id="ai-q" placeholder="Preguntá lo que quieras: una rima para “noche”, si un verso suena forzado, qué es un soneto…"></textarea>
      <div class="row">
        <label><input type="checkbox" id="ai-include" ${p ? 'checked' : ''} ${p ? '' : 'disabled'}> Incluir el poema</label>
        <button class="secondary" data-action="ai-claude" title="Abre claude.ai con tu pregunta (usa tu suscripción)">Claude ${icon('external', 14)}</button>
        <button class="primary" data-action="ai-gemini" ${hasGemini ? '' : 'disabled title="Configurá Gemini en Ajustes"'}>${icon('send', 15)} Gemini</button>
      </div>
      ${hasGemini ? '' : '<p class="hint">Para usar Gemini acá mismo, gratis, cargá tu API key en <a href="#" data-action="settings-ai">Ajustes</a>.</p>'}
      ${ui.chat.length ? '<button class="ghost" data-action="ai-clear">Borrar conversación</button>' : ''}
    </div>`;
  const body = $('#panel-body');
  body.scrollTop = body.scrollHeight;
}

function aiPayload(question) {
  const p = currentPoem();
  const include = $('#ai-include')?.checked && p;
  const poem = include ? { title: p.title, text: editor.getText({ blockSeparator: '\n' }) } : null;
  return ai.buildPrompt(question, poem);
}

async function runGemini(question) {
  if (!question.trim()) return toast('Escribí una pregunta o elegí una opción');
  const content = aiPayload(question);
  ui.chat.push({ role: 'user', content, display: question });
  ui.chat.push({ role: 'assistant', content: '…' });
  renderAI();
  const msgs = ui.chat.slice(0, -1).map(({ role, content }) => ({ role, content }));
  const nodes = () => document.querySelectorAll('#panel-body .msg.assistant');
  try {
    const text = await ai.askGemini(msgs, (t) => {
      ui.chat[ui.chat.length - 1].content = t;
      const n = nodes();
      if (n.length) n[n.length - 1].textContent = t;
    });
    ui.chat[ui.chat.length - 1].content = text || '(sin respuesta)';
  } catch (e) {
    ui.chat.pop();
    ui.chat.push({ role: 'error', content: e.message });
  }
  if (ui.panel === 'ai') renderAI();
}

async function openClaude(question) {
  if (!question.trim()) return toast('Escribí una pregunta o elegí una opción');
  const prompt = aiPayload(question);
  try {
    await navigator.clipboard.writeText(prompt);
  } catch {}
  ai.openInClaudeAi(prompt);
  toast('Abrí Claude. El pedido también quedó copiado por si hace falta pegarlo.');
}

// ---------- Exportar ----------
function exportPDF() {
  const p = currentPoem();
  if (!p) return;
  $('#print-area').innerHTML = `<h1>${esc(p.title || 'Sin título')}</h1>${editor.getHTML()}`;
  window.print();
}
function download(name, text, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const safeName = (s) => (s || 'poema').replace(/[\\/:*?"<>|]+/g, '').slice(0, 60);

// ---------- Ajustes ----------
function renderSettings(section) {
  const cfg = store.getFirebaseConfig();
  const dlg = $('#settings');
  dlg.innerHTML = `
    <div class="dlg-head"><h2>Ajustes</h2><button class="icon" data-action="close-settings">${icon('x')}</button></div>
    <div class="dlg-body">
      <h3>Tema</h3>
      ${['Verdes', 'Claros', 'Oscuros'].map((g) => `<div class="theme-group">${g}</div><div class="themes">${THEMES.filter((t) => t.group === g).map(
        (t) => `<button class="theme ${prefs.theme === t.id ? 'on' : ''}" data-theme="${t.id}" style="background:${t.bg};color:${t.text}">${t.name}
          <div class="sw"><i style="background:${t.surface}"></i><i style="background:${t.accent}"></i><i style="background:${t.text}"></i></div></button>`
      ).join('')}</div>`).join('')}
      <div class="field"><span>Color de acento</span><span><input type="color" id="pref-accent" value="${prefs.accent || (THEMES.find((t) => t.id === prefs.theme) || THEMES[0]).accent}"> <button class="ghost" style="width:auto;display:inline" data-action="reset-accent">Usar el del tema</button></span></div>

      <h3>Hoja</h3>
      <p class="hint" style="margin-top:0">El marco se combina con cualquier tema.</p>
      <div class="frames">${FRAMES.map((f) => `<button class="frame-opt ${prefs.frame === f.id ? 'on' : ''}" data-frame="${f.id}" style="--c:${f.color || 'var(--accent)'}"><span class="fp" style="${f.id === 'none' ? 'border-color:var(--line);box-shadow:none' : ''}">${f.corners[0] || (f.lineOnly ? '' : '·')}</span>${f.name}</button>`).join('')}</div>
      <div class="field" ${prefs.frame === 'none' ? 'hidden' : ''}><span>Color de la línea</span><span><input type="color" id="pref-frame-color" value="${prefs.frameColor || (FRAMES.find((f) => f.id === prefs.frame) || {}).color || '#4f7d5c'}"> <button class="ghost" style="width:auto;display:inline-flex" data-action="reset-frame-color">Usar el del marco</button></span></div>
      <div class="field" ${prefs.frame === 'none' ? 'hidden' : ''}><span>Estilo de la línea</span><select id="pref-frame-style">${[['solid', 'Continua'], ['dashed', 'Rayada'], ['dotted', 'Punteada'], ['double', 'Doble']].map(([v, n]) => `<option value="${v}" ${prefs.frameStyle === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <label class="toggle"><input type="checkbox" id="pref-ruled" ${prefs.ruled ? 'checked' : ''}> Hoja con renglones</label>

      <h3>Escritura</h3>
      <div class="field"><span>Fuente</span><select id="pref-font">${FONTS.map((f) => `<option ${f.id === prefs.font ? 'selected' : ''} style="font-family:${esc(f.css)}">${f.id}</option>`).join('')}</select></div>
      <div class="field"><span>Tamaño (${prefs.size}px)</span><input type="range" id="pref-size" min="14" max="34" value="${prefs.size}"></div>
      <div class="field"><span>Interlineado (${prefs.leading})</span><input type="range" id="pref-leading" min="1.2" max="2.4" step="0.1" value="${prefs.leading}"></div>
      <div class="field"><span>Ancho de la hoja</span><input type="range" id="pref-width" min="480" max="1000" step="20" value="${prefs.width}"></div>
      <div class="font-preview" style="font-family:var(--poem-font)">Puedo escribir los versos más tristes esta noche.</div>

      <h3 id="sec-sync">Sincronización entre dispositivos</h3>
      <div id="sync-box"></div>
      <details ${cfg ? '' : 'open'}>
        <summary>${cfg ? 'Proyecto de Firebase configurado (' + esc(cfg.projectId) + ')' : 'Configurar Firebase (una sola vez)'}</summary>
        <ol>
          <li>Entrá a <a href="https://console.firebase.google.com" target="_blank" rel="noopener">console.firebase.google.com</a> y creá un proyecto (sin Analytics).</li>
          <li><b>Compilación → Authentication → Comenzar</b> y activá el proveedor <b>Google</b>.</li>
          <li><b>Compilación → Firestore Database → Crear base de datos</b> (modo producción). En la pestaña <b>Reglas</b> pegá las reglas de abajo y publicá.</li>
          <li>En <b>Authentication → Configuración → Dominios autorizados</b> agregá <code>${esc(location.hostname)}</code>.</li>
          <li>En <b>Configuración del proyecto → Tus apps</b> agregá una app web (&lt;/&gt;) y copiá el bloque <code>firebaseConfig</code> acá abajo.</li>
        </ol>
        <textarea id="fb-config" placeholder="const firebaseConfig = { apiKey: '...', authDomain: '...', projectId: '...', ... };">${cfg ? esc(JSON.stringify(cfg, null, 2)) : ''}</textarea>
        <div class="btn-row"><button class="primary" data-action="save-firebase">Guardar configuración</button><button class="secondary" data-action="copy-rules">Copiar reglas de Firestore</button></div>
      </details>

      <h3 id="sec-ai">Inteligencia artificial</h3>
      <p><b>Abrir en Claude</b> funciona siempre y usa tu suscripción: abre claude.ai con tu pedido escrito.</p>
      <p><b>Gemini integrado</b> responde dentro de la app, gratis. Sacá tu key en <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> (botón “Create API key”) y pegala acá. Queda guardada solo en este dispositivo. Ojo: en el plan gratuito Google puede usar lo que le mandás para mejorar sus productos.</p>
      <div class="field"><span>API key de Gemini</span><input type="password" id="gemini-key" value="${esc(ai.getGeminiKey())}" placeholder="AIza…" autocomplete="off"></div>
      <div class="field"><span>Modelo</span><input id="gemini-model" value="${esc(ai.getGeminiModel())}"></div>
      <div class="btn-row"><button class="primary" data-action="save-gemini">Guardar</button><button class="secondary" data-action="test-gemini">Probar</button></div>

      <h3>Copia de seguridad</h3>
      <p>Descargá todos tus poemas en un archivo, o recuperalos desde uno.</p>
      <div class="btn-row"><button class="secondary" data-action="export-json">Descargar copia</button><button class="secondary" data-action="import-json">Cargar copia…</button></div>
      <input type="file" id="import-file" accept=".json,application/json" hidden>

      <h3>Instalar la app</h3>
      <p><b>Windows:</b> en Chrome o Edge, tocá el ícono de instalar (⊕) en la barra de direcciones.<br>
      <b>Android:</b> en Chrome, menú ⋮ → <i>Instalar app</i> (o <i>Agregar a la pantalla principal</i>).<br>
      <b>iPhone:</b> en Safari, botón Compartir → <i>Agregar a inicio</i>.</p>
      <div class="btn-row" id="install-row" ${deferredInstall ? '' : 'hidden'}><button class="primary" data-action="install">Instalar ahora</button></div>

      <h3>Versión</h3>
      <p>Estás usando la versión <b>${__APP_VERSION__}</b>.</p>
      <div class="btn-row"><button class="secondary" data-action="check-update">Buscar actualización</button></div>
    </div>`;
  renderSyncBox();
  if (!dlg.open) dlg.showModal();
  if (section) setTimeout(() => $('#' + section)?.scrollIntoView({ behavior: 'smooth' }), 50);
}

let syncState = { status: 'off' };
function renderSyncBox() {
  const box = $('#sync-box');
  if (!box) return;
  const s = syncState;
  if (s.status === 'off') box.innerHTML = '<p>Para tener tus poemas en el celular y en la PC, configurá Firebase (gratis) siguiendo los pasos de abajo.</p>';
  else if (s.user)
    box.innerHTML = `<div class="user-chip">${s.user.photo ? `<img src="${esc(s.user.photo)}" referrerpolicy="no-referrer" alt="">` : ''}<div><b>${esc(s.user.name || '')}</b><br><span class="hint">${esc(s.user.email || '')}</span></div><button class="secondary" style="margin-left:auto" data-action="signout">Cerrar sesión</button></div>
      <p class="hint">${{ synced: 'Todo sincronizado.', syncing: 'Sincronizando…', offline: 'Sin conexión: los cambios se suben solos cuando vuelva internet.', error: 'Error: ' + esc(s.error) }[s.status] || ''}</p>`;
  else
    box.innerHTML = `<p>Iniciá sesión con la misma cuenta de Google en todos tus dispositivos.</p><button class="primary" data-action="signin">Iniciar sesión con Google</button>${
      s.error ? `<p class="hint danger">${esc(s.error)}</p>` : ''
    }`;
}

function renderSyncBadge() {
  const b = $('#sync-badge');
  const labels = { off: 'Sin sincronizar', connecting: 'Conectando…', signedout: 'Iniciar sesión para sincronizar', syncing: 'Sincronizando…', synced: 'Sincronizado', offline: 'Sin conexión', error: 'Error de sincronización' };
  b.className = 'ghost sync ' + syncState.status;
  b.textContent = labels[syncState.status] || '';
}

// ---------- Pantalla completa ----------
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => toast('Este navegador no permite pantalla completa'));
}

// ---------- Navegación móvil ----------
function setView(v) {
  document.body.classList.toggle('view-list', v === 'list');
  document.body.classList.toggle('view-editor', v === 'editor');
  if (v === 'list' && ui.poemId) store.saveVersion(ui.poemId);
}
const drawer = (open) => document.body.classList.toggle('drawer', open);

// ---------- Eventos ----------
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstall = e;
  $('#install-row')?.removeAttribute('hidden');
});

document.addEventListener('click', async (e) => {
  const t = e.target;
  const folderBtn = t.closest('[data-folder]');
  const editFolder = t.closest('[data-edit-folder]');
  if (editFolder) {
    e.stopPropagation();
    const f = store.getData().folders.find((x) => x.id === editFolder.dataset.editFolder);
    const name = prompt('Nombre de la carpeta (dejalo vacío para borrarla):', f.name);
    if (name === null) return;
    if (name.trim()) store.updateFolder(f.id, { name: name.trim() });
    else if (confirm(`¿Borrar la carpeta “${f.name}”? Los poemas no se borran: pasan a “Sin carpeta”.`)) {
      store.deleteFolder(f.id);
      if (ui.folder === f.id) ui.folder = 'all';
    }
    return refresh();
  }
  if (folderBtn) {
    ui.folder = folderBtn.dataset.folder;
    localStorage.setItem('verso:folder', ui.folder);
    ui.query = '';
    $('#search').value = '';
    drawer(false);
    setView('list');
    return refresh();
  }
  const restore = t.closest('[data-restore]');
  if (restore) return store.updatePoem(restore.dataset.restore, { deleted: false }), toast('Poema restaurado'), refresh();
  const purge = t.closest('[data-purge]');
  if (purge) {
    if (confirm('¿Borrar este poema para siempre? No se puede deshacer.')) {
      store.purgePoem(purge.dataset.purge);
      if (ui.poemId === purge.dataset.purge) openPoem(null);
    }
    return refresh();
  }
  const poemEl = t.closest('[data-poem]');
  if (poemEl) return openPoem(poemEl.dataset.poem);
  const rv = t.closest('[data-restore-version]');
  if (rv) return restoreVersion(+rv.dataset.restoreVersion);
  const th = t.closest('[data-theme]');
  if (th) {
    prefs.theme = th.dataset.theme;
    prefs.accent = '';
    savePrefs();
    return renderSettings();
  }
  const fr = t.closest('[data-frame]');
  if (fr) {
    prefs.frame = fr.dataset.frame;
    prefs.frameColor = '';
    savePrefs();
    return renderSettings();
  }
  const pre = t.closest('[data-preset]');
  if (pre) {
    const preset = ai.PRESETS.find((x) => x.id === pre.dataset.preset);
    const q = $('#ai-q');
    q.value = preset.prompt;
    q.focus();
    return;
  }
  const pb = t.closest('[data-panel]');
  if (pb) return setPanel(pb.dataset.panel);

  if (!t.closest('#more-menu') && !t.closest('[data-action=more]')) $('#more-menu').hidden = true;
  const a = t.closest('[data-action]')?.dataset.action;
  if (!a) return;
  if (t.closest('a')) e.preventDefault();
  const p = currentPoem();
  switch (a) {
    case 'new-poem': return newPoem();
    case 'new-folder': {
      const name = prompt('Nombre de la nueva carpeta:');
      if (name && name.trim()) {
        const f = store.addFolder(name.trim());
        ui.folder = f.id;
        refresh();
      }
      return;
    }
    case 'back': return setView('list'), renderPoems();
    case 'open-drawer': return drawer(true);
    case 'close-drawer': return drawer(false);
    case 'close-panel': return setPanel(ui.panel);
    case 'focus':
      document.body.classList.toggle('focus');
      return editor.commands.focus();
    case 'more': return ($('#more-menu').hidden = !$('#more-menu').hidden);
    case 'pdf': return ($('#more-menu').hidden = true), exportPDF();
    case 'txt':
      $('#more-menu').hidden = true;
      return p && download(safeName(p.title) + '.txt', (p.title ? p.title + '\n\n' : '') + editor.getText({ blockSeparator: '\n' }));
    case 'copy':
      $('#more-menu').hidden = true;
      await navigator.clipboard.writeText(editor.getText({ blockSeparator: '\n' }));
      return toast('Texto copiado');
    case 'save-version':
      $('#more-menu').hidden = true;
      if (p) store.saveVersion(p.id, 'guardada a mano'), toast('Versión guardada');
      return ui.panel === 'versions' && renderVersions();
    case 'delete-poem':
      $('#more-menu').hidden = true;
      if (!p) return;
      store.updatePoem(p.id, { deleted: true });
      toast('Poema movido a la papelera');
      openPoem(null);
      setView('list');
      return refresh();
    case 'settings': return drawer(false), renderSettings();
    case 'settings-sync': return drawer(false), renderSettings('sec-sync');
    case 'settings-ai': return renderSettings('sec-ai');
    case 'close-settings': return $('#settings').close();
    case 'reset-frame-color': prefs.frameColor = ''; savePrefs(); return renderSettings();
    case 'fullscreen':
      $('#more-menu').hidden = true;
      return toggleFullscreen();
    case 'reset-accent': prefs.accent = ''; savePrefs(); return renderSettings();
    case 'save-firebase':
      try {
        store.setFirebaseConfig($('#fb-config').value);
        toast('Configuración guardada');
        setTimeout(() => location.reload(), 600);
      } catch (err) {
        toast('No pude leer la configuración: ' + err.message);
      }
      return;
    case 'copy-rules':
      await navigator.clipboard.writeText(FIRESTORE_RULES);
      return toast('Reglas copiadas');
    case 'signin':
      try {
        await store.signIn();
      } catch (err) {
        toast('No se pudo iniciar sesión: ' + err.message);
      }
      return;
    case 'signout': return store.signOut();
    case 'save-gemini':
      ai.setGeminiKey($('#gemini-key').value);
      ai.setGeminiModel($('#gemini-model').value);
      if (ui.panel === 'ai') renderAI();
      return toast('Guardado');
    case 'test-gemini':
      ai.setGeminiKey($('#gemini-key').value);
      ai.setGeminiModel($('#gemini-model').value);
      try {
        toast('Probando…');
        const r = await ai.askGemini([{ role: 'user', content: 'Decí “hola” en una sola palabra.' }], () => {});
        toast('Funciona ✓ ' + r.trim().slice(0, 40));
      } catch (err) {
        toast(err.message);
      }
      return;
    case 'export-json':
      return download(`verso-copia-${new Date().toISOString().slice(0, 10)}.json`, store.exportJSON(), 'application/json');
    case 'import-json': return $('#import-file').click();
    case 'install':
      if (deferredInstall) deferredInstall.prompt(), (deferredInstall = null);
      return;
    case 'check-update':
      if (!swReg) return toast('Las actualizaciones automáticas no están disponibles en este navegador');
      toast('Buscando…');
      try {
        await swReg.update();
      } catch {
        return toast('No pude buscar: revisá la conexión');
      }
      if (swReg.installing || swReg.waiting) return toast('Hay una versión nueva, la app se va a recargar…');
      return setTimeout(() => toast('Ya tenés la última versión'), 1200);
    case 'ai-gemini': return runGemini($('#ai-q').value);
    case 'ai-claude': return openClaude($('#ai-q').value);
    case 'ai-clear': ui.chat = []; return renderAI();
  }
});

document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.id === 'folder-select' && ui.poemId) {
    store.updatePoem(ui.poemId, { folderId: t.value || null });
    return refresh();
  }
  if (t.id === 'pref-font') (prefs.font = t.value), savePrefs();
  if (t.id === 'pref-frame-style') (prefs.frameStyle = t.value), savePrefs();
  if (t.id === 'pref-ruled') (prefs.ruled = t.checked), savePrefs();
  if (t.id === 'import-file' && t.files[0]) {
    try {
      store.importJSON(await t.files[0].text());
      toast('Copia cargada');
      refresh();
    } catch (err) {
      toast('No pude cargar el archivo: ' + err.message);
    }
  }
});

document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'title' && ui.poemId) {
    store.updatePoem(ui.poemId, { title: t.value }, { silent: true, debounce: true });
    renderPoemsSoon();
  }
  if (t.id === 'search') (ui.query = t.value.trim()), renderPoems();
  const rng = { 'pref-size': 'size', 'pref-leading': 'leading', 'pref-width': 'width' }[t.id];
  if (rng) {
    prefs[rng] = +t.value;
    savePrefs();
    t.previousElementSibling && (t.closest('.field').firstElementChild.textContent = t.closest('.field').firstElementChild.textContent.replace(/\(.*\)/, `(${t.value}${rng === 'size' ? 'px' : ''})`));
  }
  if (t.id === 'pref-accent') (prefs.accent = t.value), savePrefs();
  if (t.id === 'pref-frame-color') (prefs.frameColor = t.value), savePrefs();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'F11' && document.fullscreenEnabled) (e.preventDefault(), toggleFullscreen());
  if (e.key === 'Escape' && document.body.classList.contains('focus')) document.body.classList.remove('focus');
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n' && !e.shiftKey) (e.preventDefault(), newPoem());
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    if (ui.poemId) store.saveVersion(ui.poemId, 'guardada a mano'), toast('Versión guardada');
  }
  if (e.key === 'Enter' && e.target.id === 'title') (e.preventDefault(), editor.commands.focus('start'));
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.id === 'ai-q') runGemini(e.target.value);
  if (e.key === 'Enter' && e.target.matches('.poem-item')) openPoem(e.target.dataset.poem);
});

// Arrastrar un poema a una carpeta
document.addEventListener('dragstart', (e) => {
  const el = e.target.closest?.('[data-poem]');
  if (el) e.dataTransfer.setData('text/verso-poem', el.dataset.poem);
});
document.addEventListener('dragover', (e) => {
  const f = e.target.closest?.('[data-folder]');
  if (f && f.dataset.folder !== 'trash' && e.dataTransfer.types.includes('text/verso-poem')) (e.preventDefault(), f.classList.add('drop'));
});
document.addEventListener('dragleave', (e) => e.target.closest?.('[data-folder]')?.classList.remove('drop'));
document.addEventListener('drop', (e) => {
  const f = e.target.closest?.('[data-folder]');
  const id = e.dataTransfer.getData('text/verso-poem');
  if (!f || !id) return;
  e.preventDefault();
  f.classList.remove('drop');
  const target = f.dataset.folder;
  store.updatePoem(id, { folderId: ['all', 'none'].includes(target) ? null : target });
  toast('Poema movido a ' + folderName(target === 'all' ? 'none' : target));
  refresh();
});

window.addEventListener('beforeunload', () => ui.poemId && store.saveVersion(ui.poemId));
document.addEventListener('visibilitychange', () => document.hidden && ui.poemId && store.saveVersion(ui.poemId));

const FIRESTORE_RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}`;

// ---------- Arranque ----------
function refresh() {
  renderFolders();
  renderPoems();
  renderFolderSelect();
}

store.subscribe(() => {
  renderFolders();
  renderPoemsSoon();
  // Si el poema abierto cambió en otro dispositivo, traer el cambio
  const p = currentPoem();
  if (p && !editor.isFocused && p.html !== editor.getHTML()) editor.commands.setContent(p.html || '', { emitUpdate: false });
  if (p && document.activeElement !== $('#title') && p.title !== $('#title').value) $('#title').value = p.title;
});
store.onSync((s) => {
  syncState = { ...s };
  renderSyncBadge();
  renderSyncBox();
});

hydrateIcons();
loadFonts();
applyAppearance(prefs);
applyFrame(prefs);
if (!document.fullscreenEnabled) document.querySelectorAll('.fs-only').forEach((b) => b.remove());
buildToolbar();
refresh();
const lastPoem = localStorage.getItem('verso:poem');
const first = store.getData().poems.find((p) => p.id === lastPoem && !p.deleted) || visiblePoems()[0];
if (first && !isMobile()) openPoem(first.id);
else document.body.classList.add('no-poem');
store.initSync();
