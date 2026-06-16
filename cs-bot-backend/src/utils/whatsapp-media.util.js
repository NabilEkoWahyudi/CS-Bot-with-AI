const sharp = require('sharp');
const { analyzeImageWithGemini } = require('../services/ai.service');

/**
 * Proses media masuk dari pesan WhatsApp
 * Termasuk mendownload, kompresi gambar, dan analisa dengan Gemini AI
 * @param {object} msg Pesan dari whatsapp-web.js
 * @returns {Promise<{msgText: string, mediaResult: object|null}>}
 */
async function processIncomingMedia(msg) {
  let msgText = '[📷 Pelanggan mengirim gambar/media]';
  let mediaResult = null; // { base64, mimeType, analysis }

  try {
    const media = await msg.downloadMedia();
    if (media && media.data) {
      const mimeType = media.mimetype || 'image/jpeg';
      const isImage = mimeType.startsWith('image/');

      let compressedBase64 = media.data;

      // Kompres gambar menggunakan sharp (hanya untuk gambar)
      if (isImage) {
        try {
          const inputBuffer = Buffer.from(media.data, 'base64');
          const compressedBuffer = await sharp(inputBuffer)
            .resize({ width: 800, withoutEnlargement: true })
            .jpeg({ quality: 60 })
            .toBuffer();
          compressedBase64 = compressedBuffer.toString('base64');
          console.log(`[Media] 📦 Gambar dikompres: ${(media.data.length / 1024).toFixed(0)}KB → ${(compressedBase64.length / 1024).toFixed(0)}KB`);
        } catch (compressErr) {
          console.warn('[Media] ⚠️ Kompresi gagal, gunakan data asli:', compressErr.message);
          compressedBase64 = media.data;
        }
      }

      // Analisa gambar menggunakan Gemini Vision (hanya untuk gambar)
      let analysis = null;
      if (isImage) {
        analysis = await analyzeImageWithGemini(compressedBase64, 'image/jpeg');
        msgText = `[📷 Gambar] ${analysis}`;
      }

      mediaResult = {
        base64: compressedBase64,
        mimeType: isImage ? 'image' : (mimeType.startsWith('video/') ? 'video' : 'document'),
        analysis: analysis
      };
    }
  } catch (mediaErr) {
    console.error('[Media] ❌ Gagal download/proses media:', mediaErr.message);
  }

  return { msgText, mediaResult };
}

module.exports = { processIncomingMedia };
