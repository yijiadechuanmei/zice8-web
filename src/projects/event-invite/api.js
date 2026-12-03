import { request } from '../../shared/api/request'

const base = (key) => `/event-invite/activities/${encodeURIComponent(key)}`

export const getSubmission = (key) => request(`${base(key)}/mine`, { cache: 'no-store' })
export const submitRegistration = (key, data) => request(`${base(key)}/submit`, {
  method: 'POST',
  body: JSON.stringify(data),
})
