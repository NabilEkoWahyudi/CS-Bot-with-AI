const router = require('express').Router();
const bcrypt = require('bcrypt');
const { authMiddleware, superadminMiddleware } = require('../middleware/auth.middleware');

// ─── Helper: Generate ID Audit yang Mudah Dibaca ──────────────────────────────
// Format: AUDIT-YYYYMMDD-HHMMSS-XXXX (waktu WIB / UTC+7)
// Contoh: AUDIT-20260518-143022-A3F2
function generateAuditId() {
  const now = new Date();
  // Konversi ke WIB (UTC+7) agar ID mencerminkan waktu lokal tim IT
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const Y  = wib.getUTCFullYear();
  const M  = String(wib.getUTCMonth() + 1).padStart(2, '0');
  const D  = String(wib.getUTCDate()).padStart(2, '0');
  const h  = String(wib.getUTCHours()).padStart(2, '0');
  const m  = String(wib.getUTCMinutes()).padStart(2, '0');
  const s  = String(wib.getUTCSeconds()).padStart(2, '0');
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `AUDIT-${Y}${M}${D}-${h}${m}${s}-${rnd}`;
}

// ─── Helper: Catat ke Audit Log ───────────────────────────────────────────────
async function logAudit(prisma, action, actor, target, detail = null) {
  try {
    await prisma.auditLog.create({
      data: {
        id:         generateAuditId(), // ← ID mudah dibaca, misal: AUDIT-20260518-143022-A3F2
        action,
        actorNip:   actor.nomorPegawai,
        actorName:  actor.name,
        targetNip:  target.nomorPegawai || target.nip || '-',
        targetName: target.name || '-',
        detail
      }
    });
  } catch (logErr) {
    // Jangan biarkan kegagalan audit log menggagalkan operasi utama
    console.error('[Admin] Audit log error (non-fatal):', logErr.message);
  }
}

