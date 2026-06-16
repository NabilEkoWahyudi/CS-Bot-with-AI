<template>
  <div class="min-h-screen font-sans">
    <!-- Auth Pages (Login/Register) — tanpa sidebar -->
    <div v-if="isAuthPage">
      <RouterView />
    </div>

    <!-- Main Layout — dengan sidebar -->
    <div v-else class="flex min-h-screen">
      
      <!-- Mobile overlay -->
      <div 
        v-if="isSidebarOpen" 
        @click="isSidebarOpen = false" 
        class="fixed inset-0 bg-black/50 z-40 md:hidden animate-fade-overlay"
      ></div>

      <!-- ═══ SIDEBAR ═══ -->
      <aside 
        :class="[
          'fixed inset-y-0 left-0 w-56 bg-[#008996] text-white shadow-xl flex flex-col z-50 transition-transform duration-300 ease-in-out',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        ]"
      >
        <!-- Logo -->
        <div class="px-6 py-5 border-b border-white/10 flex justify-between items-center">
          <span class="uppercase tracking-widest font-black text-xs">SIM CS-BOT</span>
          <button @click="isSidebarOpen = false" class="md:hidden text-white/60">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        <!-- Nav Links -->
        <nav class="flex-1 mt-2 overflow-y-auto">
          <router-link to="/" @click="isSidebarOpen = false" 
            :class="['flex items-center gap-3 px-6 py-3.5 text-sm font-medium border-l-3 transition-all', route.path === '/' ? 'bg-white/15 border-white text-white' : 'border-transparent text-white/80 hover:bg-white/10 hover:text-white']">
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
            Beranda
          </router-link>

          <div class="px-6 py-3 text-[9px] text-white/40 font-bold uppercase tracking-widest mt-3">Monitoring</div>
          
          <router-link to="/monitor" @click="isSidebarOpen = false"
            :class="['flex items-center gap-3 px-6 py-3.5 text-sm font-medium border-l-3 transition-all', route.path === '/monitor' ? 'bg-white/15 border-white text-white' : 'border-transparent text-white/80 hover:bg-white/10 hover:text-white']">
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
            Antrian Chat
          </router-link>
          
          <router-link to="/archive" @click="isSidebarOpen = false"
            :class="['flex items-center gap-3 px-6 py-3.5 text-sm font-medium border-l-3 transition-all', route.path === '/archive' ? 'bg-white/15 border-white text-white' : 'border-transparent text-white/80 hover:bg-white/10 hover:text-white']">
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"></path></svg>
            Arsip Tiket
          </router-link>
          
          <router-link to="/performance" @click="isSidebarOpen = false"
            :class="['flex items-center gap-3 px-6 py-3.5 text-sm font-medium border-l-3 transition-all', route.path === '/performance' ? 'bg-white/15 border-white text-white' : 'border-transparent text-white/80 hover:bg-white/10 hover:text-white']">
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg>
            Performa Staf
          </router-link>

          <!-- Superadmin Tools -->
          <div v-if="userRole === 'SUPERADMIN'">
            <div class="px-6 py-3 text-[9px] text-white/30 font-bold uppercase tracking-widest mt-4 border-t border-white/5 pt-4">Admin Tools</div>
            
            <router-link to="/ai-settings" @click="isSidebarOpen = false"
              :class="['flex items-center gap-3 px-6 py-3.5 text-sm font-medium border-l-3 transition-all', route.path === '/ai-settings' ? 'bg-white/15 border-white text-white' : 'border-transparent text-white/80 hover:bg-white/10 hover:text-white']">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
              Pengaturan AI
            </router-link>
            
            <router-link to="/superadmin" @click="isSidebarOpen = false"
              :class="['flex items-center gap-3 px-6 py-3.5 text-sm font-medium border-l-3 transition-all', route.path === '/superadmin' ? 'bg-white/15 border-white text-white' : 'border-transparent text-white/80 hover:bg-white/10 hover:text-white']">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"></path></svg>
              Kelola User
            </router-link>
            
            <router-link to="/audit-log" @click="isSidebarOpen = false"
              :class="['flex items-center gap-3 px-6 py-3.5 text-sm font-medium border-l-3 transition-all', route.path === '/audit-log' ? 'bg-white/15 border-white text-white' : 'border-transparent text-white/80 hover:bg-white/10 hover:text-white']">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"></path></svg>
              Audit Trail
            </router-link>

          </div>
        </nav>

        <!-- Logout -->
        <div class="border-t border-white/10 mt-auto">
          <button @click="logout" class="w-full flex items-center gap-3 px-6 py-4 bg-[#007a86] hover:bg-red-500/80 transition-colors text-white text-sm font-medium">
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            Keluar Sistem
          </button>
        </div>
        
        <!-- Copyright -->
        <div class="bg-[#00707a] py-5 text-center">
          <p class="text-xs font-medium text-white/50">Copyright &copy; CS-Bot 2026</p>
        </div>
      </aside>

      <!-- ═══ MAIN CONTENT ═══ -->
      <main class="flex-1 flex flex-col min-w-0 md:ml-56">
        <!-- Header -->
        <header class="h-14 bg-white dark:bg-[#111c2e] shadow-sm flex items-center justify-between px-4 md:px-8 border-b border-slate-100 dark:border-slate-800 sticky top-0 z-30 transition-colors duration-300">
          <button @click="isSidebarOpen = true" class="md:hidden p-2 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"></path></svg>
          </button>

          <div class="flex items-center gap-3">
            <span class="text-sm font-bold text-slate-700 dark:text-slate-200">SIM CS-Bot</span>
          </div>
        </header>

        <!-- Page Content dengan transisi halus -->
        <div class="flex-1 overflow-x-hidden p-4 md:p-6 lg:p-8 bg-[#F4F7F9] dark:bg-[#0b1120] transition-colors duration-300">
          <RouterView v-slot="{ Component }">
            <Transition name="page" mode="out-in">
              <component :is="Component" />
            </Transition>
          </RouterView>
        </div>
      </main>
    </div>
  </div>

  <!-- ═══ NOTIFIKASI DETECTOR & WA STATUS (Global Toast) ═══ -->
  <Teleport to="body">
    <div class="fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none" style="max-width:340px">
      
      <!-- WA Connection Toast -->
      <Transition name="toast">
        <div v-if="waToastVisible"
             :class="[
               'pointer-events-auto w-full rounded-2xl shadow-2xl border p-4 flex gap-3 items-center',
               waConnected ? 'bg-green-50 border-green-200 dark:bg-green-900/80 dark:border-green-700' : 'bg-red-50 border-red-200 dark:bg-red-900/80 dark:border-red-700'
             ]">
          <div :class="['w-9 h-9 rounded-xl flex items-center justify-center shrink-0', waConnected ? 'bg-green-100 dark:bg-green-800' : 'bg-red-100 dark:bg-red-800']">
            <svg v-if="waConnected" class="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
            <svg v-else class="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </div>
          <div class="flex-1 min-w-0">
            <p :class="['text-xs font-bold uppercase tracking-wide', waConnected ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300']">
              {{ waConnected ? 'WhatsApp Terhubung' : 'WhatsApp Terputus' }}
            </p>
            <p class="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
              {{ waConnected ? 'Sistem siap mengirim/menerima pesan.' : 'Menunggu koneksi ke WhatsApp server...' }}
            </p>
          </div>
        </div>
      </Transition>

      <TransitionGroup name="toast">
        <div
          v-for="notif in notifications"
          :key="notif.id"
          :class="[
            'pointer-events-auto w-full rounded-2xl shadow-2xl border p-4 flex gap-3 items-start cursor-pointer select-none',
            notif.type === 'rage'
              ? 'bg-red-50 border-red-200 dark:bg-red-900/80 dark:border-red-700'
              : 'bg-blue-50 border-blue-200 dark:bg-blue-900/80 dark:border-blue-700'
          ]"
          @click="dismissNotif(notif.id)"
        >
          <!-- Icon -->
          <div :class="['w-9 h-9 rounded-xl flex items-center justify-center shrink-0', notif.type === 'rage' ? 'bg-red-100 dark:bg-red-800' : 'bg-blue-100 dark:bg-blue-800']">
            <svg v-if="notif.type === 'rage'" class="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>
            <svg v-else class="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><circle cx="12" cy="12" r="3"/></svg>
          </div>
          <!-- Content -->
          <div class="flex-1 min-w-0">
            <div class="flex justify-between items-start gap-2">
              <p :class="['text-xs font-bold uppercase tracking-wide', notif.type === 'rage' ? 'text-red-700 dark:text-red-300' : 'text-blue-700 dark:text-blue-300']">
                {{ notif.type === 'rage' ? 'Pelanggan Marah!' : 'Pertanyaan Teknis' }}
              </p>
              <span class="text-[9px] font-bold text-slate-400 shrink-0">{{ notif.timeStr }}</span>
            </div>
            <p class="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-0.5 truncate">{{ notif.customerName }}</p>
            <p class="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 italic">"{{ notif.preview }}"</p>
            <div class="flex flex-wrap gap-1 mt-1.5">
              <span
                v-for="word in notif.triggerWords.slice(0, 3)"
                :key="word"
                :class="['text-[8px] font-bold uppercase px-1.5 py-0.5 rounded-full border', notif.type === 'rage' ? 'bg-red-100 text-red-600 border-red-200' : 'bg-blue-100 text-blue-600 border-blue-200']">
                {{ word }}
              </span>
              <span v-if="notif.triggerWords.length > 3" class="text-[8px] font-bold text-slate-400">+{{ notif.triggerWords.length - 3 }}</span>
            </div>
          </div>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Swal from 'sweetalert2'
