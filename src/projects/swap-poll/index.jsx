import PhoneCheck from './PhoneCheck'
import { useEffect, useRef, useState } from 'react'
import { request } from '../../shared/api/request'
import { useWechatAuth } from '../../shared/hooks/useWechatAuth'
import { useWechatShare } from '../../shared/hooks/useWechatShare'
import resultStudio from './assets/result-studio.jpg'
import rewardTicket from './assets/reward-ticket.svg'
import './style.css'

const phones = ['19882617696', '19882617697']
const statusText = {
  pending: '待验证',
  ready: '待领取',
  locked: '客服办理中',
  paid: '已发放',
  full: '名额已满',
}

export default function SwapPoll({ routeParams }) {
  const key = routeParams.activityKey
  const path = '/swap-poll/' + encodeURIComponent(key)
  const assetBase =
    'https://assets.zice8.com/swap_poll/' + encodeURIComponent(key)
  const [config, setConfig] = useState(null)
  const [data, setData] = useState(null)
  const [index, setIndex] = useState(-1)
  const [answers, setAnswers] = useState([])
  const [other, setOther] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [backward, setBackward] = useState(false)
  const start = useRef(null)
  const submitting = useRef(false)
  const { authReady, blockedMessage } = useWechatAuth(key, config)
  useWechatShare(key, config)

  useEffect(() => {
    let live = true
    request('/activities/' + encodeURIComponent(key) + '/public-config', {
      skipAuth: true,
    })
      .then((c) => {
        if (live) setConfig(c)
      })
      .catch((e) => {
        if (live) setError(e.message)
      })
    return () => {
      live = false
    }
  }, [key])
  useEffect(() => {
    if (!authReady) return
    let live = true
    request(path)
      .then((d) => {
        if (live) setData(d)
      })
      .catch((e) => {
        if (live) setError(e.message)
      })
    return () => {
      live = false
    }
  }, [authReady, path])

  const q = data?.questions[index]
  const values = answers[index] || []
  const record = data?.record
  const last = !!q && index === data.questions.length - 1
  function choose(v) {
    if (busy) return
    let next = [v]
    if (q.multiple) {
      next = values.includes(v) ? values.filter((x) => x !== v) : [...values, v]
      if (q.id === 4 && next.includes(6))
        next = v === 6 ? [6] : next.filter((x) => x !== 6)
    }
    setAnswers((prev) => {
      const copy = [...prev]
      copy[index] = next
      return copy
    })
    setError('')
  }
  function go(i) {
    setBackward(i < index)
    setIndex(i)
    setError('')
  }
  async function advance(submit = false) {
    if (!q || submitting.current) return
    if (!values.length || (q.id === 3 && values.includes(4) && !other.trim())) {
      setError(values.length ? '请填写其他充电方式' : '请先选择答案')
      return
    }
    if (!last) {
      go(index + 1)
      return
    }
    if (!submit) return
    submitting.current = true
    setBusy(true)
    setError('')
    try {
      const result = await request(path, {
        method: 'POST',
        body: JSON.stringify({ answers, other }),
      })
      setData((d) => ({ ...d, record: result }))
    } catch (e) {
      setError(e.message || '提交失败，请重试')
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }
  const hero = !q && !record
  const screen = record ? 'result' : hero ? 'home' : 'survey'
  return (
    <main className={'sp-shell sp-' + screen + '-screen'}>
      <div className="sp-inner">
        <header className="sp-head">
          <img
            className="sp-logo"
            src={assetBase + '/logo.png'}
            alt="小正快跑"
          />
          <span className="sp-location">四川 / 广安</span>
        </header>
        {record ? (
          <section
            className={
              'sp-result' +
              (record.state === 'ready' && config?.mobileConfig?.groupQrUrl
                ? ' sp-result-group'
                : '')
            }
          >
            <div className="sp-result-content">
              <div className="sp-result-hero">
                <img
                  className="sp-result-artwork"
                  src={resultStudio}
                  alt="小正快跑换电柜、电池与电动车"
                />
                <div>
                  <span className="sp-result-label">广安车主调研</span>
                  <h1>感谢参与</h1>
                  <p>问卷已完成</p>
                </div>
              </div>
              {record.code || record.state === 'pending' ? (
                <div className="sp-reward">
                  <img
                    className="sp-reward-art"
                    src={rewardTicket}
                    alt=""
                    aria-hidden="true"
                  />
                  <div className="sp-reward-head">
                    <span>问卷完成奖励</span>
                    <b
                      className={
                        'sp-reward-state sp-reward-state-' + record.state
                      }
                    >
                      {statusText[record.state]}
                    </b>
                  </div>
                  <div className="sp-reward-value">
                    <span>¥</span>
                    <strong>10</strong>
                    <div className="sp-reward-unit">
                      <b>现金奖励</b>
                      <small>客服核销后发放</small>
                    </div>
                  </div>
                  {record.state === 'pending' ? (
                    <PhoneCheck
                      path={path}
                      onDone={(record) => setData((d) => ({ ...d, record }))}
                    />
                  ) : (
                    <div className="sp-claim-code">
                      <span>专属领取码</span>
                      <output>{record.code}</output>
                    </div>
                  )}
                </div>
              ) : (
                <div className="sp-result-full">
                  <strong>奖励名额已满</strong>
                  <p>100 份现金奖励名额已用完，你的问卷已成功提交。</p>
                </div>
              )}
              {record.state === 'pending' && (
                <p className="sp-result-note">
                  问卷已保存。前 100
                  名完成手机验证的车主可获得领取码，每个微信和手机号各限一次。
                </p>
              )}
              {record.state === 'ready' && (
                <div className="sp-ready-instructions">
                  <p className="sp-result-note">
                    截图本页，加入「小正换电广安车主群」并私信群内客服领取。请勿在群聊公开领取码。
                  </p>
                  {config?.mobileConfig?.groupQrUrl && (
                    <img
                      className="sp-qr"
                      src={config.mobileConfig.groupQrUrl}
                      alt="长按识别广安车主群二维码"
                    />
                  )}
                </div>
              )}
              {record.state === 'locked' && (
                <p className="sp-result-note">
                  客服正在办理，请在原会话中确认转账进度。
                </p>
              )}
              {record.state === 'paid' && (
                <p className="sp-result-note">
                  奖励已登记发放，请在原微信会话中查看。
                </p>
              )}
            </div>
            <div className="sp-result-footer">
              <div className="sp-mini-program">
                <div>
                  <strong>小正快跑小程序</strong>
                  <span>长按识别，了解换电服务</span>
                </div>
                <img src={assetBase + '/qr.jpg'} alt="小正快跑小程序码" />
              </div>
              {record.code && (
                <div className="sp-contacts">
                  <span>活动客服</span>
                  {phones.map((p) => (
                    <a key={p} href={'tel:' + p}>
                      {p}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : hero ? (
          <>
            <section className="sp-intro">
              <span className="sp-kicker">小正快跑换电宝</span>
              <h1>
                广安车主
                <br />
                调研问卷
              </h1>
              <p>你平时怎样给电动车补电？</p>
            </section>
            <figure className="sp-art">
              <img
                src={assetBase + '/product.png'}
                alt="小正快跑换电柜、电池与电动车"
              />
            </figure>
            <div className="sp-home-base">
              <div className="sp-models" aria-label="各型号续航">
                {[
                  ['Pro', '50'],
                  ['MAX', '100'],
                  ['Ultra', '150'],
                ].map(([name, km]) => (
                  <div key={name}>
                    <b>{name}</b>
                    <span>
                      {km} <small>km</small>
                    </span>
                  </div>
                ))}
              </div>
              <footer className="sp-foot">
                <div className="sp-survey-info">
                  <strong>18 道题目</strong>
                  <span>约 3 分钟</span>
                </div>
                <p>
                  {data?.remaining === 0
                    ? '奖励名额已满，仍可提交问卷'
                    : '前 100 名完成手机验证可领 10 元，微信和手机号各限一次'}
                </p>
                {error ? (
                  <button onClick={() => window.location.reload()}>
                    {error} · 点击重试
                  </button>
                ) : (
                  <button
                    disabled={!data || !!blockedMessage}
                    onClick={() => go(0)}
                  >
                    {blockedMessage || (data ? '开始调研' : '正在加载问卷…')}
                  </button>
                )}
              </footer>
            </div>
          </>
        ) : (
          <>
            <div className="sp-progress">
              <span>广安车主调研</span>
              <b>
                {String(index + 1).padStart(2, '0')}{' '}
                <em>/ {data.questions.length}</em>
              </b>
            </div>
            <div className="sp-track">
              <i
                style={{
                  width: ((index + 1) / data.questions.length) * 100 + '%',
                }}
              />
            </div>
            <section
              key={index}
              className={'sp-question ' + (backward ? 'sp-prev' : '')}
              onTouchStart={(e) => {
                start.current = [e.touches[0].clientX, e.touches[0].clientY]
              }}
              onTouchEnd={(e) => {
                if (!start.current || busy) return
                const dx = e.changedTouches[0].clientX - start.current[0],
                  dy = e.changedTouches[0].clientY - start.current[1]
                start.current = null
                if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.6)
                  return
                if (dx > 0 && index > 0) go(index - 1)
                else if (dx < 0 && !last) advance()
              }}
            >
              <span className="sp-kicker">
                {q.multiple ? '多选题' : '单选题'}
              </span>
              <h2>{q.title}</h2>
              <div
                className={
                  'sp-options ' + (q.options.length > 5 ? 'sp-dense' : '')
                }
              >
                {q.options.map((o, v) => (
                  <button
                    type="button"
                    disabled={busy}
                    key={v}
                    aria-pressed={values.includes(v)}
                    onClick={() => choose(v)}
                  >
                    <i>{String.fromCharCode(65 + v)}</i>
                    <span>{o}</span>
                    <span
                      className={'sp-choice ' + (q.multiple ? 'sp-check' : '')}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
              {q.id === 3 && values.includes(4) && (
                <input
                  className="sp-other"
                  aria-label="其他充电方式"
                  placeholder="请填写其他充电方式"
                  maxLength={120}
                  value={other}
                  onChange={(e) => setOther(e.target.value)}
                />
              )}
            </section>
            <footer className="sp-nav">
              <span role="alert">{error}</span>
              <div>
                <button disabled={busy} onClick={() => go(index - 1)}>
                  上一步
                </button>
                <button disabled={busy} onClick={() => advance(true)}>
                  {busy ? '正在提交…' : last ? '提交问卷' : '下一题　→'}
                </button>
              </div>
            </footer>
          </>
        )}
      </div>
    </main>
  )
}
