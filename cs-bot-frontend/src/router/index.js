import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.store'

// ═══ Lazy-load semua view (code splitting → load lebih cepat di low-end) ═══
const LoginView        = () => import('../../views/LoginView.vue')
const RegisterView     = () => import('../../views/RegisterView.vue')
const DashboardView    = () => import('../../views/DashboardView.vue')
const MonitorView      = () => import('../../views/MonitorView.vue')
const ArchiveView      = () => import('../../views/ArchiveView.vue')
const PerformanceView  = () => import('../../views/PerformanceView.vue')
const AiKnowledgeView  = () => import('../../views/AiKnowledgeView.vue')
const SuperadminView   = () => import('../../views/SuperadminView.vue')
const AuditLogView     = () => import('../../views/AuditLogView.vue')
const NotFoundView     = () => import('../../views/NotFoundView.vue')

const routes = [
  { path: '/login',    name: 'login',    component: LoginView },
  { path: '/register', name: 'register', component: RegisterView },
  {
    path: '/',
    name: 'dashboard',
    component: DashboardView,
    meta: { requiresAuth: true }
  },
  {
    path: '/monitor',
    name: 'monitor',
    component: MonitorView,
    meta: { requiresAuth: true }
  },
  {
    path: '/archive',
    name: 'archive',
    component: ArchiveView,
    meta: { requiresAuth: true }
  },
  {
    path: '/performance',
    name: 'performance',
    component: PerformanceView,
    meta: { requiresAuth: true }
  },
  {
    path: '/ai-settings',
    name: 'ai-settings',
    component: AiKnowledgeView,
    meta: { requiresAuth: true, requiresSuperadmin: true }
  },
  {
    path: '/superadmin',
    name: 'superadmin',
    component: SuperadminView,
    meta: { requiresAuth: true, requiresSuperadmin: true }
  },
  {
    path: '/audit-log',
    name: 'audit-log',
    component: AuditLogView,
    meta: { requiresAuth: true, requiresSuperadmin: true }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: NotFoundView,
    meta: { requiresAuth: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Navigation Guard
// CATATAN KEAMANAN:
// - Guard ini menggunakan localStorage sebagai "optimistic flag" untuk UX yang cepat.
// - Verifikasi session SESUNGGUHNYA dilakukan di App.vue onMounted via /api/auth/me.
// - Jika token tidak valid, API akan return 401 dan interceptor axios otomatis redirect ke /login.
// - Untuk route superadmin, validasi ganda dilakukan: router guard (localStorage) + server middleware.
router.beforeEach((to) => {
  const authStore = useAuthStore()
  const isLoggedIn = authStore.isLoggedIn
  const isAdmin = authStore.isAdmin

  // Redirect ke login jika belum login (flag optimistik)
  if (to.meta.requiresAuth && !isLoggedIn) {
    return '/login'
  }

  // Cegah akses halaman Superadmin oleh Staff
  if (to.meta.requiresSuperadmin && !isAdmin) {
    authStore.setUnauthorized(true)
    return '/'
  }

  // Redirect ke dashboard jika sudah login tapi buka login/register
  if ((to.name === 'login' || to.name === 'register') && isLoggedIn) {
    return '/'
  }
})

export default router
