import { useCallback, useEffect, useRef, useState } from 'react'
import { trackPageView } from '../../shared/analytics'
import { request } from '../../shared/api/request'
import { useWechatAuth } from '../../shared/hooks/useWechatAuth'
import { useWechatShare } from '../../shared/hooks/useWechatShare'
import Study, { Reader } from './Study'
import news from './news.json'
import Registration from './Registration'
import './style.css'

const title = '以学笃行强师德 理念先进正师风'
const closed = { early: '12月18日开放学习与答题', ended: '活动已结束' }

function Home({ data, notice, busy, onStudy, onQuiz }) {
  const done = data?.score != null
  const ready = data && data.studied >= data.requiredMs
  const hint =
    notice ||
    closed[data?.status] ||
    (!data
      ? '正在加载…'
      : done
        ? '今日已完成，获得 ' + data.score + ' 积分'
        : ready
          ? '今日学习已完成，可以开始答题'
          : '每日学习满 5 分钟，即可答题')
  return (
    <div className="sd-home">
      <div className="sd-hero" role="img" aria-label={title} />
      <div className="sd-entry">
        <p role="status">{hint}</p>
        <button className="sd-red" disabled={busy} onClick={onStudy}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1" />
          </svg>
          学习
        </button>
        <button className="sd-gold" disabled={busy} onClick={onQuiz}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M12 4H4v17h16v-9M8 16l1-4L19 2l3 3-10 10-4 1ZM16 5l3 3" />
          </svg>
          {done ? '查看成绩' : '开始答题'}
          <small>（当前积分：{data?.total ?? '—'}）</small>
        </button>
      </div>
      <dl className="sd-foot">
        <div>
          <dt>学习答题时间</dt>
          <dd>2026年12月18日—2026年12月27日</dd>
        </div>
        <div>
          <dt>主办单位</dt>
          <dd>津南区教育工会</dd>
        </div>
      </dl>
    </div>
  )
}

function Quiz({ testDay, questions, onBack, submit, busy, draft }) {
  const [index, setIndex] = useState(draft.index || 0)
  const [answers, setAnswers] = useState(draft.answers || Array(10).fill(''))
  const question = questions[index]
  const value = answers[index]
  function choose(letter) {
    const next = [...answers]
    next[index] = !question.multiple
      ? letter
      : value.includes(letter)
        ? value.replace(letter, '')
        : value + letter
    setAnswers(next)
  }
  return (
    <>
      <header className="sd-heading">
        <button disabled={busy} onClick={() => onBack({ index, answers })}>
          ‹ 首页
        </button>
        <h1>每日答题</h1>
        <span>{testDay ? '测试 12/' + testDay.slice(-2) : '每题 1 分'}</span>
      </header>
      <section className="sd-paper sd-quiz">
        <div className="sd-status">
          <strong>{question.multiple ? '多选题 · 全选对得分' : '单选题'}</strong>
          <span>
            {String(index + 1).padStart(2, '0')} <small>/ 10</small>
          </span>
        </div>
        <div className="sd-steps">
          {questions.map((_, i) => (
            <i key={i} className={i <= index ? 'filled' : ''} />
          ))}
        </div>
        <div
          className={
            'sd-body' +
            (question.title.length + question.options.join('').length > 100 ? ' sd-long' : '') +
            (question.title.length > 110 ||
            question.title.length + question.options.join('').length > 240
              ? ' sd-dense'
              : '')
          }
          key={index}
        >
          <h2>{question.title}</h2>
          <div className={'sd-options' + (question.options.length > 4 ? ' sd-pairs' : '')}>
            {question.options.map((text, i) => {
              const letter = 'ABCDEFGH'[i]
              return (
                <button
                  key={i}
                  aria-pressed={value.includes(letter)}
                  disabled={busy}
                  onClick={() => choose(letter)}
                >
                  <b>{letter}</b>
                  {text}
                </button>
              )
            })}
          </div>
        </div>
        <div className="sd-controls">
          {index > 0 && (
            <button className="sd-prev" disabled={busy} onClick={() => setIndex(index - 1)}>
              上一题
            </button>
          )}
          <button
            className="sd-red sd-action"
            disabled={busy || !value}
            onClick={() => (index === 9 ? submit(answers) : setIndex(index + 1))}
          >
            {index === 9 ? (busy ? '提交中…' : '提交答卷') : '下一题'}
          </button>
        </div>
      </section>
    </>
  )
}

