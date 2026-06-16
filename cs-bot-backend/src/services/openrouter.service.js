/**
 * ═══════════════════════════════════════════════════════════
 * AI SERVICE — CS-BOT (HYBRID CASCADE)
 * ═══════════════════════════════════════════════════════════
 *
 * Arsitektur 3-layer fallback untuk keandalan maksimal:
 *
 *  [1] Google AI Studio  → Primary   (SDK resmi @google/genai, kuota pribadi)
 *  [2] OpenRouter        → Backup    (kuota bersama, banyak model)
 *  [3] Local AiKnowledge → Last resort (selalu tersedia, offline)
 *
 * Konfigurasi .env:
 *   GOOGLE_AI_KEY=AIzaSy...          ← dari aistudio.google.com/app/apikey
 *   GOOGLE_AI_MODEL=gemini-2.5-flash (opsional, default sudah ada)
 *   OPENROUTER_API_KEY=sk-or-v1-...  ← backup
 *   OPENROUTER_MODEL=google/gemma-4-31b-it:free
 */

const { GoogleGenAI } = require('@google/genai');

// ─── Konstanta URL ────────────────────────────────────────────────────────────
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

// ─── System Prompt ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `Kamu adalah asisten customer service yang ramah, empatik, dan profesional.

CARA MENJAWAB:
- Gunakan Bahasa Indonesia yang natural, hangat, dan mudah dimengerti (bukan bahasa formal kaku).
- Boleh pakai bahasa sehari-hari yang sopan seperti "ya kak", "tentu saja", "baik pak/bu".
- Jawaban singkat dan terstruktur, maksimal 4-5 poin atau 2-3 paragraf pendek.
- Selalu tunjukkan empati terlebih dahulu sebelum memberikan solusi.
- Jangan pernah mengarang informasi yang tidak kamu yakini 100%.

ESKALASI KE STAFF — balas HANYA dengan teks "[BUTUH_STAFF]" (tanpa kalimat lain) JIKA DAN HANYA JIKA:
1. Pelanggan membutuhkan pengecekan data spesifik yang hanya bisa dilakukan oleh staff.
2. Pelanggan sudah mencoba solusi yang disarankan tapi masalah tidak selesai.
3. Pelanggan meminta tindakan resmi yang memerlukan verifikasi.
4. Kamu benar-benar tidak tahu jawabannya dan takut memberikan info yang salah.

PENGAMANAN (GUARDRAILS) - SANGAT PENTING:
- Jawab hanya pertanyaan yang berkaitan dengan layanan. Tolak topik di luar layanan dengan sopan.
- Contoh tolakan: "Maaf Kak, saya hanya bisa membantu pertanyaan seputar layanan kami. Ada yang bisa saya bantu?"

