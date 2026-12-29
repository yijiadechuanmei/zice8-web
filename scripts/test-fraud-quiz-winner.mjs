// Check the actual served page, including cached entry URLs, without a real draw or page view.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const { origin } = new URL(process.env.TEST_BASE_URL || 'http://127.0.0.1:4173')
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL })
const note = '当天无法领取奖品的，可于2027年1月11日至1月12日营业时间至日照银行莒县支行营业部领取。'

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true })
  await page.route('**/*', route => {
    const req = route.request()
    const url = new URL(req.url())
    const reply = data => route.fulfill({ json: { code: 200, data } })
    if (url.pathname.endsWith('/activities/jxfz27/public-config')) {
      return reply({ activityKey: 'jxfz27', type: 'fzqa', title: '反诈有奖问答', accessMode: 'wechat_optional' })
    }
    if (url.pathname.endsWith('/fzqa/activities/jxfz27/state')) {
      return reply({ status: 'win', level: '一等奖', name: '测试奖品', voucher: '测试凭证' })
    }
    if (req.method() !== 'GET' || url.pathname.startsWith('/api/')) return reply({})
    if (url.origin === origin) return route.continue()
    return route.abort()
  })

  for (const suffix of ['', '/', '?from=singlemessage']) {
    const url = origin + '/fzqa/jxfz27' + suffix
    const response = await page.goto(url, { waitUntil: 'domcontentloaded' })
    assert.equal(response.status(), 200)
    const win = page.locator('#view-win')
    await win.waitFor({ timeout: 12000 })
    const phone = win.locator('.info-row').filter({ hasText: '咨询电话' }).locator('span').last()
    const actual = [await phone.innerText(), await win.locator('p').innerText()]
    assert.deepEqual(actual, ['0633-7912260', '备注：' + note], url + ' 中奖页电话或备注不符')
    console.log('PASS', url, ...actual)
  }
} finally {
  await browser.close()
}
