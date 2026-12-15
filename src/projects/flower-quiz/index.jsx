import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import DatePicker from 'antd-mobile/es/components/date-picker'
import { createPortal } from 'react-dom'
import { request } from '../../shared/api/request'
import { trackPageView } from '../../shared/analytics'
import DesignStage from '../../shared/components/DesignStage'
import { useWechatAuth } from '../../shared/hooks/useWechatAuth'
import { useWechatShare } from '../../shared/hooks/useWechatShare'
import { results } from './results'
import './style.css'

function ImageLayer({
  file,
  x,
  y,
  w,
  h,
  label = '',
  action,
  disabled,
  className = '',
  rotation,
}) {
  const image = (
    <img
      src={file + '.png'}
      alt={label}
      draggable={false}
      style={
        rotation === undefined
          ? undefined
          : { transform: 'rotate(' + rotation + 'deg)' }
      }
    />
  )
  const props = {
    style: { left: x, top: y, width: w, height: h },
    className: 'fq-layer ' + className,
  }
  return action ? (
    <button type="button" {...props} disabled={disabled} onClick={action}>
      {image}
    </button>
  ) : (
    <div {...props}>{image}</div>
  )
}
function Reservation({ data, busy, onReserve, back, base }) {
  const { prize, config } = data
  const expired = config.start > config.end
  const [visitDate, setVisitDate] = useState('')
  const [dateOpen, setDateOpen] = useState(false)
  const pickerHost = useRef(null)
  const dateValue = (value) =>
    new Date(...value.split('-').map((n, i) => Number(n) - (i === 1 ? 1 : 0)))
  return (
    <>
      <ImageLayer
        file={base + 'reserve-panel'}
        x={41}
        y={397}
        w={673}
        h={511}
      />
      <div className="fq-congrats">
        <h2>恭喜您，获得</h2>
        <strong>{prize.name}</strong>
      </div>
      <form
        className="fq-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (
            !visitDate ||
            visitDate < config.start ||
            visitDate > config.end
          ) {
            setDateOpen(true)
            return
          }
          onReserve(Object.fromEntries(new FormData(e.currentTarget)))
        }}
      >
        <label>
          <span>姓名</span>
          <input
            name="name"
            autoComplete="name"
            maxLength={40}
            placeholder="请输入姓名"
            disabled={busy}
            required
          />
        </label>
        <label>
          <span>手机</span>
          <input
            name="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            maxLength={11}
            pattern="1[3-9][0-9]{9}"
            required
            placeholder="请输入手机号"
            disabled={busy}
          />
        </label>
        <div className="fq-date-field">
          <span id="fq-date-label">到访日期</span>
          <input name="visitDate" type="hidden" value={visitDate} />
          <button
            type="button"
            className={
              'fq-date-trigger' + (visitDate ? '' : ' fq-date-placeholder')
            }
            aria-labelledby="fq-date-label fq-date-value"
            aria-haspopup="dialog"
            aria-expanded={dateOpen}
            disabled={busy || expired}
            onClick={() => setDateOpen(true)}
          >
            <output id="fq-date-value">
              {visitDate ? visitDate.replaceAll('-', ' / ') : '请选择日期'}
            </output>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <rect x="3.5" y="5.5" width="17" height="15" rx="3" />
              <path d="M7.5 3v5M16.5 3v5M4 11h16M8 15h3M13 15h3" />
            </svg>
          </button>
        </div>
        <p>
          {expired
            ? '当前暂无可预约日期'
            : '请于预约日到观云和光美学馆，出示电子凭证领取。'}
        </p>
        <button className="fq-book" disabled={busy || expired}>
          <img src={base + 'reserve-reserve.png'} alt="预约到访" />
        </button>
      </form>
      {createPortal(
        <div className="fq-date-portal" ref={pickerHost} />,
        document.body,
      )}
      {dateOpen && !expired && (
        <DatePicker
          className="fq-date-picker"
          visible
          title="选择到访日期"
          cancelText="取消"
          confirmText="确定"
          precision="day"
          min={dateValue(config.start)}
          max={dateValue(config.end)}
          defaultValue={dateValue(visitDate || config.start)}
          getContainer={() => pickerHost.current}
          renderLabel={(type, value) =>
            value + ({ year: '年', month: '月', day: '日' }[type] || '')
          }
          onClose={() => setDateOpen(false)}
          onConfirm={(date) => {
            setVisitDate(
              [
                date.getFullYear(),
                String(date.getMonth() + 1).padStart(2, '0'),
                String(date.getDate()).padStart(2, '0'),
              ].join('-'),
            )
          }}
        />
      )}
      <button className="fq-text fq-later" disabled={busy} onClick={back}>
        我的奖品
      </button>
    </>
  )
}
function PrizeList({ prize, go, base }) {
  return (
    <>
      <h2 className="fq-heading fq-prize-heading">我的奖品</h2>
      <div className="fq-list">
        {prize ? (
          <div className="fq-card">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <path d="M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8C0 8 6-3 12 8c6-11 12 0 0 0Z" />
            </svg>
            <h3>{prize.name}</h3>
            <p>
              {prize.redeemedAt
                ? '已领取'
                : prize.voucher
                  ? '已预约 · ' + prize.visitDate
                  : '待预约'}
            </p>
            <button onClick={() => go(prize.voucher ? 'voucher' : 'reserve')}>
              {prize.voucher ? '查看凭证' : '预约到访'}
            </button>
          </div>
        ) : (
          <p className="fq-empty">暂未获得奖品</p>
        )}
        <button className="fq-back" onClick={() => go('draw')}>
          <img src={base + 'prizes-back.png'} alt="返回抽奖" />
        </button>
      </div>
    </>
  )
}

