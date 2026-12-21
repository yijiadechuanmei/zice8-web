import { useCallback, useEffect, useRef, useState } from 'react'

const minZoom = 1
const maxZoom = 8
const initialView = { zoom: 1, x: 0, y: 0 }
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

export default function BrochureViewer({ brochure, onClose }) {
  const dialog = useRef(null)
  const stage = useRef(null)
  const naturalSize = useRef(null)
  const pointers = useRef(new Map())
  const lastTap = useRef(null)
  const lastTouch = useRef(0)
  const viewRef = useRef(initialView)
  const [view, setView] = useState(initialView)
  const [source, setSource] = useState(brochure.previewUrl || brochure.url)
  const [imageStatus, setImageStatus] = useState('loading')

  const updateView = useCallback((next) => {
    const bounds = stage.current?.getBoundingClientRect()
    const natural = naturalSize.current
    const zoom = clamp(next.zoom, minZoom, maxZoom)
    if (!bounds?.width || !bounds.height || !natural) return
    // Size the image at the requested zoom so WebKit paints from the source pixels.
    const fit = Math.min(bounds.width / natural.width, bounds.height / natural.height)
    const width = natural.width * fit * zoom
    const height = natural.height * fit * zoom
    const maxX = Math.max(0, (width - bounds.width) / 2)
    const maxY = Math.max(0, (height - bounds.height) / 2)
    const result = {
      zoom, width, height,
      x: clamp(next.x, -maxX, maxX),
      y: clamp(next.y, -maxY, maxY),
    }
    viewRef.current = result
    setView(result)
  }, [])

  const zoomAt = useCallback((requestedZoom, point, destination = point) => {
    const bounds = stage.current?.getBoundingClientRect()
    if (!bounds) return
    const current = viewRef.current
    const zoom = clamp(requestedZoom, minZoom, maxZoom)
    const center = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }
    const ratio = zoom / current.zoom
    updateView({
      zoom,
      x: destination.x - center.x - (point.x - center.x - current.x) * ratio,
      y: destination.y - center.y - (point.y - center.y - current.y) * ratio,
    })
  }, [updateView])

  function centerPoint() {
    const bounds = stage.current.getBoundingClientRect()
    return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }
  }

  useEffect(() => {
    const element = dialog.current
    const area = stage.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    if (!element.open) element.showModal()
    const wheel = (event) => {
      event.preventDefault()
      zoomAt(viewRef.current.zoom * Math.exp(-event.deltaY * 0.002), { x: event.clientX, y: event.clientY })
    }
    const resize = () => updateView(viewRef.current)
    area.addEventListener('wheel', wheel, { passive: false })
    const observer = new ResizeObserver(resize)
    observer.observe(area)
    return () => {
      area.removeEventListener('wheel', wheel)
      observer.disconnect()
      document.body.style.overflow = previousOverflow
    }
  }, [updateView, zoomAt])

  function pointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (event.pointerType === 'touch') lastTouch.current = Date.now()
    const point = { x: event.clientX, y: event.clientY }
    pointers.current.set(event.pointerId, { ...point, start: point, time: Date.now() })
    event.currentTarget.setPointerCapture(event.pointerId)
    if (pointers.current.size > 1) lastTap.current = null
  }

  function pointerMove(event) {
    const previous = pointers.current.get(event.pointerId)
    if (!previous) return
    const before = [...pointers.current.values()]
    const point = { x: event.clientX, y: event.clientY }
    pointers.current.set(event.pointerId, { ...previous, ...point })
    const after = [...pointers.current.values()]
    if (before.length >= 2 && after.length >= 2) {
      const oldDistance = distance(before[0], before[1])
      if (oldDistance > 0) {
        zoomAt(
          viewRef.current.zoom * distance(after[0], after[1]) / oldDistance,
          midpoint(before[0], before[1]),
          midpoint(after[0], after[1]),
        )
      }
    } else {
      const current = viewRef.current
      updateView({ ...current, x: current.x + point.x - previous.x, y: current.y + point.y - previous.y })
    }
  }

  function pointerEnd(event) {
    const point = pointers.current.get(event.pointerId)
    if (!point) return
    const isTap = event.type === 'pointerup' && event.pointerType === 'touch'
      && pointers.current.size === 1 && distance(point, point.start) < 8 && Date.now() - point.time < 300
    pointers.current.delete(event.pointerId)
    if (isTap) {
      const previousTap = lastTap.current
      if (previousTap && Date.now() - previousTap.time < 320 && distance(point, previousTap) < 35) {
        zoomAt(viewRef.current.zoom > 1 ? 1 : 2.5, point)
        lastTap.current = null
      } else lastTap.current = { ...point, time: Date.now() }
    }
  }

  function handleKeyDown(event) {
    const current = viewRef.current
    if (['+', '=', '-', '0', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault()
      if (event.key === '+' || event.key === '=') zoomAt(current.zoom * 1.5, centerPoint())
      else if (event.key === '-') zoomAt(current.zoom / 1.5, centerPoint())
      else if (event.key === '0') updateView(initialView)
      else updateView({
        ...current,
        x: current.x + (event.key === 'ArrowLeft' ? 60 : event.key === 'ArrowRight' ? -60 : 0),
        y: current.y + (event.key === 'ArrowUp' ? 60 : event.key === 'ArrowDown' ? -60 : 0),
      })
    }
  }

  return (
    <dialog
      ref={dialog}
      className="trip-viewer"
      aria-label={`${brochure.title}图片预览`}
      onClose={onClose}
      onKeyDown={handleKeyDown}
    >
      <header className="trip-viewer__header">
        <span>{brochure.title}</span>
        <button type="button" onClick={() => dialog.current.close()} aria-label="关闭预览">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      </header>
      <div
        ref={stage}
        className="trip-viewer__stage"
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerEnd}
        onPointerCancel={pointerEnd}
        onLostPointerCapture={pointerEnd}
        onDoubleClick={(event) => {
          if (Date.now() - lastTouch.current > 600) {
            zoomAt(viewRef.current.zoom > 1 ? 1 : 2.5, { x: event.clientX, y: event.clientY })
          }
        }}
      >
        <img
          src={source}
          alt={brochure.title}
          draggable="false"
          style={{
            width: view.width,
            height: view.height,
            left: `calc(50% + ${view.x - (view.width || 0) / 2}px)`,
            top: `calc(50% + ${view.y - (view.height || 0) / 2}px)`,
            visibility: imageStatus === 'loaded' ? 'visible' : 'hidden',
          }}
          onLoad={(event) => {
            naturalSize.current = { width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight }
            setImageStatus('loaded')
            updateView(viewRef.current)
          }}
          onError={() => {
            if (source !== brochure.url) setSource(brochure.url)
            else setImageStatus('error')
          }}
        />
        {imageStatus === 'loading' && <span role="status">图片加载中…</span>}
        {imageStatus === 'error' && <span role="alert">图片加载失败，请关闭后重试</span>}
      </div>
      <footer className="trip-viewer__controls">
        <button type="button" aria-label="缩小" disabled={view.zoom <= minZoom} onClick={() => zoomAt(view.zoom / 1.5, centerPoint())}>−</button>
        <button type="button" onClick={() => updateView(initialView)} aria-label="重置缩放">{Math.round(view.zoom * 100)}%</button>
        <button type="button" aria-label="放大" disabled={view.zoom >= maxZoom} onClick={() => zoomAt(view.zoom * 1.5, centerPoint())}>+</button>
      </footer>
    </dialog>
  )
}
