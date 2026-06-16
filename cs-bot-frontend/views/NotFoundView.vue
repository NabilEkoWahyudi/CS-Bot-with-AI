<template>
  <div class="min-h-[80vh] flex flex-col items-center justify-center text-center px-4 animate-fade-in">
    <div class="mb-8">
      <div class="relative inline-block">
        <h1 class="text-9xl font-black text-slate-200">404</h1>
        <div class="absolute inset-0 flex items-center justify-center">
          <span class="text-2xl font-bold text-[#008996] bg-white px-4 py-1 rounded-lg shadow-sm border border-slate-100 transform -rotate-6">Oops!</span>
        </div>
      </div>
    </div>
    
    <h2 class="text-2xl font-bold text-slate-800 mb-3">Halaman Tidak Ditemukan</h2>
    <p class="text-slate-500 max-w-md mb-8">Maaf, halaman yang Anda cari tidak ada, telah dihapus, atau mungkin namanya telah diubah.</p>
    
    <button @click="router.push('/')" class="flex items-center gap-2 bg-[#008996] hover:bg-[#00707a] text-white px-6 py-3 rounded-xl font-bold transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5">
      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
      Kembali ke Beranda
    </button>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
const router = useRouter()
</script>
