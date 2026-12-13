export const THEMES = [
  { id: 'papel', name: 'Papel', bg: '#f6f1e7', surface: '#fffdf8', text: '#2b2420', muted: '#8a7d70', accent: '#7a4b2a', line: '#e4dccd' },
  { id: 'noche', name: 'Noche', bg: '#16171d', surface: '#1f2129', text: '#e7e4dc', muted: '#8c8f9c', accent: '#c9a46a', line: '#2e313c' },
  { id: 'sepia', name: 'Sepia', bg: '#eadcc2', surface: '#f4e9d4', text: '#3d2f20', muted: '#8b7457', accent: '#9a5b2c', line: '#d8c6a5' },
  { id: 'bosque', name: 'Bosque', bg: '#e6ece4', surface: '#f5f8f3', text: '#1f2b22', muted: '#6c7d6f', accent: '#2f6b4a', line: '#cfdacb' },
  { id: 'oceano', name: 'Océano', bg: '#0f1d2b', surface: '#152739', text: '#dbe7f2', muted: '#7f97ad', accent: '#5fb3d9', line: '#22384d' },
  { id: 'lavanda', name: 'Lavanda', bg: '#efeaf6', surface: '#faf8fd', text: '#2d2638', muted: '#847a93', accent: '#7b5ea7', line: '#ddd4ea' },
  { id: 'rosa', name: 'Rosa antigua', bg: '#f5e9e8', surface: '#fdf7f6', text: '#3a2526', muted: '#9a7f80', accent: '#a8505a', line: '#e8d3d2' },
  { id: 'tinta', name: 'Tinta', bg: '#ffffff', surface: '#ffffff', text: '#111111', muted: '#777777', accent: '#111111', line: '#e5e5e5' },
  { id: 'medianoche', name: 'Medianoche', bg: '#000000', surface: '#0b0b0b', text: '#d6d6d6', muted: '#6b6b6b', accent: '#e06c4f', line: '#1f1f1f' },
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
