import { useCallback, useEffect, useRef, useState } from 'react'
import { request } from '../../shared/api/request'

export function tabProgress(path, token) {
  try {
    if (token === undefined) return sessionStorage.getItem(path)
    if (token) sessionStorage.setItem(path, token)
    else sessionStorage.removeItem(path)
  } catch { /* re-enter with the same role code */ }
}

export async function post(path, action, body, progressId) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)
  try {
    const result = await request(path + '/' + action, {
      method: 'POST', signal: controller.signal,
      body: JSON.stringify({ ...body, progressId }),
      keepalive: action === 'draft',
    })
    if (!result) throw new Error('服务器未确认保存')
    return result
  } finally { clearTimeout(timeout) }
}

const cacheKey = session => 'tech-rate:draft:' + session.progressId

export function restoredDraft(session) {
  try {
    const local = JSON.parse(localStorage.getItem(cacheKey(session)))
    if (local?.revision > session.revision && Array.isArray(local.ratings)) return local
  } catch { /* use server version */ }
  return session.draft && { ...session.draft, revision: session.revision }
}

export function clearDraft(session) {
  try { localStorage.removeItem(cacheKey(session)) } catch { /* unavailable */ }
}

export function useDraft(path, session, { selected, answers, page, person, index, editing, submitting }, onExpired) {
  const revision = useRef(0)
  const pending = useRef(null)
  const [status, setStatus] = useState('')
  useEffect(() => {
    if (!session || submitting || page === 'entry' || page === 'done') return
    if (!selected.length && !revision.current) return
    const draft = {
      revision: ++revision.current,
      ratings: selected.map(worker => ({ worker, scores: answers[worker] || [] })),
      page, person: page === 'select' ? 0 : person, index, editing,
    }
    let cached = false
    try {
      localStorage.setItem(cacheKey(session), JSON.stringify(draft))
      cached = true
    } catch { /* server sync remains available */ }
    let live = true
    let timer
    const showSaving = setTimeout(() => setStatus('正在保存…'), 450)
    async function sync() {
      pending.current = null
      try {
        const result = await post(path, 'draft', draft, session.progressId)
        clearTimeout(showSaving)
        if (!live) return
        if (!result.saved) {
          setStatus('进度已变化，请刷新')
          return
        }
        setStatus('进度已保存')
      } catch (e) {
        clearTimeout(showSaving)
        if (!live) return
        if (e.status === 401 || e.status === 403) {
          onExpired(e)
          return
        }
        setStatus(cached ? '本机已存，待同步' : '同步失败，重试中')
        timer = setTimeout(sync, 4000)
      }
    }
    // 切题和分值变更合并为一次写入，离开页面时立即发送。
    pending.current = () => { clearTimeout(timer); sync() }
    function flush() { pending.current?.() }
    function onVisibility() { if (document.hidden) flush() }
    timer = setTimeout(sync, 280)
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      live = false
      clearTimeout(showSaving)
      pending.current = null
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibility)
      clearTimeout(timer)
    }
  }, [path, session, selected, answers, page, person, index, editing, submitting, onExpired])
  const reset = useCallback((value, resumed) => {
    revision.current = value
    setStatus(resumed ? '已恢复进度' : '')
  }, [])
  return { status, reset, nextRevision: () => revision.current + 1, flushDraft: () => pending.current?.() }
}
