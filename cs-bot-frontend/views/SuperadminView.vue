<template>
  <div class="p-4 md:p-10 space-y-6 md:space-y-8 animate-fade-in">

    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-100">
      <div>
        <h1 class="text-xl md:text-2xl font-bold text-slate-800 uppercase tracking-tight text-center md:text-left">
          Otoritas Superadmin
        </h1>
        <p class="text-[9px] md:text-[10px] text-slate-400 font-bold uppercase tracking-wide mt-1 text-center md:text-left">
          Manajemen Akses 
        </p>
      </div>
      <div class="flex flex-col md:flex-row gap-3 w-full md:w-auto">
        <input 
          v-model="searchQuery" 
          type="text" 
          placeholder="CARI NAMA / USERNAME..." 
          class="w-full md:w-64 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-bold uppercase tracking-wide text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#008996] transition-all"
        />
        <button @click="refreshAll" class="w-full md:w-auto px-4 py-3 bg-slate-50 text-slate-600 text-[10px] font-bold uppercase rounded-xl border border-slate-200 hover:bg-slate-100 transition-all shadow-sm">
          Refresh Data
        </button>
      </div>
    </div>

    <!-- ═══════ SECTION: Pendaftar Menunggu Persetujuan ═══════ -->
    <div v-if="pendingUsers.length > 0" class="bg-white rounded-3xl shadow-sm border border-amber-200 overflow-hidden animate-slide-up">
      <div class="p-6 border-b border-amber-100 bg-amber-50/50 flex justify-between items-center">
        <div class="flex items-center gap-3">
          <span class="h-2.5 w-2.5 rounded-full bg-amber-400 animate-soft-pulse"></span>
          <h3 class="font-bold text-xs uppercase tracking-wide text-amber-700">Pendaftar Menunggu Persetujuan</h3>
        </div>
        <span class="text-[9px] font-bold text-amber-600 uppercase bg-amber-100 px-3 py-1 rounded-full border border-amber-200">{{ pendingUsers.length }} Pending</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[350px]">
          <thead class="bg-amber-50/30 border-b border-amber-100">
            <tr>
              <th class="px-6 md:px-8 py-4 text-[10px] font-bold text-amber-600 uppercase tracking-wide">Nama & NIP</th>
              <th class="px-4 py-4 text-[10px] font-bold text-amber-600 uppercase tracking-wide">Bagian</th>
              <th class="px-4 py-4 text-[10px] font-bold text-amber-600 uppercase tracking-wide">Tanggal Daftar</th>
              <th class="px-6 md:px-8 py-4 text-[10px] font-bold text-amber-600 uppercase tracking-wide text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-amber-50">
            <tr v-for="user in pendingUsers" :key="user.nomorPegawai" class="hover:bg-amber-50/30 transition-all">
              <td class="px-6 md:px-8 py-4">
                <div class="font-bold text-slate-700 text-sm">{{ user.name }}</div>
                <div class="text-[9px] text-slate-400 font-bold uppercase">{{ user.username }} — NIP: {{ user.nomorPegawai }}</div>
              </td>
              <td class="px-4 py-4 text-xs text-slate-600 font-bold">{{ user.bagian }}</td>
              <td class="px-4 py-4 text-[10px] text-slate-400 font-bold">{{ new Date(user.createdAt).toLocaleDateString('id-ID') }}</td>
              <td class="px-6 md:px-8 py-4">
                <div class="flex justify-end gap-2">
                  <button @click="handleApprove(user)" class="px-4 py-2 bg-emerald-50 text-emerald-600 text-[9px] font-bold uppercase rounded-lg border border-emerald-200 hover:bg-emerald-600 hover:text-white transition-all shadow-sm">
                    Setujui
                  </button>
                  <button @click="handleReject(user)" class="px-4 py-2 bg-red-50 text-red-600 text-[9px] font-bold uppercase rounded-lg border border-red-200 hover:bg-red-600 hover:text-white transition-all shadow-sm">
                    Tolak
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ═══════ SECTION: Daftar User Aktif ═══════ -->
    <div class="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
      <div class="overflow-x-auto w-full"> <table class="w-full text-left border-collapse min-w-[350px]"> <thead class="bg-slate-50/50 border-b border-slate-100">
            <tr>
              <th class="px-6 md:px-8 py-5 text-[10px] font-bold text-slate-400 uppercase tracking-wide">Username Pegawai</th>
              <th class="px-4 py-5 text-[10px] font-bold text-slate-400 uppercase tracking-wide text-center">Role</th>
              <th class="px-6 md:px-8 py-5 text-[10px] font-bold text-slate-400 uppercase tracking-wide text-right">Aksi Manajemen</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50">
            <tr v-for="user in filteredUsers" :key="user.username" :class="['transition-all group', user.nomorPegawai === currentUserNip ? 'bg-amber-50/30 hover:bg-amber-50/50' : 'hover:bg-slate-50/30']">
              <td class="px-6 md:px-8 py-5">
                <div class="flex flex-col">
                  <span class="font-bold text-slate-700 text-sm">{{ user.name }}</span>
                  <span class="text-[9px] md:text-[10px] text-slate-400 font-bold uppercase tracking-wider">{{ user.username }} — {{ user.bagian }}</span>
                </div>
              </td>

              <td class="px-4 py-5 text-center">
                <span :class="[
                  'px-3 py-1 rounded-full text-[8px] md:text-[9px] font-bold uppercase tracking-tighter border',
                  user.role === 'SUPERADMIN' ? 'bg-teal-50 text-teal-600 border-teal-100' : 'bg-slate-100 text-slate-500 border-slate-200'
                ]">
                  {{ user.role }}
                </span>
              </td>

              <td class="px-6 md:px-8 py-5">
                <div class="flex justify-end items-center gap-2">
                  <span v-if="user.nomorPegawai === currentUserNip" class="text-[9px] font-bold uppercase tracking-wide text-slate-400 italic mr-2 border border-slate-100 bg-white px-3 py-1.5 rounded-lg">
                    Akun Anda
                  </span>
                  
                  <template v-else>
                    <button 
                      v-if="user.role !== 'SUPERADMIN'" 
                      @click="handlePromote(user.username)"
                      class="whitespace-nowrap px-3 py-2 bg-teal-50 text-teal-600 text-[8px] md:text-[9px] font-bold uppercase rounded-lg border border-teal-100 hover:bg-teal-600 hover:text-white transition-all shadow-sm"
                    >
                      Promosi
                    </button>

                    <button 
                      v-if="user.role === 'SUPERADMIN'" 
                      @click="handleDemote(user.username)"
                      class="whitespace-nowrap px-3 py-2 bg-slate-100 text-slate-600 text-[8px] md:text-[9px] font-bold uppercase rounded-lg border border-slate-200 hover:bg-slate-600 hover:text-white transition-all shadow-sm"
                    >
                      Cabut
                    </button>

                    <button 
                      @click="handleUpdatePassword(user.username)"
                      class="whitespace-nowrap px-3 py-2 bg-amber-50 text-amber-600 text-[8px] md:text-[9px] font-bold uppercase rounded-lg border border-amber-100 hover:bg-amber-500 hover:text-white transition-all shadow-sm"
                    >
                      Ganti Password
                    </button>
                    
                    <button 
                      @click="handleDelete(user.username)"
                      class="whitespace-nowrap px-3 py-2 bg-red-50 text-red-600 text-[8px] md:text-[9px] font-bold uppercase rounded-lg border border-red-100 hover:bg-red-600 hover:text-white transition-all shadow-sm"
                    >
                      Hapus
                    </button>
                  </template>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import api from '@/api/axios'
