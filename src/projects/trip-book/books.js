// 原版跨页图中封面与封底在同一张，内页每两张相同，只取首次出现的文件。
const reportSpreads = [1, 2, 4, 6, 8, 10, 12, 14, 16, 18]

export const BOOKS = [
  { id: 'report', title: '汇报材料', pageCount: reportSpreads.length },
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
  const page = bookId === 'report' ? reportSpreads[pageIndex] : pageIndex + 1
  return `${base}/books/${bookId}/${String(page).padStart(2, '0')}.webp`
}
