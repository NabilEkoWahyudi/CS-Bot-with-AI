# CS-Bot: WhatsApp Customer Service Bot

CS-Bot adalah sistem Customer Service cerdas berbasis WhatsApp yang mengintegrasikan AI dengan tim CS manusia. Sistem ini melayani dan menjawab pertanyaan pelanggan secara otomatis, mengeksekusi layanan secara real-time, serta dilengkapi dashboard administrasi yang lengkap.

## 🌟 Fitur Utama
- **AI Auto-Responder**: Menjawab pertanyaan umum (FAQ) pelanggan otomatis. Terintegrasi dengan Google AI Studio (Gemini) dan OpenRouter.
- **Human Handoff (Eskalasi)**: Mengalihkan obrolan secara mulus ke agen CS apabila pelanggan membutuhkan penanganan khusus atau sistem mendeteksi keluhan (*Rage/Sentiment Detection*).
- **Dashboard Admin & Monitoring**: Panel manajemen untuk memantau tiket masuk, mengelola riwayat percakapan pelanggan, dan melihat performa staf (*response time*, dll) secara real-time melalui Socket.io.
- **WhatsApp Broadcast**: Fitur pengiriman pesan massal (pengumuman/promo) kepada pelanggan.
- **Manajemen Basis Pengetahuan (Knowledge Base)**: Ajarkan AI langsung dari dashboard agar AI semakin pintar menjawab pertanyaan seputar layanan Anda.
- **Sistem Pengarsipan**: Mengurangi beban server dengan memindahkan lampiran media percakapan lama ke database arsip secara otomatis menggunakan *Cron Job*.

## 🛠️ Tech Stack
- **Backend**: Node.js, Express.js, Prisma ORM, PostgreSQL, Socket.io, whatsapp-web.js (Puppeteer)
- **Frontend**: Vue 3, Vite, TailwindCSS, Pinia, ApexCharts (Chart visualisasi)

## 📁 Struktur Repositori
- `/cs-bot-backend`: *Source code* untuk server backend, AI controller, dan Client WhatsApp Web.
- `/cs-bot-frontend`: *Source code* antarmuka pengguna/dashboard admin.

## 🚀 Panduan Instalasi & Menjalankan

### Prasyarat
- Node.js (v18 atau lebih baru)
- PostgreSQL (v14 atau lebih baru)

### 1. Setup Backend
1. Masuk ke direktori backend:
   ```bash
   cd cs-bot-backend
   ```
2. Install semua *dependencies*:
   ```bash
   npm install
   ```
3. Konfigurasi Environtment:
   Salin `.env.example` menjadi `.env` lalu sesuaikan kredensial `DATABASE_URL`, JWT Secret, dan API Key AI (Google AI / OpenRouter).
4. Migrasi Schema Database:
   ```bash
   npx prisma db push
   ```
5. *(Opsional)* Seed data mockup untuk keperluan testing/demo:
   ```bash
   node prisma/seed-mockup.js
   ```
6. Jalankan Server:
   ```bash
   npm run dev
   ```

### 2. Setup Frontend
1. Buka tab terminal baru dan masuk ke direktori frontend:
   ```bash
   cd cs-bot-frontend
   ```
2. Install *dependencies*:
   ```bash
   npm install
   ```
3. Konfigurasi Environtment:
   Salin `.env.example` menjadi `.env`.
4. Jalankan Server Frontend:
   ```bash
   npm run dev
   ```
5. Akses dashboard di browser pada `http://localhost:5173`.

## 🔒 Catatan Keamanan
Agar sesi WhatsApp tetap aman, folder sesi aktif (`.wwebjs_auth/`), cache browser WhatsApp (`.wwebjs_cache/`), dan direktori `backups/` di backend telah dimasukkan ke dalam `.gitignore` dan **tidak boleh di-push** ke repositori ini untuk mencegah kebocoran sesi login (*session hijacking*).
