import { useCallback, useEffect, useRef, useState } from 'react'
import { useWechatAuth } from '../../shared/hooks/useWechatAuth'
import { clearDraft, post, restoredDraft, tabProgress, useDraft } from './progress'
import './style.css'

const roleLabels = { leader: '工作负责人', foreman: '班组长' }

function Helmet() {
  return <svg className="tr-helmet" viewBox="0 0 240 144" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="tr-shell" x1="0" y1="0" x2=".8" y2="1">
        <stop stopColor="#ffea94" /><stop offset="1" stopColor="#ffad27" />
      </linearGradient>
    </defs>
    <ellipse cx="120" cy="126" rx="92" ry="9" fill="#146e68" opacity=".13" />
    <g stroke="#143a43" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M49 100v-9a70 70 0 0 1 140-1v9" fill="url(#tr-shell)" />
      <path d="M82 83q2-32 17-51M154 83q-2-32-16-51" opacity=".45" />
      <path d="M106 68l-4-46q0-9 9-9h16q9 0 9 9l-4 46" fill="#ffda62" />
      <path d="M65 72q4-13 13-22M114 24l1 24" stroke="#fff4bd" strokeWidth="6"/>
      <path d="M46 88q72 9 146 0v12l12 6q6 6-3 9-81 20-164 0-7-3-2-9l11-6Z" fill="#ffc33f"/>
      <path d="M46 100q74 10 146 0"/>
      <path d="M166 82l22-8 22 8v16q0 21-22 31-22-10-22-31Z" fill="#008577" />
      <path d="M178 99l7 7 14-16" stroke="#fff" strokeWidth="5"/>
    </g>
    <path d="M30 29v22M19 40h22M206 14v16M198 22h16M224 51h8" stroke="#158977" strokeLinecap="round" strokeWidth="4"/>
  </svg>
}

function Entry({ onEnter, busy, error }) {
  const [code, setCode] = useState('')
  return <form className="tr-entry" onSubmit={event => { event.preventDefault(); onEnter(code) }}>
    <Helmet />
    <h1>外聘技工等级评价</h1>
    <p>匿名评价 · 无需填写个人信息</p>
    <div className="tr-login">
      <label htmlFor="tr-code">评价身份码</label>
      <input id="tr-code" inputMode="numeric" autoComplete="off" placeholder="请输入 8 位身份码" value={code}
        onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 8))} />
      <div role="alert">{error}</div>
      <button className="tr-main" disabled={code.length !== 8 || busy}>{busy ? '验证中…' : '进入评价'}</button>
    </div>
    <small>请向活动组织者获取对应身份码</small>
  </form>
}

const total = scores => scores.reduce((sum, value) => sum + value, 0)

const wechatConfig = { accessMode: 'wechat_required', oauthScope: 'snsapi_base', requireUserinfo: false }

export default function TechRate({ routeParams }) {
  const { activityKey } = routeParams
  const { authReady, blockedMessage, reauth } = useWechatAuth(activityKey, wechatConfig, {
    blockSnapshotUser: true, compactOAuthRedirect: true,
  })
  if (!authReady) return <main className="tr-page"><p>{blockedMessage || '正在验证微信身份…'}</p></main>
  return <Evaluation key={activityKey} path={'/tech-rate/' + encodeURIComponent(activityKey)} reauth={reauth} />
}

