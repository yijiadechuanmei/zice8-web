import { useEffect, useRef, useState } from 'react'
import { request } from '../../shared/api/request'
import ActivityBgmPlayer from '../../shared/components/ActivityBgmPlayer'
import { activityAudioService } from '../../shared/audio/activityAudioService'
import BookPage from './BookPage'
import BrochurePage from './BrochurePage'
import { BOOKS } from './books'
import brand from './brand.png'
import './style.css'

const guideTitle = '客运岗位作业指导书'
const materials = ['汇报材料', '宣传折页', guideTitle]
const guides = BOOKS.filter((book) => book.id !== 'report')

function currentPage() {
  const path = window.location.pathname
  const book = path.match(/\/books\/([^/]+)\/?$/)
  if (book) return { type: 'book', bookId: decodeURIComponent(book[1]) }
  if (/\/brochures\/?$/.test(path)) return { type: 'brochures' }
  return { type: 'home' }
}

function homePath() {
  return window.location.pathname.replace(/\/(?:brochures|books\/[^/]+)\/?$/, '').replace(/\/$/, '')
}

function MaterialList({ items, onSelect }) {
  return (
    <div className="trip-book__materials">
      {items.map((label) => (
        <button
          type="button"
          key={label}
          aria-haspopup={label === guideTitle ? 'dialog' : undefined}
          onClick={() => onSelect(label)}
        >
          {label}
          <svg className="trip-book__arrow" viewBox="0 0 32 32" aria-hidden="true">
            <path d="m12 6 10 10-10 10" />
          </svg>
        </button>
      ))}
    </div>
  )
}

function HomeVideo({ videoUrl }) {
  const resumeMusic = () => {
    const state = activityAudioService.getState()
    if (state.enabled && !state.userPaused) activityAudioService.play('video-finished')
  }
  return (
    <video
      className="trip-book__video"
      aria-label="2026年襄阳客运段标准化规范化建设视频"
      src={videoUrl}
      controls
      playsInline
      webkit-playsinline="true"
      preload="none"
      onPlay={() => activityAudioService.pause('video')}
      onPause={resumeMusic}
      onEnded={resumeMusic}
    />
  )
}

export default function TripBookProject({ routeParams }) {
  const activityKey = routeParams.activityKey
  const [config, setConfig] = useState(undefined)
  const [page, setPage] = useState(currentPage)
  const [guideOpen, setGuideOpen] = useState(() => Boolean(window.history.state?.tripBookGuide))
  const dialog = useRef(null)

  useEffect(() => {
    const onPopState = () => {
      setPage(currentPage())
      setGuideOpen(Boolean(window.history.state?.tripBookGuide))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (!dialog.current) return
    if (guideOpen && !dialog.current.open) dialog.current.showModal()
    else if (!guideOpen && dialog.current.open) dialog.current.close()
  }, [guideOpen, page])

  useEffect(() => {
    let active = true
    request(`/activities/${encodeURIComponent(activityKey)}/public-config`, { skipAuth: true })
      .then((data) => { if (active) setConfig(data) })
      .catch(() => { if (active) setConfig(null) })
    return () => {
      active = false
      if (activityAudioService.getState().activityKey === activityKey) activityAudioService.destroy()
    }
  }, [activityKey])

  function navigate(suffix, kind) {
    const url = new URL(window.location.href)
    url.pathname = homePath() + suffix
    window.history.pushState({
      ...window.history.state,
      tripBookGuide: false,
      tripBookPreview: null,
      tripBookBook: kind === 'book',
      tripBookBrochures: kind === 'brochures',
    }, '', url)
    setGuideOpen(false)
    setPage(currentPage())
    window.scrollTo(0, 0)
  }

  function openMaterial(label) {
    if (label === '汇报材料') return navigate('/books/report', 'book')
    if (label === '宣传折页') return navigate('/brochures', 'brochures')
    if (label === guideTitle) {
      window.history.pushState({ ...window.history.state, tripBookGuide: true }, '')
      setGuideOpen(true)
    }
  }

  function closeGuide() {
    if (window.history.state?.tripBookGuide) window.history.back()
    else setGuideOpen(false)
  }

  function back() {
    if (window.history.state?.tripBookBook || window.history.state?.tripBookBrochures) {
      window.history.back()
      return
    }
    const url = new URL(window.location.href)
    url.pathname = homePath()
    window.history.replaceState(null, '', url)
    setGuideOpen(false)
    setPage(currentPage())
    window.scrollTo(0, 0)
  }

  return (
    <>
      {page.type !== 'home' && config === undefined ? (
        <main className="trip-reader" role="status">画册加载中…</main>
      ) : page.type === 'brochures' ? (
        <BrochurePage mobileConfig={config?.mobileConfig} activityKey={activityKey} onBack={back} />
      ) : page.type === 'book' ? (
        <BookPage
          key={page.bookId}
          bookId={page.bookId}
          activityKey={activityKey}
          mobileConfig={config?.mobileConfig}
          onBack={back}
        />
      ) : (
        <main className="trip-book">
          <div className="trip-book__page">
            <div className="trip-book__stage">
              <header>
                <h1><img src={brand} alt="骧梦新程  宜途臻享" /></h1>
                <p>2026年襄阳客运段标准化规范化建设</p>
              </header>
              <HomeVideo videoUrl={config?.mobileConfig?.videoUrl} />
              <MaterialList items={materials} onSelect={openMaterial} />
            </div>
          </div>
          <dialog
            ref={dialog}
            className="trip-book__dialog"
            aria-labelledby="trip-book-guide-title"
            onCancel={(event) => { event.preventDefault(); closeGuide() }}
            onClose={() => setGuideOpen(false)}
            onClick={(event) => {
              if (event.target === event.currentTarget) closeGuide()
            }}
          >
            <section>
              <h2 id="trip-book-guide-title">{guideTitle}</h2>
              <button className="trip-book__close" aria-label="关闭" onClick={closeGuide}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 5l14 14M19 5 5 19" />
                </svg>
              </button>
              <MaterialList
                items={guides.map((book) => book.title)}
                onSelect={(title) => navigate(`/books/${guides.find((book) => book.title === title).id}`, 'book')}
              />
            </section>
          </dialog>
        </main>
      )}
      {config?.bgmConfig?.enabled && config.bgmConfig.url ? (
        <ActivityBgmPlayer bgm={config.bgmConfig} activityKey={activityKey} />
      ) : null}
    </>
  )
}
