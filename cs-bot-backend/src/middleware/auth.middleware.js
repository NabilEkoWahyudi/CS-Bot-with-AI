const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');

// ─── JWT Auth Middleware (Via Cookies) ────────────────────────
const authMiddleware = (req, res, next) => {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({ message: 'Akses ditolak. Silakan login kembali.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { nomorPegawai, role }
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token tidak valid atau sudah expired.' });
  }
};

// ─── Superadmin Middleware (Verifikasi role dari DATABASE, bukan hanya JWT) ──
const superadminMiddleware = async (req, res, next) => {
  try {
    const admin = await req.prisma.admin.findUnique({
      where: { nomorPegawai: req.user.nomorPegawai },
      select: { role: true, isRegistered: true }
    });

    if (!admin || !admin.isRegistered) {
      return res.status(403).json({ message: 'Akun tidak aktif atau belum disetujui.' });
    }

    if (admin.role !== 'SUPERADMIN') {
      return res.status(403).json({ message: 'Akses ditolak. Hanya SUPERADMIN.' });
    }

    next();
  } catch (err) {
    console.error('[Auth] Superadmin check error:', err);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// ─── Login Rate Limiter (Express-Rate-Limit) ─────────────────
// Blokir 3 menit setelah 10 percobaan gagal beruntun.
// Catatan: Ini berjalan in-memory, tidak mensyaratkan instalasi Redis.
const loginLimiter = rateLimit({
  windowMs: 3 * 60 * 1000, // 3 menit
  max: 10, // Limit per IP to 10 requests per windowMs
  message: {
    success: false,
    message: 'Terlalu banyak percobaan login gagal. Silakan coba lagi setelah 3 menit.'
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// ─── Register Rate Limiter ─────────────────────────────────────
// Batasi 5 pendaftaran per IP per 1 jam untuk mencegah spam akun palsu.
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 jam
  max: 5,
  message: {
    success: false,
    error: 'Terlalu banyak permintaan pendaftaran dari IP Anda. Silakan coba lagi nanti.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Chat/Message Rate Limiter ─────────────────────────────────
// Batasi pengiriman pesan via API oleh admin (contoh: maks 60 pesan per menit).
const messageLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 menit
  max: 60,
  message: {
    success: false,
    error: 'Anda mengirim pesan terlalu cepat. Silakan tunggu sesaat.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── AI Rate Limiter ───────────────────────────────────────────
// Batasi permintaan AI untuk mencegah pengurasan kuota OpenRouter (Denial of Wallet).
const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 menit
  max: 30, // Maksimal 30 permintaan per 10 menit per IP
  message: {
    success: false,
    error: 'Terlalu banyak permintaan AI. Silakan tunggu beberapa menit untuk mencegah kelebihan beban.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});



module.exports = { 
  authMiddleware, 
  superadminMiddleware, 
  loginLimiter, 
  registerLimiter, 
  messageLimiter,
  aiLimiter
};
