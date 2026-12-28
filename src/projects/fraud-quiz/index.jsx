import { useEffect, useState } from 'react'
import { request } from '../../shared/api/request'
import { useWechatAuth } from '../../shared/hooks/useWechatAuth'
import { useWechatShare } from '../../shared/hooks/useWechatShare'
import { trackPageView } from '../../shared/analytics'
import { setDocumentTitle } from '../../shared/utils/documentTitle'
import './styles.css'

const faces = ['定制款警察小熊', '定制款帆布袋', '随机精美小礼物', '谢谢参与']
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export default function FraudQuizProject({ routeParams: { activityKey } }) {
  const key = encodeURIComponent(activityKey)
  const base = `/fzqa/activities/${key}`
  const [config, setConfig] = useState(null)
  const [state, setState] = useState(null)
  const [answers, setAnswers] = useState(Array(10).fill(null))
  const [invalid, setInvalid] = useState({})
  const [busy, setBusy] = useState(false)
  const [face, setFace] = useState('？ ？ ？')
  const [review, setReview] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const { authReady, blockedMessage, reauth } = useWechatAuth(activityKey, config, {
    blockSnapshotUser: true,
  })
  useWechatShare(activityKey, config)
  const page = state?.status === 'closed' ? 'home' : state?.status
  const done = answers.filter((v) => v !== null).length

  useEffect(() => {
    let active = true
    request(`/activities/${key}/public-config`, { skipAuth: true })
      .then((data) => {
        if (!active) return
        setDocumentTitle(data.title)
        setConfig(data)
      })
      .catch((e) => {
        if (active) setError(e.message)
      })
    return () => {
      active = false
    }
  }, [key, retry])

  useEffect(() => {
    if (!authReady || !config) return
    let active = true
    trackPageView(activityKey, '/fzqa', { activityType: 'fzqa' })
    request(base + '/state')
      .then((data) => {
        if (active) {
          setState(data)
          setError('')
        }
      })
      .catch((e) => {
        if (!active) return
        if (e.status === 401) reauth()
        else setError(e.message)
      })
    return () => {
      active = false
    }
  }, [activityKey, authReady, base, config, reauth, retry])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page])
  useEffect(() => {
    if (!page || !error) return
    const timeout = setTimeout(() => setError(''), 3000)
    return () => clearTimeout(timeout)
  }, [page, error])

  function start(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = data.get('name').trim()
    const phone = data.get('phone').trim()
    const invalid = { name: name.length < 2, phone: !/^1[3-9]\d{9}$/.test(phone) }
    setInvalid(invalid)
    if (!invalid.name && !invalid.phone) send('start', { name, phone })
  }

  async function send(action, body) {
    if (busy) return
    setBusy(true)
    setError('')
    let timer
    try {
      const pending = request(base + '/' + action, { method: 'POST', body: JSON.stringify(body) })
      if (action === 'draw') {
        let i = 0
        timer = setInterval(() => setFace(faces[i++ % faces.length]), 80)
        const [data] = await Promise.all([pending, wait(1600)])
        clearInterval(timer)
        setFace(data.level || '谢谢参与')
        await wait(500)
        setState(data)
      } else setState(await pending)
    } catch (e) {
      if (e.status === 401) reauth()
      else if (e.status === 403) setState({ status: 'closed', message: e.message })
      else setError(e.message || '网络异常，请重试')
      setFace('？ ？ ？')
    } finally {
      clearInterval(timer)
      setBusy(false)
    }
  }

  return (
    <main className="fzqa">
      <div className="app">
        <div className="top">
          <div className="slogan">齐鲁守护 · 平安相伴</div>
          <h1>
            “防范电信网络诈骗”
            <br />
            线上有奖问答
          </h1>
          <div className="org">莒县公安局 &amp; 日照银行莒县中心支行</div>
        </div>

        {!page && (
          <div className="card center" role="status">
            {blockedMessage || error || '加载中…'}
            {error && (
              <button className="btn ghost" onClick={() => setRetry((v) => v + 1)}>
                重新加载
              </button>
            )}
          </div>
        )}
        {page && error && (
          <div className="toast" role="alert">
            {error}
          </div>
        )}
        {page === 'home' && (
          <div id="view-home">
            <div className="card">
              <div className="rule-t">
                <b>答题规则</b>
                <br />
                1. 共 10 道题：单选 6 道、判断 4 道，答完提交；
                <br />
                2. <b>10 道全部答对</b>方可进入抽奖环节；
                <br />
                3. 每个账号<b>活动期间仅 1 次答题机会</b>、1 次抽奖机会，提交后即视为已参与。
              </div>

              <div className="prize-bar">
                <span>
                  <b>一等奖</b>定制款警察小熊
                  <br />
                  限量发放
                </span>
                <span>
                  <b>二等奖</b>定制款帆布袋
                  <br />
                  限量发放
                </span>
                <span>
                  <b>三等奖</b>随机精美小礼物
                  <br />
                  限量发放
                </span>
              </div>
              <p
                style={{
                  textAlign: 'center',
                  fontSize: '12.5px',
                  color: '#9aa6b6',
                  lineHeight: '1.7',
                  marginTop: '8px',
                }}
              >
                奖品有限，先到先得
              </p>
            </div>

            <div className="card">
              <button
                className="btn"
                id="btn-start"
                disabled={!!state?.used || state?.status === 'closed'}
                onClick={() => setState({ status: 'info' })}
              >
                {state?.message || (state?.used ? '本账号已参与本次活动' : '开 始 答 题')}
              </button>
              <p className="note" style={{ marginTop: '12px' }}>
                答题前请确认已阅读活动规则，中奖后凭获奖截图和身份证领取奖品。
              </p>
            </div>
          </div>
        )}

        {page === 'info' && (
          <form id="view-info" onSubmit={start}>
            <div className="card">
              <div className="rule-t" style={{ marginBottom: '16px' }}>
                为便于中奖后联系领奖，请填写真实姓名和手机号。
                <br />
                <span style={{ color: '#9aa6b6', fontSize: '12.5px' }}>
                  信息仅用于本次活动领奖联系，不会作其他用途。
                </span>
              </div>
              <div className={invalid.name ? 'field show-err' : 'field'}>
                <label htmlFor="f-name">姓名</label>
                <input
                  type="text"
                  id="f-name"
                  placeholder="请输入本人真实姓名"
                  maxLength="20"
                  name="name"
                  autoComplete="name"
                />
                <div className="err">请填写真实姓名（不少于 2 个字）</div>
              </div>
              <div className={invalid.phone ? 'field show-err' : 'field'}>
                <label htmlFor="f-phone">手机号</label>
                <input
                  type="tel"
                  id="f-phone"
                  placeholder="请输入 11 位手机号"
                  maxLength="11"
                  name="phone"
                  autoComplete="tel"
                />
                <div className="err">请填写正确的 11 位手机号</div>
              </div>
              <button className="btn" id="btn-info-next" disabled={busy}>
                填写完成，开始答题
              </button>
            </div>
          </form>
        )}

        {page === 'quiz' && (
          <div id="view-quiz">
            <div className="card">
              <div className="prog">
                <span className="prog-txt">
                  已答 <b id="done-num">{done}</b> / 10
                </span>
                <span className="track">
                  <i style={{ width: done * 10 + '%' }}></i>
                </span>
              </div>
              <div id="quiz-list">
                {state.questions.map((item, i) => (
                  <section key={i} className="q-wrap">
                    <span className={item.type === '判断' ? 'q-tag judge' : 'q-tag'}>{item.type}</span>
                    <div className="q-title">
                      {i + 1}. {item.q}
                    </div>
                    <div className="q-count">{item.type === '判断' ? '判断正误' : '单项选择'}</div>
                    {item.opts.map((text, j) => (
                      <button
                        key={text}
                        className={answers[i] === j ? 'opt sel' : 'opt'}
                        disabled={busy}
                        aria-pressed={answers[i] === j}
                        onClick={() => setAnswers((prev) => prev.map((v, k) => (k === i ? j : v)))}
                      >
                        <span className="dot">{'ABCD'[j]}</span>
                        <span className="txt">{text}</span>
                      </button>
                    ))}
                  </section>
                ))}
              </div>
              <button
                className="btn"
                id="btn-submit"
                disabled={busy || done !== 10}
                onClick={() => send('submit', { answers })}
              >
                提 交 答 卷
              </button>
            </div>
          </div>
        )}

        {page === 'fail' && (
          <div id="view-fail">
            <div className="card center">
              <div className="big-icon">😥</div>
              <div className="r-title">还差一点点</div>
              <div className="r-sub">
                本次共答错 <b id="wrong-num">{10 - state.correct}</b> 题，未能进入抽奖。
                <br />
                每个账号活动期间<b>仅 1 次答题机会</b>，感谢你的参与！
              </div>
              <div style={{ height: '18px' }}></div>
              <button className="btn ghost" id="btn-review" onClick={() => setReview(!review)}>
                查看错题解析
              </button>
            </div>
            <div className="card" hidden={!review}>
              <div className="rule-t" style={{ fontSize: '14px', lineHeight: '1.9' }}>
                <b>易错点提示</b>
                <br />
                公检法、银保监等机关<strong>不存在“安全账户”</strong>
                ，凡是要求转账核查资金的都是诈骗；正规贷款<strong>放款前不收费</strong>；微信上借钱务必
                <strong>电话或视频核实</strong>；退款理赔一律走官方 App，<strong>验证码绝不外泄</strong>。
                <br />
                <br />
                另有几点务必记住：对方能报出你的姓名、手机号，<strong>不代表他身份真实</strong>
                （信息可能已泄露）；短信、陌生链接里的网址<strong>不要点开填写卡号和验证码</strong>
                ；银行卡、手机卡<strong>不出租、不出借、不出售</strong>
                ，否则可能构成帮助信息网络犯罪；建议安装<strong>国家反诈中心 App</strong> 并开启来电预警。
              </div>
            </div>
          </div>
        )}

        {page === 'draw' && (
          <div id="view-draw">
            <div className="card">
              <div className="center">
                <div className="big-icon">🎉</div>
                <div className="r-title">恭喜！10 题全对</div>
                <div className="r-sub">你已获得抽奖资格</div>
              </div>

              <div className="machine">
                <div className="m-roll" id="roll-txt">
                  {face}
                </div>
                <div className="m-tip">{busy ? '正在抽奖…' : '点击下方按钮开始抽奖'}</div>
              </div>

              <button className="btn gold" id="btn-draw" disabled={busy} onClick={() => send('draw')}>
                开 始 抽 奖
              </button>
              <p className="note" style={{ marginTop: '12px' }}>
                每个账号活动期间仅 1 次抽奖机会，请谨慎点击。
              </p>
            </div>
          </div>
        )}

        {page === 'win' && (
          <div id="view-win">
            <div className="card">
              <div className="center">
                <div className="big-icon">🏆</div>
                <div className="r-title">恭 喜 中 奖</div>
              </div>

              <div className="win-box">
                <div className="win-lv" id="win-lv">
                  {state.level}
                </div>
                <div className="win-name" id="win-name">
                  {state.name}
                </div>
                <div className="win-desc">{state.redeemed ? '奖品已领取' : '请保存本页截图作为领奖凭证'}</div>
                <div className="win-code" id="win-code">
                  兑奖码：{state.voucher}
                </div>
              </div>

              <div className="info-row">
                <span>兑奖码</span>
                <span id="row-code">{state.voucher}</span>
              </div>
              <div className="info-row">
                <span>领奖地点</span>
                <span>莒国古城游客中心——莒国古城警务站</span>
              </div>
              <div className="info-row">
                <span>地&emsp;&emsp;址</span>
                <span>莒国古城拱辰门进门后游客中心</span>
              </div>
              <div className="info-row">
                <span>领取时间</span>
                <span>2027 年 1 月 9 日 上午 9:00—11:00</span>
              </div>
              <div className="info-row">
                <span>领奖凭证</span>
                <span>获奖截图 + 本人身份证</span>
              </div>
              <div className="info-row">
                <span>咨询电话</span>
                <span>0633-7885666</span>
              </div>
              <p
                style={{
                  fontSize: '12.5px',
                  color: '#8a6a2a',
                  lineHeight: '1.8',
                  marginTop: '12px',
                  background: '#fffaf0',
                  borderRadius: '10px',
                  padding: '10px 12px',
                }}
              >
                备注：当天没有及时领取奖品的，可以于 1 月 12 日正常营业时间至日照银行莒县中心支行营业部领取。
              </p>
            </div>
          </div>
        )}

        {page === 'lose' && (
          <div id="view-lose">
            <div className="card center">
              <div className="big-icon">🍀</div>
              <div className="r-title">谢谢参与</div>
              <div className="r-sub">
                本次未抽中奖品，感谢你参与反诈答题。
                <br />
                把这份防骗知识转给家人朋友，比奖品更值钱。
              </div>
              <div style={{ height: '18px' }}></div>
              <button
                className="btn ghost"
                id="btn-back"
                onClick={() => setState({ status: 'home', used: true })}
              >
                返 回 首 页
              </button>
            </div>
          </div>
        )}

        <p className="note">
          本活动由莒县公安局、日照银行莒县中心支行联合举办，不收取任何费用。
          <br />
          工作人员不会索要银行卡号、密码或短信验证码。
          <br />
          本活动最终解释权归莒县公安局所有。
        </p>
      </div>
    </main>
  )
}
