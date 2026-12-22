import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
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
    {
      path: '/admin/careers',
      name: 'admin-career',
      component: () => import('../views/AdminCareerView.vue'),
    },
    {
      path: '/admin/content',
      name: 'admin-content',
      component: () => import('../views/AdminContentView.vue'),
    },
    { path: '/admin', redirect: '/admin/content' },
    // Old addresses, kept so existing links still work.
    { path: '/career', redirect: '/careers' },
    { path: '/career/:id', redirect: (to) => `/careers/${to.params.id}` },
    { path: '/admin/career', redirect: '/admin/careers' },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFound.vue'),
    },
  ],
})

export default router
