<template>
  <div class="min-h-screen flex items-center justify-center bg-[#008996] p-4 md:p-10 font-sans">
    <div class="w-full max-w-2xl bg-white rounded-2xl shadow-2xl p-8 md:p-12 animate-scale-in">
      <div class="text-center mb-10">
        <h2 class="text-xl font-black tracking-[0.2em] text-slate-700 uppercase">Registrasi Pegawai</h2>
        <p class="text-[10px] text-slate-400 font-bold uppercase mt-2">Sistem Internal CS-Bot</p>
      </div>
      
      <form @submit.prevent="handleRegister" class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-1">
          <label class="text-[10px] text-slate-400 font-bold uppercase ml-1">Nama Lengkap</label>
          <input v-model="form.nama" type="text" placeholder="Nama Sesuai ID Card" 
            class="w-full px-4 py-3 border border-slate-100 bg-slate-50 rounded-xl text-sm outline-none focus:border-[#008996] focus:ring-2 focus:ring-[#008996]/10 transition-all" required />
        </div>

        <div class="space-y-1">
          <label class="text-[10px] text-slate-400 font-bold uppercase ml-1">Nomor Pegawai (NIP)</label>
          <input v-model="form.nip" type="text" placeholder="Contoh: 9412345X" 
            class="w-full px-4 py-3 border border-slate-100 bg-slate-50 rounded-xl text-sm outline-none focus:border-[#008996] focus:ring-2 focus:ring-[#008996]/10 transition-all" required />
        </div>

        <div class="space-y-1">
          <label class="text-[10px] text-slate-400 font-bold uppercase ml-1">Bagian / Bidang</label>
          <select v-model="form.bagian" class="w-full px-4 py-3 border border-slate-100 bg-slate-50 rounded-xl text-sm outline-none focus:border-[#008996] transition-all" required>
            <option value="">-- Pilih Bagian --</option>
            <option value="IT">IT Infrastructure</option>
            <option value="CS">Customer Service</option>
            <option value="Humas">Humas / Komunikasi</option>
          </select>
        </div>

        <div class="space-y-1">
          <label class="text-[10px] text-slate-400 font-bold uppercase ml-1">Akun Google (Email)</label>
          <input v-model="form.email" type="email" placeholder="nama@gmail.com" 
            class="w-full px-4 py-3 border border-slate-100 bg-slate-50 rounded-xl text-sm outline-none focus:border-[#008996] focus:ring-2 focus:ring-[#008996]/10 transition-all" required />
        </div>

        <div class="space-y-1">
          <label class="text-[10px] text-slate-400 font-bold uppercase ml-1">Username</label>
          <input v-model.trim="form.username" type="text" placeholder="Buat Username" 
            class="w-full px-4 py-3 border border-slate-100 bg-slate-50 rounded-xl text-sm outline-none focus:border-[#008996] focus:ring-2 focus:ring-[#008996]/10 transition-all" required />
        </div>

        <div class="space-y-1">
          <label class="text-[10px] text-slate-400 font-bold uppercase ml-1">Password</label>
          <input v-model.trim="form.password" type="password" placeholder="********" 
            class="w-full px-4 py-3 border border-slate-100 bg-slate-50 rounded-xl text-sm outline-none focus:border-[#008996] focus:ring-2 focus:ring-[#008996]/10 transition-all" required />
        </div>

        <div class="md:col-span-2 mt-6 space-y-4 text-center">
          <button 
            type="submit" 
            :disabled="isLoading"
            class="w-full py-4 rounded-xl shadow-lg transition-all font-black uppercase text-[10px] tracking-widest"
            :class="isLoading ? 'bg-slate-300 cursor-not-allowed text-slate-500' : 'bg-[#4ebccb] text-white hover:bg-[#3daab9]'"
          >
            <span v-if="isLoading">Memproses Data...</span>
            <span v-else>Daftarkan Akun Pegawai</span>
          </button>
          
          <p class="text-xs text-slate-400">
            Sudah terdaftar? <router-link to="/login" class="text-[#008996] font-bold hover:underline">Masuk Sekarang</router-link>
          </p>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import Swal from 'sweetalert2'
import api from '@/api/axios'

const router = useRouter()
const isLoading = ref(false)

const form = ref({
  nama: '',
  nip: '',
  bagian: '',
  email: '',
  username: '',
  password: ''
})

const handleRegister = async () => {
  const { nama, nip, bagian, email, username, password } = form.value;
  
  const emptyFields = [];
  if (!nama || nama.trim() === '') emptyFields.push('Nama Lengkap');
  if (!nip || nip.trim() === '') emptyFields.push('NIP');
  if (!bagian || bagian.trim() === '') emptyFields.push('Bagian');
  if (!email || email.trim() === '') emptyFields.push('Email');
  if (!username || username.trim() === '') emptyFields.push('Username');
  if (!password || password.trim() === '') emptyFields.push('Password');

  if (emptyFields.length > 0) {
    Swal.fire({
      title: 'Data Tidak Lengkap',
      text: `Sistem mendeteksi kolom berikut masih kosong: ${emptyFields.join(', ')} (Coba ketik ulang jika Anda menggunakan autofill)`,
      icon: 'warning',
      confirmButtonColor: '#008996'
    })
    return
  }

  isLoading.value = true

  try {
    const res = await api.post('/api/auth/register', {
      nama: form.value.nama,
      nip: form.value.nip,
      bagian: form.value.bagian,
      email: form.value.email,
      username: form.value.username,
      password: form.value.password
    });

    if (res.data.success) {
      await Swal.fire({
        title: res.data.isFirstUser ? 'Superadmin Terdaftar!' : 'Pendaftaran Berhasil!',
        text: res.data.message,
        icon: res.data.isFirstUser ? 'success' : 'info',
        confirmButtonColor: '#008996'
      });
      router.push('/login');
    }
  } catch (error) {
    console.error("Error Registrasi:", error);
    const errorMsg = error.response?.data?.error || 'Koneksi ke server terputus';
    
    Swal.fire({
      title: 'Gagal Registrasi',
      text: errorMsg,
      icon: 'error',
      confirmButtonColor: '#d33'
    });
  } finally {
    isLoading.value = false
  }
}
</script>