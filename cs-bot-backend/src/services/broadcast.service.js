/**
 * Broadcast Service — CS-Bot
 * 
 * Mengirim pesan massal ke pelanggan yang sudah pernah chat (Customer di DB).
 * Dilengkapi safeguard anti-ban WhatsApp:
 *   - Jeda 10–15 detik ACAK antar setiap pesan
 *   - Maksimal 50 penerima per sesi broadcast
 *   - Hanya kirim ke nomor yang sudah ada di tabel Customer (sudah kenal bot)
 */

const { sendMessageToCustomer } = require('./whatsapp.service');

// ─── Konstanta Anti-Ban ───────────────────────────────────────────────────────
const MIN_DELAY_MS  = 10_000; // Jeda minimum antar pesan (10 detik)
const MAX_DELAY_MS  = 15_000; // Jeda maksimum antar pesan (15 detik)
const MAX_RECIPIENTS = 50;    // Batas aman penerima per sesi

// ─── Helper: Generate ID Broadcast yang Mudah Dibaca ────────────────────────
// Format: BCAST-YYYYMMDD-HHMMSS-XXXX (waktu WIB / UTC+7)
// Contoh: BCAST-20260518-143022-C9E3
function generateBroadcastId() {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const Y   = wib.getUTCFullYear();
  const M   = String(wib.getUTCMonth() + 1).padStart(2, '0');
  const D   = String(wib.getUTCDate()).padStart(2, '0');
  const h   = String(wib.getUTCHours()).padStart(2, '0');
  const m   = String(wib.getUTCMinutes()).padStart(2, '0');
  const s   = String(wib.getUTCSeconds()).padStart(2, '0');
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `BCAST-${Y}${M}${D}-${h}${m}${s}-${rnd}`;
}

/** Jeda acak antara MIN_DELAY dan MAX_DELAY untuk menghindari pola bot */
function randomDelay() {
  const ms = Math.floor(Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS + 1)) + MIN_DELAY_MS;
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Kirim pesan broadcast ke semua customer di database.
 * Update progress secara real-time via Socket.IO.
 *
 * @param {object} opts
 * @param {number}   opts.knowledgeId  - ID AiKnowledge yang dibroadcast
 * @param {string}   opts.message      - Teks pesan yang akan dikirim
 * @param {object}   opts.prisma       - Prisma Client
 * @param {object}   opts.io           - Socket.IO instance untuk live progress
 * @returns {Promise<{broadcastId: number, totalSent: number, totalFailed: number}>}
 */
async function sendBroadcast({ knowledgeId, message, prisma, io }) {
  // 1. Ambil semua customer yang pernah chat (sudah kenal bot → aman)
  const customers = await prisma.customer.findMany({
    select: { whatsappNumber: true, name: true },
    take: MAX_RECIPIENTS
  });

  const totalTarget = customers.length;

  // 2. Buat record Broadcast baru di DB
  const broadcast = await prisma.broadcast.create({
    data: {
      id:          generateBroadcastId(), // ← BCAST-20260518-143022-C9E3
      knowledgeId,
      status:      'SENDING',
      totalTarget,
      startedAt:   new Date()
    }
  });

  // 3. Update knowledge → tandai sudah dibroadcast
  await prisma.aiKnowledge.update({
    where: { id: knowledgeId },
    data:  { isBroadcast: true, broadcastSentAt: new Date() }
  });

  // Emit event start ke dashboard
  io?.emit('broadcast_started', {
    broadcastId:  broadcast.id,
    totalTarget,
    message:      message.substring(0, 60) + '...'
  });

  let totalSent   = 0;
  let totalFailed = 0;

  // 4. Kirim pesan satu per satu dengan jeda acak
  for (let i = 0; i < customers.length; i++) {
    const customer = customers[i];

    try {
      await sendMessageToCustomer(customer.whatsappNumber, message);
      totalSent++;
      console.log(`[Broadcast] ✅ (${totalSent}/${totalTarget}) Terkirim ke: ${customer.name || customer.whatsappNumber}`);
    } catch (err) {
      totalFailed++;
      console.error(`[Broadcast] ❌ Gagal ke ${customer.whatsappNumber}: ${err.message}`);
    }

    // Emit progress real-time ke dashboard
    io?.emit('broadcast_progress', {
      broadcastId: broadcast.id,
      current:     i + 1,
      totalTarget,
      totalSent,
      totalFailed,
      lastNumber:  customer.whatsappNumber
    });

    // Jeda acak (kecuali setelah pesan terakhir)
    if (i < customers.length - 1) {
      const delaySec = Math.floor(Math.random() * ((MAX_DELAY_MS - MIN_DELAY_MS) / 1000 + 1)) + (MIN_DELAY_MS / 1000);
      console.log(`[Broadcast] ⏳ Jeda ${delaySec}s sebelum pesan berikutnya...`);
      await randomDelay();
    }
  }

  // 5. Update record Broadcast → DONE
  await prisma.broadcast.update({
    where: { id: broadcast.id },
    data: {
      status:      'DONE',
      totalSent,
      totalFailed,
      finishedAt:  new Date()
    }
  });

  // Emit event selesai ke dashboard
  io?.emit('broadcast_finished', {
    broadcastId: broadcast.id,
    totalSent,
    totalFailed,
    totalTarget
  });

  console.log(`[Broadcast] 🎉 Selesai! ${totalSent}/${totalTarget} terkirim, ${totalFailed} gagal.`);
  return { broadcastId: broadcast.id, totalSent, totalFailed };
}

/**
 * Ambil riwayat broadcast beserta detail knowledge-nya.
 * @param {object} prisma
 * @returns {Promise<Array>}
 */
async function getBroadcastHistory(prisma) {
  return prisma.broadcast.findMany({
    orderBy: { createdAt: 'desc' },
    take: 20,
    include: {
      knowledge: {
        select: { question: true, answer: true }
      }
    }
  });
}

module.exports = { sendBroadcast, getBroadcastHistory };
