// Consultas a la IA, dos caminos gratuitos:
// 1) Abre claude.ai con el pedido ya escrito (usa tu suscripción de Claude).
// 2) Gemini integrado, con una API key gratuita de Google AI Studio.


const SYSTEM = `Sos un lector atento y un editor de poesía en español. Respondés en español rioplatense, con calidez y franqueza.
Cuando evalúes un poema: señalá lo que funciona y por qué, marcá con precisión los versos que flojean (ritmo, imágenes gastadas, rimas forzadas, redundancias) y proponé alternativas concretas sin reescribir el poema entero.
Si el poema tiene métrica o rima regular, comentala. Respetá la voz del autor. Sé breve y usá listas cortas cuando ayuden.`;

export const PRESETS = [
  { id: 'eval', label: 'Evaluar el poema', prompt: 'Evaluá este poema: qué funciona, qué se puede mejorar y cómo.' },
  { id: 'meter', label: 'Revisar métrica y rima', prompt: 'Revisá la métrica (sílabas por verso, sinalefas, acentos) y la rima de este poema. Marcá los versos irregulares.' },
  { id: 'images', label: 'Ideas para imágenes', prompt: 'Sugerime imágenes y metáforas menos previsibles para este poema, sin cambiar su tono.' },
  { id: 'title', label: 'Proponer títulos', prompt: 'Proponé cinco títulos posibles para este poema, con una línea sobre cada uno.' },
];

export function buildPrompt(question, poem) {
  const body = poem && poem.text.trim() ? `\n\nTítulo: ${poem.title || '(sin título)'}\n\n${poem.text}` : '';
  return `${question}${body}`;
}

export function openInClaudeAi(prompt) {
  const url = 'https://claude.ai/new?q=' + encodeURIComponent(prompt);
  window.open(url, '_blank', 'noopener');
}

// ---------- Gemini (Google), plan gratuito ----------
const LS_GKEY = 'verso:geminiKey';
const LS_GMODEL = 'verso:geminiModel';
export const getGeminiKey = () => localStorage.getItem(LS_GKEY) || '';
export const setGeminiKey = (k) => (k ? localStorage.setItem(LS_GKEY, k.trim()) : localStorage.removeItem(LS_GKEY));
export const getGeminiModel = () => localStorage.getItem(LS_GMODEL) || 'gemini-flash-latest';
export const setGeminiModel = (m) => (m ? localStorage.setItem(LS_GMODEL, m.trim()) : localStorage.removeItem(LS_GMODEL));

export async function askGemini(messages, onText) {
  const key = getGeminiKey();
  if (!key) throw new Error('Falta la API key de Gemini');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(getGeminiModel())}:streamGenerateContent?alt=sse`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
    }),
  });
  if (!res.ok) {
    let msg = res.statusText;
    try { msg = (await res.json()).error.message; } catch {}
    if (res.status === 429) throw new Error('Llegaste al límite gratuito de Gemini por ahora. Probá en un rato.');
    if (res.status === 400 && /API key/i.test(msg)) throw new Error('La API key de Gemini no es válida. Revisala en Ajustes.');
    if (res.status === 404) throw new Error(`El modelo "${getGeminiModel()}" no existe. Cambialo en Ajustes.`);
    throw new Error(`Error de Gemini (${res.status}): ${msg}`);
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      try {
        const j = JSON.parse(line.slice(5));
        const parts = j.candidates?.[0]?.content?.parts || [];
        text += parts.filter((p) => !p.thought).map((p) => p.text || '').join('');
        onText(text);
      } catch {}
    }
  }
  return text;
}

