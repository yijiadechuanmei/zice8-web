import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { trackPageView } from '../../shared/analytics'
import { request } from '../../shared/api/request'
import { useWechatAuth } from '../../shared/hooks/useWechatAuth'
import { useWechatShare } from '../../shared/hooks/useWechatShare'
import { getQueryParam, sanitizeUrlForWechat } from '../../shared/utils/url'
import { getSubmission, submitRegistration } from './api'
import formFrame from './assets/form-frame.webp'
import './style.css'

const TYPE = 'event_invite'
const KEY = 'naap27'
const FALLBACK_ASSETS = `https://assets.zice8.com/${TYPE}/${KEY}`
const EVENT_OPTIONS = [
  { value: 'card_game', label: '12:00-17:00 “宏兴杯”掼蛋争霸赛' },
  { value: 'dinner', label: '18:00-22:00 贺岁联欢宴' },
]
const initialForm = { name: '', phone: '', company: '', position: '', email: '', events: [] }

function Image({ src, className = '', alt = '' }) {
  return <img className={`ei-image ${className}`} src={src} alt={alt} draggable="false" />
}

function cleanName(value) {
  return String(value || '').trim().slice(0, 100)
}

function makeInviteUrl(name) {
  const url = new URL(sanitizeUrlForWechat(window.location.href))
  url.searchParams.set('name', name)
  return url.toString()
}

function resumePage(activityKey, inviteeName) {
  if (!getQueryParam('token')) return 1
  try {
    const key = `event-invite-resume:${activityKey}:${inviteeName}`
    const page = Number(sessionStorage.getItem(key))
    sessionStorage.removeItem(key)
    return [2, 3].includes(page) ? page : 1
  } catch { return 1 }
}

function InvitationCopy({ name = '' }) {
  return <section className="ei-invite-copy" aria-label="邀请函正文">
    <div className="ei-invite-salutation"><span>尊敬的</span>{name && <strong className="ei-invitee-name">{name}</strong>}<span>阁下：</span></div>
    <p className="ei-invite-hello">您好！</p>
    <p className="ei-invite-message">值此辞旧迎新之际，诚邀您参加将于<br />2027年1月23日举办的“携全球洞见，筑<br />产业新质”2027 NAAP &amp; DCVA 新春联<br />谊晚会。</p>
  </section>
}

export default function EventInviteProject({ routeParams }) {
  const activityKey = routeParams?.activityKey || KEY
  const [config, setConfig] = useState(null)
  const [configError, setConfigError] = useState('')
  const [isSetup] = useState(() => !cleanName(getQueryParam('name')))
  const [inviteeName, setInviteeName] = useState(() => cleanName(getQueryParam('name')))
  const shareConfig = useMemo(() => {
    if (!config) return null
    if (!inviteeName) return config
    return {
      ...config,
      shareTitle: `${inviteeName}，诚邀您参加2027新春联谊晚会`,
      shareLink: makeInviteUrl(inviteeName),
      shareImage: config.shareImage || `${config.mobileConfig?.assetsBaseUrl || FALLBACK_ASSETS}/scene_title_divider.png`,
    }
  }, [config, inviteeName])
  useWechatShare(activityKey, shareConfig)

  useEffect(() => {
    let active = true
    request(`/activities/${encodeURIComponent(activityKey)}/public-config`, { skipAuth: true })
      .then((data) => { if (active) { setConfig(data); document.title = data?.title || '2027新春联谊晚会'; trackPageView(activityKey, '/event-invite', { activityType: TYPE }) } })
      .catch((error) => { if (active) setConfigError(error.message || '活动加载失败') })
    return () => { active = false }
  }, [activityKey])

  if (configError) return <div className="ei-load-error" role="alert">{configError}</div>
  if (!config) return <div className="ei-load-error">活动加载中…</div>
  if (isSetup) return <NameSetup assetsBase={config.mobileConfig?.assetsBaseUrl || FALLBACK_ASSETS} onSetName={setInviteeName} />
  return <Invitation activityKey={activityKey} config={config} inviteeName={inviteeName} />
}

function NameSetup({ assetsBase, onSetName }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const toastTimer = useRef(null)
  const asset = (filename) => `${assetsBase}/${filename}.png`
  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  function createLink(event) {
    event.preventDefault()
    const value = cleanName(name)
    if (!value) { setError('请先填写受邀人姓名'); return }
    window.history.replaceState(window.history.state, '', makeInviteUrl(value))
    onSetName(value)
    setSuccess('设置成功')
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setSuccess(''), 2200)
    document.activeElement?.blur?.()
  }

  return <main className="ei-shell ei-setup-shell">
    <div className="ei-stage">
      <Image src={asset('scene_title_divider')} className="ei-background" />
      <InvitationCopy name={cleanName(name)} />
      <form className="ei-setup-form" onSubmit={createLink}>
        <label className="ei-visually-hidden" htmlFor="ei-invitee-name">受邀人姓名</label>
        <input id="ei-invitee-name" value={name} onChange={(event) => { setName(event.target.value); setError(''); setSuccess('') }} maxLength={100} autoComplete="name" enterKeyHint="done" placeholder="请输入姓名" />
        <button type="submit">设置</button>
        {error && <p className="ei-setup-error" role="alert">{error}</p>}
      </form>
    </div>
    {success && <div className="ei-toast" role="status">{success}</div>}
  </main>
}