// GET /api/admin/users — semua admin (aktif)
router.get('/users', authMiddleware, superadminMiddleware, async (req, res) => {
  const prisma = req.prisma;
  try {
    const users = await prisma.admin.findMany({
      where: { isRegistered: true },
      select: {
        nomorPegawai: true,
        name: true,
        username: true,
        email: true,
        bagian: true,
        role: true,
        isRegistered: true,
        createdAt: true
      },
      orderBy: { createdAt: 'asc' }
    });
    return res.json(users);
  } catch (err) {
    return res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/admin/pending — daftar pendaftar yang menunggu persetujuan
router.get('/pending', authMiddleware, superadminMiddleware, async (req, res) => {
  const prisma = req.prisma;
  try {
    const pending = await prisma.admin.findMany({
      where: { isRegistered: false },
      select: {
        nomorPegawai: true,
        name: true,
        username: true,
        email: true,
        bagian: true,
        createdAt: true
      },
      orderBy: { createdAt: 'asc' }
    });
    return res.json(pending);
  } catch (err) {
    return res.status(500).json({ error: 'Server error.' });
  }
});

// PUT /api/admin/approve — setujui pendaftaran
router.put('/approve', authMiddleware, superadminMiddleware, async (req, res) => {
  const { targetNip } = req.body;
  const prisma = req.prisma;
  try {
    const target = await prisma.admin.update({
      where: { nomorPegawai: targetNip },
      data: { isRegistered: true }
    });

    const actor = await prisma.admin.findUnique({ where: { nomorPegawai: req.user.nomorPegawai } });
    await logAudit(prisma, 'APPROVE', actor, target, `Menyetujui pendaftaran ${target.username}`);

    req.io.emit('registration_approved', { nip: targetNip });
    return res.json({ success: true, message: `Akun ${target.name} telah disetujui.` });
  } catch (err) {
    console.error('[Admin] Approve error:', err);
    return res.status(500).json({ success: false, error: 'Gagal menyetujui akun.' });
  }
});

// DELETE /api/admin/reject — tolak pendaftaran (hapus record)
router.delete('/reject/:nip', authMiddleware, superadminMiddleware, async (req, res) => {
  const prisma = req.prisma;
  try {
    const target = await prisma.admin.findUnique({ where: { nomorPegawai: req.params.nip } });
    if (!target) return res.status(404).json({ error: 'User tidak ditemukan.' });

    const actor = await prisma.admin.findUnique({ where: { nomorPegawai: req.user.nomorPegawai } });
    await logAudit(prisma, 'REJECT', actor, target, `Menolak pendaftaran ${target.username}`);

    await prisma.admin.delete({ where: { nomorPegawai: req.params.nip } });
    return res.json({ success: true, message: `Pendaftaran ${target.name} ditolak.` });
  } catch (err) {
    console.error('[Admin] Reject error:', err);
    return res.status(500).json({ success: false, error: 'Gagal menolak pendaftaran.' });
  }
});

// PUT /api/admin/upgrade — promosi ke SUPERADMIN
router.put('/upgrade', authMiddleware, superadminMiddleware, async (req, res) => {
  const { targetUsername } = req.body;
  const prisma = req.prisma;
  try {
    const target = await prisma.admin.update({
      where: { username: targetUsername },
      data:  { role: 'SUPERADMIN' }
    });

    const actor = await prisma.admin.findUnique({ where: { nomorPegawai: req.user.nomorPegawai } });
    await logAudit(prisma, 'PROMOTE', actor, target, `Promosi ${targetUsername} → SUPERADMIN`);

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Gagal upgrade role.' });
  }
});

// PUT /api/admin/downgrade — turunkan ke STAFF
router.put('/downgrade', authMiddleware, superadminMiddleware, async (req, res) => {
  const { targetUsername } = req.body;
  const prisma = req.prisma;

  if (targetUsername === req.user.username) {
    return res.status(400).json({ success: false, error: 'Anda tidak dapat menurunkan jabatan (downgrade) diri sendiri.' });
  }

  try {
    const target = await prisma.admin.update({
      where: { username: targetUsername },
      data:  { role: 'STAFF' }
    });

    const actor = await prisma.admin.findUnique({ where: { nomorPegawai: req.user.nomorPegawai } });
    await logAudit(prisma, 'DEMOTE', actor, target, `Cabut otoritas ${targetUsername} → STAFF`);

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Gagal downgrade role.' });
  }
});

// PUT /api/admin/change-password — ganti password oleh superadmin
router.put('/change-password', authMiddleware, superadminMiddleware, async (req, res) => {
  const { targetUsername, newPassword } = req.body;
  const prisma = req.prisma;
  if (!newPassword || newPassword.length < 6)
    return res.status(400).json({ success: false, error: 'Password minimal 6 karakter.' });

  try {
    const hashed = await bcrypt.hash(newPassword, 10);
    const target = await prisma.admin.update({
      where: { username: targetUsername },
      data:  { password: hashed }
    });

    const actor = await prisma.admin.findUnique({ where: { nomorPegawai: req.user.nomorPegawai } });
    await logAudit(prisma, 'PASSWORD_CHANGE', actor, target, `Password ${targetUsername} diubah oleh Superadmin`);

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Gagal update password.' });
  }
});

// POST /api/admin/reset-password — reset ke password random (bukan hardcoded)
router.post('/reset-password', authMiddleware, superadminMiddleware, async (req, res) => {
  const { targetUsername } = req.body;
  const prisma = req.prisma;
  try {
    // Generate password random 10 karakter (aman, tidak hardcoded)
    const crypto = require('crypto');
    const newPassword = crypto.randomBytes(5).toString('hex'); // 10-char hex
    const hashed = await bcrypt.hash(newPassword, 10);
    const target = await prisma.admin.update({
      where: { username: targetUsername },
      data:  { password: hashed }
    });

    const actor = await prisma.admin.findUnique({ where: { nomorPegawai: req.user.nomorPegawai } });
    await logAudit(prisma, 'PASSWORD_CHANGE', actor, target, `Password ${targetUsername} direset ke password sementara`);

    // Kembalikan password sementara ke superadmin (hanya ditampilkan sekali)
    return res.json({ success: true, temporaryPassword: newPassword, message: `Password sementara untuk ${targetUsername} telah dibuat. Simpan dan berikan ke pengguna.` });
  } catch (err) {
    console.error('[Admin] Reset password error:', err);
    return res.status(500).json({ success: false, error: 'Gagal reset password.' });
  }
});

// DELETE /api/admin/users/:username — hapus akun
router.delete('/users/:username', authMiddleware, superadminMiddleware, async (req, res) => {
  const prisma = req.prisma;
  try {
    const target = await prisma.admin.findUnique({ where: { username: req.params.username } });
    if (!target) return res.status(404).json({ error: 'User tidak ditemukan.' });

    const actor = await prisma.admin.findUnique({ where: { nomorPegawai: req.user.nomorPegawai } });
    await logAudit(prisma, 'DELETE_USER', actor, target, `Menghapus akun ${req.params.username}`);

    await prisma.admin.delete({ where: { username: req.params.username } });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Gagal menghapus akun.' });
  }
});

// GET /api/admin/audit-log — riwayat aktivitas superadmin
router.get('/audit-log', authMiddleware, superadminMiddleware, async (req, res) => {
  const prisma = req.prisma;
  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200
    });
    return res.json(logs);
  } catch (err) {
    return res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
