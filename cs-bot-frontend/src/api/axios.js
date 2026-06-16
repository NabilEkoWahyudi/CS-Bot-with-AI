import axios from 'axios'
import router from '@/router'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  withCredentials: true // Mengizinkan pengiriman cookies (termasuk HttpOnly token)
})

// Hapus request interceptor karena JWT sekarang dikirim via HTTP-Only cookie secara otomatis

api.interceptors.response.use(
  response => response,
  error => {
    if (error.response && error.response.status === 401) {
      // Hapus SEMUA data sesi agar router guard tidak redirect balik ke dashboard
      // (jika hanya hapus userAccount tapi isLoggedIn masih 'true' → infinite redirect loop)
      localStorage.removeItem('userAccount')
      localStorage.removeItem('isLoggedIn')
      router.push('/login')
    }
    return Promise.reject(error)
  }
)

export default api