import Swal from 'sweetalert2'
import { useAuthStore } from '@/stores/auth.store'
import { io } from 'socket.io-client'

const users = ref([])
const pendingUsers = ref([])
const searchQuery = ref('')
const currentUserNip = ref('')
const authStore = useAuthStore()

let socket = null

onMounted(() => {
  socket = io(import.meta.env.VITE_API_URL || 'http://localhost:3000', { withCredentials: true })
  socket.on('registration_approved', () => refreshAll())
  socket.on('registration_rejected', () => refreshAll())
})

onUnmounted(() => {
  if (socket) {
    socket.off('registration_approved')
    socket.off('registration_rejected')
    socket.disconnect()
  }
})

const filteredUsers = computed(() => {
  if (!searchQuery.value) return users.value
  const query = searchQuery.value.toLowerCase()
  return users.value.filter(u => 
    u.name.toLowerCase().includes(query) || 
    u.username.toLowerCase().includes(query)
  )
})

const refreshAll = () => {
  fetchUsers()
  fetchPending()
}

const fetchUsers = async () => {
  try {
    const response = await api.get('/api/admin/users')
    users.value = response.data.filter(u => u.username && u.username.trim() !== '')
  } catch (error) {
    console.error("Gagal mengambil data:", error)
  }
}

const fetchPending = async () => {
  try {
    const response = await api.get('/api/admin/pending')
    pendingUsers.value = response.data
  } catch (error) {
    console.error("Gagal mengambil data pending:", error)
  }
}