export default function FlowerQuiz({ routeParams }) {
  const key = routeParams.activityKey
  const base =
    (import.meta.env.VITE_OSS_BASE_URL || 'https://assets.zice8.com').replace(
      /\/$/,
      '',
    ) +
    '/flower_quiz/' +
    encodeURIComponent(key) +
    '/'
  const path = '/flower-quiz/' + encodeURIComponent(key)
  const [config, setConfig] = useState(null)
  const [data, setData] = useState(null)
  const [page, setPage] = useState('home')
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [overlay, setOverlay] = useState('')
  const [rotation, setRotation] = useState(0)
  const [shareStatus, setShareStatus] = useState('')
  const [shareCode, setShareCode] = useState('')
  const [incomingInvite] = useState(() =>
    new URLSearchParams(location.search).get('invite'),
  )
  const pending = useRef(false)
  const { authReady, blockedMessage, reauth } = useWechatAuth(key, config, {
    blockSnapshotUser: true,
  })
  const dataReady = Boolean(data)
  const phase = data?.config?.phase
  const startTime = data?.config?.startTime
  const endTime = data?.config?.endTime
  const closed =
    phase === 'not_started'
      ? '活动尚未开始'
      : phase === 'ended'
        ? '活动已结束'
        : ''
  const inviteCode = data?.inviteCode
  const linkCode = shareCode || inviteCode
  const share = useMemo(() => {
    if (!config || !linkCode) return null
    const link = new URL(window.location.pathname, window.location.origin)
    link.searchParams.set('invite', linkCode)
    return { ...config, shareLink: link.href }
  }, [config, linkCode])
  useLayoutEffect(() => {
    if (share && window.location.href !== share.shareLink)
      window.history.replaceState(window.history.state, '', share.shareLink)
  }, [share])
  const onShare = useCallback((s) => {
    if (s.wxConfigStatus) setShareStatus(s.wxConfigStatus)
  }, [])
  useWechatShare(key, share, onShare)

  useEffect(() => {
    // Start decoding during the image-only intro, before the first result heading.
    document.fonts?.load('700 1em "Flower Quiz Serif"').catch(() => {
      // The system serif fallback keeps the quiz usable on a failed download.
    })
  }, [])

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
    request(path + '/enter', {
      method: 'POST',
      body: JSON.stringify({ invite: incomingInvite }),
    })
      .catch((e) => {
        // Older API builds only provide a link after submission.
        if (e.status === 404) return request(path)
        throw e
      })
      .then((d) => {
        if (!live) return
        setShareCode(d.shareCode || d.inviteCode || '')
        setData(d)
        if (d.flower) setPage(d.prize ? 'prizes' : 'result')
      })
      .catch((e) => {
        if (live && !(e.status === 401 && reauth())) setError(e.message)
      })
    return () => {
      live = false
    }
  }, [authReady, path, reauth, incomingInvite])
  useEffect(() => {
    if (authReady)
      trackPageView(key, '/flower-quiz', { activityType: 'flower_quiz' })
  }, [authReady, key])
  useEffect(() => {
    if (!dataReady || busy) return
    let live = true
    const refresh = () => {
      if (document.hidden || pending.current) return
      request(path)
        .then((d) => {
          if (!live || pending.current) return
          if (inviteCode && !d.inviteCode) {
            // An admin cleared the participant, invalidating the previous share link.
            window.location.replace(window.location.pathname)
            return
          } else if (!inviteCode && d.flower) {
            setPage(d.prize ? 'prizes' : 'result')
          } else if (!d.flower && d.config.phase !== 'active') {
            setPage('home')
          }
          setData(d)
        })
        .catch((e) => {
          if (live && e.status === 401) reauth()
        })
    }
    if (inviteCode && page !== 'result') refresh()
    document.addEventListener('visibilitychange', refresh)
    const timer =
      page === 'prizes' ||
      page === 'voucher' ||
      ['share', 'draw'].includes(page) ||
      phase === 'not_started'
        ? setInterval(refresh, 15000)
        : undefined
    const boundary = phase === 'not_started' ? startTime : endTime
    const delay = boundary ? Date.parse(boundary + '+08:00') - Date.now() : -1
    const changeTimer =
      delay >= 0 && delay < 2147482000
        ? setTimeout(refresh, delay + 1100)
        : undefined
    return () => {
      live = false
      clearInterval(timer)
      clearTimeout(changeTimer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [
    inviteCode,
    page,
    path,
    busy,
    reauth,
    dataReady,
    phase,
    startTime,
    endTime,
  ])

  useEffect(() => {
    if (!error || !data) return
    const timer = setTimeout(() => setError(''), 3200)
    return () => clearTimeout(timer)
  }, [error, data])

  function go(next) {
    setError('')
    setOverlay('')
    setPage(next)
  }
  async function send(action, body) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError(action === 'draw' && prize ? '您已中奖，每人限中1次' : '')
    try {
      const response = await request(path + '/' + action, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      if (action === 'draw') {
        const target = (360 - response.sector * 36) % 360
        setRotation((r) => r + 1800 + ((target - (r % 360) + 360) % 360))
        await new Promise((done) =>
          setTimeout(
            done,
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
              ? 100
              : 3900,
          ),
        )
        setData(response.state)
        if (response.state.prize && ![0, 5].includes(response.sector))
          go(response.state.prize.voucher ? 'prizes' : 'reserve')
        else setOverlay('miss')
      } else {
        setData(response)
        go(action === 'submit' ? 'result' : 'voucher')
      }
    } catch (e) {
      if (e.status !== 401 || !reauth())
        setError(e.message || '网络异常，请重试')
    } finally {
      setBusy(false)
      pending.current = false
    }
  }
  function advance() {
    if (answers[index] === undefined) {
      setError('请先选择一个答案')
      return
    }
    if (index < 2) {
      setIndex(index + 1)
      setError('')
      return
    }
    send('submit', {
      answers,
      invite: incomingInvite,
    })
  }
  const q = data?.questions?.[index]
  const result = results[data?.flower]
  const prize = data?.prize
  const draw = () => {
    if (prize && !data.remaining) {
      setError('您已中奖，每人限中1次')
      return
    }
    if (!data.remaining) {
      setError('抽奖次数已用完')
      return
    }
    if (closed) {
      setError(closed)
      return
    }
    if (!data.config.enabled) {
      setError('抽奖暂未开放，机会已保留')
      return
    }
    send('draw', { attempt: data.used + 1 })
  }
  const heading =
    page === 'quiz' ? [72, 280] : page === 'draw' ? [231, 222] : [231, 264]
  return (
    <main className="fq-screen">
      <div className="fq-frame">
        <DesignStage height={1624} className={'fq-canvas fq-scene-' + page}>
          <ImageLayer file={base + 'background'} x={0} y={0} w={750} h={1624} />
          {page !== 'home' && (
            <>
              <ImageLayer
                className="fq-logo"
                file={base + 'logo'}
                x={53}
                y={120}
                w={635}
                h={46}
              />
              <ImageLayer
                className="fq-title"
                file={base + 'title'}
                x={heading[0]}
                y={heading[1]}
                w={294}
                h={107}
                label="花的礼赞"
              />
            </>
          )}
          {page === 'home' && (
            <>
              <ImageLayer
                className="fq-hero"
                file={base + 'home-hero'}
                x={121}
                y={217}
                w={508}
                h={350}
                label="花的礼赞，云光美学馆与实景示范区暨花境生活艺术展盛大启幕"
              />
              <ImageLayer
                file={base + 'home-intro'}
                x={105}
                y={697}
                w={541}
                h={30}
                label="3 道题，找到你的花语人格"
              />
              {q && !closed ? (
                <ImageLayer
                  file={base + 'home-start'}
                  x={241}
                  y={824}
                  w={270}
                  h={80}
                  label="开始测试"
                  action={() => {
                    setIndex(0)
                    setAnswers([])
                    go('quiz')
                  }}
                />
              ) : (
                <div className="fq-loading">
                  {blockedMessage || closed || (error ? '' : '加载中…')}
                  {phase === 'not_started' && (
                    <p>北京时间 {startTime?.replace('T', ' ')}</p>
                  )}
                </div>
              )}
            </>
          )}
          {page === 'quiz' && q && (
            <>
              <ImageLayer
                file={base + 'quiz-panel'}
                x={67}
                y={445}
                w={646}
                h={458}
              />
              <h2 className="fq-question">
                {index + 1}/3 {q.title}
              </h2>
              <div className="fq-options" role="group" aria-label={q.title}>
                {q.options.map((opt, i) => (
                  <button
                    key={opt}
                    aria-pressed={answers[index] === i}
                    disabled={busy}
                    onClick={() => {
                      setAnswers([...answers.slice(0, index), i])
                      setError('')
                    }}
                  >
                    <i />
                    {'ABCDEF'[i]}．{opt}
                  </button>
                ))}
              </div>
              <ImageLayer
                file={base + 'quiz-home'}
                x={67}
                y={966}
                w={151}
                h={48}
                action={() => go('home')}
                disabled={busy}
                label="回到主页"
              />
              <ImageLayer
                file={base + 'quiz-next'}
                x={230}
                y={966}
                w={151}
                h={48}
                action={advance}
                disabled={busy}
                label={index === 2 ? '提交并查看结果' : '下一页'}
              />
            </>
          )}
          {page === 'result' && result && (
            <>
              <p className="fq-label">您的花型是</p>
              <ImageLayer
                file={base + 'result-arrow'}
                x={365}
                y={508}
                w={26}
                h={23}
              />
              <h1 className="fq-heading fq-personality">
                {data.flower}·{result[0]}
              </h1>
              <div className="fq-description">
                {result.slice(1).map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
              <button
                className="fq-pill fq-continue"
                onClick={() => go('share')}
              >
                分享与抽奖
              </button>
            </>
          )}
          {page === 'share' && (
            <>
              <h2 className="fq-heading fq-share-heading">
                把你的花，送给一个人
              </h2>
              <p className="fq-invite">
                测出你的花语人格，邀请好友来认领自己的那朵
              </p>
              <div className="fq-rules">
                <p>（好友完成测试）</p>
                <p>
                  你们将各得<b>1次</b>格外抽奖机会
                </p>
              </div>
              <ImageLayer
                file={base + 'share-share'}
                x={140}
                y={870}
                w={138}
                h={50}
                label="分享好友"
                action={() => setOverlay('share')}
              />
              <ImageLayer
                file={base + 'share-draw'}
                x={303}
                y={870}
                w={138}
                h={50}
                label="立即抽奖"
                action={() => go('draw')}
              />
              <ImageLayer
                file={base + 'share-prizes'}
                x={465}
                y={870}
                w={138}
                h={50}
                label="我的奖品"
                action={() => go('prizes')}
              />
              <button className="fq-text fq-see" onClick={() => go('result')}>
                查看测试结果
              </button>
            </>
          )}
          {page === 'draw' && (
            <>
              <h2 className="fq-heading fq-draw-heading">观云和光 花开有礼</h2>
              <ImageLayer
                file={base + 'draw-wheel'}
                className="fq-wheel"
                x={80}
                y={479}
                w={608}
                h={608}
                rotation={rotation}
              />
              <ImageLayer
                file={base + 'draw-center'}
                x={309}
                y={708}
                w={150}
                h={150}
                action={draw}
                disabled={busy}
                label="抽奖"
              />
              <ImageLayer
                file={base + 'draw-pointer'}
                x={357}
                y={465}
                w={54}
                h={57}
              />
              <div className="fq-draw-actions">
                {!data.remaining ? (
                  <button
                    className="fq-pill"
                    onClick={() => go(prize ? 'prizes' : 'share')}
                  >
                    {prize
                      ? '我的奖品'
                      : data.bonus < 2
                        ? '邀请好友'
                        : '机会已用完'}
                  </button>
                ) : (
                  <ImageLayer
                    file={base + 'draw-draw'}
                    x={0}
                    y={0}
                    w={270}
                    h={80}
                    label="立即抽奖"
                    action={draw}
                    disabled={busy}
                  />
                )}
                <button
                  disabled={busy}
                  className="fq-text"
                  onClick={() => go('share')}
                >
                  返回
                </button>
              </div>
              <p className="fq-count">
                {prize
                  ? '剩余 ' + data.remaining + ' 次 · 好友奖励 ' + data.bonus + ' 次 · 已中奖，不再派奖'
                  : closed ||
                    (!data.config.enabled
                      ? '抽奖暂未开放 · 已保留 ' + data.remaining + ' 次机会'
                      : '剩余 ' + data.remaining + ' 次抽奖机会')}
              </p>
            </>
          )}
          {page === 'reserve' && (
            <Reservation
              base={base}
              data={data}
              busy={busy}
              back={() => go('prizes')}
              onReserve={(body) => send('reserve', body)}
            />
          )}
          {page === 'prizes' && <PrizeList base={base} prize={prize} go={go} />}
          {page === 'voucher' && (
            <div className="fq-voucher">
              <h2>{prize.redeemedAt ? '已领取' : '预约成功 · 领取凭证'}</h2>
              <strong>{prize.name}</strong>
              <p>
                {prize.visitor} {prize.phone}
              </p>
              <p>{prize.visitDate} 观云和光美学馆</p>
              <output>{prize.voucher}</output>
              <p>
                {prize.redeemedAt
                  ? '此凭证已核销'
                  : '到访时请向现场工作人员出示此凭证'}
              </p>
              <button className="fq-pill" onClick={() => go('prizes')}>
                我的奖品
              </button>
            </div>
          )}
        </DesignStage>
      </div>
      {error && (
        <button
          role="alert"
          className={'fq-toast' + (page === 'draw' ? ' fq-toast-center' : '')}
          onClick={() => (data ? setError('') : location.reload())}
        >
          {error}
          {!data ? ' · 点击重试' : ''}
        </button>
      )}
      {overlay && (
        <div className="fq-mask" role="dialog" aria-modal="true">
          {overlay === 'share' ? (
            <div className="fq-guide">
              <h2>邀请好友一起测</h2>
              <p>
                {shareStatus === 'success'
                  ? '点击右上角「···」，选择「发送给朋友」'
                  : '长按复制下方专属链接，发送给朋友'}
              </p>
              <p>每位好友首次完成测试，奖励 1 次，最多 2 次。</p>
              <input
                aria-label="邀请链接"
                value={share.shareLink}
                readOnly
                onFocus={(e) => e.target.select()}
              />
              <button onClick={() => setOverlay('')}>知道了</button>
            </div>
          ) : (
            <div className="fq-guide">
              <h2>谢谢参与</h2>
              <p>
                {data.remaining
                  ? '还可以抽 ' + data.remaining + ' 次'
                  : data.bonus < 2
                    ? '邀请好友完成测试，再获得抽奖机会'
                    : '本次抽奖机会已用完'}
              </p>
              <button onClick={() => go(data.remaining ? 'draw' : 'share')}>
                {data.remaining ? '再试一次' : '返回分享页'}
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  )
}
