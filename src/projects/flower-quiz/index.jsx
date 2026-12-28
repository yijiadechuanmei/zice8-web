import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import DatePicker from 'antd-mobile/es/components/date-picker'
import { createPortal } from 'react-dom'
import { request } from '../../shared/api/request'
import { trackPageView } from '../../shared/analytics'
import { useWechatAuth } from '../../shared/hooks/useWechatAuth'
import { getTokenFromUrl } from '../../shared/utils/url'
import { useWechatShare } from '../../shared/hooks/useWechatShare'
import {
  asset,
  giftImages,
  prizeByResult,
  quizPages,
  resultPages,
  spinDuration,
} from './layout'
import { ActionStrip, Artwork, Draw, Quiz, VoucherFields } from './scenes'
import { makeVoucher } from './voucher'
import { drawProgress } from './flow'
import './style.css'

// Fit the reference canvas to the available height as well as the width.
// WeChat can reduce the viewport after the first authorization.
function FlowerStage({ children }) {
  const stage = useRef(null)
  const [scale, setScale] = useState(() =>
    Math.min(window.innerWidth / 750, window.innerHeight / 1448, 460 / 750),
  )
  useLayoutEffect(() => {
    const frame = stage.current.parentElement
    const update = () => {
      if (frame.clientWidth && frame.clientHeight)
        setScale(Math.min(frame.clientWidth / 750, frame.clientHeight / 1448))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={stage} className="fq-stage" style={{ width: 750 * scale, height: 1448 * scale }}>
      <div className="fq-canvas" style={{ transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  )
}

function Reservation({ data, busy, onReserve, back, base }) {
  const { prize, config } = data
  const { start, end } = config
  const expired = !start || !end || start > end
  const [visitDate, setVisitDate] = useState('')
  const [dateOpen, setDateOpen] = useState(false)
  const pickerHost = useRef(null)
  const dateValue = (value) =>
    new Date(...value.split('-').map((n, i) => Number(n) - (i === 1 ? 1 : 0)))
  return (
    <>
      <Artwork base={base} scene="14-winner" omit={['prize', 'book-visit']} />
      <div className="fq-winner">
        {giftImages[prize.prizeNo] && (
          <img src={base + giftImages[prize.prizeNo].winner} alt="" />
        )}
        <strong>{prize.name}</strong>
      </div>
      <form
        className="fq-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!visitDate || visitDate < start || visitDate > end) {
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
          <img src={asset(base, '14-winner', 'book-visit')} alt="预约到访" />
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
          min={dateValue(start)}
          max={dateValue(end)}
          defaultValue={dateValue(visitDate || start)}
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
  const [page, setPage] = useState('landing')
  const [prizesFrom, setPrizesFrom] = useState('home')
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const [error, setError] = useState('')
  const [hiddenBlockedMessage, setHiddenBlockedMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [overlay, setOverlay] = useState('')
  const [spin, setSpin] = useState({})
  const [previewFlower, setPreviewFlower] = useState('')
  const [saveImage, setSaveImage] = useState('')
  const [savingVoucher, setSavingVoucher] = useState(false)
  const [wechatStatus, setWechatStatus] = useState(null)
  // 默认沿用微信网页 JS-SDK 示例。真机对照时只读取入口参数，不带入分享链接。
  const [navigationScale] = useState(() => {
    const scale = Number(new URLSearchParams(location.search).get('navScale'))
    return Number.isInteger(scale) && scale >= 1 && scale <= 28 ? scale : 14
  })
  const [shareCode, setShareCode] = useState('')
  const [incomingInvite] = useState(() =>
    new URLSearchParams(location.search).get('invite'),
  )
  // useWechatAuth removes the callback token before the entry request runs.
  const [fromOAuth] = useState(() => Boolean(getTokenFromUrl()))
  const pending = useRef(false)
  const [lastUsed, setLastUsed] = useState(0)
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
  const activityEnded = phase === 'ended'
  const endedWithoutPrize = activityEnded && !data?.prize
  const endedWinner = activityEnded && Boolean(data?.prize)
  const inviteCode = data?.inviteCode
  const linkCode = shareCode || inviteCode
  const share = useMemo(() => {
    if (!config || !linkCode) return null
    // 统一分享入口，避免带尾斜杠的链接命中另一份 CDN 页面缓存。
    const link = new URL(window.location.pathname.replace(/\/+$/, ''), window.location.origin)
    link.searchParams.set('invite', linkCode)
    return {
      ...config,
      shareLink: link.href,
      shareImage: config.shareImage || asset(base, '01-home', 'headline'),
    }
  }, [base, config, linkCode])
  useLayoutEffect(() => {
    if (share && window.location.href !== share.shareLink)
      window.history.replaceState(window.history.state, '', share.shareLink)
  }, [share])
  useWechatShare(key, share, setWechatStatus)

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
        // Preserve the incoming invitation on redirect. A completed OAuth
        // round must not trigger another one if WeChat returned partial data.
        if (
          !fromOAuth &&
          d.needsWechatProfile &&
          (config.requireUserinfo || config.oauthScope === 'snsapi_userinfo') &&
          reauth('missing-wechat-profile')
        )
          return
        setShareCode(d.shareCode || d.inviteCode || '')
        setData(d)
        if (d.config?.phase === 'ended' && d.prize) {
          setPrizesFrom('home')
          setPage('prizes')
        } else if (d.config?.phase === 'ended') {
          setPage('home')
        }
      })
      .catch((e) => {
        if (live && !(e.status === 401 && reauth())) setError(e.message)
      })
    return () => {
      live = false
    }
  }, [authReady, path, reauth, incomingInvite, config, fromOAuth])
  useEffect(() => {
    if (dataReady)
      trackPageView(key, '/flower-quiz', { activityType: 'flower_quiz' })
  }, [dataReady, key])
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
          } else if (page === 'quiz' && !inviteCode && d.flower) {
            setPage('result')
          } else if (
            page === 'quiz' &&
            !d.flower &&
            d.config.phase !== 'active'
          ) {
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
    if (!error) return
    const timer = setTimeout(() => setError(''), 3200)
    return () => clearTimeout(timer)
  }, [error])
  useEffect(() => {
    setHiddenBlockedMessage('')
    if (!blockedMessage) return
    const timer = setTimeout(() => setHiddenBlockedMessage(blockedMessage), 3200)
    return () => clearTimeout(timer)
  }, [blockedMessage])

  const drawToast = overlay === 'noChancesThenShare'
    ? '抽奖次数不足'
    : overlay === 'thanks' || overlay === 'thanksThenShare'
      ? '谢谢参与'
      : ''
  useEffect(() => {
    if (!drawToast) return
    const next = overlay === 'thanks' ? '' : 'share'
    const timer = setTimeout(() => setOverlay(next), 1500)
    return () => clearTimeout(timer)
  }, [overlay, drawToast])

  function go(next, source) {
    setError('')
    setOverlay('')
    // Only a fresh entry sets the source. Reservation and voucher retain it.
    if (source === 'home' || source === 'draw') setPrizesFrom(source)
    if (next === 'draw') setSpin({})
    setPage(next)
  }
  function showNoChances(state) {
    const { used } = drawProgress(state, lastUsed)
    setError('')
    if (used < 3) setOverlay('noChancesThenShare')
    else setError('抽奖次数不足')
  }
  async function send(action, body) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    if (action === 'draw') setSpin({ rolling: true })
    try {
      const response = await request(path + '/' + action, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      if (action === 'draw') {
        setLastUsed((previous) => Math.max(previous, body.attempt))
        const target = prizeByResult[response.sector]
        const won = Boolean(
          response.state.prize && ![0, 5].includes(response.sector),
        )
        setSpin({ stops: won ? Array(3).fill(target || 8) : [2, 7, 4] })
        const reduceMotion = window.matchMedia(
          '(prefers-reduced-motion: reduce)',
        ).matches
        await new Promise((done) =>
          setTimeout(done, reduceMotion ? 120 : spinDuration),
        )
        setData(response.state)
        if (won) go(response.state.prize.voucher ? 'prizes' : 'reserve', 'draw')
        else setOverlay(body.attempt <= 2 ? 'thanksThenShare' : 'thanks')
      } else {
        setData(response)
        go(action === 'submit' ? 'result' : 'voucher')
      }
    } catch (e) {
      if (action === 'draw') setSpin({})
      if (action === 'draw' && e.status === 409 && /抽奖机会已变化|抽奖次数不足/.test(e.message)) {
        try {
          const latest = await request(path)
          setData(latest)
          if (latest.flower && !drawProgress(latest, lastUsed).remaining) {
            showNoChances(latest)
            return
          }
        } catch {
          // Keep the original error when refreshing the state fails.
        }
      }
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
    if (data.flower) {
      const [first, second, third] = answers
      setPreviewFlower(
        Object.keys(resultPages)[first === third ? first : second],
      )
      go('result')
      return
    }
    send('submit', {
      answers,
      invite: incomingInvite,
    })
  }
  const prize = data?.prize
  const resultScene = resultPages[previewFlower || data?.flower]
  const done = Boolean(data?.flower)
  const shareTip = () => {
    if (linkCode) setOverlay('share')
    else setError('分享链接加载中，请稍后再试')
  }

  function startQuiz() {
    if (closed) return setError(closed)
    if (!data?.questions && !done)
      return setError(blockedMessage || '正在加载，请稍后再试')
    setAnswers([])
    setIndex(0)
    go('quiz')
  }

  function draw() {
    if (!done) {
      setError(blockedMessage || '请先完成测试')
      return
    }
    const { used, remaining } = drawProgress(data, lastUsed)
    if (!remaining) {
      showNoChances(data)
      return
    }
    // 以抽奖接口读取的最新开关为准，避免页面停留期间配置已更改。
    if (closed) {
      setError(closed)
      return
    }
    send('draw', { attempt: used + 1 })
  }

  function openImage(src) {
    setSaveImage(src)
    setOverlay('save')
  }

  async function saveVoucher() {
    if (savingVoucher) return
    setSavingVoucher(true)
    try {
      openImage(await makeVoucher(base, prize))
    } catch {
      setError('凭证生成失败，请检查网络后重试')
    } finally {
      setSavingVoucher(false)
    }
  }

  function openNavigation() {
    if (wechatStatus?.wxConfigStatus !== 'success' || !window.wx?.openLocation) {
      setError('微信地图尚未就绪，请在微信内稍后重试')
      return
    }
    try {
      window.wx.openLocation({
        latitude: 31.492915,
        longitude: 104.695316,
        name: '科发·观云和光雅居',
        address: '四川省绵阳市涪城区创业园街道八角社区',
        scale: navigationScale,
        fail: () => setError('微信地图打开失败，请稍后重试'),
      })
    } catch {
      setError('微信地图打开失败，请稍后重试')
    }
  }

  let scene
  switch (page) {
    case 'landing':
      scene = (
        <Artwork
          base={base}
          scene="00-home"
          actions={{
            'title-v8': ['观云和光 实景盛启'],
            'date-v8': ['花的礼赞 12月26日 全城共鉴'],
            'enter-v8': ['点击抽奖赢好礼', () => go('home')],
          }}
        />
      )
      break
    case 'rules':
      scene = (
        <Artwork
          base={base}
          scene="02-rules"
          actions={{
            'poster-v8': [
              '活动规则。完成花语测试可获得一次抽奖机会，分享链接邀请好友完成测试可额外获得一次抽奖机会，每人最多可抽奖3次。中奖后填写姓名、手机号、到访日期完成预约，凭活动电子凭证至现场领取奖品。逾期未领取视为自动放弃，奖品以现场实物为准，不支持更换、退换。领奖时间为2026年12月26日至2027年1月3日，每日10:00至17:00。领奖地点为园艺山创新中心旁-观云和光云光美学馆。',
            ],
            'back-home': ['返回主页', () => go('home')],
          }}
        />
      )
      break
    case 'quiz':
      scene = (
        <>
          <Artwork
            base={base}
            scene={quizPages[index]}
            actions={{
              'back-home': ['回首页', () => go('landing')],
              previous: [
                '上一题',
                () => {
                  setError('')
                  setIndex(index - 1)
                },
                busy,
              ],
              next: ['下一题', advance, busy],
              'reveal-result': ['揭晓花语', advance, busy],
            }}
          />
          <Quiz
            index={index}
            selected={answers[index]}
            onSelect={(value) => {
              setError('')
              setAnswers((previous) =>
                Object.assign([...previous], { [index]: value }),
              )
            }}
          />
        </>
      )
      break
    case 'result':
      scene = resultScene && (
        <>
          <Artwork base={base} scene={resultScene} />
          <button
            type="button"
            className="fq-layer fq-art-enter-draw"
            onClick={() => go('draw')}
          >
            <img
              src={asset(base, '12-prize-gallery', 'enter-draw')}
              alt="去抽奖"
              draggable={false}
            />
          </button>
          <ActionStrip
            scene={resultScene}
            actions={{
              'save-card': [
                '保存花卡',
                () => openImage(asset(base, resultScene, 'flower-card')),
              ],
              share: ['分享好友', shareTip],
              retry: ['再测一次', startQuiz],
            }}
          />
        </>
      )
      break
    case 'share':
      scene = (
        <>
          <Artwork
            base={base}
            scene="12-prize-gallery"
            omit={[
              'title',
              'back',
              'gallery-heading',
              'prize-frame',
              'prizes',
            ]}
          />
          <div className="fq-share-content">
            <img src={asset(base, '01-home', 'event-logo')} alt="花的礼赞" />
            <h1>把你的花，送给一个人</h1>
            <p>测出你的花语人格，邀请好友来认领自己的那朵</p>
            <p>
              （好友完成测试）
              <br />
              你们将各得<b>1次</b>格外抽奖机会
            </p>
            <div className="fq-share-actions">
              <button className="fq-pill" onClick={shareTip}>
                分享好友
              </button>
              <button className="fq-pill" onClick={() => go('draw')}>
                立即抽奖
              </button>
              <button className="fq-pill" onClick={() => go('prizes', 'home')}>
                我的奖品
              </button>
            </div>
            <button className="fq-text" onClick={() => go('result')}>
              查看测试结果
            </button>
          </div>
        </>
      )
      break
    case 'gallery':
      scene = (
        <>
          <Artwork
            base={base}
            scene="12-prize-gallery"
            omit={['art-v3', 'gallery-heading', 'prize-frame', 'prizes']}
            actions={{ back: ['返回', () => go('home')] }}
          />
          <img
            className="fq-gallery-products"
            src={base + '12-prize-gallery-products-v7.webp'}
            alt="八款奖品图鉴"
          />
        </>
      )
      break
    case 'draw':
      scene = (
        <Draw
          base={base}
          winnersPath={path + '/winners'}
          busy={busy}
          spin={spin}
          onDraw={draw}
          remaining={drawProgress(data, lastUsed).remaining}
          onPrizes={() => go('prizes', 'draw')}
          go={go}
          onShare={shareTip}
          done={done}
        />
      )
      break
    case 'reserve':
      scene = prize && (
        <Reservation
          base={base}
          data={data}
          busy={busy}
          onReserve={(body) => send('reserve', body)}
          back={() => go('prizes')}
        />
      )
      break
    case 'prizes':
      scene = (
        <>
          <Artwork
            base={base}
            scene="15-reservations"
            omit={['view-reservation']}
          />
          <div className="fq-prizes-content">
            {prize ? (
              <>
                <div className="fq-prize-row">
                  {giftImages[prize.prizeNo] && (
                    <img src={base + giftImages[prize.prizeNo].reel} alt="" />
                  )}
                  <div>
                    <strong>{prize.name}</strong>
                    <p>
                      {prize.redeemedAt
                        ? '已领取'
                        : prize.voucher
                          ? '已预约 · ' + prize.visitDate
                          : '待预约'}
                    </p>
                  </div>
                </div>
                {(!endedWinner || prize.voucher) && (
                  <button
                    className="fq-reservation-action"
                    onClick={() => go(prize.voucher ? 'voucher' : 'reserve')}
                  >
                    {prize.voucher ? (
                      <img
                        src={asset(base, '15-reservations', 'view-reservation')}
                        alt="查看预约"
                      />
                    ) : (
                      <img
                        src={asset(base, '14-winner', 'book-visit')}
                        alt="预约到访"
                      />
                    )}
                  </button>
                )}
              </>
            ) : (
              <p className="fq-prize-row">暂未获得奖品</p>
            )}
            {!endedWinner && (
              <button className="fq-text" onClick={() => go(prizesFrom)}>
                返回
              </button>
            )}
          </div>
        </>
      )
      break
    case 'voucher':
      scene = prize && (
        <>
          <Artwork
            base={base}
            scene="16-confirmation"
            actions={{
              'save-voucher': ['保存电子凭证', saveVoucher, savingVoucher],
              'back-to-prizes': ['返回我的奖品', () => go('prizes')],
              'navigation-v4': ['一键导航', openNavigation],
            }}
            omit={endedWinner ? ['navigation-v4'] : []}
          />
          <VoucherFields prize={prize} />
        </>
      )
      break
    default:
      scene = (
        <Artwork
          base={base}
          scene="01-home"
          actions={{
            'title-v8': ['测测您与哪朵花同频'],
            'start-v8': ['开始测试', done ? () => go('result') : startQuiz],
            'rules-v8': ['活动规则', () => go('rules')],
            'gallery-v8': ['奖品图鉴', () => go('gallery')],
            'prizes-v8': ['我的奖品', () => go('prizes', 'home')],
          }}
        />
      )
  }

  const backgroundScene = {
    landing: '00-home',
    // The original home background contains a second bouquet behind the frame.
    home: '02-rules',
    rules: '02-rules',
    quiz: quizPages[index],
    result: resultScene,
    share: '12-prize-gallery',
    gallery: '12-prize-gallery',
    draw: '13-draw',
    reserve: '14-winner',
    prizes: '15-reservations',
    voucher: '16-confirmation',
  }[page]
  const background = asset(
    base,
    backgroundScene,
    page === 'landing' ? 'background-v8' : 'background',
  )

  return (
    <main className="fq-screen">
      <div
        className={page === 'landing' ? 'fq-frame fq-frame-landing' : 'fq-frame'}
        style={{ backgroundImage: `url("${background}")` }}
      >
        <FlowerStage>
          <div
            key={page === 'quiz' ? 'quiz-' + index : page}
            className={'fq-scene fq-scene-' + page}
            inert={overlay || endedWithoutPrize ? true : undefined}
          >
            {scene}
          </div>
        </FlowerStage>
      </div>
      {endedWithoutPrize ? (
        <div role="alert" className="fq-toast">活动已结束</div>
      ) : (error || (blockedMessage && blockedMessage !== hiddenBlockedMessage)) && (
        <div role="alert" className="fq-toast">
          {error || blockedMessage}
        </div>
      )}
      {drawToast && (
        <div className="fq-toast" role="status">{drawToast}</div>
      )}
      {overlay === 'share' && (
        <div
          className="fq-mask"
          role="dialog"
          aria-modal="true"
          aria-label="分享提示"
        >
          <button
            type="button"
            className="fq-dismiss"
            aria-label="关闭分享提示"
            onClick={() => setOverlay('')}
          />
          <div className="fq-share-tip">
            <span className="fq-share-indicator" aria-hidden="true">
              <span className="fq-share-dots">···</span>
              <span className="fq-share-arrow" />
            </span>
            <p>
              转发好友完成测试，<br />
              <strong>追加抽奖次数</strong>，好运加码哦！
            </p>
          </div>
        </div>
      )}
      {overlay === 'save' && (
        <div
          className="fq-mask"
          role="dialog"
          aria-modal="true"
          aria-label="保存图片"
        >
          <div
            className={
              page === 'voucher'
                ? 'fq-save fq-save-voucher'
                : 'fq-save fq-save-card'
            }
          >
            <img
              src={saveImage}
              alt={page === 'voucher' ? '电子领取凭证' : '花语测试花卡'}
            />
            <p>长按图片保存</p>
            <button className="fq-pill" onClick={() => setOverlay('')}>
              返回
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
