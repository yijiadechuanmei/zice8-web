import { useEffect, useRef, useState } from 'react'
import BrochureViewer from './BrochureViewer'
import { BOOKS, bookPageUrl, tripBookAssetBase } from './books'
import './books.css'

export default function BookPage({ bookId, activityKey, mobileConfig, onBack }) {
  const book = BOOKS.find((item) => item.id === bookId)
  const [position, setPosition] = useState(() => ({
    index: Math.min(window.history.state?.tripBookPreview ?? 0, (book?.pageCount || 1) - 1),
    direction: 0,
    previous: null,
  }))
  const [preview, setPreview] = useState(() => window.history.state?.tripBookPreview ?? null)
  const [loadedUrl, setLoadedUrl] = useState('')
  const [failedUrl, setFailedUrl] = useState('')
  const [retry, setRetry] = useState(0)
  const gesture = useRef(null)
  const swiped = useRef(false)
  const base = tripBookAssetBase(activityKey, mobileConfig)
  const pageCount = book?.pageCount || 1
  const url = bookPageUrl(base, bookId, position.index)

  function turn(step) {
    setPosition((current) => ({
      index: (current.index + step + pageCount) % pageCount,
      direction: step < 0 ? -1 : 1,
      previous: current.index,
    }))
  }

  useEffect(() => {
    const onPopState = () => setPreview(window.history.state?.tripBookPreview ?? null)
    window.addEventListener('popstate', onPopState)
    return () => {
      window.removeEventListener('popstate', onPopState)
    }
  }, [])

  useEffect(() => {
    if (!book || loadedUrl !== url) return
    const next = new Image()
    next.src = bookPageUrl(base, bookId, (position.index + 1) % pageCount)
  }, [base, book, bookId, loadedUrl, pageCount, position.index, url])

  function pointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId }
    swiped.current = false
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function pointerUp(event) {
    const start = gesture.current
    if (!start || start.id !== event.pointerId) return
    gesture.current = null
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      swiped.current = true
      turn(dx < 0 ? 1 : -1)
    }
  }

  function openPreview() {
    if (swiped.current) {
      swiped.current = false
      return
    }
    if (failedUrl === url) {
      setFailedUrl('')
      setLoadedUrl('')
      setRetry((current) => current + 1)
      return
    }
    window.history.pushState({ ...window.history.state, tripBookPreview: position.index }, '')
    setPreview(position.index)
  }

  function closePreview() {
    setPreview(null)
    if (window.history.state?.tripBookPreview != null) window.history.back()
  }

  if (!book) {
    return <main className="trip-reader"><button type="button" onClick={onBack}>返回</button><p>画册不存在</p></main>
  }

  return (
    <main className="trip-reader">
      <div className="trip-reader__content" data-format={book.id === 'report' ? 'report' : 'guide'}>
        <header className="trip-reader__header">
          <button type="button" className="trip-reader__back" onClick={onBack} aria-label="返回">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
          </button>
          <h1>{book.title}</h1>
        </header>
        <section className="trip-reader__book" aria-label="画册">
          <button
            type="button"
            className="trip-reader__slide"
            data-format={book.id === 'report' ? 'report' : 'guide'}
            aria-label={failedUrl === url ? '重新加载图片' : `预览第 ${position.index + 1} 页`}
            onPointerDown={pointerDown}
            onPointerUp={pointerUp}
            onPointerCancel={() => { gesture.current = null }}
            onClick={openPreview}
          >
            {failedUrl === url ? <span>图片加载失败，点击重试</span> : (
              <>
                {position.previous !== null && (
                  <img
                    className={position.direction < 0 ? 'trip-reader__exit--back' : 'trip-reader__exit--forward'}
                    src={bookPageUrl(base, bookId, position.previous)}
                    alt=""
                    aria-hidden="true"
                    draggable="false"
                  />
                )}
                <img
                  key={`${url}-${retry}`}
                  className={position.direction < 0 ? 'trip-reader__image--back' : position.direction > 0 ? 'trip-reader__image--forward' : ''}
                  src={url}
                  alt={`${book.title}第 ${position.index + 1} 页`}
                  draggable="false"
                  onAnimationEnd={() => {
                    setPosition((current) => current.previous === null ? current : { ...current, previous: null })
                  }}
                  onLoad={() => { setLoadedUrl(url); setFailedUrl('') }}
                  onError={() => setFailedUrl(url)}
                />
                {loadedUrl !== url && <span>加载中…</span>}
              </>
            )}
          </button>
          <nav className="trip-reader__controls" aria-label="翻页">
            <span aria-label={`第 ${position.index + 1} 页，共 ${pageCount} 页`}>
              {position.index + 1} / {pageCount}
            </span>
            <button type="button" aria-label="上一页" onClick={() => turn(-1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
            </button>
            <button type="button" aria-label="下一页" onClick={() => turn(1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
            </button>
          </nav>
        </section>
      </div>
      {preview !== null && preview >= 0 && preview < pageCount && (
        <BrochureViewer
          brochure={{ title: `${book.title} · 第 ${preview + 1} 页`, url: bookPageUrl(base, bookId, preview) }}
          onClose={closePreview}
        />
      )}
    </main>
  )
}
