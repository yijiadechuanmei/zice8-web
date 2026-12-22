import { tripBookAssetBase } from './books'

export function getBrochures(mobileConfig, activityKey) {
  const base = tripBookAssetBase(activityKey, mobileConfig)
  if (!Array.isArray(mobileConfig?.brochures)) {
    return [1, 2].map((number) => {
      const page = String(number).padStart(2, '0')
      return {
        title: `宣传折页 ${page}`,
        url: `${base}/brochures-v2/${page}.webp`,
        previewUrl: `${base}/hd-v1/brochures-v2/${page}.webp`,
        thumbnailUrl: `${base}/brochures-v2/${page}-thumb.webp`,
      }
    })
  }
  function assetUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return ''
    try {
      const url = new URL(value.trim(), base + '/')
      return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
    } catch {
      return ''
    }
  }
  return mobileConfig.brochures.flatMap((item, index) => {
    const entry = typeof item === 'string' ? { url: item } : item
    const url = assetUrl(entry?.url)
    if (!url) return []
    return [{
      title: entry.title || `宣传折页 ${String(index + 1).padStart(2, '0')}`,
      url,
      previewUrl: assetUrl(entry.previewUrl),
      thumbnailUrl: assetUrl(entry.thumbnailUrl) || url,
    }]
  })
}
