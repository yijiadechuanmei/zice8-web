import { asset, layers } from './layout'

export const fieldLabels = ['奖品', '姓名', '手机', '日期', '凭证']
// Vertical centres of the labels in voucher-labels.webp on the design canvas.
export const fieldPositions = [500, 558, 617, 676, 734]
export const voucherFont = '23px Arial, "PingFang SC", "Microsoft YaHei", sans-serif'
export const voucherLineHeight = 24
const fieldWidth = 430

export function voucherValues(prize) {
  return [
    prize.name,
    prize.visitor,
    prize.phone,
    prize.visitDate,
    prize.voucher,
  ]
}

// Keep the first line centred on its label. Extra prize lines follow it
// without moving the remaining fields.
export function voucherLines(prize) {
  const ctx = document.createElement('canvas').getContext('2d')
  ctx.font = voucherFont
  return voucherValues(prize).map((value, index) => {
    const text = String(value || '')
    if (index !== 0) return [text]
    const lines = []
    let remaining = Array.from(text)
    while (ctx.measureText(remaining.join('')).width > fieldWidth) {
      let end = 1
      while (
        end < remaining.length &&
        ctx.measureText(remaining.slice(0, end + 1).join('')).width <= fieldWidth
      ) end++
      // Prefer a natural break after a closing bracket when it fits.
      for (let i = end; i > end / 2; i--) {
        if ('】）”'.includes(remaining[i - 1])) {
          end = i
          break
        }
      }
      lines.push(remaining.slice(0, end).join(''))
      remaining = remaining.slice(end)
    }
    lines.push(remaining.join(''))
    return lines
  })
}

async function loadVoucherImage(base, scene, name) {
  const primary = asset(base, scene, name)
  // The CDN can return two Access-Control-Allow-Origin headers for cached
  // objects. The public OSS endpoint provides a single header.
  const direct = primary.replace(
    /^https:\/\/assets\.zice8\.com\//,
    'https://zice8-assets.oss-cn-shanghai.aliyuncs.com/',
  )
  for (const src of new Set([primary, direct])) {
    try {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.src = src
      await img.decode()
      return img
    } catch {
      // Try the original OSS object when the CDN cannot be read by canvas.
    }
  }
  throw new Error('凭证图片加载失败，请重试')
}

export async function makeVoucher(base, prize) {
  const scene = '16-confirmation'
  const frame = layers[scene].find(([name]) => name === 'voucher-frame')
  const [, left, top, width, height] = frame
  const items = layers[scene].filter(
    ([name]) => ['voucher-frame', 'voucher-brand', 'voucher-labels'].includes(name),
  )
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  const images = await Promise.all(
    items.map(([name]) => loadVoucherImage(base, scene, name)),
  )
  items.forEach(([, x, y, w, h], i) =>
    ctx.drawImage(images[i], x - left, y - top, w, h),
  )
  ctx.fillStyle = '#253e25'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.font = voucherFont
  voucherLines(prize).forEach((lines, i) => {
    lines.forEach((line, j) => {
      ctx.fillText(line, 217 - left, fieldPositions[i] - top + j * voucherLineHeight)
    })
  })
  return canvas.toDataURL('image/png')
}
