import { request } from '../../shared/api/request'

const base = (key) => `/novo-quality-month/activities/${encodeURIComponent(key)}`

export const getNovoQualityMonthPublicConfig = (key) =>
  request(`/activities/${encodeURIComponent(key)}/public-config`, { skipAuth: true })

export const getNovoQualityMonthState = (key) => request(`${base(key)}/bootstrap`)

export const startNovoQualityMonth = (key, profile) => request(`${base(key)}/start`, {
  method: 'POST', body: JSON.stringify(profile),
})

export const answerNovoQualityMonth = (key, attemptId, questionId, selectedOptions) =>
  request(`${base(key)}/attempts/${encodeURIComponent(attemptId)}/answer`, {
    method: 'POST', body: JSON.stringify({ questionId, selectedOptions }),
  })

export const finishNovoQualityMonth = (key, attemptId) =>
  request(`${base(key)}/attempts/${encodeURIComponent(attemptId)}/finish`, { method: 'POST' })
