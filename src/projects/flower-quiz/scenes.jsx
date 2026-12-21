import { useEffect, useRef, useState } from 'react'
import { request } from '../../shared/api/request'
import {
  asset,
  giftImages,
  hotzones,
  layers,
  quizPages,
  questionLayouts,
  reelWindows,
  startZone,
} from './layout'
import {
  fieldLabels,
  fieldPositions,
  voucherFrame,
  voucherLineHeight,
  voucherLines,
  voucherTextLeft,
} from './voucher'

const giftIds = Object.keys(giftImages).map(Number)

function position(x, y, width, height) {
  return { left: x, '--y': y + 'px', width, height }
}

export function Artwork({
  base,
  scene,
  actions = {},
  omit = [],
  before,
  after,
}) {
  return layers[scene].map(([name, x, y, width, height]) => {
    if (omit.includes(name)) return null
    const props = {
      className: 'fq-layer fq-art-' + name,
      style: position(x, y, width, height),
    }
    const [label, onClick, disabled] = actions[name] || []
    const img = (
      <img src={asset(base, scene, name)} alt={label || ''} draggable={false} />
    )
    return (
      <LayerGroup key={name} before={before?.[name]} after={after?.[name]}>
        {onClick ? (
          <button
            type="button"
            {...props}
            disabled={disabled}
            onClick={onClick}
          >
            {img}
          </button>
        ) : (
          <div {...props}>{img}</div>
        )}
      </LayerGroup>
    )
  })
}

function LayerGroup({ children, before, after }) {
  return (
    <>
      {before}
      {children}
      {after}
    </>
  )
}

export function Hotspot({ rect, name, label, onClick, disabled, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={'fq-layer fq-hotspot fq-hotspot-' + name}
      style={position(...rect)}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  )
}

export function ActionStrip({ scene, actions }) {
  return hotzones[scene].map(([name, ...rect]) => (
    <Hotspot
      key={name}
      name={name}
      rect={rect}
      label={actions[name][0]}
      onClick={actions[name][1]}
    />
  ))
}

export function Quiz({ index, selected, onSelect }) {
  const { question, options, rows } = questionLayouts[index]
  return (
    <>
      <div className="fq-question-heading">
        <div
          className="fq-progress"
          aria-label={'第 ' + (index + 1) + ' 题，共 3 题'}
        >
          {quizPages.map((key, i) => (
            <span key={key} className={i === index ? 'current' : ''} />
          ))}
          <b>0{index + 1} / 03</b>
        </div>
        <h2>{question}</h2>
      </div>
      {options.map((option, i) => {
        const [left, top, right, bottom] = rows[i]
        return (
          <button
            type="button"
            key={option}
            className="fq-layer fq-option"
            style={{
              ...position(left, top, right - left, bottom - top),
              '--order': i,
            }}
            aria-pressed={selected === i}
            onClick={() => onSelect(i)}
          >
            <span>{'ABCDEF'[i]}</span>
            {option}
          </button>
        )
      })}
    </>
  )
}

export function Reels({ base, spin }) {
  return reelWindows.map((rect, i) => {
    const cycle = giftIds.map((_, j) => giftIds[(j + i * 2) % giftIds.length])
    const final = spin.stops?.[i]
    const strip = final
      ? [
          ...cycle,
          ...cycle,
          ...cycle.slice(0, i * 2 + 2),
          cycle[i],
          final,
          cycle[i + 1],
        ]
      : [...cycle, ...cycle, ...cycle.slice(0, 3)]
    return (
      <div
        key={i}
        className="fq-layer fq-reel"
        style={position(...rect)}
        aria-hidden="true"
      >
        <div
          key={spin.stops ? 'stop' : spin.rolling ? 'roll' : 'idle'}
          className={
            'fq-reel-strip' +
            (final ? ' is-stopping' : spin.rolling ? ' is-rolling' : '')
          }
          style={{ '--steps': strip.length - 3, '--reel': i, '--cycle': cycle.length }}
        >
          {strip.map((id, j) => (
            <div className="fq-reel-item" key={j}>
              {giftImages[id] ? (
                <img
                  src={base + giftImages[id].reel}
                  alt=""
                  draggable={false}
                />
              ) : (
                <span>花礼</span>
              )}
            </div>
          ))}
        </div>
      </div>
    )
  })
}

const tickerRows = 3

