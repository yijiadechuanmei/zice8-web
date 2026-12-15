import { useEffect, useRef, useState } from 'react'

function SchoolPicker({ schools, value, onChoose, disabled }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const picker = useRef(null)
  const list = useRef(null)
  const results = schools.filter((name) => name.includes(query.trim()))

  useEffect(() => {
    if (!open) return
    const selected = list.current.querySelector('[aria-pressed="true"]')
    if (selected) list.current.scrollTop = selected.offsetTop
    function dismiss(e) {
      if (!picker.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])

  return (
    <div className="sd-unit">
      单位
      <div
        className="sd-picker"
        ref={picker}
        onKeyDown={(e) => {
          if (open && e.key === 'Escape') {
            e.stopPropagation()
            setOpen(false)
          }
        }}
      >
        <button
          className="sd-unit-toggle"
          type="button"
          aria-label={open ? '收起单位列表' : '选择单位' + value}
          aria-expanded={open}
          disabled={disabled}
          onClick={() => {
            setQuery('')
            setOpen(!open)
          }}
        >
          {value || <span>请选择所在单位</span>}
        </button>
        {open && (
          <>
            <input
              type="search"
              aria-label="搜索单位"
              placeholder="输入关键词搜索单位"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                list.current.scrollTop = 0
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  e.currentTarget.blur()
                }
              }}
            />
            <div className="sd-choices" ref={list} role="group" aria-label="单位列表">
              {results.map((name) => (
                <button
                  type="button"
                  key={name}
                  aria-pressed={name === value}
                  onClick={() => {
                    onChoose(name)
                    setOpen(false)
                  }}
                >
                  {name}
                </button>
              ))}
              {!results.length && <p role="status">未找到单位，请换个关键词</p>}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function Registration({ schools, action, busy, error, onConfirm, onClose }) {
  const [name, setName] = useState('')
  const [school, setSchool] = useState('')
  const [phone, setPhone] = useState('')
  const [hint, setHint] = useState('')
  const [viewport, setViewport] = useState(null)
  // Keep the active fields in view when WeChat overlays the software keyboard.
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    function resize() {
      setViewport({ top: view.offsetTop, height: view.height })
    }
    resize()
    view.addEventListener('resize', resize)
    view.addEventListener('scroll', resize)
    return () => {
      view.removeEventListener('resize', resize)
      view.removeEventListener('scroll', resize)
    }
  }, [])
  const compact = (viewport?.height ?? window.innerHeight) < 510
  function submit(e) {
    e.preventDefault()
    if (!name.trim()) return setHint('请填写姓名')
    if (!school) return setHint('请选择所在单位')
    if (!/^1[3-9]\d{9}$/.test(phone.trim())) return setHint('请填写正确的 11 位手机号')
    setHint('')
    onConfirm({ name: name.trim(), school, phone: phone.trim() })
  }
  function close() {
    if (!busy) onClose()
  }
  return (
    <div className={'sd-register-mask' + (compact ? ' sd-compact' : '')} style={viewport}>
      <section
        className="sd-register sd-paper"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sd-register-title"
        onKeyDown={(e) => {
          if (e.key === 'Escape') close()
        }}
      >
        <header>
          <h2 id="sd-register-title">参与信息登记</h2>
          <button autoFocus aria-label="关闭登记" disabled={busy} onClick={close}>
            ×
          </button>
        </header>
        <form onSubmit={submit} onChange={() => setHint('')}>
          <p>信息仅需填写一次，用于本次活动成绩统计</p>
          <label>
            姓名
            <input
              autoComplete="name"
              value={name}
              maxLength={40}
              placeholder="请输入姓名"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <SchoolPicker
            schools={schools}
            value={school}
            disabled={busy}
            onChoose={(item) => {
              setSchool(item)
              setHint('')
            }}
          />
          <label>
            手机号
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={phone}
              maxLength={11}
              placeholder="请输入 11 位手机号"
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          <div className="sd-register-hint" role="alert">
            {hint || error}
          </div>
          <button className="sd-red sd-action" disabled={busy}>
            {busy ? '提交中…' : action === 'study' ? '确认并开始学习' : '确认并继续'}
          </button>
        </form>
      </section>
    </div>
  )
}
