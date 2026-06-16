const router  = require('express').Router();
const bcrypt   = require('bcrypt');
const jwt      = require('jsonwebtoken');
const { authMiddleware, loginLimiter, registerLimiter } = require('../middleware/auth.middleware');

// POST /api/auth/login — dengan rate limiter
router.post('/login', loginLimiter, async (req, res) => {
  const { username, password } = req.body;
  const prisma = req.prisma;

  if (!username || !password)
    return res.status(400).json({ success: false, message: 'Username dan password wajib diisi.' });

  try {
    const admin = await prisma.admin.findUnique({ where: { username } });
    if (!admin) {
      return res.status(401).json({ success: false, message: 'Username atau Password salah!' });
    }

    const valid = await bcrypt.compare(password, admin.password);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Username atau Password salah!' });
    }

    // Cek apakah akun sudah disetujui oleh Superadmin
    if (!admin.isRegistered) {
      return res.status(403).json({
        success: false,
        message: 'Akun Anda belum disetujui oleh Superadmin. Silakan hubungi administrator.'
      });
    }

    // Login sukses
    const token = jwt.sign(
      { nomorPegawai: admin.nomorPegawai, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict', // Mengubah 'lax' menjadi 'strict' untuk mencegah CSRF
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });

    // Broadcast ke semua client bahwa akun ini baru saja login dari perangkat lain
    // Digunakan untuk memunculkan peringatan multi-login di device lain
    req.io.emit('admin_multi_login', {
      nomorPegawai: admin.nomorPegawai,
      name:         admin.name,
      loginAt:      new Date().toISOString()
    });

    return res.json({
      success: true,
      user: {
        id:           admin.nomorPegawai,
        nomorPegawai: admin.nomorPegawai,
        name:         admin.name,
        username:     admin.username,
        email:        admin.email,
        bagian:       admin.bagian,
        role:         admin.role
      }
    });
  } catch (err) {
    console.error('[Auth] Login error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// POST /api/auth/register — akun baru menunggu approval Superadmin (dengan rate limiter)
router.post('/register', registerLimiter, async (req, res) => {
  let { nama, nip, bagian, email, username, password } = req.body;
  const prisma = req.prisma;

  if (!nama || !nip || !username || !password || !email)
    return res.status(400).json({ success: false, error: 'Semua field wajib diisi (termasuk email).' });

  // ─── Input Sanitization ───
  const sanitize = (str) => String(str).trim().replace(/<[^>]*>/g, ''); // Strip HTML tags
  nama     = sanitize(nama);
  nip      = sanitize(nip);
  username = sanitize(username);
  email    = email ? sanitize(email) : '';
  bagian   = bagian ? sanitize(bagian) : 'CS';

  // ─── Validation ───
  if (!/^\d{4,20}$/.test(nip))
    return res.status(400).json({ success: false, error: 'NIP harus berupa angka (4-20 digit).' });
  if (username.length < 3 || username.length > 30)
    return res.status(400).json({ success: false, error: 'Username harus 3-30 karakter.' });
  if (password.length < 6 || password.length > 100)
    return res.status(400).json({ success: false, error: 'Password harus 6-100 karakter.' });
  if (nama.length > 100)
    return res.status(400).json({ success: false, error: 'Nama terlalu panjang (maks 100 karakter).' });

  // Validasi format email
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ success: false, error: 'Format email tidak valid.' });

  try {
    const exists = await prisma.admin.findFirst({
      where: { OR: [{ username }, { nomorPegawai: nip }, { email }] }
    });

    if (exists) {
      if (exists.nomorPegawai === nip) return res.status(400).json({ success: false, error: 'NIP ini sudah digunakan oleh pegawai lain (1 NIP hanya untuk 1 akun).' });
      if (exists.username === username) return res.status(400).json({ success: false, error: 'Username ini sudah terpakai, silakan gunakan yang lain.' });
      if (email && exists.email === email) return res.status(400).json({ success: false, error: 'Email ini sudah terdaftar di sistem.' });
      return res.status(400).json({ success: false, error: 'Data registrasi sudah terdaftar!' });
    }

    const hashed = await bcrypt.hash(password, 10);

    // Cek apakah ini user pertama di sistem → otomatis jadi SUPERADMIN aktif
    const totalAdmins = await prisma.admin.count();
    const isFirstUser = totalAdmins === 0;

    await prisma.admin.create({
      data: {
        nomorPegawai: nip,
        email,
        username,
        password:     hashed,
        name:         nama,
        bagian:       bagian || 'CS',
        role:         isFirstUser ? 'SUPERADMIN' : 'STAFF',
        isRegistered: isFirstUser ? true : false // User pertama langsung aktif
      }
    });

    const message = isFirstUser
      ? 'Anda terdaftar sebagai Superadmin pertama. Silakan login.'
      : 'Registrasi berhasil! Akun Anda menunggu persetujuan Superadmin.';

    return res.json({ success: true, message, isFirstUser });
  } catch (err) {
    console.error('[Auth] Register error:', err);
    return res.status(500).json({ success: false, error: 'Server error.' });
  }
});

// GET /api/auth/me — verifikasi role dari database (anti manipulasi localStorage)
router.get('/me', authMiddleware, async (req, res) => {
  const prisma = req.prisma;
  try {
    const admin = await prisma.admin.findUnique({
      where: { nomorPegawai: req.user.nomorPegawai },
      select: {
        nomorPegawai: true,
        name:         true,
        username:     true,
        email:        true,
        bagian:       true,
        role:         true,
        isRegistered: true
      }
    });

    if (!admin)
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });

    return res.json({ success: true, user: admin });
  } catch (err) {
    console.error('[Auth] /me error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// POST /api/auth/logout — menghapus cookie token
router.post('/logout', (req, res) => {
  // Kirimkan options yang sama persis dengan saat set cookie agar browser benar-benar menghapusnya
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  });
  return res.json({ success: true, message: 'Logged out' });
});

module.exports = router;
