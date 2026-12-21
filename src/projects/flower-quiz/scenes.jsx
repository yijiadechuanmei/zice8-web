import { useEffect, useRef, useState } from 'react'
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
import { fieldLabels, fieldPositions, voucherLines } from './voucher'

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

const examplePrizes = [
  'Wedgwoo树莓咖啡杯碟', '野兽派香氛音乐盒', '野兽派一朵大花抱枕',
  '野兽派明星同款抱枕', '伯希和登山杖', 'COSTA咖啡水杯',
  '泡泡玛特星星人农场盲盒', '惊喜好礼',
]

// Generate only masked examples, separate from actual bookings and draw results.
function makeExamples() {
  const pick = (values) => values[Math.floor(Math.random() * values.length)]
  const names = [...'陈王李赵周刘张何林吴杨罗邓苏黄徐']
  const gifts = [...examplePrizes]
  return examplePrizes.map((_, i) => {
    const surname = names.splice(Math.floor(Math.random() * names.length), 1)[0]
    const prefix = pick(['135', '138', '139', '151', '158', '176', '182', '186', '188'])
    const suffix = String(Math.floor(Math.random() * 10000)).padStart(4, '0')
    return {
      name: surname + '*' + (i % 2 ? pick('雅瑶明悦欣静宇宁涵琳') : ''),
      phone: prefix + '****' + suffix,
      prize: gifts.splice(Math.floor(Math.random() * gifts.length), 1)[0],
    }
  })
}

function PrizeExamples() {
  const [rows] = useState(makeExamples)
  const track = useRef(null)
  useEffect(() => {
    if (!track.current.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Hold each pair, then slide one row. The two extra rows make the loop seamless.
    const frames = rows.flatMap((_, i) =>
      [i, i + 0.8].map((step) => ({
        offset: step / rows.length,
        transform: `translateY(${(-100 * i) / (rows.length + 2)}%)`,
        easing: 'ease-in-out',
      })),
    )
    const animation = track.current.animate(
      [...frames, { transform: `translateY(${(-100 * rows.length) / (rows.length + 2)}%)` }],
      { duration: 3000 * rows.length, iterations: Infinity },
    )
    return () => animation.cancel()
  }, [rows])

  return (
    <div className="fq-examples">
      <strong>中奖<br />示例</strong>
      <div className="fq-examples-window">
        <div ref={track}>
          {[...rows, ...rows.slice(0, 2)].map((row, i) => (
            <div className="fq-example" key={i} aria-hidden={i >= rows.length}>
              <span>{row.name}</span>
              <span>{row.phone}</span>
              <span>{row.prize}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function Draw({
  base,
  busy,
  spin,
  onDraw,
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
      <PrizeExamples />
      <div className="fq-draw-links">
        <button disabled={busy} onClick={() => go('prizes')}>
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
  return voucherLines(prize).map((lines, index) => (
    <output
      key={fieldLabels[index]}
      className="fq-voucher-value"
      aria-label={fieldLabels[index]}
      style={{ top: fieldPositions[index] }}
    >
      {lines.map((line, i) => <span key={i}>{line}</span>)}
    </output>
  ))
}
