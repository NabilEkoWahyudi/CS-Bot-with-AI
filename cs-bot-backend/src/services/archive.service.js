/**
 * archive.service.js — CS-Bot
 * Mengelola koneksi ke Database Arsip (csbot_archive) menggunakan pg (node-postgres).
 * 
 * Arsitektur:
 * - DB Utama (csbot)       : Menyimpan semua data aktif termasuk mediaData
 * - DB Arsip (csbot_archive): Menyimpan mediaData dari tiket CLOSED > 30 hari
 * 
 * Cron Job berjalan setiap malam pukul 02:00 WIB untuk memindahkan data.
 */

const { Pool } = require('pg');
const cron = require('node-cron');

// ─── Koneksi ke Database Arsip ──────────────────────────────────────────────
let archivePool = null;

function getArchivePool() {
  if (!archivePool) {
    archivePool = new Pool({ connectionString: process.env.ARCHIVE_DATABASE_URL });
    archivePool.on('error', (err) => {
      console.error('[Archive] Koneksi DB Arsip error:', err.message);
    });
  }
  return archivePool;
}

// ─── Inisialisasi Tabel di DB Arsip ─────────────────────────────────────────
async function initArchiveDb() {
  const pool = getArchivePool();
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS media_archive (
        id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        message_id     VARCHAR(255) NOT NULL UNIQUE,
        ticket_id      VARCHAR(255) NOT NULL,
        media_data     TEXT        NOT NULL,
        media_type     VARCHAR(50) NOT NULL,
        media_analysis TEXT,
        original_created_at TIMESTAMP,
        archived_at    TIMESTAMP   DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_media_archive_ticket
        ON media_archive(ticket_id);

      CREATE INDEX IF NOT EXISTS idx_media_archive_archived
        ON media_archive(archived_at);
    `);
    console.log('[Archive] ✅ Tabel media_archive siap di DB Arsip.');
  } catch (err) {
    console.error('[Archive] ❌ Gagal inisialisasi tabel arsip:', err.message);
    console.error('[Archive] Pastikan database csbot_archive sudah dibuat.');
  }
}

// ─── Fungsi: Arsipkan Media dari 1 Pesan ────────────────────────────────────
async function archiveMediaMessage(message) {
  const pool = getArchivePool();
  try {
    await pool.query(
      `INSERT INTO media_archive
         (message_id, ticket_id, media_data, media_type, media_analysis, original_created_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (message_id) DO NOTHING`,
      [
        message.id,
        message.ticketId,
        message.mediaData,
        message.mediaType,
        message.mediaAnalysis || null,
        message.createdAt
      ]
    );
    return true;
  } catch (err) {
    console.error('[Archive] ❌ Gagal arsipkan pesan:', message.id, err.message);
    return false;
  }
}

// ─── Fungsi: Ambil Media dari Arsip (untuk ditampilkan di Arsip Tiket) ───────
async function getArchivedMedia(messageId) {
  const pool = getArchivePool();
  try {
    const result = await pool.query(
      'SELECT * FROM media_archive WHERE message_id = $1',
      [messageId]
    );
    return result.rows[0] || null;
  } catch (err) {
    console.error('[Archive] ❌ Gagal ambil arsip media:', err.message);
    return null;
  }
}

// ─── Cron Job: Jalankan Setiap Malam Pukul 02:00 ────────────────────────────
/**
 * Logika:
 * 1. Cari semua Message yang memiliki mediaData dan berusia > 30 hari
 * 2. Pindahkan mediaData ke DB Arsip
 * 3. Hapus mediaData dari DB Utama (set ke null) agar DB utama tetap ringan
 * 4. Catat hasilnya di log
 */
function startArchiveCronJob(prisma) {
  // Format cron: '0 2 * * *' = setiap hari pukul 02:00
  cron.schedule('0 2 * * *', async () => {
    console.log('[Archive] ⏰ Cron Job Arsip dimulai...');

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    try {
      // Cari pesan dengan media yang berusia > 30 hari
      const oldMediaMessages = await prisma.message.findMany({
        where: {
          mediaData: { not: null },
          createdAt: { lt: thirtyDaysAgo }
        },
        select: {
          id: true,
          ticketId: true,
          mediaData: true,
          mediaType: true,
          mediaAnalysis: true,
          createdAt: true
        }
      });

      if (oldMediaMessages.length === 0) {
        console.log('[Archive] ✅ Tidak ada media lama yang perlu diarsipkan.');
        return;
      }

      console.log(`[Archive] 📦 Ditemukan ${oldMediaMessages.length} media untuk diarsipkan...`);

      let berhasil = 0;
      let gagal = 0;

      for (const msg of oldMediaMessages) {
        const archived = await archiveMediaMessage(msg);
        if (archived) {
          // Hapus mediaData dari DB Utama (set null), pertahankan teks & metadata
          await prisma.message.update({
            where: { id: msg.id },
            data: {
              mediaData: null,
              mediaAnalysis: msg.mediaAnalysis
                ? `[DIARSIPKAN] ${msg.mediaAnalysis}`
                : '[DIARSIPKAN] Media telah dipindahkan ke arsip.'
            }
          });
          berhasil++;
        } else {
          gagal++;
        }
      }

      console.log(`[Archive] ✅ Selesai. Berhasil: ${berhasil} | Gagal: ${gagal}`);
    } catch (err) {
      console.error('[Archive] ❌ Cron Job error:', err.message);
    }
  }, {
    timezone: 'Asia/Jakarta' // WIB
  });

  console.log('[Archive] ⏰ Cron Job Arsip Media terdaftar (setiap hari pukul 02:00 WIB).');
}

module.exports = {
  initArchiveDb,
  startArchiveCronJob,
  getArchivedMedia,
  archiveMediaMessage
};