function WinnerTicker({ path }) {
  const [rows, setRows] = useState([])
  const track = useRef(null)
  useEffect(() => {
    const controller = new AbortController()
    let loading = false
    const refresh = async () => {
      if (loading || document.hidden) return
      loading = true
      try {
        const list = await request(path, {
          signal: controller.signal,
          cache: 'no-store',
        })
        if (!controller.signal.aborted && Array.isArray(list)) {
          setRows(list)
        }
      } catch {
        // Keep the last list if the network drops. Drawing remains independent.
      } finally {
        loading = false
      }
    }
    refresh()
    const timer = setInterval(refresh, 15000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      controller.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [path])

  const count = rows.length
  useEffect(() => {
    if (
      count < tickerRows ||
      !track.current.animate ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) return
    // Repeat the first full window after the last row for a seamless loop.
    const translate = (i) => `translateY(${(-100 * i) / (count + tickerRows)}%)`
    const frames = []
    for (let i = 0; i < count; i++) {
      frames.push(
        { offset: i / count, transform: translate(i) },
        { offset: (i + 0.8) / count, transform: translate(i), easing: 'ease-in-out' },
      )
    }
    frames.push({ transform: translate(count) })
    const animation = track.current.animate(
      frames,
      { duration: 3000 * count, iterations: Infinity },
    )
    return () => animation.cancel()
  }, [count])

  if (!count) return null
  const visible = count < tickerRows ? rows : [...rows, ...rows.slice(0, tickerRows)]
  return (
    <div className="fq-ticker">
      <div className="fq-ticker-window">
        <div ref={track}>
          {visible.map((row, i) => (
            <div className="fq-ticker-row" key={i} aria-hidden={i >= count}>
              <span>{row.name}</span>
              <span>{row.phone}</span>
              <span>获得</span>
              <strong>{row.prize}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function Draw({
  base,
  winnersPath,
  busy,
  spin,
  onDraw,
  onPrizes,
  remaining,
  go,
  onShare,
  done,
}) {
  const goBack = () => go(done ? 'result' : 'home')
  return (
    <>
      <Artwork
        base={base}
        scene="13-draw"
        omit={['my-prizes', 'back-to-card', 'share', 'slot-lever', 'draw-instructions']}
        before={{ 'slot-machine': <Reels base={base} spin={spin} /> }}
      />
      <button
        type="button"
        aria-label="拉动拉杆抽奖"
        className="fq-layer fq-lever"
        style={position(652, 487, 72, 260)}
        disabled={busy}
        onClick={onDraw}
      >
        <img
          className="fq-lever-rod"
          src={asset(base, '13-draw', 'slot-lever')}
          alt=""
        />
        <img
          className="fq-lever-ball"
          src={asset(base, '13-draw', 'slot-lever')}
          alt=""
        />
      </button>
      <p className="fq-count" aria-live="polite">
        剩余抽奖机会 {remaining} 次
      </p>
      <Hotspot
        rect={startZone}
        name="start"
        label="开始抽奖"
        disabled={busy}
        onClick={onDraw}
      >
        <span
          className="fq-start-face"
          aria-hidden="true"
          style={{ backgroundImage: `url("${asset(base, '13-draw', 'slot-machine')}")` }}
        />
      </Hotspot>
      <WinnerTicker key={winnersPath} path={winnersPath} />
      <div className="fq-draw-links">
        <button disabled={busy} onClick={onPrizes}>
          <img src={asset(base, '13-draw', 'my-prizes-v3')} alt="我的奖品" />
        </button>
        {done ? (
          <button disabled={busy} onClick={goBack}>
            <img src={asset(base, '13-draw', 'back-to-card-v3')} alt="返回花卡" />
          </button>
        ) : (
          <button className="fq-pill" disabled={busy} onClick={goBack}>
            返回主页
          </button>
        )}
        <button disabled={busy} onClick={onShare}>
          <img src={asset(base, '13-draw', 'share-v3')} alt="分享好友赢机会" />
        </button>
      </div>
      {busy && (
        <span className="fq-drawing" role="status">
          抽奖中
        </span>
      )}
    </>
  )
}

export function VoucherFields({ prize }) {
  const [, left, top, width, height] = voucherFrame
  return (
    <div
      className="fq-voucher-fields"
      style={{
        left,
        top: `calc(${top}px + var(--voucher-drop, 0px))`,
        width,
        height,
      }}
    >
      {voucherLines(prize).map((lines, index) => (
        <output
          key={fieldLabels[index]}
          className="fq-voucher-value"
          aria-label={fieldLabels[index]}
          style={{
            left: voucherTextLeft,
            top: fieldPositions[index] - voucherLineHeight / 2,
          }}
        >
          {lines.map((line, i) => <span key={i}>{line}</span>)}
        </output>
      ))}
    </div>
  )
}
