import { asset, layers } from './layout'

export const fieldLabels = ['奖品', '姓名', '手机', '日期', '凭证']
export const voucherFrame = layers['16-confirmation'].find(
  ([name]) => name === 'voucher-art-v3',
)
// Label centres measured from the top of the 655 × 860 artwork,
// scaled to the displayed 626 × 822 frame.
export const fieldPositions = [228, 284, 338, 394, 450]
export const voucherTextLeft = 153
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
  const [name, , , width, height] = voucherFrame
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  const image = await loadVoucherImage(base, scene, name)
  ctx.drawImage(image, 0, 0, width, height)
  ctx.fillStyle = '#253e25'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.font = voucherFont
  voucherLines(prize).forEach((lines, i) => {
    lines.forEach((line, j) => {
      ctx.fillText(line, voucherTextLeft, fieldPositions[i] + j * voucherLineHeight)
    })
  })
  return canvas.toDataURL('image/png')
}
