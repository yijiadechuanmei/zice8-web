import ExcelJS from 'exceljs'

const EXPORT_PAGE_SIZE = 100
const IMAGE_WIDTH = 112
const IMAGE_HEIGHT = 87

function formatSubmittedAt(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('zh-CN', { hour12: false })
}

async function imageData(url) {
  const response = await fetch(url, { mode: 'cors', credentials: 'omit' })
  if (!response.ok) throw new Error(`照片下载失败（HTTP ${response.status}）`)
  const blob = await response.blob()
  const extension = blob.type === 'image/png' ? 'png' : blob.type === 'image/jpeg' ? 'jpeg' : ''
  if (!extension) throw new Error('照片格式不支持导出')
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('照片读取失败'))
    reader.readAsDataURL(blob)
  })
  return { base64, extension }
}

export async function buildWinterMeetWorkbook(rows) {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('上传作品')
  sheet.columns = [
    { header: '作品', key: 'photo', width: 19 },
    { header: '姓名', key: 'name', width: 16 },
    { header: '手机号', key: 'phone', width: 18 },
    { header: '性别', key: 'gender', width: 10 },
    { header: '单位', key: 'company', width: 28 },
    { header: '兴趣爱好', key: 'interests', width: 36 },
    { header: '最近提交', key: 'submittedAt', width: 24 },
  ]
  sheet.views = [{ state: 'frozen', ySplit: 1 }]
  sheet.getRow(1).font = { bold: true }
  sheet.getRow(1).height = 24

  for (const [index, item] of rows.entries()) {
    const row = sheet.addRow({
      name: item.name || '',
      phone: item.phone || '',
      gender: item.gender || '',
      company: item.company || '',
      interests: item.interests || '',
      submittedAt: formatSubmittedAt(item.submittedAt),
    })
    row.height = 78
    row.alignment = { vertical: 'middle', wrapText: true }
    if (!item.photoUrl) continue
    const data = await imageData(item.photoUrl)
    const imageId = workbook.addImage(data)
    sheet.addImage(imageId, {
      tl: { col: 0.1, row: index + 1.1 },
      ext: { width: IMAGE_WIDTH, height: IMAGE_HEIGHT },
      editAs: 'oneCell',
    })
  }

  return workbook.xlsx.writeBuffer()
}

export async function fetchWinterMeetExportRows(activityKey, keyword, getEntries) {
  const first = await getEntries(activityKey, { page: 1, pageSize: EXPORT_PAGE_SIZE, keyword })
  const total = first.total || 0
  const rows = [...(first.list || [])]
  for (let page = 2; rows.length < total; page += 1) {
    const result = await getEntries(activityKey, { page, pageSize: EXPORT_PAGE_SIZE, keyword })
    if (!result.list?.length) throw new Error('导出期间数据发生变化，请重试')
    rows.push(...result.list)
  }
  if (rows.length !== total) throw new Error('导出期间数据发生变化，请重试')
  if (new Set(rows.map((item) => item.id)).size !== rows.length) throw new Error('导出期间数据发生变化，请重试')
  return rows
}
