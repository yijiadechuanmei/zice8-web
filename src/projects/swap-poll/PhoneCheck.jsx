import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { request } from '../../shared/api/request'

export default function PhoneCheck({ path, onDone }) {
  const dialog = useRef(null)
  const [phone, setPhone] = useState(''),
    [captcha, setCaptcha] = useState(''),
    [code, setCode] = useState('')
  const [image, setImage] = useState(''),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false)
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!seconds) return
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000)
    return () => clearTimeout(timer)
  }, [seconds])
  const post = (route, body = {}) =>
    request(path + '/' + route, { method: 'POST', body: JSON.stringify(body) })
  async function refresh() {
    setCaptcha('')
    setImage('')
    const result = await post('captcha')
    setImage(result.image)
  }
  async function act(action) {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      if (action === 'refresh') return await refresh()
      if (!/^1[3-9]\d{9}$/.test(phone))
        return setMessage('请输入正确的11位手机号')
      if (action === 'send') {
        if (captcha.length !== 4) return setMessage('请输入4位图形验证码')
        setCode('')
        try {
          await post('sms/send', { phone, captcha })
          setSeconds(60)
          setMessage('短信已发送，验证码5分钟内有效')
        } catch (error) {
          await refresh().catch(() => {})
          throw error
        }
      } else {
        if (!/^\d{6}$/.test(code)) return setMessage('请输入6位短信验证码')
        onDone(await post('sms/verify', { phone, code }))
      }
    } catch (error) {
      setMessage(error.message)
      if (error.message === '奖励名额已满') onDone({ state: 'full' })
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button
        className="sp-verify"
        onClick={() => {
          dialog.current.showModal()
          if (!image) act('refresh')
        }}
      >
        验证手机号，获取领取码
      </button>
      {createPortal(
        <dialog ref={dialog} className="sp-phone" aria-label="验证手机号">
          <button
            className="sp-close"
            aria-label="关闭"
            onClick={() => dialog.current.close()}
          >
            ×
          </button>
          <h2>验证手机号</h2>
          <p>手机号用于本次奖励验证和防止重复领取</p>
          <input
            aria-label="手机号"
            type="tel"
            autoComplete="tel"
            placeholder="请输入手机号"
            maxLength={11}
            value={phone}
            disabled={busy}
            onChange={(e) => {
              setPhone(e.target.value)
              setCode('')
            }}
          />
          <div>
            <input
              aria-label="图形验证码"
              placeholder="图形验证码"
              maxLength={4}
              value={captcha}
              onChange={(e) => setCaptcha(e.target.value)}
            />
            <button
              disabled={busy}
              aria-label="换一张图形验证码"
              onClick={() => act('refresh')}
            >
              {image ? <img alt="点击换一张" src={image} /> : '点击刷新'}
            </button>
          </div>
          <div>
            <input
              aria-label="短信验证码"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="短信验证码"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <button
              disabled={busy || seconds > 0 || !image}
              onClick={() => act('send')}
            >
              {seconds ? seconds + 's 后重发' : '获取验证码'}
            </button>
          </div>
          <p role="status">{message}</p>
          <button
            className="sp-verify"
            disabled={busy}
            onClick={() => act('verify')}
          >
            验证并获取领取码
          </button>
        </dialog>,
        document.body,
      )}
    </>
  )
}
