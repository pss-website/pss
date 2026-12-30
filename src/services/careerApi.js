// API client for the Career backend (see server/).
import { API_URL, request } from './api'

export { ApiError } from './api'

// ---------- public ----------

export const listJobs = () => request('/jobs').then((d) => d.jobs)
export const getJob = (id) => request(`/jobs/${id}`).then((d) => d.job)
export const applyToJob = (id, formData) =>
  request(`/jobs/${id}/applications`, { method: 'POST', body: formData })

// Address of a job's photo, and of the picture shown when the job is shared (see server/share.js).
export const jobPhotoUrl = (file) => `${API_URL}/jobs/images/${file}`
export const jobShareImageUrl = (job) => `${API_URL}/share/image/careers/${job.id}.jpg?t=${encodeURIComponent(job.updated_at)}`

// ---------- admin ----------

export const admin = {
  checkToken: (token) => request('/admin/session', { token }),
  listJobs: (token) => request('/admin/jobs', { token }).then((d) => d.jobs),
  createJob: (token, job) => request('/admin/jobs', { token, method: 'POST', json: job }).then((d) => d.job),
  updateJob: (token, id, job) =>
    request(`/admin/jobs/${id}`, { token, method: 'PUT', json: job }).then((d) => d.job),
  deleteJob: (token, id) => request(`/admin/jobs/${id}`, { token, method: 'DELETE' }),
  uploadPhoto: (token, file) => {
    const body = new FormData()
    body.append('file', file)
    return request('/admin/jobs/images', { token, method: 'POST', body }).then((d) => d.file)
  },
  listApplications: (token, jobId) =>
    request(`/admin/applications${jobId ? `?job_id=${jobId}` : ''}`, { token }).then((d) => d.applications),
  setApplicationStatus: (token, id, status) =>
    request(`/admin/applications/${id}`, { token, method: 'PATCH', json: { status } }),
  setApplicationStatuses: (token, ids, status) =>
    request('/admin/applications', { token, method: 'PATCH', json: { ids, status } }),
  deleteApplication: (token, id) => request(`/admin/applications/${id}`, { token, method: 'DELETE' }),
  downloadCv: async (token, id) => {
    const res = await request(`/admin/applications/${id}/cv`, { token, raw: true })
    return res.blob()
  },
  downloadCertificate: async (token, id, index) => {
    const res = await request(`/admin/applications/${id}/certificates/${index}`, { token, raw: true })
    return res.blob()
  },
}

// Splits a multi-line text field into list items (one per line, bullets stripped).
export function toLines(text) {
  return (text || '')
    .split('\n')
    .map((l) => l.replace(/^\s*[-*•]\s*/, '').trim())
    .filter(Boolean)
}
