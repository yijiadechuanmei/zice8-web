import { useEffect, useState } from 'react'
import BrochureViewer from './BrochureViewer'
import { getBrochures } from './brochures'
import './brochures.css'

function BrochureCard({ brochure, onOpen }) {
  const [useOriginal, setUseOriginal] = useState(false)
  const [failed, setFailed] = useState(false)

  function handleError() {
    if (!useOriginal && brochure.thumbnailUrl !== brochure.url) setUseOriginal(true)
    else setFailed(true)
  }

  return (
    <figure className="trip-brochure__card">
      <button
        type="button"
        className="trip-brochure__image"
        aria-label={`预览${brochure.title}`}
        onClick={() => {
          if (failed) {
            setFailed(false)
            setUseOriginal(false)
          } else onOpen()
        }}
      >
        {failed ? <span>图片加载失败，点击重试</span> : (
          <img
            src={useOriginal ? brochure.url : brochure.thumbnailUrl}
            alt={brochure.title}
            loading="lazy"
            decoding="async"
            onError={handleError}
          />
        )}
      </button>
    </figure>
  )
}

export default function BrochurePage({ mobileConfig, activityKey, onBack }) {
  const brochures = getBrochures(mobileConfig, activityKey)
  const [selected, setSelected] = useState(() => window.history.state?.tripBookPreview ?? null)

  useEffect(() => {
    const onPopState = () => setSelected(window.history.state?.tripBookPreview ?? null)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  function openPreview(index) {
    window.history.pushState({ ...window.history.state, tripBookPreview: index }, '')
    setSelected(index)
  }

  function closePreview() {
    setSelected(null)
    if (window.history.state?.tripBookPreview != null) window.history.back()
  }

  return (
    <main className="trip-brochure">
      <div className="trip-brochure__content">
        <header className="trip-brochure__header">
          <button type="button" className="trip-brochure__back" onClick={onBack} aria-label="返回首页">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
          </button>
          <h1>宣传折页</h1>
        </header>
        <div className="trip-brochure__list">
          {brochures.map((brochure, index) => (
            <BrochureCard key={brochure.url} brochure={brochure} onOpen={() => openPreview(index)} />
          ))}
          {!brochures.length && <p className="trip-brochure__empty">暂无宣传折页</p>}
        </div>
      </div>
      {selected !== null && brochures[selected] && (
        <BrochureViewer
          key={brochures[selected].url}
          brochure={brochures[selected]}
          onClose={closePreview}
        />
      )}
    </main>
  )
}
