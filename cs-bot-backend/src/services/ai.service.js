/**
 * AI Service: RAG Knowledge Matching + Gemini Vision untuk analisa gambar
 */

const { GoogleGenAI } = require('@google/genai');
const fs = require('fs');
const path = require('path');

// ─── Instance Gemini ──────────────────────────────────────────────────────────
const genAI = new GoogleGenAI({ apiKey: process.env.GOOGLE_AI_KEY });

// Local cache untuk menyimpan embedding agar tidak memanggil API berulang kali
const EMBEDDINGS_FILE = path.join(__dirname, '../data/embeddings.json');
let embeddingsCache = {};
try {
  if (fs.existsSync(EMBEDDINGS_FILE)) {
    embeddingsCache = JSON.parse(fs.readFileSync(EMBEDDINGS_FILE, 'utf8'));
  } else {
    fs.mkdirSync(path.join(__dirname, '../data'), { recursive: true });
  }
} catch (err) {
  console.error('[AI] Gagal membaca cache embedding:', err.message);
}

function saveEmbeddingsCache() {
  try {
    fs.writeFileSync(EMBEDDINGS_FILE, JSON.stringify(embeddingsCache));
  } catch (err) {
    console.error('[AI] Gagal menyimpan cache embedding:', err.message);
  }
}

/**
 * [RAG] Menghitung Vektor Embedding untuk teks
 */
async function generateEmbedding(text) {
  try {
    const response = await genAI.models.embedContent({
      model: 'text-embedding-004',
      contents: text
    });
    return response.embeddings[0].values;
  } catch (err) {
    console.error('[AI] Gagal generate embedding:', err.message);
    return null;
  }
}

/**
 * Menghitung kemiripan dua vektor (Cosine Similarity)
 */
function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * [VISION] Analisa gambar menggunakan Gemini Vision API.
 * Gratis — menggunakan GOOGLE_AI_KEY yang sudah ada di .env
 *
 * @param {string} base64Data - Gambar dalam format Base64 (sudah dikompres)
 * @param {string} mimeType   - Jenis MIME gambar ('image/jpeg', 'image/png', dll)
 * @returns {Promise<string>} - Deskripsi teks hasil analisa, atau pesan error
 */
async function analyzeImageWithGemini(base64Data, mimeType = 'image/jpeg') {
  try {
    const model = process.env.GOOGLE_AI_MODEL || 'gemini-2.5-flash';

    const prompt = `Kamu adalah asisten analisis visual untuk Layanan Pelanggan.

Analisa gambar yang dikirim pelanggan ini dan berikan deskripsi singkat dan jelas dalam Bahasa Indonesia.
Fokus pada hal-hal yang relevan dengan konteks layanan pelanggan, seperti:
- Kode error atau pesan kesalahan pada layar perangkat
- Kondisi fisik perangkat atau infrastruktur
- Struk/bukti pembayaran atau dokumen
- Kerusakan atau masalah yang perlu ditangani

Jika gambar tidak relevan dengan layanan pelanggan, sebutkan bahwa gambar tersebut tidak relevan.

Berikan deskripsi dalam 1-3 kalimat singkat dan informatif.`;

    const response = await genAI.models.generateContent({
      model,
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType,
                data: base64Data
              }
            }
          ]
        }
      ]
    });

    const text = response.candidates?.[0]?.content?.parts?.[0]?.text || '';
    console.log(`[Vision] ✅ Gemini Vision berhasil analisa gambar: "${text.substring(0, 80)}..."`);
    return text.trim();
  } catch (err) {
    console.error('[Vision] ❌ Gemini Vision gagal:', err.message);
    return 'Gambar diterima. Silakan deskripsikan kondisi yang Anda alami agar kami dapat membantu dengan lebih baik.';
  }
}

/**
 * Cari jawaban statis berdasarkan keyword (dipakai saat AI down/tidak ada API key)
 * @param {string} message - Pesan dari customer
 * @param {import('@prisma/client').PrismaClient} prisma
 * @returns {Promise<string|null>} - Jawaban statis atau null jika tidak ditemukan
 */
async function findAiAnswer(message, prisma) {
  try {
    const knowledges = await prisma.aiKnowledge.findMany({
      where: { isActive: true }
    });

    const lowerMsg = message.toLowerCase();

    for (const k of knowledges) {
      const keywords = k.question.toLowerCase().split(/[,;|\s]+/).map(s => s.trim());
      const matched = keywords.some(kw => kw.length >= 4 && lowerMsg.includes(kw));
      if (matched) {
        return k.answer;
      }
    }

    return null;
  } catch (err) {
    console.error('[AI] Error finding answer:', err);
    return null;
  }
}

/**
 * [RAG] Cari semua entri AiKnowledge yang relevan dengan pesan customer.
 * Hasilnya disuntikkan ke prompt AI sebagai "grounding context" agar AI
 * tidak halusinasi — hanya menjawab berdasarkan data resmi di DB.
 *
 * @param {string} message - Pesan dari customer
 * @param {import('@prisma/client').PrismaClient} prisma
 * @returns {Promise<Array<{question: string, answer: string}>>} - Array knowledge yang cocok
 */
async function findRelevantKnowledge(message, prisma) {
  try {
    const knowledges = await prisma.aiKnowledge.findMany({
      where: { isActive: true },
      select: { id: true, question: true, answer: true }
    });

    if (knowledges.length === 0) return [];

    // Hitung embedding untuk pesan customer
    const queryEmbedding = await generateEmbedding(message);
    if (!queryEmbedding) {
      // Fallback ke keyword jika embedding gagal
      const lowerMsg = message.toLowerCase();
      return knowledges.filter(k => {
        const keywords = k.question.toLowerCase().split(/[,;|\s]+/).map(s => s.trim());
        return keywords.some(kw => kw.length >= 4 && lowerMsg.includes(kw));
      });
    }

    const scoredKnowledges = [];
    let cacheUpdated = false;

    // Hitung similarity untuk setiap knowledge
    for (const k of knowledges) {
      // Dapatkan embedding untuk knowledge (dari cache atau generate baru)
      let kbEmbedding = embeddingsCache[k.id];
      if (!kbEmbedding) {
        kbEmbedding = await generateEmbedding(`${k.question} - ${k.answer}`);
        if (kbEmbedding) {
          embeddingsCache[k.id] = kbEmbedding;
          cacheUpdated = true;
        }
      }

      if (kbEmbedding) {
        const score = cosineSimilarity(queryEmbedding, kbEmbedding);
        if (score > 0.6) { // Threshold similarity
          scoredKnowledges.push({ ...k, score });
        }
      }
    }

    if (cacheUpdated) saveEmbeddingsCache();

    // Urutkan berdasarkan similarity tertinggi dan ambil top 3
    scoredKnowledges.sort((a, b) => b.score - a.score);
    const topRelevant = scoredKnowledges.slice(0, 3);

    console.log(`[RAG-Semantic] Ditemukan ${topRelevant.length} knowledge relevan.`);
    return topRelevant;
  } catch (err) {
    console.error('[AI] Error finding relevant knowledge (Semantic):', err);
    return [];
  }
}

module.exports = { findAiAnswer, findRelevantKnowledge, analyzeImageWithGemini, generateEmbedding, cosineSimilarity };

