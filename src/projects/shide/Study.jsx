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

function blockTag(text, index) {
  if (!index || text === '新时代幼儿园教师职业行为十项准则') return 'h2'
  if (text.length < 48 && /^[一二三四五六七八九十（0-9]/.test(text)) return 'h3'
  return 'p'
}

// Measure a single page at a time, independent of CSS columns and scrollWidth.
function paginate(article, probe, bottom) {
  const pages = []
  let blocks = []
  let offset = 0
  function finish() {
    pages.push({ blocks, end: offset })
    blocks = []
    probe.textContent = ''
  }

  article.forEach((text, index) => {
    const tag = blockTag(text, index)
    const node = document.createElement(tag)
    let rest = text
    while (rest) {
      const continued = rest !== text
      node.className = continued ? 'sd-continued' : ''
      node.textContent = rest
      probe.appendChild(node)
      if (node.getBoundingClientRect().bottom <= bottom) {
        blocks.push({ tag, text: rest, continued })
        offset += rest.length
        break
      }

      // Keep headings together. For long paragraphs, find the largest prefix
      // that fits, then carry every remaining character over to the next page.
      const chars = Array.from(rest)
      let low = 0
      let high = tag === 'p' || !blocks.length ? chars.length - 1 : 0
      while (low < high) {
        const mid = Math.ceil((low + high) / 2)
        node.textContent = chars.slice(0, mid).join('')
        if (node.getBoundingClientRect().bottom <= bottom) low = mid
        else high = mid - 1
      }
      while (low > 1 && /^[，。！？；：、）》”]/.test(chars[low])) low--
      if (!low && !blocks.length) low = 1
      if (low) {
        const part = chars.slice(0, low).join('')
        blocks.push({ tag, text: part, continued })
        offset += part.length
        rest = rest.slice(part.length)
      }
      finish()
    }
  })
  if (blocks.length) finish()
  return pages
}

export function Reader({ article, day, debug }) {
  const frame = useRef(null)
  const probe = useRef(null)
  const start = useRef(null)
  const key = (debug ? 'shide-test-offset-' : 'shide-offset-') + day
  const [offset, setOffset] = useState(() => {
    try {
      return Number(sessionStorage.getItem(key)) || 0
    } catch {
      return 0
    }
  })
  const [pages, setPages] = useState([])
  const current = pages.findIndex((item) => item.end > offset)
  const page = current < 0 ? 0 : current
  useLayoutEffect(() => {
    const el = frame.current
    const sample = probe.current
    let raf
    let measured
    function measure() {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect()
        if (measured?.width === rect.width && measured.height === rect.height) return
        if (!rect.width || rect.height < parseFloat(getComputedStyle(sample).lineHeight) + 1) return
        measured = rect
        setPages(paginate(article, sample, rect.bottom - 1))
      })
    }
    function reflow() {
      measured = null
      measure()
    }
    measure()
    const observer = window.ResizeObserver && new ResizeObserver(measure)
    observer?.observe(el)
    window.addEventListener('resize', measure)
    document.fonts?.addEventListener?.('loadingdone', reflow)
    return () => {
      cancelAnimationFrame(raf)
      observer?.disconnect()
      window.removeEventListener('resize', measure)
      document.fonts?.removeEventListener?.('loadingdone', reflow)
    }
  }, [article])
  function turn(by) {
    const next = page + by
    if (!pages[next]) return
    const position = next ? pages[next - 1].end : 0
    setOffset(position)
    try {
      sessionStorage.setItem(key, String(position))
    } catch {
      /* optional bookmark */
    }
  }
  return (
    <>
      <div
        className="sd-reader"
        ref={frame}
        onTouchStart={(e) => {
          start.current = e.touches[0].clientX
        }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - start.current
          if (Math.abs(dx) > 45) turn(dx < 0 ? 1 : -1)
        }}
      >
        <div className="sd-text sd-probe" ref={probe} aria-hidden="true" />
        <article className="sd-text">
          {pages[page]?.blocks.map(({ tag: Tag, text, continued }, i) => (
            <Tag key={i} className={continued ? 'sd-continued' : undefined}>
              {text}
            </Tag>
          ))}
        </article>
      </div>
      <nav className="sd-pages" aria-label="学习资料翻页">
        <button disabled={!page} onClick={() => turn(-1)}>
          ‹ 上一页
        </button>
        <span aria-live="polite">
          {pages.length ? `${page + 1} / ${pages.length}` : '排版中…'}
        </span>
        <button disabled={page >= pages.length - 1} onClick={() => turn(1)}>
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
