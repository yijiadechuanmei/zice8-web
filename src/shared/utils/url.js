export function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name)
}

export function getTokenFromUrl(inputUrl = window.location.href) {
  return new URL(inputUrl).searchParams.get('token')
}

export function removeQueryParam(name) {
  const url = new URL(window.location.href)
  url.searchParams.delete(name)
  window.history.replaceState({}, document.title, `${url.pathname}${url.search}${url.hash}`)
}

export function removeUrlHashAndToken(url) {
  return sanitizeUrlForWechat(url)
}

export function sanitizeUrlForWechat(inputUrl) {
  const parsed = new URL(inputUrl)
  parsed.hash = ''
  parsed.searchParams.delete('token')
  parsed.searchParams.delete('code')
  parsed.searchParams.delete('state')
  parsed.searchParams.delete('wechat_oauth_retry')
  return parsed.toString()
}

export function isWechatBrowser() {
  return /MicroMessenger/i.test(window.navigator.userAgent)
}

export function isMobileWechatBrowser() {
  // 电脑微信也带有 MicroMessenger，不能仅凭微信标识放行。
  const ua = window.navigator.userAgent
  return isWechatBrowser() &&
    /iPhone|iPod|iPad|Android|HarmonyOS|OpenHarmony/i.test(ua) &&
    !/Windows|Macintosh|MacWechat|wechatdevtools|wxwork/i.test(ua)
}
