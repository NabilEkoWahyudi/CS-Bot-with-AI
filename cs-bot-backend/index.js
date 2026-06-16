require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const authRoutes    = require('./src/routes/auth.routes');
const chatRoutes    = require('./src/routes/chat.routes');
const adminRoutes   = require('./src/routes/admin.routes');
const aiRoutes      = require('./src/routes/ai.routes');
const statsRoutes   = require('./src/routes/stats.routes');
const ticketRoutes  = require('./src/routes/ticket.routes');

const { initWhatsApp, getWhatsAppStatus } = require('./src/services/whatsapp.service');
const { initArchiveDb, startArchiveCronJob } = require('./src/services/archive.service');
const { initBackupCron } = require('./src/services/backup.service');

const app    = express();
// Percayakan 1 layer reverse proxy (misal: NGINX / Cloudflare) agar rate limiter bisa membaca IP asli pengguna, bukan IP server proxy.
app.set('trust proxy', 1);
const server = http.createServer(app);

// ─── CORS & Socket.io (restrict ke frontend origin) ─────────
const ALLOWED_ORIGINS = [
  'http://localhost:5173',   // Vite dev
  'http://localhost:4173',   // Vite preview
  process.env.FRONTEND_URL || `http://localhost:${process.env.PORT || 3000}` // production
];

const io = new Server(server, {
  cors: { origin: ALLOWED_ORIGINS, methods: ['GET', 'POST', 'PUT', 'DELETE'], credentials: true }
});

const prisma = new PrismaClient();

// ─── Middleware ──────────────────────────────────────────────
// Security headers menggunakan helmet
app.use(helmet());

app.use(cors({ origin: ALLOWED_ORIGINS, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' })); // Dinaikkan dari 1mb → 10mb untuk menampung Base64 gambar

// Inject io & prisma ke request agar bisa diakses di routes
app.use((req, _res, next) => {
  req.io     = io;
  req.prisma = prisma;
  next();
});

// ─── Routes ─────────────────────────────────────────────────
app.use('/api/auth',    authRoutes);
app.use('/api/chats',   chatRoutes);
app.use('/api/admin',   adminRoutes);
app.use('/api/ai',      aiRoutes);
app.use('/api/stats',   statsRoutes);
app.use('/api/tickets', ticketRoutes);

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// WhatsApp diagnostik — akses di browser: http://localhost:3000/api/wa-status
app.get('/api/wa-status', async (_req, res) => {
  try {
    const status = await getWhatsAppStatus();
    res.json(status);
  } catch (err) {
    res.json({ connected: false, state: 'ERROR', error: err.message });
  }
});

// ─── [AKTIF] WhatsApp Web (via whatsapp-web.js + Puppeteer) ────────────────────
// Mode aktif saat ini. Tidak resmi, butuh scan QR Code.


// ─── Socket.io Authentication ──────────────────────────────────
io.use((socket, next) => {
  try {
    // Ambil token dari cookie handshake
    const cookieHeader = socket.handshake.headers.cookie;
    if (!cookieHeader) return next(new Error('Authentication error: No cookies'));
    
    // Parse cookie manual (karena socket.io tidak otomatis parse cookie string)
    const tokenCookie = cookieHeader.split(';').find(c => c.trim().startsWith('token='));
    if (!tokenCookie) return next(new Error('Authentication error: Token not found'));
    
    // Gunakan indexOf agar aman terhadap nilai JWT yang mengandung karakter '=' (base64 padding)
    const eqIdx = tokenCookie.indexOf('=');
    const token = tokenCookie.slice(eqIdx + 1).trim();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded;
    next();
  } catch (err) {
    next(new Error('Authentication error: Invalid token'));
  }
});

io.on('connection', (socket) => {
  console.log('[Socket] Client connected:', socket.id, '| User:', socket.user.nomorPegawai);
  
  socket.on('join_ticket', (ticketId) => {
    socket.join(`ticket-${ticketId}`);
    console.log(`[Socket] User ${socket.user.nomorPegawai} joined room: ticket-${ticketId}`);
  });

  socket.on('leave_ticket', (ticketId) => {
    socket.leave(`ticket-${ticketId}`);
    console.log(`[Socket] User ${socket.user.nomorPegawai} left room: ticket-${ticketId}`);
  });

  socket.on('disconnect', () => {
    console.log('[Socket] Client disconnected:', socket.id);
  });
});

// ─── Global Error Handler ──────────────────────────────────────
// Mencegah aplikasi mati (crash) jika ada error yang tidak tertangani
app.use((err, req, res, next) => {
  console.error('[Global Error]', err.stack);
  res.status(500).json({ 
    success: false, 
    error: 'Terjadi kesalahan fatal pada server.' 
  });
});

// ─── START SERVER ──────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
server.listen(PORT, async () => {
  console.log(`\n==============================================`);
  console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
  console.log(`==============================================\n`);
  
  // Inisialisasi WhatsApp saat server start
  await initWhatsApp(io, prisma);

  // Inisialisasi Database Arsip & Cron Job arsip otomatis
  await initArchiveDb();
  startArchiveCronJob(prisma);
  initBackupCron();
});
