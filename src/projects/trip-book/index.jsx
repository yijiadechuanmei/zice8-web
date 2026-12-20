import { useEffect, useRef, useState } from 'react'
import { request } from '../../shared/api/request'
import title from './title.svg'
import './style.css'

const materials = ['汇报材料', '宣传折页', '岗位作业指导书']

function HomeVideo({ activityKey }) {
  const [videoUrl, setVideoUrl] = useState()

  useEffect(() => {
    let active = true
    request(`/activities/${encodeURIComponent(activityKey)}/public-config`, { skipAuth: true })
      .then((config) => {
        if (active) setVideoUrl(config?.mobileConfig?.videoUrl || undefined)
      })
      .catch(() => {
        if (active) setVideoUrl(undefined)
      })
    return () => { active = false }
  }, [activityKey])

  return (
    <video
      className="trip-book__video"
      aria-label="2026年襄阳客运段标准化规范化建设视频"
      src={videoUrl}
      controls
      playsInline
      webkit-playsinline="true"
      preload="none"
    />
  )
}

export default function TripBookProject({ routeParams }) {
  const [notice, setNotice] = useState('')
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])

  function showNotice(label) {
    clearTimeout(timer.current)
    setNotice(`${label}，敬请期待`)
    timer.current = setTimeout(() => setNotice(''), 1800)
  }

  return (
    <main className="trip-book">
      <div className="trip-book__page">
        <div className="trip-book__stage">
          <header>
            <h1><img src={title} alt="骧梦新程  宜途臻享" /></h1>
            <p>2026年襄阳客运段标准化规范化建设</p>
          </header>
          <HomeVideo activityKey={routeParams.activityKey} />
          <div className="trip-book__materials">
            {materials.map((label) => (
              <button key={label} onClick={() => showNotice(label)}>
                {label}
                <svg className="trip-book__arrow" viewBox="0 0 32 32" aria-hidden="true">
                  <path d="m12 6 10 10-10 10" />
                </svg>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="trip-book__notice" role="status">{notice}</div>
    </main>
  )
}
