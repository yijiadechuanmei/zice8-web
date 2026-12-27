import { useEffect, useRef, useState } from 'react'
import { request } from '../../shared/api/request'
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

export default function TechRate({ routeParams }) {
  const path = '/tech-rate/' + encodeURIComponent(routeParams.activityKey)
  const [session, setSession] = useState(null)
  const [page, setPage] = useState('entry')
  const [selected, setSelected] = useState([])
  const [answers, setAnswers] = useState({})
  const [person, setPerson] = useState(0)
  const [index, setIndex] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])

  const { workers = [], role, questions = [] } = session || {}
  const name = selected[person]
  const question = questions[index]
  const max = questions.reduce((sum, q) => sum + Math.max(...q.options.map(o => o.score)), 0)
  const complete = worker => questions.every((_, i) => answers[worker]?.[i] !== undefined)
  const pending = selected.findIndex(worker => !complete(worker))
  const reviewing = page === 'review'

  async function enter(code) {
    setBusy(true)
    setError('')
    try {
      const data = await request(path + '/enter', { method: 'POST', skipAuth: true, body: JSON.stringify({ code }) })
      setSession(data)
      setPage('select')
    } catch (e) {
      setError(e.status ? e.message : '连接失败，请重试')
    } finally { setBusy(false) }
  }

  function exit() {
    if (Object.keys(answers).length && !window.confirm('退出后将清除本次未提交的评分，确定退出吗？')) return
    setSelected([])
    setSession(null)
    setAnswers({})
    setError('')
    setPage('entry')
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
      await request(path + '/submit', {
        method: 'POST', skipAuth: true, headers: { Authorization: 'Bearer ' + session.token },
        body: JSON.stringify({ ratings: selected.map(worker => ({ worker, scores: answers[worker] })) }),
      })
      setPage('done')
      setAnswers({})
      setSession(null)
    } catch (e) {
      setError(e.status ? e.message : '网络异常，请重试')
    } finally { setBusy(false) }
  }

  return <main className="tr-page">
    <section className={'tr-shell tr-' + page + '-page'}>
      {page === 'entry' ? <Entry onEnter={enter} busy={busy} error={error} />
        : page === 'done' ? <div className="tr-done"><b>✓</b><h1>评价已提交</h1>
          <p>已匿名提交 {selected.length} 位技工的评价</p>
          <button className="tr-main" onClick={exit}>返回首页</button></div>
          : <>
            <header><strong>外聘技工等级评价</strong><span>{roleLabels[role]}</span></header>
            {(page === 'select' || reviewing) && <>
              <div className="tr-heading"><h1>{reviewing ? '确认评价' : '选择技工'}</h1>
                <button disabled={busy} onClick={reviewing ? () => setPage('select') : exit}>{reviewing ? '调整名单' : '退出'}</button>
              </div>
              <div className="tr-line">
                <p>{reviewing ? '点击姓名可查看和修改评分' : '可多选，按选择顺序逐人评分'}</p>
                {!reviewing && <button onClick={() => setSelected(selected.length === workers.length ? [] :
                  [...selected, ...workers.filter(w => !selected.includes(w))])}>{selected.length === workers.length ? '清空' : '全选'}</button>}
              </div>
              <div className="tr-names">
                {(reviewing ? selected : workers).map(worker => {
                  const order = selected.indexOf(worker)
                  return <button key={worker} disabled={busy} aria-pressed={reviewing ? undefined : order >= 0}
                    onClick={() => reviewing ? openWorker(order) : setSelected(order >= 0
                      ? selected.filter(w => w !== worker) : [...selected, worker])}>
                    {worker}{reviewing ? <small>{total(answers[worker])} 分</small> : order >= 0 && <i>{order + 1}</i>}
                  </button>
                })}
              </div>
              <footer>
                {reviewing ? <>
                  {error && <div role="alert">{error}</div>}
                  <p>共 {selected.length} 人 · 每人满分 {max} 分 · 提交后不可修改</p>
                  <button className="tr-main" disabled={busy} onClick={submit}>{busy ? '提交中…' : '确认匿名提交'}</button>
                </> : <button className="tr-main" disabled={!selected.length} onClick={() => pending < 0 ? setPage('review') : openWorker(pending)}>
                  {selected.length && pending < 0 ? '核对评分' : '开始评价'}{selected.length > 0 && '（' + selected.length + ' 人）'}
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