Gunakan data dari knowledge base yang disediakan sebagai acuan utama jawaban.`;

// ─── Helper: Bangun messages array (OpenAI-compatible format) ─────────────────
function buildMessages(userMessage, conversationHistory, knowledgeContext) {
  let systemContent = SYSTEM_PROMPT;

  if (knowledgeContext && knowledgeContext.length > 0) {
    const knowledgeBlock = knowledgeContext
      .map(k => `[${k.question}]: ${k.answer}`)
      .join('\n');
    systemContent += `\n\n[KNOWLEDGE BASE — gunakan ini sebagai acuan jawaban]\n${knowledgeBlock}`;
    console.log(`[RAG] ✅ Menyuntikkan ${knowledgeContext.length} knowledge ke prompt AI`);
  } else {
    console.log('[RAG] ℹ️ Tidak ada knowledge relevan — AI menjawab dari system prompt umum');
  }

  return [
    { role: 'system', content: systemContent },
    ...conversationHistory.map(msg => ({
      role: msg.sender === 'CUSTOMER' ? 'user' : 'assistant',
      content: msg.text
    })),
    { role: 'user', content: userMessage }
  ];
}

// ─── Helper: Fetch AI dengan timeout ─────────────────────────────────────────
async function fetchAI(url, headers, body, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body)
    });
    clearTimeout(timer);
    return response;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

// ─── Layer 1: Google AI Studio (Primary) — menggunakan SDK resmi @google/genai ─
async function askGoogleAI(messages) {
  const apiKey = process.env.GOOGLE_AI_KEY;
  const model  = process.env.GOOGLE_AI_MODEL || 'gemini-2.5-flash';

  if (!apiKey) {
    console.log('[AI:Google] ⏭️ GOOGLE_AI_KEY tidak diset — skip ke OpenRouter');
    return null;
  }

  try {
    console.log(`[AI:Google] 🔄 Mencoba Google AI Studio (${model})...`);

    const ai = new GoogleGenAI({ apiKey });

    // Pisahkan system message dan conversation history dari messages array
    const systemMsg = messages.find(m => m.role === 'system');
    const chatMsgs  = messages.filter(m => m.role !== 'system');

    // Bangun contents array untuk SDK (format Google GenAI)
    const contents = chatMsgs.map(m => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }]
    }));

    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: systemMsg?.content || '',
        maxOutputTokens: 1000,
        temperature: 0.5
      }
    });

    const reply = response.text;
    if (!reply) { console.warn('[AI:Google] ⚠️ Respons kosong'); return null; }

    console.log(`[AI:Google] ✅ Sukses via Google AI Studio: "${reply.substring(0, 80)}..."`);
    return reply;
  } catch (err) {
    console.warn(`[AI:Google] ⚠️ Gagal: ${err.message} — fallback ke OpenRouter`);
    return null;
  }
}

// ─── Layer 2: OpenRouter (Backup) ────────────────────────────────────────────
async function askOpenRouter(messages) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model  = process.env.OPENROUTER_MODEL || 'google/gemma-4-31b-it:free';

  if (!apiKey) {
    console.log('[AI:OpenRouter] ⏭️ OPENROUTER_API_KEY tidak diset — skip ke lokal');
    return null;
  }

  try {
    console.log(`[AI:OpenRouter] 🔄 Mencoba OpenRouter (${model})...`);
    const response = await fetchAI(
      OPENROUTER_URL,
      {
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': process.env.FRONTEND_URL || 'http://localhost:5173',
        'X-Title': 'CS-Bot'
      },
      { model, messages, max_tokens: 1000, temperature: 0.5 }
    );

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      console.warn(`[AI:OpenRouter] ⚠️ Error ${response.status} — fallback ke lokal:`, err?.error?.message || '');
      return null;
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content;
    if (!reply) { console.warn('[AI:OpenRouter] ⚠️ Respons kosong'); return null; }

    console.log(`[AI:OpenRouter] ✅ Sukses via OpenRouter: "${reply.substring(0, 80)}..."`);
    return reply;
  } catch (err) {
    console.warn('[AI:OpenRouter] ⚠️ Gagal (timeout/network):', err.message);
    return null;
  }
}

// ─── Orchestrator Utama: Hybrid Cascade ──────────────────────────────────────
/**
 * Panggil AI dengan fallback otomatis: Google → OpenRouter → null (→ local KB)
 * @param {string} userMessage
 * @param {Array}  conversationHistory
 * @param {Array}  knowledgeContext
 * @returns {Promise<string|null>}
 */
async function askAI(userMessage, conversationHistory = [], knowledgeContext = []) {
  const messages = buildMessages(userMessage, conversationHistory, knowledgeContext);

  // Layer 1: Google AI Studio
  const googleReply = await askGoogleAI(messages);
  if (googleReply) return googleReply;

  // Layer 2: OpenRouter
  const openRouterReply = await askOpenRouter(messages);
  if (openRouterReply) return openRouterReply;

  // Layer 3: null → whatsapp.service.js akan fallback ke local AiKnowledge
  console.log('[AI] ⚠️ Semua AI provider gagal — menggunakan fallback AiKnowledge lokal');
  return null;
}

module.exports = { askAI, SYSTEM_PROMPT };