function Evaluation({ path, reauth }) {
  const [session, setSession] = useState(null)
  const [page, setPage] = useState('entry')
  const [selected, setSelected] = useState([])
  const [answers, setAnswers] = useState({})
  const [person, setPerson] = useState(0)
  const [index, setIndex] = useState(0)
  const [busy, setBusy] = useState(() => Boolean(tabProgress(path)))
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])

  const { workers = [], role, questions = [] } = session || {}
  const completed = new Map(session?.completed.map(row => [row.worker, row]))
  const available = workers.filter(worker => !completed.has(worker))
  const name = selected[person]
  const question = questions[index]
  const max = questions.reduce((sum, q) => sum + Math.max(...q.options.map(o => o.score)), 0)
  const complete = worker => questions.every((_, i) => answers[worker]?.[i] !== undefined)
  const pending = selected.findIndex(worker => !complete(worker))
  const reviewing = page === 'review'

  const exit = useCallback((reason = '') => {
    clearTimeout(timer.current)
    tabProgress(path, null)
    setSelected([])
    setSession(null)
    setAnswers({})
    setError(reason)
    setBusy(false)
    setPage('entry')
  }, [path])

  const expired = useCallback(e => {
    if (e.status === 401) reauth('tech-rate-session')
    else exit('请重新输入身份码恢复进度')
  }, [exit, reauth])

  const { status, reset, flushDraft } = useDraft(path, session, { selected, answers, page, person, index, editing, submitting: busy && reviewing }, expired)

  const restore = useCallback(data => {
    if (!data.progressId || !Array.isArray(data.completed)) throw new Error('未取得评价状态')
    const draft = restoredDraft(data)
    const ratings = (draft?.ratings || []).filter(r => !data.completed.some(done => done.worker === r.worker))
    const changed = ratings.length !== (draft?.ratings.length || 0)
    tabProgress(path, data.progressId)
    reset(draft?.revision || data.revision, ratings.length > 0)
    setSession(data)
    setSelected(ratings.map(r => r.worker))
    setAnswers(Object.fromEntries(ratings.map(r => [r.worker, r.scores])))
    setPerson(changed ? 0 : draft?.person || 0)
    setIndex(draft?.index || 0)
    setEditing(draft?.editing || false)
    setPage(changed ? 'select' : draft?.page || 'select')
    setBusy(false)
    setError('')
  }, [path, reset])

  useEffect(() => {
    const progressId = tabProgress(path)
    if (!progressId) return
    let live = true
    post(path, 'state', {}, progressId)
      .then(data => { if (live) restore(data) })
      .catch(e => { if (live) expired(e) })
    return () => { live = false }
  }, [path, expired, restore])

  async function enter(code) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      restore(await post(path, 'enter', { code }))
    } catch (e) {
      if (e.status === 401) expired(e)
      else setError(e.status ? e.message : '连接失败，请重试')
    } finally { setBusy(false) }
  }

  function openWorker(i) {
    setPerson(i)
    const first = questions.findIndex((_, j) => answers[selected[i]]?.[j] === undefined)
    setIndex(Math.max(0, first))
    setEditing(false)
    setPage(first < 0 ? 'summary' : 'rate')
  }

  function choose(value) {
    if (busy) return
    const scores = [...(answers[name] || [])]
    scores[index] = value
    setAnswers({ ...answers, [name]: scores })
    setBusy(true)
    timer.current = setTimeout(() => {
      if (editing || index === questions.length - 1) setPage('summary')
      else setIndex(index + 1)
      setBusy(false)
    }, 210)
  }

  async function submit() {
    if (busy || pending >= 0) return
    setBusy(true)
    setError('')
    try {
      const ratings = selected.map(worker => ({ worker, scores: answers[worker] }))
      const result = await post(path, 'submit', { ratings }, session.progressId)
      if (result.count !== ratings.length || !result.createdAt) throw new Error('未确认提交')
      clearDraft(session)
      setSession({ ...session, completed: [...session.completed, ...ratings.map(r => ({
        worker: r.worker, total: total(r.scores), role,
      }))] })
      setPage('done')
    } catch (e) {
      if (e.status === 409) {
        try {
          restore(await post(path, 'state', {}, session.progressId))
          setError('已移除重复评价，请核对其余技工')
        } catch { exit('请重新进入查看已评名单') }
      } else if (e.status === 401 || e.status === 403) expired(e)
      else setError(e.status ? e.message : '提交未确认，请重试，评分已保留')
    } finally { setBusy(false) }
  }

  async function continueRating() {
    setBusy(true)
    try { restore(await post(path, 'state', {}, session.progressId)) }
    catch (e) { expired(e) }
  }

  return <main className="tr-page">
    <section className={'tr-shell tr-' + page + '-page'}>
      {page === 'entry' ? <Entry onEnter={enter} busy={busy} error={error} />
        : page === 'done' ? <>
          <header><strong>外聘技工等级评价</strong><span>{roleLabels[role]}</span></header>
          <h1>评价已提交</h1>
          <p>已记录 {selected.length} 位技工的评分，无需重复提交</p>
          <div className="tr-names">
            {selected.map(worker => <div className="tr-receipt" key={worker}>{worker}<small>{total(answers[worker])} 分</small></div>)}
          </div>
          <footer>
            <button disabled={busy} onClick={() => exit()}>返回首页</button>
            {available.length > 0 && <button className="tr-main" disabled={busy} onClick={continueRating}>继续评价其他技工</button>}
          </footer>
        </>
          : <>
            <header><strong aria-live="polite">{status || '外聘技工等级评价'}</strong><span>{roleLabels[role]}</span></header>
            {(page === 'select' || reviewing) && <>
              <div className="tr-heading"><h1>{reviewing ? '确认评价' : '选择技工'}</h1>
                <button disabled={busy} onClick={reviewing ? () => setPage('select') : () => { flushDraft(); exit() }}>{reviewing ? '调整名单' : '退出'}</button>
              </div>
              <div className="tr-line">
                <p>{reviewing ? '点击姓名可查看和修改评分' : '每位技工限评一次，可分批提交'}</p>
                {!reviewing && available.length > 0 && <button onClick={() => setSelected(selected.length === available.length ? [] :
                  [...selected, ...available.filter(w => !selected.includes(w))])}>{selected.length === available.length ? '清空' : '全选'}</button>}
              </div>
              <div className="tr-names">
                {(reviewing ? selected : workers).map(worker => {
                  const done = completed.get(worker)
                  if (done) return <button key={worker} disabled className="tr-rated">{worker}<small>已评 {done.total}/{done.role === 'leader' ? 30 : 15}</small></button>
                  const order = selected.indexOf(worker)
                  return <button key={worker} disabled={busy} aria-pressed={reviewing ? undefined : order >= 0}
                    onClick={() => reviewing ? openWorker(order) : setSelected(order >= 0
                      ? selected.filter(w => w !== worker) : [...selected, worker])}>
                    {worker}{reviewing ? <small>{total(answers[worker])} 分</small> : order >= 0 && <i>{order + 1}</i>}
                  </button>
                })}
              </div>
              <footer>
                {error && <div role="alert">{error}</div>}
                {reviewing ? <>
                  <p>共 {selected.length} 人 · 每人满分 {max} 分 · 提交后不可修改</p>
                  <button className="tr-main" disabled={busy} onClick={submit}>{busy ? '提交中…' : '确认匿名提交'}</button>
                </> : <button className="tr-main" disabled={!selected.length} onClick={() => pending < 0 ? setPage('review') : openWorker(pending)}>
                  {!available.length ? '已完成全部评价' : selected.length && pending < 0 ? '核对评分' : '开始评价'}{selected.length > 0 && '（' + selected.length + ' 人）'}
                </button>}
              </footer>
            </>}
            {(page === 'rate' || page === 'summary') && <>
              <div className="tr-heading"><h1>{name}</h1><span>第 {person + 1} / {selected.length} 人</span></div>
              {page === 'rate' ? <>
                <div className="tr-steps">{questions.map((q, i) => <span key={q.id} className={i === index ? 'current' : answers[name]?.[i] !== undefined ? 'filled' : ''} />)}</div>
                <div className="tr-count">第 {index + 1} / {questions.length} 项</div>
                <h2>{question.text.replace(/^\d+\. /, '')}</h2>
                <div className="tr-options" key={name + question.id}>
                  {question.options.map(o => <button key={o.score} disabled={busy} aria-pressed={answers[name]?.[index] === o.score}
                    onClick={() => choose(o.score)}><span>{o.label.slice(1)}</span><b>{o.score} 分</b></button>)}
                </div>
                <footer className="tr-line">
                  <button disabled={busy} onClick={() => editing ? setPage('summary') : index ? setIndex(index - 1) : setPage('select')}>
                    {editing ? '返回核对' : index ? '‹ 上一项' : '‹ 选择技工'}
                  </button><p>{editing ? '点选后返回核对' : '点选后自动进入下一项'}</p>
                </footer>
              </> : <>
                <div className="tr-line tr-score"><p>点击项目可修改</p><span><b>{total(answers[name])}</b> / {max} 分</span></div>
                <div className="tr-breakdown">
                  {questions.map((q, i) => <button key={q.id} onClick={() => { setEditing(true); setIndex(i); setPage('rate') }}>
                    {q.short.replace(/^\d+ /, '')}<b>{answers[name][i]} 分</b></button>)}
                </div>
                <footer>
                  {pending >= 0 && <button className="tr-back" onClick={() => setPage('select')}>调整名单</button>}
                  <button className="tr-main" onClick={() => pending < 0 ? setPage('review') : openWorker(pending)}>
                    {pending < 0 ? '核对全部评价' : '下一位 · ' + selected[pending]}</button>
                </footer>
              </>}
            </>}
          </>}
    </section>
  </main>
}
