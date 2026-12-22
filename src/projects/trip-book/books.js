export const BOOKS = [
  { id: 'report', title: '汇报材料', pageCount: 20 },
  { id: 'fuxing-chief', title: '复兴号动车组列车长', pageCount: 59 },
  { id: 'fuxing-attendant', title: '复兴号动车组列车员', pageCount: 56 },
  { id: 'hexie-chief', title: '和谐号动车组列车长', pageCount: 53 },
  { id: 'hexie-attendant', title: '和谐号动车组列车员', pageCount: 49 },
  { id: 'business-attendant', title: '商务座列车员', pageCount: 61 },
]

export function tripBookAssetBase(activityKey, mobileConfig) {
  return String(mobileConfig?.assetsBaseUrl || `https://assets.zice8.com/trip_book/${encodeURIComponent(activityKey)}`).replace(/\/$/, '')
}

export function bookPageUrl(base, bookId, pageIndex) {
  const folder = bookId === 'report' ? 'report-v2' : bookId
  return `${base}/books/${folder}/${String(pageIndex + 1).padStart(2, '0')}.webp`
}
