import { useEffect, useState } from 'react'

function SchoolPicker({ schools, value, onChoose, compact }) {
  const [query, setQuery] = useState('')
  const [first, setFirst] = useState(Math.max(0, schools.indexOf(value)))
  const results = schools.filter((name) => name.includes(query.trim()))
  const size = compact ? 2 : 5
  const page = Math.floor(first / size)
  const pages = Math.ceil(results.length / size)
  return (
    <div className="sd-picker">
      <input
        aria-label="搜索单位"
        type="search"
        placeholder="输入单位名称或关键词"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setFirst(0)
        }}
      />
      <div className="sd-choices">
        {results.slice(page * size, (page + 1) * size).map((name) => (
          <button key={name} aria-pressed={name === value} onClick={() => onChoose(name)}>
            {name}
          </button>
        ))}
        {!results.length && <p role="status">未找到单位，请换个关键词</p>}
      </div>
      {!!pages && (
        <nav className="sd-pages" aria-label="单位名单翻页">
          <button disabled={!page} onClick={() => setFirst((page - 1) * size)}>
            ‹ 上一页
          </button>
          <span aria-live="polite">
            {page + 1} / {pages}
          </span>
          <button disabled={page + 1 >= pages} onClick={() => setFirst((page + 1) * size)}>
            下一页 ›
          </button>
        </nav>
      )}
    </div>
  )
}

export default function Registration({ schools, action, busy, error, onConfirm, onClose }) {
  const [name, setName] = useState('')
  const [school, setSchool] = useState('')
  const [phone, setPhone] = useState('')
  const [hint, setHint] = useState('')
  const [choosing, setChoosing] = useState(false)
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
    if (choosing) setChoosing(false)
    else if (!busy) onClose()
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
          <h2 id="sd-register-title">{choosing ? '选择单位' : '参与信息登记'}</h2>
          <button autoFocus aria-label={choosing ? '返回登记' : '关闭登记'} disabled={busy} onClick={close}>
            {choosing ? '‹' : '×'}
          </button>
        </header>
        {choosing ? (
          <SchoolPicker
            schools={schools}
            value={school}
            compact={compact}
            onChoose={(item) => {
              setSchool(item)
              setHint('')
              setChoosing(false)
            }}
          />
        ) : (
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
            <div className="sd-unit">
              单位
              <button
                type="button"
                aria-label={'选择单位' + school}
                disabled={busy}
                onClick={() => setChoosing(true)}
              >
                {school || <span>请选择所在单位</span>}
              </button>
            </div>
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
        )}
      </section>
    </div>
  )
}
