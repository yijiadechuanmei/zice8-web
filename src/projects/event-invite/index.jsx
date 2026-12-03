import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { request } from '../../shared/api/request'
import { useWechatAuth } from '../../shared/hooks/useWechatAuth'
import { useWechatShare } from '../../shared/hooks/useWechatShare'
import { getQueryParam, sanitizeUrlForWechat } from '../../shared/utils/url'
import { getSubmission, submitRegistration } from './api'
import './style.css'

const TYPE = 'event_invite'
const KEY = 'naap27'
const FALLBACK_ASSETS = `https://assets.zice8.com/${TYPE}/${KEY}`
const EVENT_OPTIONS = [
  { value: 'card_game', label: '13:00–17:00 掼蛋争霸赛' },
  { value: 'dinner', label: '18:00–22:00 贺岁联欢宴' },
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

export default function EventInviteProject({ routeParams }) {
  const activityKey = routeParams?.activityKey || KEY
  const [config, setConfig] = useState(null)
  const [configError, setConfigError] = useState('')
  const inviteeName = cleanName(getQueryParam('name'))

  useEffect(() => {
    let active = true
    request(`/activities/${encodeURIComponent(activityKey)}/public-config`, { skipAuth: true })
      .then((data) => { if (active) { setConfig(data); document.title = data?.title || '2027新春联谊晚会' } })
      .catch((error) => { if (active) setConfigError(error.message || '活动加载失败') })
    return () => { active = false }
  }, [activityKey])

  if (configError) return <div className="ei-load-error" role="alert">{configError}</div>
  if (!config) return <div className="ei-load-error">活动加载中…</div>
  if (!inviteeName) return <NameSetup assetsBase={config.mobileConfig?.assetsBaseUrl || FALLBACK_ASSETS} />
  return <Invitation activityKey={activityKey} config={config} inviteeName={inviteeName} />
}

function NameSetup({ assetsBase }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const asset = (filename) => `${assetsBase}/${filename}.png`

  function createLink(event) {
    event.preventDefault()
    const value = cleanName(name)
    if (!value) { setError('请先填写受邀人姓名'); return }
    window.location.assign(makeInviteUrl(value))
  }

  return <main className="ei-shell">
    <div className="ei-stage">
      <Image src={asset('scene_title_divider')} className="ei-background" />
      <section className="ei-setup-copy" aria-label="邀请函正文">
        <div className="ei-setup-salutation"><span>尊敬的</span><span>阁下：</span></div>
        <p className="ei-setup-hello">您好！</p>
        <p className="ei-setup-message">值此辞旧迎新之际，诚邀您参加将于<br />2027年1月23日举办的“携全球洞见，筑<br />产业新质”2027 NAAP &amp; DCVA 新春联<br />谊晚会。</p>
      </section>
      <form className="ei-setup-form" onSubmit={createLink}>
        <label className="ei-visually-hidden" htmlFor="ei-invitee-name">受邀人姓名</label>
        <input id="ei-invitee-name" value={name} onChange={(event) => { setName(event.target.value); setError('') }} maxLength={100} autoComplete="name" enterKeyHint="done" placeholder="请输入姓名" />
        <button type="submit">设置</button>
        {error && <p className="ei-setup-error" role="alert">{error}</p>}
      </form>
    </div>
  </main>
}

function Invitation({ activityKey, config, inviteeName }) {
  const previewPage = import.meta.env.DEV ? Number(getQueryParam('preview')) : 0
  const [page, setPage] = useState([1, 2, 3, 4].includes(previewPage) ? previewPage : 0)
  const [submission, setSubmission] = useState(null)
  const [submissionLoaded, setSubmissionLoaded] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ ...initialForm, name: inviteeName })
  const touchStart = useRef(null)
  const { authReady, blockedMessage, reauth } = useWechatAuth(activityKey, config)
  const assetsBase = config.mobileConfig?.assetsBaseUrl || FALLBACK_ASSETS
  const asset = useCallback((filename) => `${assetsBase}/${filename}.png`, [assetsBase])
  const shareConfig = useMemo(() => ({
    ...config,
    shareTitle: `${inviteeName}，诚邀您参加2027新春联谊晚会`,
    shareLink: makeInviteUrl(inviteeName),
    shareImage: config.shareImage || asset('scene_title_divider'),
  }), [config, inviteeName, asset])
  useWechatShare(activityKey, shareConfig)

  useEffect(() => {
    if (!authReady) return
    let active = true
    getSubmission(activityKey)
      .then((data) => { if (active) { setSubmission(data?.submission || null); setSubmissionLoaded(true); setError('') } })
      .catch((err) => { if (active) { setError(err.message || '报名状态读取失败'); setSubmissionLoaded(false); if (err.status === 401) reauth('event-invite-mine') } })
    return () => { active = false }
  }, [activityKey, authReady, reauth])

  const next = useCallback(() => {
    if (page < 2) { setPage(page + 1); return }
    if (page === 2) {
      if (!submissionLoaded) { setError('报名状态正在加载，请稍后重试'); return }
      setPage(submission ? 4 : 3)
    }
  }, [page, submission, submissionLoaded])

  function onTouchStart(event) {
    if (event.target.closest('form')) return
    touchStart.current = { y: event.touches[0].clientY, x: event.touches[0].clientX }
  }
  function onTouchEnd(event) {
    if (!touchStart.current) return
    const dy = touchStart.current.y - event.changedTouches[0].clientY
    const dx = Math.abs(touchStart.current.x - event.changedTouches[0].clientX)
    touchStart.current = null
    if (Math.abs(dy) < 48 || dx > Math.abs(dy)) return
    if (dy > 0) next()
    else if (page === 4 || page === 3) setPage(2)
    else if (page > 0) setPage(page - 1)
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
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const payload = { ...form, name: cleanName(form.name), company: form.company.trim(), position: form.position.trim(), email: form.email.trim() || undefined }
    if (!payload.name || !/^1\d{10}$/.test(payload.phone) || !payload.company || !payload.position || payload.events.length === 0) {
      setError('请填写姓名、11位手机号、公司、职位，并至少选择一项活动')
      return
    }
    setBusy(true)
    try {
      await submitRegistration(activityKey, payload)
      setSubmission(payload)
      setPage(4)
      setError('')
    } catch (err) {
      if (err.status === 409) {
        const data = await getSubmission(activityKey).catch(() => null)
        if (data?.hasSubmitted) { setSubmission(data.submission); setPage(4); setError(''); return }
      }
      if (err.status === 401) reauth('event-invite-submit')
      setError(err.message || '提交失败，请稍后重试')
    } finally { setBusy(false) }
  }

  return <main className="ei-shell" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
    <div className="ei-stage">
      <Image src={asset(page === 0 ? 'scene_title_divider' : page === 1 || page === 4 ? 'scene_title_lower' : 'scene_title_upper')} className="ei-background" />
      {page === 0 && <section className="ei-scene" aria-label="专属邀请函">
        <Image src={asset('text_invitation_intro')} className="ei-intro-text" alt="诚邀您参加2027新春联谊晚会" />
        <strong className="ei-intro-name">{inviteeName}</strong>
      </section>}
      {page === 1 && <section className="ei-scene" aria-label="邀请函正文">
        <Image src={asset('panel_invitation_letter')} className="ei-letter" alt="邀请函" />
        <strong className="ei-letter-name">{inviteeName}</strong>
      </section>}
      {page === 2 && <section className="ei-scene" aria-label="活动介绍">
        <Image src={asset('panel_event_details')} className="ei-details" alt="活动时间：2027年1月23日，活动地点：上海市浦东新区东郊宾馆" />
        <Image src={asset('panel_event_schedule')} className="ei-schedule" alt="活动安排：签到、掼蛋争霸赛、晚宴" />
      </section>}
      {page === 3 && <section className="ei-scene" aria-label="提交参会信息">
        <form className="ei-registration" onSubmit={submit}>
          <h2>参会信息</h2>
          <div className="ei-fields">
            {[
              ['name', '姓名', '请输入姓名', 'text'],
              ['phone', '手机', '请输入手机号码', 'tel'],
              ['company', '公司', '请输入公司', 'text'],
              ['position', '职位', '请输入职位', 'text'],
              ['email', '邮箱', '选填', 'email'],
            ].map(([name, label, placeholder, type]) => <label key={name} className="ei-field"><span>{label}</span><input name={name} type={type} value={form[name]} onChange={update} placeholder={placeholder} maxLength={name === 'phone' ? 11 : 100} autoComplete={name === 'name' ? 'name' : name === 'phone' ? 'tel' : 'off'} /></label>)}
          </div>
          <fieldset className="ei-events"><legend>请选择参加的活动（可多选）</legend>{EVENT_OPTIONS.map((option) => <label key={option.value}><input type="checkbox" checked={form.events.includes(option.value)} onChange={() => toggleEvent(option.value)} />{option.label}</label>)}</fieldset>
          <p className="ei-notice">掼蛋比赛嘉宾请于12:00–12:45签到，比赛13:00开始，13:30后停止入场。</p>
          {error && <p className="ei-form-error" role="alert">{error}</p>}
          <button className="ei-submit" type="submit" disabled={busy}>{busy ? '提交中…' : '提交信息'}</button>
        </form>
      </section>}
      {page === 4 && <section className="ei-scene" aria-label="报名结果">
        <Image src={asset('status_registration_success')} className="ei-success" alt="感谢您的注册，我们已为您预留坐席" />
      </section>}
    </div>
    {page < 3 && <button className="ei-next" type="button" onClick={next} aria-label="上滑进入下一页"><span>上滑继续</span><span aria-hidden="true">⌃</span></button>}
    {page !== 3 && error && <div className="ei-toast" role="alert">{error}</div>}
    {blockedMessage && !previewPage && <div className="ei-blocked" role="alert">{blockedMessage}</div>}
  </main>
}
