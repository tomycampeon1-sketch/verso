export const THEMES = [
  // Verdes
  { group: 'Verdes', id: 'salvia', name: 'Salvia', bg: '#eef2ea', surface: '#fbfcf8', text: '#1e2a22', muted: '#6f7f72', accent: '#4f7d5c', line: '#dbe3d5' },
  { group: 'Verdes', id: 'menta', name: 'Menta', bg: '#e8f5ef', surface: '#f8fdfa', text: '#13302a', muted: '#5f8278', accent: '#1f9e74', line: '#cfe7dc' },
  { group: 'Verdes', id: 'musgo', name: 'Musgo', bg: '#e8e9d8', surface: '#f7f7ec', text: '#2a2d1c', muted: '#7a7c5f', accent: '#66752a', line: '#d6d8bf' },
  { group: 'Verdes', id: 'lima', name: 'Lima', bg: '#f3f8e6', surface: '#fdfef7', text: '#22301a', muted: '#74805f', accent: '#5a9a1e', line: '#e0eacb' },
  { group: 'Verdes', id: 'bosque', name: 'Bosque', bg: '#e6ece4', surface: '#f5f8f3', text: '#1f2b22', muted: '#6c7d6f', accent: '#2f6b4a', line: '#cfdacb' },
  { group: 'Verdes', id: 'pino', name: 'Pino', bg: '#0f1a15', surface: '#16241d', text: '#dbe8df', muted: '#7f9a8a', accent: '#6fcf97', line: '#22352b' },
  { group: 'Verdes', id: 'esmeralda', name: 'Esmeralda', bg: '#06261f', surface: '#0b332a', text: '#d9f2e8', muted: '#79a898', accent: '#34d399', line: '#14463a' },
  { group: 'Verdes', id: 'jade', name: 'Jade', bg: '#10302b', surface: '#163d37', text: '#e2f1ec', muted: '#86aaa1', accent: '#7fd1b9', line: '#1f4d46' },
  { group: 'Verdes', id: 'oliva', name: 'Oliva', bg: '#21231a', surface: '#2a2d21', text: '#e8e6d3', muted: '#9a9a7c', accent: '#b5c35a', line: '#373a2a' },
  { group: 'Verdes', id: 'helecho', name: 'Helecho', bg: '#131f19', surface: '#1a2a22', text: '#eaf0e2', muted: '#8fa394', accent: '#a7d46f', line: '#27392f' },
  // Claros
  { group: 'Claros', id: 'papel', name: 'Papel', bg: '#f6f1e7', surface: '#fffdf8', text: '#2b2420', muted: '#8a7d70', accent: '#7a4b2a', line: '#e4dccd' },
  { group: 'Claros', id: 'sepia', name: 'Sepia', bg: '#eadcc2', surface: '#f4e9d4', text: '#3d2f20', muted: '#8b7457', accent: '#9a5b2c', line: '#d8c6a5' },
  { group: 'Claros', id: 'lavanda', name: 'Lavanda', bg: '#efeaf6', surface: '#faf8fd', text: '#2d2638', muted: '#847a93', accent: '#7b5ea7', line: '#ddd4ea' },
  { group: 'Claros', id: 'rosa', name: 'Rosa antigua', bg: '#f5e9e8', surface: '#fdf7f6', text: '#3a2526', muted: '#9a7f80', accent: '#a8505a', line: '#e8d3d2' },
  { group: 'Claros', id: 'tinta', name: 'Tinta', bg: '#f7f7f5', surface: '#ffffff', text: '#111111', muted: '#777777', accent: '#111111', line: '#e5e5e5' },
  // Oscuros
  { group: 'Oscuros', id: 'noche', name: 'Noche', bg: '#16171d', surface: '#1f2129', text: '#e7e4dc', muted: '#8c8f9c', accent: '#c9a46a', line: '#2e313c' },
  { group: 'Oscuros', id: 'oceano', name: 'Océano', bg: '#0f1d2b', surface: '#152739', text: '#dbe7f2', muted: '#7f97ad', accent: '#5fb3d9', line: '#22384d' },
  { group: 'Oscuros', id: 'medianoche', name: 'Medianoche', bg: '#000000', surface: '#0b0b0b', text: '#d6d6d6', muted: '#6b6b6b', accent: '#e06c4f', line: '#1f1f1f' },
];

// Fuentes de Google Fonts
export const FONTS = [
  { id: 'Lora', css: "'Lora', serif", q: 'Lora:ital,wght@0,400;0,700;1,400;1,700' },
  { id: 'EB Garamond', css: "'EB Garamond', serif", q: 'EB+Garamond:ital,wght@0,400;0,700;1,400;1,700' },
  { id: 'Cormorant Garamond', css: "'Cormorant Garamond', serif", q: 'Cormorant+Garamond:ital,wght@0,400;0,700;1,400;1,700' },
  { id: 'Playfair Display', css: "'Playfair Display', serif", q: 'Playfair+Display:ital,wght@0,400;0,700;1,400;1,700' },
  { id: 'Libre Baskerville', css: "'Libre Baskerville', serif", q: 'Libre+Baskerville:ital,wght@0,400;0,700;1,400' },
  { id: 'Merriweather', css: "'Merriweather', serif", q: 'Merriweather:ital,wght@0,400;0,700;1,400;1,700' },
  { id: 'Crimson Pro', css: "'Crimson Pro', serif", q: 'Crimson+Pro:ital,wght@0,400;0,700;1,400;1,700' },
  { id: 'Inter', css: "'Inter', sans-serif", q: 'Inter:ital,wght@0,400;0,700;1,400;1,700' },
  { id: 'Nunito', css: "'Nunito', sans-serif", q: 'Nunito:ital,wght@0,400;0,700;1,400;1,700' },
  { id: 'Courier Prime', css: "'Courier Prime', monospace", q: 'Courier+Prime:ital,wght@0,400;0,700;1,400;1,700' },
  { id: 'Special Elite', css: "'Special Elite', cursive", q: 'Special+Elite' },
  { id: 'Dancing Script', css: "'Dancing Script', cursive", q: 'Dancing+Script:wght@400;700' },
  { id: 'Caveat', css: "'Caveat', cursive", q: 'Caveat:wght@400;700' },
];

