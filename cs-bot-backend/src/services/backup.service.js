const { exec } = require('child_process');
const cron = require('node-cron');
const path = require('path');
const fs = require('fs');

const BACKUP_DIR = path.join(__dirname, '../../backups');

// Pastikan direktori backup ada
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

function runBackup() {
  const date = new Date();
  const timestamp = `${date.getFullYear()}${(date.getMonth() + 1).toString().padStart(2, '0')}${date.getDate().toString().padStart(2, '0')}_${date.getHours().toString().padStart(2, '0')}${date.getMinutes().toString().padStart(2, '0')}`;
  
  const fileName = `csbot_backup_${timestamp}.sql`;
  const filePath = path.join(BACKUP_DIR, fileName);
  
  // Ambil DATABASE_URL dari .env
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error('[Backup] Gagal: DATABASE_URL tidak ditemukan di .env');
    return;
  }

  console.log(`[Backup] Memulai backup database ke ${fileName}...`);

  // Eksekusi pg_dump (Catatan: pg_dump harus ada di PATH Windows/Server)
  exec(`pg_dump "${dbUrl}" -F c -f "${filePath}"`, (error, stdout, stderr) => {
    if (error) {
      console.error(`[Backup] Gagal melakukan backup: ${error.message}`);
      return;
    }
    console.log(`[Backup] ✅ Database berhasil dibackup ke: ${filePath}`);
    
    // Hapus backup lama (simpan 7 file terakhir saja)
    cleanOldBackups();
  });
}

function cleanOldBackups() {
  fs.readdir(BACKUP_DIR, (err, files) => {
    if (err) return console.error('[Backup] Gagal membaca direktori backup:', err);
    
    const sqlFiles = files
      .filter(f => f.startsWith('csbot_backup_') && f.endsWith('.sql'))
      .map(f => ({ name: f, path: path.join(BACKUP_DIR, f), time: fs.statSync(path.join(BACKUP_DIR, f)).mtime.getTime() }))
      .sort((a, b) => b.time - a.time); // Paling baru di atas

    // Hapus file yang lebih dari 7
    if (sqlFiles.length > 7) {
      const filesToDelete = sqlFiles.slice(7);
      filesToDelete.forEach(file => {
        fs.unlink(file.path, err => {
          if (err) console.error(`[Backup] Gagal menghapus backup lama ${file.name}:`, err);
          else console.log(`[Backup] Menghapus backup lama: ${file.name}`);
        });
      });
    }
  });
}

// Jadwalkan cron job setiap hari jam 03:00 pagi
function initBackupCron() {
  cron.schedule('0 3 * * *', () => {
    console.log('[Backup] Menjalankan jadwal backup otomatis...');
    runBackup();
  });
  console.log('[Backup] Cron job penjadwalan backup diaktifkan (03:00 AM tiap hari).');
}

module.exports = { initBackupCron, runBackup };