// ═══ APPROVAL / REJECTION ═══

const handleApprove = async (user) => {
  const result = await Swal.fire({
    title: 'Setujui Pendaftaran?',
    text: `${user.name} (${user.username}) akan mendapat akses ke sistem.`,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Ya, Setujui',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#10b981'
  })

  if (result.isConfirmed) {
    try {
      const res = await api.put('/api/admin/approve', { targetNip: user.nomorPegawai })
      if (res.data.success) {
        await Swal.fire('Disetujui!', res.data.message, 'success')
        refreshAll()
      }
    } catch (err) {
      Swal.fire('Gagal', 'Tidak bisa menyetujui pendaftaran.', 'error')
    }
  }
}

const handleReject = async (user) => {
  const result = await Swal.fire({
    title: 'Tolak Pendaftaran?',
    text: `Data ${user.name} (${user.username}) akan dihapus dari sistem.`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Ya, Tolak!',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#ef4444'
  })

  if (result.isConfirmed) {
    try {
      const res = await api.delete(`/api/admin/reject/${user.nomorPegawai}`)
      if (res.data.success) {
        await Swal.fire('Ditolak!', res.data.message, 'success')
        refreshAll()
      }
    } catch (err) {
      Swal.fire('Gagal', 'Tidak bisa menolak pendaftaran.', 'error')
    }
  }
}

// ═══ ROLE MANAGEMENT ═══

const handleUpdatePassword = async (username) => {
  const { value: password } = await Swal.fire({
    title: `Ganti Password: ${username}`,
    input: 'password',
    inputLabel: 'Masukkan Password Baru',
    showCancelButton: true,
    confirmButtonColor: '#008996',
    cancelButtonColor: '#d33',
    confirmButtonText: 'Update Password'
  });

  if (password) {
    if (password.length < 6) {
       return Swal.fire('Gagal', 'Password minimal 6 karakter!', 'warning')
    }
    
    try {
      const response = await api.put('/api/admin/change-password', {
        targetUsername: username,
        newPassword: password
      });

      if (response.data.success) {
        Swal.fire('Berhasil!', `Password ${username} telah diperbarui.`, 'success');
      }
    } catch (err) {
      console.error(err);
      Swal.fire('Gagal', 'Terjadi kesalahan pada server backend.', 'error');
    }
  }
};

const handlePromote = async (targetUsername) => {
  const result = await Swal.fire({
    title: 'Promosikan User?',
    text: `Jadikan ${targetUsername} sebagai Superadmin?`,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Ya, Promosikan!',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#008996'
  })

  if (result.isConfirmed) {
    try {
      const response = await api.put('/api/admin/upgrade', { targetUsername })
      if (response.data.success) {
        await Swal.fire('Berhasil!', 'User sekarang Superadmin.', 'success');
        fetchUsers();
      }
    } catch (err) {
      Swal.fire('Gagal', 'Tidak bisa mengubah role user ini.', 'error');
    }
  }
};

const handleDemote = async (targetUsername) => {
  const result = await Swal.fire({
    title: 'Cabut Otoritas?',
    text: `Turunkan ${targetUsername} menjadi Admin biasa?`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Ya, Cabut!',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#d33'
  })

  if (result.isConfirmed) {
    try {
      const response = await api.put('/api/admin/downgrade', { targetUsername })
      if (response.data.success) {
        await Swal.fire('Berhasil!', 'Otoritas Superadmin telah dicabut.', 'success');
        fetchUsers();
      }
    } catch (err) {
      Swal.fire('Gagal', 'Tidak bisa mengubah role user ini.', 'error');
    }
  }
};

const handleDelete = async (targetUsername) => {
  const result = await Swal.fire({
    title: 'Hapus Permanen?',
    text: `Anda yakin ingin menghapus akun ${targetUsername}? Tindakan ini tidak bisa dibatalkan!`,
    icon: 'error',
    showCancelButton: true,
    confirmButtonText: 'Ya, Hapus!',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#d33'
  })

  if (result.isConfirmed) {
    try {
      const response = await api.delete(`/api/admin/users/${targetUsername}`)
      if (response.data.success) {
        await Swal.fire('Berhasil!', 'Akun telah dihapus.', 'success');
        fetchUsers();
      }
    } catch (err) {
      Swal.fire('Gagal', 'Gagal menghapus akun ini.', 'error');
    }
  }
};

onMounted(() => {
  const userData = authStore.user
  if (userData && Object.keys(userData).length > 0) {
    currentUserNip.value = userData.nomorPegawai || ''
  }
  refreshAll()
})
</script>