function Result({ data, onBack, article, onRead }) {
  return (
    <div className="sd-result-layout">
      <section className="sd-result sd-paper">
        <div className="sd-medal" aria-hidden="true">
          ★
        </div>
        <h1>{data.testUserId ? '12月' + data.day.slice(-2) + '日测试成绩' : '今日答题已完成'}</h1>
        <p>答对 {data.score} 题，共 10 题</p>
        <div className="sd-points">
          <strong>{data.score}</strong> 积分
        </div>
        <p>
          当前累计积分 <b>{data.total}</b>
        </p>
        <button className="sd-red sd-action" onClick={onBack}>
          返回首页
        </button>
      </section>
      <button className="sd-news-card sd-paper" onClick={onRead}>
        <span className="sd-news-label">AI辅助教学新闻</span>
        <strong>{article.title}</strong>
        <span className="sd-news-link">
          阅读全文 <span aria-hidden="true">›</span>
        </span>
      </button>
    </div>
  )
}

const days = Array.from({ length: 10 }, (_, index) => '2026-12-' + (18 + index))

export default function Shide({ routeParams }) {
  const params = new URLSearchParams(window.location.search)
  const [testDay, setTestDay] = useState(() => {
    if (!params.has('debug')) return ''
    const selected = params.get('day')
    return days.includes(selected) ? selected : days[0]
  })
  function changeDay(day) {
    const url = new URL(window.location.href)
    url.searchParams.set('day', day)
    window.history.replaceState(null, '', url)
    setTestDay(day)
  }
  return (
    <Activity key={testDay} routeParams={routeParams} testDay={testDay} changeDay={changeDay} />
  )
}

