import { asset, layers } from './layout'

export const fieldLabels = ['奖品', '姓名', '手机', '日期', '凭证']
// Vertical centres of the labels in voucher-labels.webp on the design canvas.
export const fieldPositions = [500, 558, 617, 676, 734]

export function voucherValues(prize) {
  return [
    prize.name,
    prize.visitor,
    prize.phone,
    prize.visitDate,
    prize.voucher,
  ]
}

export async function makeVoucher(base, prize) {
  const scene = '16-confirmation'
  const items = layers[scene].filter(
    ([name]) => !['save-voucher', 'back-to-prizes'].includes(name),
  )
  const canvas = document.createElement('canvas')
  canvas.width = 750
  canvas.height = 1140
  const ctx = canvas.getContext('2d')
  const images = await Promise.all(
    items.map(async ([name]) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.src = asset(base, scene, name)
      await img.decode()
      return img
    }),
  )
  items.forEach(([, ...rect], i) => ctx.drawImage(images[i], ...rect))
  ctx.fillStyle = '#253e25'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  voucherValues(prize).forEach((value, i) => {
    ctx.font = (i === 0 && value?.length > 18 ? '18' : '22') + 'px sans-serif'
    ctx.fillText(value || '', 217, fieldPositions[i], 430)
  })
  return canvas.toDataURL('image/jpeg', 0.92)
}
