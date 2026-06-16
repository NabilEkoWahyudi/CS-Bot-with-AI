const router = require('express').Router();
const { authMiddleware, superadminMiddleware, aiLimiter } = require('../middleware/auth.middleware');
const { sendBroadcast, getBroadcastHistory } = require('../services/broadcast.service');

// ─── Helper: Generate ID AI Knowledge yang Mudah Dibaca ────────────────
// Format: AI-YYYYMMDD-HHMMSS-XXXX (waktu WIB / UTC+7)
// Contoh: AI-20260518-143022-B7F1
function generateKnowledgeId() {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const Y   = wib.getUTCFullYear();
  const M   = String(wib.getUTCMonth() + 1).padStart(2, '0');
  const D   = String(wib.getUTCDate()).padStart(2, '0');
  const h   = String(wib.getUTCHours()).padStart(2, '0');
  const m   = String(wib.getUTCMinutes()).padStart(2, '0');
  const s   = String(wib.getUTCSeconds()).padStart(2, '0');
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `AI-${Y}${M}${D}-${h}${m}${s}-${rnd}`;
}

// ═══════════════════════════════════════════════════════════
// AI KNOWLEDGE ENDPOINTS
// ═══════════════════════════════════════════════════════════

// GET /api/ai/knowledge
router.get('/knowledge', authMiddleware, async (req, res) => {
  const prisma = req.prisma;
  try {
    const data = await prisma.aiKnowledge.findMany({ orderBy: { id: 'asc' } });
    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/ai/knowledge
router.post('/knowledge', authMiddleware, superadminMiddleware, async (req, res) => {
  const { question, answer } = req.body;
  const prisma = req.prisma;
  if (!question || !answer)
    return res.status(400).json({ error: 'Question dan answer wajib diisi.' });
  try {
    const knowledge = await prisma.aiKnowledge.create({
      data: { id: generateKnowledgeId(), question, answer, isActive: true }
    });
    return res.status(201).json(knowledge);
  } catch (err) {
    return res.status(500).json({ error: 'Gagal menyimpan knowledge.' });
  }
});

// DELETE /api/ai/knowledge/:id
router.delete('/knowledge/:id', authMiddleware, superadminMiddleware, async (req, res) => {
  const prisma = req.prisma;
  try {
    await prisma.aiKnowledge.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: 'Gagal menghapus knowledge.' });
  }
});

// ═══════════════════════════════════════════════════════════
// BROADCAST ENDPOINTS
// ═══════════════════════════════════════════════════════════

// GET /api/ai/broadcast/customers — Preview daftar penerima sebelum broadcast
router.get('/broadcast/customers', authMiddleware, superadminMiddleware, async (req, res) => {
  const prisma = req.prisma;
  try {
    const customers = await prisma.customer.findMany({
      select: { whatsappNumber: true, name: true },
      take: 50
    });
    return res.json({ total: customers.length, customers });
  } catch (err) {
    return res.status(500).json({ error: 'Gagal mengambil daftar customer.' });
  }
});

// GET /api/ai/broadcast — Riwayat broadcast
router.get('/broadcast', authMiddleware, superadminMiddleware, async (req, res) => {
  const prisma = req.prisma;
  try {
    const history = await getBroadcastHistory(prisma);
    return res.json(history);
  } catch (err) {
    return res.status(500).json({ error: 'Gagal mengambil riwayat broadcast.' });
  }
});

// POST /api/ai/broadcast — Trigger kirim broadcast ke semua customer
// Berjalan ASYNC di background — langsung balas 202 agar frontend tidak timeout
router.post('/broadcast', authMiddleware, superadminMiddleware, async (req, res) => {
  const { knowledgeId } = req.body;
  const prisma = req.prisma;
  const io     = req.io;

  if (!knowledgeId)
    return res.status(400).json({ error: 'knowledgeId wajib diisi.' });

  try {
    const knowledge = await prisma.aiKnowledge.findUnique({
      where: { id: req.body.knowledgeId }
    });

    if (!knowledge)
      return res.status(404).json({ error: 'Knowledge tidak ditemukan.' });

    // Cek apakah ada broadcast yang sedang berjalan
    const running = await prisma.broadcast.findFirst({ where: { status: 'SENDING' } });
    if (running)
      return res.status(409).json({ error: 'Ada broadcast yang sedang berjalan. Tunggu hingga selesai.' });

    // Langsung balas 202 — proses jalan di background
    res.status(202).json({
      success: true,
      message: 'Broadcast dimulai. Pantau progress di riwayat broadcast.',
      preview: knowledge.answer.substring(0, 80) + '...'
    });

    // Jalankan di background (tidak blocking response)
    sendBroadcast({
      knowledgeId: knowledge.id,
      message:     `📢 *Pengumuman*\n\n${knowledge.answer}\n\n_Pesan ini dikirim otomatis oleh Sistem CS-Bot._`,
      prisma,
      io
    }).catch(err => console.error('[Broadcast] Error background:', err.message));

  } catch (err) {
    console.error('[Broadcast] Error:', err);
    return res.status(500).json({ error: 'Gagal memulai broadcast.' });
  }
});

// ═══════════════════════════════════════════════════════════
// OPENROUTER AI ENDPOINTS
// ═══════════════════════════════════════════════════════════

const { askAI } = require('../services/openrouter.service');

// POST /api/ai/chat — Tanya AI (via OpenRouter, fallback ke lokal)
router.post('/chat', authMiddleware, aiLimiter, async (req, res) => {
  const prisma = req.prisma;
  const { question, history } = req.body;

  if (!question || typeof question !== 'string' || question.trim().length === 0)
    return res.status(400).json({ error: 'Pertanyaan tidak boleh kosong.' });

  if (question.length > 1000)
    return res.status(400).json({ error: 'Pertanyaan terlalu panjang (maks 1000 karakter).' });

  try {
    const aiReply = await askAI(question.trim(), history || []);

    if (aiReply) {
      return res.json({
        success: true,
        answer: aiReply,
        source: 'openrouter',
        model: process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-exp:free'
      });
    }

    // Fallback: cari di AiKnowledge lokal (termasuk data broadcast)
    const keywords = question.toLowerCase().split(/\s+/).slice(0, 15);
    const allKnowledge = await prisma.aiKnowledge.findMany({ where: { isActive: true } });

    let bestMatch = null;
    let bestScore = 0;

    for (const k of allKnowledge) {
      const qLower = k.question.toLowerCase();
      let score = 0;
      for (const word of keywords) {
        if (word.length > 2 && qLower.includes(word)) score++;
      }
      if (score > bestScore) { bestScore = score; bestMatch = k; }
    }

    if (bestMatch && bestScore >= 2) {
      return res.json({
        success: true,
        answer: bestMatch.answer,
        source: 'local_knowledge',
        matchedQuestion: bestMatch.question
      });
    }

    return res.json({
      success: false,
      answer: 'Maaf, saya belum memiliki informasi yang sesuai. Silakan hubungi staff kami untuk bantuan lebih lanjut.',
      source: 'none'
    });

  } catch (err) {
    console.error('[AI] Chat error:', err);
    return res.status(500).json({ error: 'Gagal memproses pertanyaan.' });
  }
});

// GET /api/ai/status
router.get('/status', authMiddleware, async (req, res) => {
  const hasKey = !!process.env.OPENROUTER_API_KEY;
  const model  = process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-exp:free';
  return res.json({ openrouter: { configured: hasKey, model: hasKey ? model : null } });
});

module.exports = router;
