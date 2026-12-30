import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { adminBase, isAdminPage } from '@/services/adminPath'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    // Switching tabs of the same admin page (News / Events): stay where you are.
    if (to.meta.tabs && to.meta.tabs === from.meta.tabs) return false
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0, behavior: 'smooth' }
    }
  },
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/team',
      name: 'team',
      component: () => import('../views/OurTeamView.vue'),
    },
    {
      path: '/programs',
      name: 'programs',
      component: () => import('../views/ProgramsView.vue'),
    },
    {
      path: '/impact',
      name: 'impact',
      component: () => import('../views/ImpactView.vue'),
    },
    {
      path: '/get-involved',
      name: 'get-involved',
      component: () => import('../views/GetInvolvedView.vue'),
    },
    {
      path: '/contact',
      name: 'contact',
      component: () => import('../views/ContactUsView.vue'),
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('../views/AboutView.vue'),
    },
    {
      path: '/careers',
      name: 'career',
      component: () => import('../views/CareerView.vue'),
    },
    {
      path: '/careers/:id',
      name: 'career-detail',
      component: () => import('../views/CareerDetailView.vue'),
    },
    // Blog: hidden (404 page) while the admin has it switched off.
    {
      path: '/blog',
      name: 'blog',
      component: () => import('../views/BlogView.vue'),
    },
    {
      path: '/blog/:slug',
      name: 'blog-post',
      component: () => import('../views/BlogPostView.vue'),
    },
    // Events: hidden (404 page) while the admin has them switched off.
    {
      path: '/events',
      name: 'events',
      component: () => import('../views/EventsView.vue'),
    },
    {
      path: '/events/:slug',
      name: 'event',
      component: () => import('../views/EventView.vue'),
    },
    // The agenda as a printable A4 document (saved as PDF from the print window).
    {
      path: '/events/:slug/frame',
      name: 'event-frame',
      component: () => import('../views/EventFrameView.vue'),
    },
    {
      path: '/events/:slug/agenda',
      name: 'event-agenda',
      component: () => import('../views/AgendaPrintView.vue'),
      meta: { bare: true },
    },
    // Check-in at the door (admin, or volunteers with the event's PIN) and the printable sign-in sheet.
    {
      path: '/checkin/:slug',
      name: 'checkin',
      component: () => import('../views/CheckInView.vue'),
      meta: { bare: true },
    },
    {
      path: '/checkin/:slug/sheet',
      name: 'checkin-sheet',
      component: () => import('../views/AttendanceSheetView.vue'),
      meta: { bare: true },
    },
    // Old addresses, kept so existing links still work.
    { path: '/career', redirect: '/careers' },
    { path: '/career/:id', redirect: (to) => `/careers/${to.params.id}` },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFound.vue'),
    },
  ],
})

// ---------- admin pages ----------
// Their address is not in this code: it is kept on the server and changed by the admin. When an
// address matches no page, the server is asked whether its first part is the admin address; if
// so, the admin pages are added under it. See src/services/adminPath.js.

const ADMIN_ROUTE_NAMES = ['admin-career', 'admin-content', 'admin-blog', 'admin-events', 'admin-messages', 'admin-root', 'admin-career-old']

/** Puts the admin pages at /<path> (replacing any earlier address). */
export function setAdminRoutes(path) {
  for (const name of ADMIN_ROUTE_NAMES) if (router.hasRoute(name)) router.removeRoute(name)
  const base = `/${path}`
  router.addRoute({ path: `${base}/careers`, name: 'admin-career', component: () => import('../views/AdminCareerView.vue'), meta: { admin: true } })
  router.addRoute({ path: `${base}/content`, name: 'admin-content', component: () => import('../views/AdminContentView.vue'), meta: { admin: true } })
  router.addRoute({ path: `${base}/blog`, name: 'admin-blog', component: () => import('../views/AdminNewsEventsView.vue'), meta: { admin: true, tabs: 'news-events' } })
  router.addRoute({ path: `${base}/events`, name: 'admin-events', component: () => import('../views/AdminNewsEventsView.vue'), meta: { admin: true, tabs: 'news-events' } })
  router.addRoute({ path: `${base}/messages`, name: 'admin-messages', component: () => import('../views/AdminMessagesView.vue'), meta: { admin: true } })
  router.addRoute({ path: base, name: 'admin-root', redirect: { name: 'admin-content' } })
  router.addRoute({ path: `${base}/career`, name: 'admin-career-old', redirect: { name: 'admin-career' } }) // old address
  adminBase.value = base
}

router.beforeEach(async (to) => {
  if (to.name !== 'not-found') return
  const first = to.path.split('/')[1] || ''
  if (!(await isAdminPage(first))) return
  setAdminRoutes(first.toLowerCase())
  return { path: to.fullPath, replace: true } // resolve again, now with the admin pages
})

// Ask search engines not to list the admin pages.
router.afterEach((to) => {
  let tag = document.querySelector('meta[name="robots"]')
  if (to.meta.admin) {
    if (!tag) {
      tag = document.createElement('meta')
      tag.name = 'robots'
      document.head.appendChild(tag)
    }
    tag.content = 'noindex, nofollow'
  } else {
    tag?.remove()
  }
})

export default router
