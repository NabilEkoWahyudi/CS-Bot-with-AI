<template>
  <div class="min-h-screen flex items-center justify-center bg-[#008996] p-4 md:p-10 font-sans relative">
    
    <div class="absolute inset-0 bg-[#005c65]/60 backdrop-blur-[2px]"></div>

    <div class="max-w-md w-full bg-white/95 backdrop-blur-md rounded-3xl shadow-2xl overflow-hidden relative z-10 border border-white/20 animate-scale-in">
      <div class="h-2 bg-[#008996]"></div>
      
      <div class="p-10">
        <div class="flex justify-center mb-6">
          <div class="w-14 h-14 bg-[#008996] rounded-2xl flex items-center justify-center shadow-lg">
            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
          </div>
        </div>
        <h2 class="text-center text-sm font-bold text-slate-800 mb-2 uppercase tracking-[0.2em]">Akses Internal</h2>
        <p class="text-center text-[10px] text-slate-400 font-bold uppercase mb-8 tracking-wide">Sistem Monitoring CS-Bot</p>
        
        <form @submit.prevent="handleLogin" class="space-y-5">
          <div>
            <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1 ml-1">Username Staff</label>
            <input v-model.trim="loginForm.username" type="text" placeholder="Masukkan Username" 
              class="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm focus:ring-2 focus:ring-[#008996]/20 focus:border-[#008996] transition-all" required />
          </div>
          
          <div>
            <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1 ml-1">Password</label>
            <input v-model.trim="loginForm.password" type="password" placeholder="••••••••" 
              class="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm focus:ring-2 focus:ring-[#008996]/20 focus:border-[#008996] transition-all" required />
          </div>

          <button type="submit" :disabled="isLoading" class="w-full py-4 bg-[#008996] text-white font-bold rounded-xl uppercase tracking-wide text-[10px] shadow-lg hover:bg-[#00707a] transform active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
            <span v-if="isLoading">Memproses...</span>
            <span v-else>Masuk ke Dashboard</span>
          </button>

          <div class="text-center mt-6">
            <p class="text-xs text-slate-400">
            Belum Punya Akun <router-link to="/register" class="text-[#008996] font-bold hover:underline">Daftar Disini</router-link>
          </p>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import Swal from 'sweetalert2'
import api from '@/api/axios'
import { useAuthStore } from '@/stores/auth.store'

const router = useRouter()
const authStore = useAuthStore()
const isLoading = ref(false)

const loginForm = ref({
  username: '',
  password: ''
})

const handleLogin = async () => {
  if (!loginForm.value.username || !loginForm.value.password) {
    Swal.fire({
      title: 'Data Tidak Lengkap',
      text: 'Silahkan isi username dan password Anda terlebih dahulu',
      icon: 'warning',
      confirmButtonColor: '#008996'
    })
    return
  }

  isLoading.value = true

  try {
    const response = await api.post('/api/auth/login', {
      username: loginForm.value.username,
      password: loginForm.value.password
    });

    if (response.data.success) {
      authStore.login(response.data.user);
      window.location.href = '/'; 
    }
  } catch (error) {
    console.error("Login Error:", error);
    
    // Rate limiter: terlalu banyak percobaan
    if (error.response?.status === 429) {
      Swal.fire({
        title: 'Terlalu Banyak Percobaan!',
        text: error.response.data.message,
        icon: 'warning',
        confirmButtonColor: '#f59e0b',
        confirmButtonText: 'Mengerti'
      });
      return;
    }

    // Akun belum disetujui
    if (error.response?.status === 403) {
      Swal.fire({
        title: 'Akun Belum Aktif',
        text: error.response.data.message,
        icon: 'info',
        confirmButtonColor: '#008996'
      });
      return;
    }
    
    // Server offline
    if (!error.response && error.request) {
      Swal.fire({
        title: 'Server Offline',
        text: 'Koneksi ke sistem utama gagal. Server sedang mati atau dalam proses pemeliharaan.',
        icon: 'warning',
        confirmButtonColor: '#f59e0b',
        confirmButtonText: 'Mengerti'
      });
      return;
    }
    
    // Kredensial salah
    Swal.fire({
      title: 'Akses Ditolak',
      text: error.response?.data?.message || 'Username atau Password salah!',
      icon: 'error',
      confirmButtonColor: '#d33'
    });
  } finally {
    isLoading.value = false
  }
};
</script>