import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { request } from '../../shared/api/request'

function time(ms) {
  return [Math.floor(ms / 60000), Math.floor(ms / 1000) % 60].map((n) => String(n).padStart(2, '0')).join(':')
}

// Report cumulative visible time. Repeated or out-of-order reports cannot add time twice.
function useStudyTime(path, data, onProgress, onError) {
  const { day, session, studied, requiredMs } = data
  const initial = useRef(studied)
  const ready = studied >= requiredMs
  const [display, setDisplay] = useState(studied)
  const [offline, setOffline] = useState(false)
  const flush = useRef(null)
  useEffect(() => {
    if (ready) return
    let live = true
    let elapsed = 0
    let visible = !document.hidden
    let last = performance.now()
    let sent = 0
    let confirmed = 0
    let saved = initial.current
    let inFlight = false
    function measure() {
      const now = performance.now()
      if (visible) elapsed += Math.max(0, now - last)
      last = now
    }
    async function report(force = false) {
      measure()
      if (!force && (elapsed < 1 || inFlight)) return
      sent = Math.floor(elapsed)
      const sample = sent
      inFlight = true
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 8000)
      try {
        const result = await request(path + '/progress', {
          method: 'POST',
          signal: controller.signal,
          keepalive: true,
          body: JSON.stringify({ day, session, elapsed: sample }),
        })
        if (!live || sample < confirmed) return
        confirmed = sample
        saved = result.studied
        setOffline(false)
        onProgress(result)
      } catch (e) {
        if (!live) return
        if (e.status === 409 || e.status === 401 || e.status === 403) onError(e)
        else setOffline(true)
      } finally {
        clearTimeout(timeout)
        inFlight = false
      }
    }
    function change() {
      measure()
      visible = !document.hidden
      void report(true)
    }
    flush.current = report
    const timer = setInterval(() => {
      if (!visible) return
      measure()
      const estimate = saved + Math.min(10000, elapsed - confirmed)
      setDisplay(Math.min(requiredMs - 1, estimate))
      if (elapsed - sent >= 10000 || (estimate >= requiredMs && elapsed - sent >= 500)) void report()
    }, 250)
    document.addEventListener('visibilitychange', change)
    return () => {
      live = false
      flush.current = null
      clearInterval(timer)
      document.removeEventListener('visibilitychange', change)
    }
    // Changing the confirmed reading time must not restart this session.
  }, [day, session, path, ready, requiredMs, onError, onProgress])
  return { display: ready ? requiredMs : display, offline, flush }
}

function Reader({ article, day, debug }) {
  const content = useRef(null)
  const start = useRef(null)
  const key = (debug ? 'shide-test-page-' : 'shide-page-') + day
  const [page, setPage] = useState(() => {
    try {
      return Number(sessionStorage.getItem(key)) || 0
    } catch {
      return 0
    }
  })
  const [pages, setPages] = useState(1)
  useLayoutEffect(() => {
    const el = content.current
    function measure() {
      const count = Math.round((el.scrollWidth + 24) / (el.clientWidth + 24))
      setPages(Math.max(1, count))
      setPage((p) => Math.max(0, Math.min(count - 1, p)))
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [key])
  function turn(by) {
    const next = Math.max(0, Math.min(pages - 1, page + by))
    setPage(next)
    try {
      sessionStorage.setItem(key, String(next))
    } catch {
      /* optional bookmark */
    }
  }
  return (
    <>
      <div
        className="sd-reader"
        onTouchStart={(e) => {
          start.current = e.touches[0].clientX
        }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - start.current
          if (Math.abs(dx) > 45) turn(dx < 0 ? 1 : -1)
        }}
      >
        <article
          ref={content}
          style={{ transform: 'translateX(calc(' + -100 * page + '% - ' + 24 * page + 'px))' }}
        >
          {article.map((text, i) => {
            if (!i || text === '新时代幼儿园教师职业行为十项准则') return <h2 key={i}>{text}</h2>
            if (text.length < 48 && /^[一二三四五六七八九十（0-9]/.test(text)) return <h3 key={i}>{text}</h3>
            return <p key={i}>{text}</p>
          })}
        </article>
      </div>
      <nav className="sd-pages" aria-label="学习资料翻页">
        <button disabled={!page} onClick={() => turn(-1)}>
          ‹ 上一页
        </button>
        <span aria-live="polite">
          {page + 1} / {pages}
        </span>
        <button disabled={page >= pages - 1} onClick={() => turn(1)}>
          下一页 ›
        </button>
      </nav>
    </>
  )
}

export default function Study({ path, data, skip, onProgress, onError, onBack, onQuiz, busy }) {
  const { display, offline, flush } = useStudyTime(path, data, onProgress, onError)
  const ready = data.studied >= data.requiredMs
  return (
    <>
      <header className="sd-heading">
        <button
          disabled={busy}
          onClick={async () => {
            await flush.current?.(true)
            onBack()
          }}
        >
          ‹ 首页
        </button>
        <h1>{skip ? '测试学习' : '今日学习'}</h1>
        <span>12月{data.day.slice(-2)}日</span>
      </header>
      <section className="sd-paper">
        <div className="sd-status">
          <strong>{ready ? '已完成今日学习' : offline ? '网络异常，正在重试' : '学习进度'}</strong>
          <span>
            {time(display)} <small>/ 05:00</small>
          </span>
        </div>
        <div className="sd-track">
          <div style={{ width: (display * 100) / data.requiredMs + '%' }} />
        </div>
        <Reader article={data.article} day={data.day} debug={!!skip} />
        <button
          className="sd-red sd-action"
          disabled={(!ready && !skip) || busy}
          onClick={ready ? onQuiz : skip}
        >
          {ready
            ? data.score == null
              ? '开始答题'
              : '查看今日成绩'
            : skip
              ? '测试 · 跳过学习计时'
              : '学习满 5 分钟后可答题'}
        </button>
      </section>
    </>
  )
}
