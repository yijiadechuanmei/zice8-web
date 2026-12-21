import { useState } from 'react'
import DetailHeader from './DetailHeader'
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
  const [selected, setSelected] = useState(null)

  return (
    <main className="trip-brochure">
      <div className="trip-brochure__content">
        <DetailHeader title="宣传折页" backLabel="返回首页" onBack={onBack} />
        <div className="trip-brochure__list">
          {brochures.map((brochure, index) => (
            <BrochureCard key={brochure.url} brochure={brochure} onOpen={() => setSelected(index)} />
          ))}
          {!brochures.length && <p className="trip-brochure__empty">暂无宣传折页</p>}
        </div>
      </div>
      {selected !== null && brochures[selected] && (
        <BrochureViewer
          key={brochures[selected].url}
          brochure={brochures[selected]}
          onClose={() => setSelected(null)}
        />
      )}
    </main>
  )
}