export function loadFonts() {
  const url = 'https://fonts.googleapis.com/css2?' + FONTS.map((f) => 'family=' + f.q).join('&') + '&display=swap';
  document.getElementById('font-link').href = url;
}

export function applyAppearance(s) {
  const t = THEMES.find((x) => x.id === s.theme) || THEMES[0];
  document.documentElement.dataset.themeId = t.id;
  const r = document.documentElement.style;
  r.setProperty('--bg', t.bg);
  r.setProperty('--surface', t.surface);
  r.setProperty('--text', t.text);
  r.setProperty('--muted', t.muted);
  r.setProperty('--accent', s.accent || t.accent);
  r.setProperty('--line', t.line);
  const f = FONTS.find((x) => x.id === s.font) || FONTS[0];
  r.setProperty('--poem-font', f.css);
  r.setProperty('--poem-size', s.size + 'px');
  r.setProperty('--poem-leading', s.leading);
  r.setProperty('--paper-width', s.width + 'px');
  document.querySelector('meta[name=theme-color]').content = t.bg;
  document.documentElement.dataset.dark = isDark(t.bg) ? '1' : '0';
}

function isDark(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
}

// Marcos para la hoja: independientes del tema
export const FRAMES = [
  { id: 'none', name: 'Sin marco', color: '', corners: [], top: '', bottom: '' },
  { id: 'ranitas', name: 'Ranitas', color: '#4caf50', corners: ['🐸', '🌿', '🪷', '🐸'], top: '· 🍃 ·', bottom: '🐸 🌿 🐸' },
  { id: 'flores', name: 'Flores', color: '#e58fab', corners: ['🌸', '🌷', '🌷', '🌸'], top: '✿ ❀ ✿', bottom: '🌸 🌷 🌸' },
  { id: 'hojas', name: 'Hojas', color: '#6b8e4e', corners: ['🌿', '🍃', '🍃', '🌿'], top: '❧ ❦ ☙', bottom: '🍃 🌿 🍃' },
  { id: 'helechos', name: 'Bosque', color: '#2f7a4f', corners: ['🌲', '🍄', '🌱', '🌳'], top: '🌲 🌲 🌲', bottom: '🌱 🍄 🌱' },
  { id: 'hongos', name: 'Hongos', color: '#c0503b', corners: ['🍄', '🌿', '🌿', '🍄'], top: '· • ·', bottom: '🍄 🍄 🍄' },
  { id: 'estrellas', name: 'Estrellas', color: '#d4a72c', corners: ['🌙', '✨', '✨', '⭐'], top: '✦ ✧ ✦', bottom: '⭐ ✨ ⭐' },
  { id: 'mariposas', name: 'Mariposas', color: '#9b7fd1', corners: ['🦋', '🌼', '🌼', '🦋'], top: '· ✿ ·', bottom: '🦋 🌼 🦋' },
  { id: 'corazones', name: 'Corazones', color: '#e0566b', corners: ['💗', '💕', '💕', '💗'], top: '♡ ♥ ♡', bottom: '💗 💕 💗' },
  { id: 'mar', name: 'Mar', color: '#3a8fc4', corners: ['🐚', '🌊', '🐠', '🐳'], top: '〰 〰 〰', bottom: '🐚 🌊 🐚' },
  { id: 'gatitos', name: 'Gatitos', color: '#c48a5a', corners: ['🐱', '🐾', '🐾', '🐈'], top: '· 🐾 ·', bottom: '🐾 🐱 🐾' },
  { id: 'abejas', name: 'Abejas', color: '#e0b324', corners: ['🐝', '🌼', '🌻', '🐝'], top: '⬡ ⬡ ⬡', bottom: '🌻 🐝 🌻' },
  { id: 'otono', name: 'Otoño', color: '#d0742f', corners: ['🍁', '🍂', '🍂', '🍁'], top: '· 🍂 ·', bottom: '🍁 🍂 🍁' },
  { id: 'nieve', name: 'Invierno', color: '#7fb3d5', corners: ['❄️', '⛄', '❄️', '❄️'], top: '❅ ❆ ❅', bottom: '❄️ ⛄ ❄️' },
  { id: 'linea', name: 'Solo línea', color: '', corners: [], top: '', bottom: '', lineOnly: true },
];

export function applyFrame(s) {
  const f = FRAMES.find((x) => x.id === s.frame) || FRAMES[0];
  const sheet = document.getElementById('sheet');
  const deco = document.getElementById('deco');
  const color = s.frameColor || f.color || getComputedStyle(document.documentElement).getPropertyValue('--accent');
  sheet.classList.toggle('framed', f.id !== 'none');
  sheet.classList.toggle('ruled', !!s.ruled);
  sheet.style.setProperty('--frame', color);
  sheet.style.setProperty('--frame-style', s.frameStyle || 'solid');
  const [tl, tr, bl, br] = f.corners;
  deco.innerHTML = f.corners.length
    ? `<span class="tl">${tl}</span><span class="tr">${tr}</span><span class="bl">${bl}</span><span class="br">${br}</span><span class="top">${f.top}</span><span class="bottom">${f.bottom}</span>`
    : '';
}
