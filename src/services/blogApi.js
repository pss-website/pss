// API client for the blog (see server/blog.js).
import { request, API_URL } from './api'
import { adminToken } from './adminAuth'

export { ApiError } from './api'

// The server gives image addresses as /api/blog/images/<file>. When the API lives elsewhere
// (VITE_API_URL), point them there.
export const imageUrl = (url) => (url && url.startsWith('/api/') ? `${API_URL}${url.slice(4)}` : url)

// ---------- public ----------
// A signed-in admin sees the preview: works while the blog is switched off, drafts open by link.

export function getBlog() {
  return adminToken.value
    ? request('/admin/blog/preview', { token: adminToken.value }).catch(() => request('/blog'))
    : request('/blog')
}

export function getPost(slug) {
  const path = `/blog/posts/${encodeURIComponent(slug)}`
  return adminToken.value
    ? request(`/admin/blog/preview/${encodeURIComponent(slug)}`, { token: adminToken.value }).catch((e) => {
        if (e.status === 401) return request(path)
        throw e
      })
    : request(path)
}

// ---------- admin ----------

const token = () => adminToken.value

export const blogAdmin = {
  list: () => request('/admin/blog', { token: token() }),
  get: (id) => request(`/admin/blog/posts/${id}`, { token: token() }).then((d) => d.post),
  save: (post) =>
    request(post.id ? `/admin/blog/posts/${post.id}` : '/admin/blog/posts', {
      token: token(),
      method: post.id ? 'PUT' : 'POST',
      json: post,
    }).then((d) => d.post),
  setPinned: (id, pinned) => request(`/admin/blog/posts/${id}/pin`, { token: token(), method: 'PUT', json: { pinned } }),
  remove: (id) => request(`/admin/blog/posts/${id}`, { token: token(), method: 'DELETE' }),
  setEnabled: (enabled) => request('/admin/blog/settings', { token: token(), method: 'PUT', json: { enabled } }),
  saveCategories: (categories) =>
    request('/admin/blog/categories', { token: token(), method: 'PUT', json: { categories } }).then((d) => d.categories),
  /** Uploads an image; returns { file, url }. */
  uploadImage: (file) => {
    const body = new FormData()
    body.append('file', file)
    return request('/admin/blog/images', { token: token(), method: 'POST', body })
  },
}
