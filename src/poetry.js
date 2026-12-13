// Herramientas de métrica y rima para el español (aproximadas).

const STRONG = 'aeoáéíóú'; // í y ú acentuadas funcionan como fuertes (hiato)
const VOWELS = 'aeiouáéíóúü';
const ACCENTED = 'áéíóú';
const PLAIN = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u' };

const isVowel = (c) => VOWELS.includes(c);
const isStrong = (c) => STRONG.includes(c);

export function normalizeWord(w) {
  return w.toLowerCase().replace(/[^a-záéíóúüñ]/g, '');
}

function prepare(word) {
  // "que, qui, gue, gui": la u no suena
  let w = word.replace(/q u(?=[eiéí])/g, 'q').replace(/qu(?=[eiéí])/g, 'q').replace(/gu(?=[eiéí])/g, 'g');
  // y final tras vocal funciona como vocal (hoy, muy, rey)
  w = w.replace(/([aeiouáéíóú])y$/, '$1i');
  if (w === 'y') w = 'i';
  return w;
}

// Devuelve los núcleos vocálicos de una palabra: [{start, end, text}]
export function nuclei(word) {
  const w = prepare(normalizeWord(word));
  const out = [];
  let i = 0;
  while (i < w.length) {
    if (!isVowel(w[i])) { i++; continue; }
    let j = i + 1;
    while (j < w.length && isVowel(w[j])) {
      const prev = w[j - 1];
      const cur = w[j];
      // dos fuertes seguidas = hiato
      if (isStrong(prev) && isStrong(cur)) break;
      j++;
    }
    out.push({ start: i, end: j, text: w.slice(i, j) });
    i = j;
  }
  return { w, nuclei: out };
}

export function syllableCount(word) {
  return Math.max(1, nuclei(word).nuclei.length);
}

// Índice (desde el final, 0 = última) de la sílaba tónica
export function stressFromEnd(word) {
  const { w, nuclei: ns } = nuclei(word);
  if (ns.length <= 1) return 0;
  for (let k = 0; k < ns.length; k++) {
    if ([...ns[k].text].some((c) => ACCENTED.includes(c))) return ns.length - 1 - k;
  }
  const last = w[w.length - 1];
  return /[aeiouns]/.test(last) ? 1 : 0;
}

function startsWithVowelSound(word) {
  const w = normalizeWord(word);
  if (!w) return false;
  if (w === 'y') return true;
  if (w[0] === 'h' && isVowel(w[1] || '')) return true;
  // "hie-", "hue-", "ye-" suenan consonánticas: no hacen sinalefa
  return isVowel(w[0]) && !/^(hi|hu)[aeo]/.test(w);
}

function endsWithVowelSound(word) {
  const w = normalizeWord(word);
  return !!w && (isVowel(w[w.length - 1]) || w === 'y' || /[aeiou]y$/.test(w));
}

// Cuenta sílabas métricas de un verso: sinalefas + ley del acento final
export function metricCount(line) {
  const words = line.split(/\s+/).map(normalizeWord).filter(Boolean);
  if (!words.length) return null;
  let total = 0;
  words.forEach((w) => (total += syllableCount(w)));
  for (let i = 0; i < words.length - 1; i++) {
    if (endsWithVowelSound(words[i]) && startsWithVowelSound(words[i + 1])) total -= 1;
  }
  const lastStress = stressFromEnd(words[words.length - 1]);
  if (lastStress === 0) total += 1; // aguda
  else if (lastStress >= 2) total -= 1; // esdrújula
  return total;
}

// Terminación desde la vocal tónica: { consonante, asonante }
export function rhymeKey(line) {
  const words = line.split(/\s+/).map(normalizeWord).filter(Boolean);
  if (!words.length) return null;
  const last = words[words.length - 1];
  const { w, nuclei: ns } = nuclei(last);
  if (!ns.length) return null;
  const idx = ns.length - 1 - stressFromEnd(last);
  const n = ns[idx];
  // En diptongo, la vocal tónica es la fuerte (o la acentuada)
  let tonic = n.start;
  const acc = [...n.text].findIndex((c) => ACCENTED.includes(c));
  if (acc >= 0) tonic = n.start + acc;
  else {
    const s = [...n.text].findIndex((c) => isStrong(c));
    if (s >= 0) tonic = n.start + s;
    else tonic = n.end - 1; // "ui", "iu": la segunda
  }
  const plain = (s) => [...s].map((c) => PLAIN[c] || c).join('');
  const cons = plain(w.slice(tonic)).replace(/^h/, '');
  // Asonante: vocal tónica + vocal de cada sílaba siguiente (sin débiles de diptongo)
  const vow = [plain(w[tonic])];
  for (let k = idx + 1; k < ns.length; k++) {
    const t = plain(ns[k].text);
    const strong = [...t].find((c) => 'aeo'.includes(c));
    vow.push(strong || t[t.length - 1]);
  }
  return { consonant: cons, assonant: vow.join('') };
}

// Analiza un texto completo: por verso, sílabas y letra de rima
export function analyze(text) {
  const lines = text.split('\n');
  const consMap = new Map();
  const asoMap = new Map();
  let nextUpper = 0;
  let nextLower = 0;
  const keys = lines.map((l) => (l.trim() ? rhymeKey(l) : null));
  // cuántas veces aparece cada terminación (sin repetir la misma palabra no importa)
  const consCount = new Map();
  const asoCount = new Map();
  keys.forEach((k) => {
    if (!k) return;
    consCount.set(k.consonant, (consCount.get(k.consonant) || 0) + 1);
    asoCount.set(k.assonant, (asoCount.get(k.assonant) || 0) + 1);
  });
  return lines.map((l, i) => {
    const k = keys[i];
    if (!k) return { text: l, syllables: null, rhyme: '' };
    let rhyme = '';
    if (consCount.get(k.consonant) > 1) {
      if (!consMap.has(k.consonant)) consMap.set(k.consonant, String.fromCharCode(65 + (nextUpper++ % 26)));
      rhyme = consMap.get(k.consonant);
    } else if (asoCount.get(k.assonant) > 1) {
      if (!asoMap.has(k.assonant)) asoMap.set(k.assonant, String.fromCharCode(97 + (nextLower++ % 26)));
      rhyme = asoMap.get(k.assonant);
    } else rhyme = '–';
    return { text: l, syllables: metricCount(l), rhyme, ending: k.consonant };
  });
}

export function meterName(n) {
  const names = {
    2: 'bisílabo', 3: 'trisílabo', 4: 'tetrasílabo', 5: 'pentasílabo', 6: 'hexasílabo',
    7: 'heptasílabo', 8: 'octosílabo', 9: 'eneasílabo', 10: 'decasílabo', 11: 'endecasílabo',
    12: 'dodecasílabo', 13: 'tridecasílabo', 14: 'alejandrino',
  };
  return names[n] || '';
}