import { io } from 'socket.io-client'
import api from '@/api/axios'
import { useAuthStore } from '@/stores/auth.store'

// ─── Notifikasi Detector ────────────────────────────────────────────
const notifications = ref([]);
let notifCounter = 0;

function addNotif(type, data) {
  const id = ++notifCounter;
  const now = new Date();
  const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  notifications.value.unshift({ id, type, timeStr, ...data });
  // Auto-dismiss setelah 7 detik
  setTimeout(() => dismissNotif(id), 7000);
}

function dismissNotif(id) {
  notifications.value = notifications.value.filter(n => n.id !== id);
}
// ────────────────────────────────────────────────────────────────────

const route = useRoute()
const router = useRouter()
const isSidebarOpen = ref(false)
const waConnected = ref(false)
const waToastVisible = ref(false)
let waToastTimer = null

const showWaToast = (isConnected) => {
  waConnected.value = isConnected
  waToastVisible.value = true
  if (waToastTimer) clearTimeout(waToastTimer)
  waToastTimer = setTimeout(() => {
    waToastVisible.value = false
  }, 4000) // Tampil 4 detik lalu hilang
}

const userRole = ref('STAFF')
const sidebarUserName = ref('')
const sidebarUserBagian = ref('')

const isAuthPage = computed(() => route.name === 'login' || route.name === 'register')

