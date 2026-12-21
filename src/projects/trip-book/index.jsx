import { useEffect, useRef, useState } from 'react'
import { request } from '../../shared/api/request'
import ActivityBgmPlayer from '../../shared/components/ActivityBgmPlayer'
import { activityAudioService } from '../../shared/audio/activityAudioService'
import brandTitle from './brand-title.webp'
import brandSymbol from './brand-symbol.webp'
import './style.css'

const guideTitle = '岗位作业指导书'
const materials = ['汇报材料', '宣传折页', guideTitle]
const guides = [
  '商务座列车员',
  '复兴号动车组列车长',
  '复兴号动车组列车员',
  '和谐号动车组列车长',
  '和谐号动车组列车员',
]

function MaterialList({ items, onSelect }) {
  return (
    <div className="trip-book__materials">
      {items.map((label) => (
        <button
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
  const [config, setConfig] = useState(null)
  const [notice, setNotice] = useState('')
  const dialog = useRef(null)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    let active = true
    request(`/activities/${encodeURIComponent(activityKey)}/public-config`, { skipAuth: true })
      .then((data) => { if (active) setConfig(data) })
      .catch(() => {})
    return () => {
      active = false
      if (activityAudioService.getState().activityKey === activityKey) activityAudioService.destroy()
    }
  }, [activityKey])

  function showNotice(label) {
    clearTimeout(timer.current)
    setNotice(label)
    timer.current = setTimeout(() => setNotice(''), 1800)
  }

  function openMaterial(label) {
    if (label !== guideTitle) return showNotice(label)
    setNotice('')
    dialog.current.showModal()
  }

  return (
    <main className="trip-book">
      <div className="trip-book__page">
        <div className="trip-book__stage">
          <header>
            <img className="trip-book__logo" src={brandSymbol} alt="" />
            <h1><img src={brandTitle} alt="骧梦新程  宜途臻享" /></h1>
            <p>2026年襄阳客运段标准化规范化建设</p>
          </header>
          <HomeVideo videoUrl={config?.mobileConfig?.videoUrl} />
          <MaterialList items={materials} onSelect={openMaterial} />
        </div>
      </div>
      {config?.bgmConfig?.enabled && config.bgmConfig.url ? (
        <ActivityBgmPlayer bgm={config.bgmConfig} activityKey={activityKey} />
      ) : null}
      <div className="trip-book__notice" role="status">
        {materials.includes(notice) && `${notice}，敬请期待`}
      </div>
      <dialog
        ref={dialog}
        className="trip-book__dialog"
        aria-labelledby="trip-book-guide-title"
        onClose={() => setNotice('')}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current.close()
        }}
      >
        <section>
          <h2 id="trip-book-guide-title">{guideTitle}</h2>
          <button className="trip-book__close" aria-label="关闭" onClick={() => dialog.current.close()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 5l14 14M19 5 5 19" />
            </svg>
          </button>
          <MaterialList items={guides} onSelect={showNotice} />
          <div className="trip-book__notice" role="status">
            {guides.includes(notice) && `${notice}，敬请期待`}
          </div>
        </section>
      </dialog>
    </main>
  )
}
