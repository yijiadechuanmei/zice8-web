import { asset, layers } from './layout'

export const fieldLabels = ['奖品', '姓名', '手机', '日期', '凭证']
export const fieldPositions = [488, 548, 607, 666, 724]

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
  try {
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
  } catch {
    // Some OSS caches return conflicting CORS headers for canvas images.
    ctx.fillStyle = '#aebd98'
    ctx.fillRect(0, 0, 750, 1140)
    ctx.fillStyle = '#f4f3e4'
    ctx.fillRect(50, 85, 650, 970)
    ctx.strokeStyle = '#6b895d'
    ctx.strokeRect(72, 107, 606, 926)
    ctx.fillStyle = '#253e25'
    ctx.textAlign = 'center'
    ctx.font = '700 48px sans-serif'
    ctx.fillText('花的礼赞', 375, 240)
    ctx.font = '32px sans-serif'
    ctx.fillText('电子领取凭证', 375, 323)
    ctx.font = '24px sans-serif'
    ctx.fillText('观云和光｜云光美学馆', 375, 940)
    ctx.textAlign = 'left'
    fieldLabels.forEach((label, i) => {
      ctx.fillText(label + '：', 143, fieldPositions[i] + 22)
    })
  }
  ctx.fillStyle = '#253e25'
  ctx.font = '22px sans-serif'
  voucherValues(prize).forEach((value, i) => {
    ctx.fillText(value || '', 217, fieldPositions[i] + 22, 430)
  })
  return canvas.toDataURL('image/jpeg', 0.92)
}