function Activity({ routeParams, testDay, changeDay }) {
  const key = routeParams.activityKey
  const path = '/shide/' + encodeURIComponent(key) + (testDay ? '/debug/' + testDay : '')
  const [config, setConfig] = useState(null)
  const [data, setData] = useState(null)
  const [screen, setScreen] = useState('home')
  const [registerFor, setRegisterFor] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState({})
  const [recommended, setRecommended] = useState(
    () => news[Math.floor(Math.random() * news.length)],
  )
  const pending = useRef(false)
  const { authReady, blockedMessage, reauth } = useWechatAuth(key, config, {
    blockSnapshotUser: true,
  })
  useWechatShare(key, config)

  const handleError = useCallback(
    (e) => {
      if (e.status === 401 && reauth()) return
      if (e.status === 409) {
        window.location.reload()
        return
      }
      setError(e.status ? e.message : '网络异常，请重试')
    },
    [reauth],
  )

  useEffect(() => {
    let live = true
    request('/activities/' + encodeURIComponent(key) + '/public-config', {
      skipAuth: true,
    })
      .then((c) => {
        if (!live) return
        setConfig(
          testDay
            ? {
                ...c,
                shareLink: window.location.origin + window.location.pathname,
              }
            : c,
        )
      })
      .catch((e) => {
        if (live) handleError(e)
      })
    return () => {
      live = false
    }
  }, [key, handleError, testDay])

  useEffect(() => {
    if (!authReady) return
    if (!testDay) trackPageView(key, '/shide', { activityType: 'shide' })
    let live = true
    request(path, { cache: 'no-store' })
      .then((d) => {
        if (live) setData(d)
      })
      .catch((e) => {
        if (live) handleError(e)
      })
    return () => {
      live = false
    }
  }, [authReady, key, path, handleError, testDay])

  // Use the API's remaining time to Beijing midnight, including after backgrounding.
  const resetIn = data?.resetIn
  useEffect(() => {
    if (!resetIn) return
    const boundary = Date.now() + resetIn
    const check = () => {
      if (Date.now() >= boundary) window.location.reload()
    }
    const timer = setTimeout(check, resetIn + 100)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pageshow', check)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('pageshow', check)
    }
  }, [resetIn])

  const progress = useCallback((result) => {
    setData((prev) => ({ ...prev, ...result }))
  }, [])

  function back(saved) {
    if (saved) setDraft(saved)
    setScreen('home')
    setError('')
  }
  async function open(action, answers, profile) {
    if (pending.current || blockedMessage) return
    if (!data) {
      if (error) window.location.reload()
      return
    }
    if (data.status !== 'active') return setError(closed[data.status])
    if (data.registered === false && !profile && (action === 'study' || action === 'quiz')) {
      setError('')
      setRegisterFor(data.studied < data.requiredMs ? 'study' : action)
      return
    }
    if (action === 'quiz') {
      if (data.score != null && !profile) {
        setRecommended(news[Math.floor(Math.random() * news.length)])
        return setScreen('result')
      }
      if (data.studied < data.requiredMs) return setError('请先完成今日 5 分钟学习')
    }
    pending.current = true
    setBusy(true)
    setError('')
    try {
      const result = await request(path + '/' + action, {
        method: 'POST',
        body: JSON.stringify({ day: data.day, answers, profile }),
      })
      setRegisterFor('')
      if (action === 'skip') {
        progress(result)
        return
      }
      setData((prev) => ({ ...result, testUserId: prev?.testUserId }))
      if (result.score != null) setRecommended(news[Math.floor(Math.random() * news.length)])
      setScreen(action === 'study' ? 'study' : result.score != null ? 'result' : 'quiz')
    } catch (e) {
      handleError(e)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  const quiz = () => open('quiz')
  return (
    <main className="sd-shell">
      <div className="sd-canvas" inert={!!registerFor}>
        <div
          className={'sd-stage ' + (screen === 'home' ? '' : 'sd-inner sd-' + screen + '-stage')}
        >
          {testDay && data && screen === 'home' && (
            <label className="sd-debug">
              测试 · ID {data.testUserId}
              <select
                aria-label="测试日期"
                value={testDay}
                disabled={busy}
                onChange={(e) => changeDay(e.target.value)}
              >
                {days.map((day) => (
                  <option key={day} value={day}>
                    12月{day.slice(-2)}日
                  </option>
                ))}
              </select>
            </label>
          )}
          {screen === 'home' && (
            <Home
              data={data}
              notice={blockedMessage || (!data && error)}
              busy={busy}
              onStudy={() => open('study')}
              onQuiz={quiz}
            />
          )}
          {screen === 'study' && (
            <Study
              path={path}
              data={data}
              skip={testDay ? () => open('skip') : null}
              onProgress={progress}
              onError={handleError}
              onBack={() => back()}
              onQuiz={quiz}
              busy={busy}
            />
          )}
          {screen === 'quiz' && (
            <Quiz
              testDay={testDay}
              questions={data.questions}
              onBack={back}
              submit={(answers) => open('submit', answers)}
              busy={busy}
              draft={draft}
            />
          )}
          {screen === 'result' && (
            <Result
              data={data}
              article={recommended}
              onBack={() => back()}
              onRead={() => setScreen('news')}
            />
          )}
          {screen === 'news' && (
            <>
              <header className="sd-heading sd-news-heading">
                <button onClick={() => setScreen('result')}>‹ 成绩</button>
                <h1>教学新闻</h1>
                <span>延伸阅读</span>
              </header>
              <section className="sd-paper">
                <Reader
                  key={recommended.id}
                  article={recommended.article}
                  day={'news-' + recommended.id}
                />
                <button className="sd-red sd-action" onClick={() => setScreen('result')}>
                  返回成绩
                </button>
              </section>
            </>
          )}
          {error && data && !registerFor && (
            <div className="sd-shade" onClick={() => setError('')}>
              <div
                className="sd-dialog"
                role="alertdialog"
                aria-modal="true"
                onClick={(e) => e.stopPropagation()}
              >
                <p>{error}</p>
                <button autoFocus className="sd-red sd-action" onClick={() => setError('')}>
                  知道了
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {registerFor && (
        <Registration
          schools={data.schools}
          action={registerFor}
          busy={busy}
          error={error}
          onConfirm={(profile) => open(registerFor, undefined, profile)}
          onClose={() => {
            setRegisterFor('')
            setError('')
          }}
        />
      )}
    </main>
  )
}