function Invitation({ activityKey, config, inviteeName }) {
  const previewPage = import.meta.env.DEV ? Number(getQueryParam('preview')) : 0
  const [page, setPage] = useState(() => [1, 2, 3, 4].includes(previewPage) ? previewPage : resumePage(activityKey, inviteeName))
  const [submission, setSubmission] = useState(null)
  const [submissionLoaded, setSubmissionLoaded] = useState(false)
  const [error, setError] = useState('')
  const [formToast, setFormToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ ...initialForm, name: inviteeName })
  const touchStart = useRef(null)
  const lastWheelAt = useRef(0)
  const turnTimer = useRef(null)
  const toastTimer = useRef(null)
  const turnLocked = useRef(false)
  const [turnPhase, setTurnPhase] = useState('')
  const [turnDirection, setTurnDirection] = useState('up')
  const { authReady, blockedMessage, reauth } = useWechatAuth(activityKey, page >= 2 ? config : null)
  const assetsBase = config.mobileConfig?.assetsBaseUrl || FALLBACK_ASSETS
  const asset = useCallback((filename) => `${assetsBase}/${filename}.png`, [assetsBase])
  useEffect(() => () => {
    window.clearTimeout(turnTimer.current)
    window.clearTimeout(toastTimer.current)
  }, [])
  useEffect(() => {
    if (!authReady) return
    let active = true
    getSubmission(activityKey)
      .then((data) => { if (active) { setSubmission(data?.submission || null); setSubmissionLoaded(true); setError('') } })
      .catch((err) => { if (active) { setError(err.message || '报名状态读取失败'); setSubmissionLoaded(false); if (err.status === 401) reauth('event-invite-mine') } })
    return () => { active = false }
  }, [activityKey, authReady, reauth])

  const turnTo = useCallback((target, direction) => {
    if (target === page || turnLocked.current) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setPage(target)
      return
    }
    turnLocked.current = true
    setTurnDirection(direction)
    setTurnPhase('out')
    turnTimer.current = window.setTimeout(() => {
      setPage(target)
      setTurnPhase('in')
      turnTimer.current = window.setTimeout(() => {
        setTurnPhase('')
        turnLocked.current = false
      }, 280)
    }, 220)
  }, [page])

  const next = useCallback(() => {
    if (page === 1) {
      try { sessionStorage.setItem(`event-invite-resume:${activityKey}:${inviteeName}`, '2') } catch { /* Storage may be unavailable. */ }
      turnTo(2, 'up')
      return
    }
    if (page === 2) {
      if (!submissionLoaded) { setError('报名状态正在加载，请稍后重试'); return }
      turnTo(submission ? 4 : 3, 'up')
    }
  }, [activityKey, inviteeName, page, submission, submissionLoaded, turnTo])

  function previous() {
    if (page === 4 || page === 3) turnTo(2, 'down')
    else if (page > 1) turnTo(page - 1, 'down')
  }

  function onTouchStart(event) {
    if (formToast) { touchStart.current = null; return }
    if (event.target.closest('form')) return
    touchStart.current = { y: event.touches[0].clientY, x: event.touches[0].clientX }
  }
  function onTouchEnd(event) {
    if (formToast) { touchStart.current = null; return }
    if (!touchStart.current) return
    const dy = touchStart.current.y - event.changedTouches[0].clientY
    const dx = Math.abs(touchStart.current.x - event.changedTouches[0].clientX)
    touchStart.current = null
    if (Math.abs(dy) < 48 || dx > Math.abs(dy)) return
    if (dy > 0) next()
    else previous()
  }
  function onWheel(event) {
    if (formToast) return
    if (event.target.closest('form') || Math.abs(event.deltaY) < 30 || Date.now() - lastWheelAt.current < 700) return
    lastWheelAt.current = Date.now()
    if (event.deltaY > 0) next()
    else previous()
  }

  function update(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setError('')
  }
  function toggleEvent(value) {
    setForm((current) => ({ ...current, events: current.events.includes(value) ? current.events.filter((item) => item !== value) : [...current.events, value] }))
    setError('')
  }
  function showFormToast(message) {
    window.clearTimeout(toastTimer.current)
    setFormToast(message)
    toastTimer.current = window.setTimeout(() => setFormToast(''), 1500)
  }
  async function submit(event) {
    event.preventDefault()
    if (busy || formToast) return
    setError('')
    const payload = { ...form, name: cleanName(form.name), phone: form.phone.trim(), company: form.company.trim(), position: form.position.trim(), email: form.email.trim() || undefined }
    const validationError = !payload.name ? '请填写姓名'
      : !payload.phone ? '请填写手机号'
        : !/^1\d{10}$/.test(payload.phone) ? '手机号格式错误，请填写11位手机号'
          : !payload.company ? '请填写公司名称'
            : !payload.position ? '请填写职位'
              : payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email) ? '邮箱格式错误，请填写正确的邮箱地址'
                : payload.events.length === 0 ? '请至少选择一项参加活动' : ''
    if (validationError) {
      showFormToast(validationError)
      return
    }
    setBusy(true)
    try {
      await submitRegistration(activityKey, payload)
      setSubmission(payload)
      turnTo(4, 'up')
      setError('')
    } catch (err) {
      if (err.status === 409) {
        const data = await getSubmission(activityKey).catch(() => null)
        if (data?.hasSubmitted) { setSubmission(data.submission); turnTo(4, 'up'); setError(''); return }
      }
      if (err.status === 401) {
        try { sessionStorage.setItem(`event-invite-resume:${activityKey}:${inviteeName}`, '3') } catch { /* Storage may be unavailable. */ }
        reauth('event-invite-submit')
      }
      showFormToast(err.message || '提交失败，请稍后重试')
    } finally { setBusy(false) }
  }

  return <main className="ei-shell" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onWheel={onWheel}>
    <div className={`ei-stage${turnPhase ? ` ei-turn-${turnPhase}-${turnDirection}` : ''}`}>
      <Image src={asset(page === 4 ? 'scene_title_lower' : 'scene_title_upper')} className="ei-background" />
      {page === 1 && <section className="ei-scene" aria-label="邀请函正文">
        <Image src={asset('panel_invitation_letter')} className="ei-letter" alt="邀请函" />
        <strong className="ei-letter-name">{inviteeName}</strong>
      </section>}
      {page === 2 && <section className="ei-scene" aria-label="活动介绍">
        <Image src={asset('panel_event_details')} className="ei-details" alt="活动时间：2027年1月23日，活动地点：上海市浦东新区东郊宾馆" />
        <Image src={asset('panel_event_schedule')} className="ei-schedule" alt="活动安排：签到、掼蛋争霸赛、晚宴" />
      </section>}
      {page === 3 && <section className="ei-scene" aria-label="提交参会信息">
        <Image src={formFrame} className="ei-form-frame" />
        <form className="ei-registration" onSubmit={submit} noValidate>
          <div className="ei-fields">
            {[
              ['name', '姓名', '请输入姓名', 'text'],
              ['phone', '手机', '请输入手机号码', 'tel'],
              ['company', '公司', '请输入公司', 'text'],
              ['position', '职位', '请输入职位', 'text'],
              ['email', '邮箱', '请输入邮箱（选填）', 'email'],
            ].map(([name, label, placeholder, type]) => <label key={name} className="ei-field"><span>{label}</span><input name={name} type={type} value={form[name]} onChange={update} placeholder={placeholder} maxLength={name === 'phone' ? 11 : 100} autoComplete={name === 'name' ? 'name' : name === 'phone' ? 'tel' : 'off'} /></label>)}
          </div>
          <fieldset className="ei-events"><legend>请选择参加的活动（可多选）：</legend>{EVENT_OPTIONS.map((option) => <label key={option.value}><input type="checkbox" checked={form.events.includes(option.value)} onChange={() => toggleEvent(option.value)} />{option.label}</label>)}</fieldset>
          <p className="ei-notice">特别提醒：<br />1. 请参与掼蛋比赛的嘉宾于12:00-12:45完成现场签到。<br />2. 掼蛋比赛13:00正式开始，13:30后禁止入场。<br />3. 掼蛋比赛不接受现场报名。<br />4. 本活动最终解释权归主办方所有。</p>
          {error && <p className="ei-form-error" role="alert">{error}</p>}
          <button className="ei-submit" type="submit" disabled={busy}>{busy ? '提交中…' : '提交'}</button>
        </form>
      </section>}
      {page === 4 && <section className="ei-scene" aria-label="报名结果">
        <Image src={asset('status_registration_success')} className="ei-success" alt="感谢您的注册，我们已为您预留坐席" />
      </section>}
    </div>
    {page !== 3 && error && <div className="ei-toast" role="alert">{error}</div>}
    {formToast && <div className="ei-form-toast-mask"><div className="ei-form-toast" role="alert">{formToast}</div></div>}
    {blockedMessage && !previewPage && <div className="ei-blocked" role="alert">{blockedMessage}</div>}
  </main>
}