const authStore = useAuthStore()

const syncRole = () => {
  const user = authStore.user
  if (user && Object.keys(user).length > 0) {
    const roleBersih = user.role ? user.role.replace(/\s/g, '').toUpperCase() : 'STAFF'
    userRole.value = roleBersih
    sidebarUserName.value = user.name || user.username || ''
    sidebarUserBagian.value = user.bagian || 'Umum'
  } else {
    userRole.value = 'STAFF'
    sidebarUserName.value = ''
    sidebarUserBagian.value = ''
  }
}

let authSocket = null;

onMounted(async () => {
  syncRole()
  
  // Cek inisial status WA
  try {
    const res = await api.get('/api/wa-status');
    waConnected.value = res.data.isConnected;
    // Sengaja tidak show toast saat pertama kali render (hanya mengubah flag internal)
  } catch (err) {
    console.error('Failed to get WA status', err);
  }

  const isLoggedIn = authStore.isLoggedIn
  if (isLoggedIn) {
    // ─── Verifikasi role dari server (anti manipulasi localStorage) ───
    try {
      const res = await api.get('/api/auth/me')
      if (res.data.success) {
        const serverUser = res.data.user
        const localUser = authStore.user

        // Jika role di localStorage BERBEDA dari database → paksa yang benar
        if (localUser.role !== serverUser.role) {
          authStore.login({ ...localUser, role: serverUser.role })
          userRole.value = serverUser.role.replace(/\s/g, '').toUpperCase()

          // Jika sedang di halaman superadmin tapi bukan superadmin
          if (route.meta?.requiresSuperadmin && serverUser.role !== 'SUPERADMIN') {
            Swal.fire({
              icon: 'error',
              title: 'Manipulasi Terdeteksi!',
              text: 'Role Anda telah dikembalikan sesuai database. Akses ditolak.',
              confirmButtonColor: '#d33'
            })
            router.push('/')
          }
        }
      }
    } catch (err) {
      // Token expired atau invalid → force logout
      authStore.logout()
      window.location.href = '/login'
      return
    }

    // ─── Socket Connection ───
    authSocket = io(import.meta.env.VITE_API_URL || 'http://localhost:3000', { withCredentials: true })

    authSocket.on('wa_ready', () => showWaToast(true));
    authSocket.on('wa_disconnected', () => showWaToast(false));

    // ─── Listener Rage & Technical Detector ─────────────────────────
    authSocket.on('rage_alert', (data) => {
      addNotif('rage', {
        customerName: data.customerName,
        preview:      data.preview,
        triggerWords: data.triggerWords,
        ticketId:     data.ticketId
      });
    });

    authSocket.on('technical_alert', (data) => {
      addNotif('technical', {
        customerName: data.customerName,
        preview:      data.preview,
        triggerWords: data.triggerWords,
        ticketId:     data.ticketId
      });
    });

    // ─── Listener: Multi-Login Warning ────────────────────────────────
    authSocket.on('admin_multi_login', (data) => {
      const currentUser = authStore.user;
      // Hanya tampilkan peringatan jika NIP yang login SAMA dengan akun ini
      if (currentUser?.id !== data.nomorPegawai) return;

      const loginTime = new Date(data.loginAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      Swal.fire({
        toast: true,
        position: 'top',
        icon: 'warning',
        iconColor: '#d97706',
        title: `Login Ganda Terdeteksi`,
        html: `Akun <b>${data.name}</b> baru saja login dari <b>perangkat lain</b> pada <b>${loginTime}</b>.<br><span style="font-size:11px;color:#6b7280">Jika bukan Anda, segera hubungi Superadmin.</span>`,
        showConfirmButton: false,
        timer: 12000,
        timerProgressBar: true,
        background: '#fffbeb',
        color: '#92400e',
        customClass: { popup: 'rounded-2xl shadow-2xl' }
      });
    });
    // ──────────────────────────────────────────────────────────────────
    
    const triggerAutoLogout = () => {
      Swal.fire({
        title: 'Koneksi Terputus!',
        text: 'Server utama mati atau perangkat Anda offline. Sesi akan diakhiri untuk perlindungan keamanan.',
        icon: 'error',
        showConfirmButton: false,
        timer: 4000,
        allowOutsideClick: false
      }).then(() => {
        authStore.logout()
        window.location.href = '/login'
      })
    }

    authSocket.on('disconnect', (reason) => {
      if (reason === 'io client disconnect') return;
      console.warn('[Socket] Terputus dari server:', reason);
      // triggerAutoLogout() dihapus sesuai permintaan
    })

    authSocket.on('connect_error', (error) => {
      console.error('[Socket] Kesalahan koneksi:', error.message);
      // triggerAutoLogout() dihapus sesuai permintaan
    })
  }
})

onUnmounted(() => {
  if (authSocket) authSocket.disconnect()
})

// Watch route changes: sinkronisasi role + cek akses tidak sah
watch(() => route.path, () => {
  syncRole()

  // Cek flag unauthorized dari router guard
  if (authStore.unauthorizedAccess) {
    authStore.setUnauthorized(false)
    Swal.fire({
      icon: 'error',
      title: 'Anda Bukan Admin!',
      html: '<p style="margin-top:8px">Halaman ini hanya dapat diakses oleh <b>Super Admin</b>. Hubungi atasan Anda jika memerlukan akses.</p>',
      confirmButtonText: 'Kembali',
      confirmButtonColor: '#008996'
    })
  }
})

const logout = () => {
  Swal.fire({
    title: 'Konfirmasi Keluar',
    text: "Sesi Anda akan berakhir",
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#008996',
    cancelButtonColor: '#d33',
    confirmButtonText: 'Ya, Keluar'
  }).then(async (result) => {
    if (result.isConfirmed) {
      if (authSocket) authSocket.disconnect()
      try {
        await api.post('/api/auth/logout')
      } catch (e) {
        console.error('Logout error', e)
      }
      authStore.logout()
      window.location.href = '/login'
    }
  })
}
</script>
