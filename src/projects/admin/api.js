import { API_BASE_URL } from '../../shared/api/request'

const ADMIN_TOKEN_KEY = 'zice8_admin_token'

export function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY) || ''
}

export function setAdminToken(token) {
  if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token)
}

export function removeAdminToken() {
  localStorage.removeItem(ADMIN_TOKEN_KEY)
}

export async function adminRequest(path, options = {}) {
  const token = getAdminToken()
  const isFormData = options.body instanceof FormData
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  }
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })
  const result = await response.json().catch(() => ({ code: response.status, message: response.statusText, data: null }))
  if (!response.ok || result.code >= 400) {
    const error = new Error(result.message || '请求失败')
    error.response = result
    error.status = response.status || result.code
    error.errorCode = result.data?.errorCode
    throw error
  }
  return result.data
}

export function loginAdmin(payload) {
  return adminRequest('/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getAdminMe() {
  return adminRequest('/admin/auth/me')
}

export function getActivities() {
  return adminRequest('/admin/activities')
}

export function getDeployment() {
  return adminRequest('/admin/deployment')
}

export function startDeployment() {
  return adminRequest('/admin/deployment', { method: 'POST' })
}

export function refreshActivityCdn(activityKey) {
  return adminRequest(`/admin/activities/${encodeURIComponent(activityKey)}/refresh-cdn`, { method: 'POST' })
}

export function getActivityCdnRefreshProgress(activityKey, taskId) {
  return adminRequest(`/admin/activities/${encodeURIComponent(activityKey)}/refresh-cdn/tasks/${encodeURIComponent(taskId)}`)
}

export function getOverview(activityKey, params = {}) {
  const search = new URLSearchParams(params)
  const suffix = search.toString() ? `?${search.toString()}` : ''
  return adminRequest(`/admin/activities/${activityKey}/overview${suffix}`)
}

export function getWinterMeetEntries(activityKey, params = {}) {
  const search = new URLSearchParams(params)
  return adminRequest(`/admin/activities/${encodeURIComponent(activityKey)}/winter-meet/entries?${search}`)
}

export function deleteWinterMeetEntry(activityKey, entryId) {
  return adminRequest(`/admin/activities/${encodeURIComponent(activityKey)}/winter-meet/entries/${encodeURIComponent(entryId)}`, { method: 'DELETE' })
}

export function clearEventInviteUserData(activityKey, userId) {
  return adminRequest(`/admin/activities/${encodeURIComponent(activityKey)}/event-invite/users/${encodeURIComponent(userId)}/registration`, { method: 'DELETE' })
}

export function getActivityConfig(activityKey) {
  return adminRequest(`/admin/activities/${activityKey}/config`)
}

export function updateActivityBgmConfig(activityKey, payload) {
  return adminRequest(`/admin/activities/${activityKey}/mobile-config/bgm`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getTianfuNewDistrictReadingStage(activityKey) {
  return adminRequest(`/admin/activities/${activityKey}/tianfu-new-district-reading/stage`)
}

export function updateTianfuNewDistrictReadingStage(activityKey, currentStage) {
  return adminRequest(`/admin/activities/${activityKey}/tianfu-new-district-reading/stage`, {
    method: 'PUT',
    body: JSON.stringify({ currentStage }),
  })
}

export function getNanhaiChallengePrizes(activityKey) {
  return adminRequest(`/admin/activities/${activityKey}/nanhai-inspection-challenge/prizes`)
}

export function saveNanhaiChallengePrizes(activityKey, prizes) {
  return adminRequest(`/admin/activities/${activityKey}/nanhai-inspection-challenge/prizes`, {
    method: 'PUT',
    body: JSON.stringify({ prizes }),
  })
}

export function getNanhaiChallengeDrawControl(activityKey) {
  return adminRequest(`/admin/activities/${activityKey}/nanhai-inspection-challenge/draw-control`)
}

export function saveNanhaiChallengeDrawAutoControl(activityKey, payload) {
  return adminRequest(`/admin/activities/${activityKey}/nanhai-inspection-challenge/draw-control/auto-config`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function updateNanhaiChallengeDrawManualControl(activityKey, payload) {
  return adminRequest(`/admin/activities/${activityKey}/nanhai-inspection-challenge/draw-control/action`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function resetNanhaiChallengeData(activityKey, payload) {
  return adminRequest(`/admin/activities/${activityKey}/nanhai-inspection-challenge/reset-data`, {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      confirm: 'CLEAR_NANHAI_CHALLENGE_DATA',
    }),
  })
}

export function getNanhaiChallengeRegionAccessExemptions(activityKey) {
  return adminRequest(`/admin/activities/${activityKey}/nanhai-inspection-challenge/region-access-exemptions`)
}

export function updateNanhaiChallengeRegionAccessExemption(activityKey, payload) {
  return adminRequest(`/admin/activities/${activityKey}/nanhai-inspection-challenge/region-access-exemptions`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getArtistCallLotteryPrizes(activityKey) {
  return adminRequest(`/admin/activities/${activityKey}/artist-call-lottery/prizes`)
}

export function saveArtistCallLotteryPrizes(activityKey, prizes) {
  return adminRequest(`/admin/activities/${activityKey}/artist-call-lottery/prizes`, {
    method: 'PUT',
    body: JSON.stringify({ prizes }),
  })
}

export function getSongWishLotteryResultConfig(activityKey) {
  return adminRequest(`/admin/activities/${activityKey}/song-wish-lottery/result-config`)
}

export function saveSongWishLotteryResultConfig(activityKey, payload) {
  return adminRequest(`/admin/activities/${activityKey}/song-wish-lottery/result-config`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function manualDrawSongWishLottery(activityKey, payload) {
  return adminRequest(`/admin/activities/${activityKey}/song-wish-lottery/manual-draw`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function revokeSongWishLotteryDraw(activityKey, drawId) {
  return adminRequest(`/admin/activities/${activityKey}/song-wish-lottery/draws/${encodeURIComponent(drawId)}/revoke`, {
    method: 'POST',
  })
}

export function clearSongWishLotteryDraws(activityKey) {
  return adminRequest(`/admin/activities/${activityKey}/song-wish-lottery/draws/clear`, {
    method: 'POST',
  })
}

export function updateActivityStatus(activityKey, status) {
  return adminRequest(`/admin/activities/${activityKey}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  })
}

export function getNanshaOpenMicConfig(activityKey) {
  return adminRequest(`/admin/activities/${activityKey}/nansha-open-mic/config`)
}

export function updateNanshaOpenMicConfig(activityKey, payload) {
  return adminRequest(`/admin/activities/${activityKey}/nansha-open-mic/config`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function resetNanshaOpenMicData(activityKey) {
  return adminRequest(`/admin/activities/${activityKey}/nansha-open-mic/reset-data`, {
    method: 'POST',
    body: JSON.stringify({ confirm: 'CLEAR_NANSHA_OPEN_MIC_DATA' }),
  })
}

export function deleteNanshaOpenMicEntry(activityKey, entryId) {
  return adminRequest(`/admin/activities/${activityKey}/nansha-open-mic/entries/${encodeURIComponent(entryId)}/delete`, {
    method: 'POST',
    body: JSON.stringify({ confirm: 'DELETE_NANSHA_OPEN_MIC_ENTRY' }),
  })
}

export function createNanshaOpenMicEntryVideoUploadPolicy(activityKey, entryId, payload) {
  return adminRequest(`/admin/activities/${activityKey}/nansha-open-mic/entries/${encodeURIComponent(entryId)}/video-upload-policy`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateNanshaOpenMicEntryVideo(activityKey, entryId, payload) {
  return adminRequest(`/admin/activities/${activityKey}/nansha-open-mic/entries/${encodeURIComponent(entryId)}/update-video`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

// Keeps large media bytes off the API process. This mirrors registration's
// direct signed OSS upload while retaining the Admin bearer token only for
// policy issuance and the final processing request.
export function uploadAdminFileToOss(policy, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', policy.uploadUrl, true)
    Object.entries(policy.headers || { 'Content-Type': file.type }).forEach(([key, value]) => {
      xhr.setRequestHeader(key, value)
    })
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)))
      }
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100)
        resolve(policy.fileUrl)
        return
      }
      const requestId = xhr.getResponseHeader('x-oss-request-id')
      reject(new Error(`视频上传失败（OSS ${xhr.status || '网络异常'}${requestId ? `，请求号：${requestId}` : ''}）`))
    }
    xhr.onerror = () => reject(new Error('视频上传失败，请检查网络或重新选择视频后重试'))
    xhr.onabort = () => reject(new Error('文件上传已取消'))
    xhr.send(file)
  })
}

export function clearLongwenBeerQuizData(activityKey) {
  return adminRequest(`/admin/activities/${activityKey}/longwen-beer-quiz/clear-data`, {
    method: 'POST',
    body: JSON.stringify({ confirm: 'CLEAR_LONGWEN_BEER_QUIZ_DATA' }),
  })
}

export function clearSafeDriverQuizUserData(activityKey, userId) {
  return adminRequest(`/admin/activities/${encodeURIComponent(activityKey)}/safe-driver-quiz/clear-user-data`, {
    method: 'POST',
    body: JSON.stringify({ userId, confirm: 'CLEAR_SAFE_DRIVER_QUIZ_USER_DATA' }),
  })
}

export function clearTrafficQuizUserData(activityKey, userId) {
  return adminRequest(`/admin/traffic-quiz/activities/${encodeURIComponent(activityKey)}/clear-user-data`, {
    method: 'POST',
    body: JSON.stringify({ userId, confirm: 'CLEAR_TRAFFIC_QUIZ_USER_DATA' }),
  })
}

export function getTrafficQuizAdminOverview(activityKey) {
  return adminRequest(`/admin/traffic-quiz/activities/${encodeURIComponent(activityKey)}/overview`)
}

export function getTrafficQuizAdminData(activityKey, params = {}) {
  const search = new URLSearchParams(params)
  return adminRequest(`/admin/traffic-quiz/activities/${encodeURIComponent(activityKey)}/data?${search.toString()}`)
}

export function redeemFraudVoucher(activityKey, voucher) {
  return adminRequest(`/admin/activities/${encodeURIComponent(activityKey)}/fzqa/redeem`, {
    method: 'POST', body: JSON.stringify({ voucher }),
  })
}

export function getSafeDriverQuizOverview(activityKey) {
  return adminRequest(`/admin/activities/${encodeURIComponent(activityKey)}/safe-driver-quiz/overview`)
}

export function getSafeDriverQuizConfig(activityKey) {
  return adminRequest(`/admin/activities/${encodeURIComponent(activityKey)}/safe-driver-quiz/config`)
}

export function saveSafeDriverQuizConfig(activityKey, data) {
  return adminRequest(`/admin/activities/${encodeURIComponent(activityKey)}/safe-driver-quiz/config`, { method: 'POST', body: JSON.stringify(data) })
}

export function getSafeDriverQuizAttempts(activityKey, params = {}) {
  const search = new URLSearchParams(params)
  return adminRequest(`/admin/activities/${encodeURIComponent(activityKey)}/safe-driver-quiz/attempts?${search}`)
}

export function exportSafeDriverQuizData(activityKey, params = {}) {
  const search = new URLSearchParams(params)
  return adminRequest(`/admin/activities/${encodeURIComponent(activityKey)}/safe-driver-quiz/export?${search}`)
}

export function getPinganFamilyWinners(activityKey, params = {}) {
  const search = new URLSearchParams(params)
  return adminRequest(`/admin/pingan-family/activities/${encodeURIComponent(activityKey)}/winners?${search}`)
}

export function getPinganFamilyClaim(activityKey, identity) {
  return adminRequest(`/admin/pingan-family/activities/${encodeURIComponent(activityKey)}/claims/lookup`, {
    method: 'POST', body: JSON.stringify(identity),
  })
}

export function redeemPinganFamilyClaim(activityKey, identity) {
  return adminRequest(`/admin/pingan-family/activities/${encodeURIComponent(activityKey)}/claims/redeem`, {
    method: 'POST', body: JSON.stringify(identity),
  })
}

export function getPinganFamilyDrawSettings(activityKey) {
  return adminRequest(`/admin/pingan-family/activities/${encodeURIComponent(activityKey)}/draw-settings`)
}

export function getPinganFamilyAnalytics(activityKey) {
  return adminRequest(`/admin/pingan-family/activities/${encodeURIComponent(activityKey)}/analytics`)
}

export function getPinganFamilyChallenges(activityKey, params = {}) {
  const query = new URLSearchParams(params).toString()
  return adminRequest(`/admin/pingan-family/activities/${encodeURIComponent(activityKey)}/challenges?${query}`)
}

export function getPinganFamilyChallengeDetail(activityKey, id) {
  return adminRequest(`/admin/pingan-family/activities/${encodeURIComponent(activityKey)}/challenges/${encodeURIComponent(id)}`)
}

export function getPinganFamilyData(activityKey, params = {}) {
  const query = new URLSearchParams(params).toString()
  return adminRequest(`/admin/pingan-family/activities/${encodeURIComponent(activityKey)}/data?${query}`)
}

export function exportPinganFamilyData(activityKey, params = {}) {
  const query = new URLSearchParams(params).toString()
  return adminRequest(`/admin/pingan-family/activities/${encodeURIComponent(activityKey)}/export?${query}`)
}

export function savePinganFamilyDrawSettings(activityKey, payload) {
  return adminRequest(`/admin/pingan-family/activities/${encodeURIComponent(activityKey)}/draw-settings`, {
    method: 'PUT', body: JSON.stringify(payload),
  })
}

export function managePinganFamilyTestData(activityKey, userId, payload) {
  return adminRequest(`/admin/pingan-family/activities/${encodeURIComponent(activityKey)}/users/${encodeURIComponent(userId)}/test-chances`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function clearXiangyuGlobalTreasureData(activityKey, payload) {
  return adminRequest(`/admin/activities/${activityKey}/xiangyu-global-treasure/clear-data`, {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      confirm: 'CLEAR_XIANGYU_GLOBAL_TREASURE_DATA',
    }),
  })
}

export function clearRiderSafetySurveyData(activityKey, payload) {
  return adminRequest(`/admin/activities/${activityKey}/rider-safety-survey/clear-data`, {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      confirm: 'CLEAR_RIDER_SAFETY_SURVEY_DATA',
    }),
  })
}

export function updateRiderSafetySurveyMode(activityKey, mode) {
  return adminRequest(`/admin/activities/${activityKey}/rider-safety-survey/mode`, {
    method: 'POST',
    body: JSON.stringify({
      mode,
      confirm: 'SET_RIDER_SAFETY_SURVEY_MODE',
    }),
  })
}

export function getRiderSafetySurveySettings(activityKey) {
  return adminRequest(`/admin/activities/${activityKey}/rider-safety-survey/settings`)
}

export function saveRiderSafetySurveySettings(activityKey, payload) {
  return adminRequest(`/admin/activities/${activityKey}/rider-safety-survey/settings`, {
    method: 'PUT',
    body: JSON.stringify({
      ...payload,
      confirm: 'SAVE_RIDER_SAFETY_SURVEY_SETTINGS',
    }),
  })
}

export function configureRiderSafetySurveyPayoutTest(activityKey, payload) {
  return adminRequest(`/admin/activities/${activityKey}/rider-safety-survey/payout-test-config`, {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      confirm: 'CONFIGURE_RIDER_SAFETY_SURVEY_PAYOUT_TEST',
    }),
  })
}

export function reissueRiderSafetySurveyCash(activityKey, payload) {
  return adminRequest(`/admin/activities/${activityKey}/rider-safety-survey/cash-reissues`, {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      confirm: 'REISSUE_RIDER_SAFETY_SURVEY_CASH',
    }),
  })
}

export function getQualityMonthSettings(activityKey) {
  return adminRequest(`/quality-month/admin/activities/${encodeURIComponent(activityKey)}/settings`)
}

export function updateQualityMonthCurrentWeek(activityKey, weekNo) {
  return adminRequest(`/quality-month/admin/activities/${encodeURIComponent(activityKey)}/current-week`, {
    method: 'PUT',
    body: JSON.stringify({ weekNo }),
  })
}

export function updateQualityMonthWeekSchedule(activityKey, weekNo, payload) {
  return adminRequest(`/quality-month/admin/activities/${encodeURIComponent(activityKey)}/weeks/${encodeURIComponent(weekNo)}/schedule`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function clearQualityMonthData(activityKey, payload) {
  return adminRequest(`/quality-month/admin/activities/${encodeURIComponent(activityKey)}/clear-data`, {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      confirm: 'CLEAR_OTSUKA_QUALITY_MONTH_DATA',
    }),
  })
}

const novoQualityMonthAdminBase = (activityKey) => `/novo-quality-month/admin/activities/${encodeURIComponent(activityKey)}`

export function getNovoQualityMonthSettings(activityKey) {
  return adminRequest(`${novoQualityMonthAdminBase(activityKey)}/settings`)
}

export function updateNovoQualityMonthCurrentWeek(activityKey, weekNo) {
  return adminRequest(`${novoQualityMonthAdminBase(activityKey)}/current-week`, {
    method: 'PUT', body: JSON.stringify({ weekNo }),
  })
}

export function updateNovoQualityMonthWeekSchedule(activityKey, weekNo, payload) {
  return adminRequest(`${novoQualityMonthAdminBase(activityKey)}/weeks/${encodeURIComponent(weekNo)}/schedule`, {
    method: 'PUT', body: JSON.stringify(payload),
  })
}

export function clearNovoQualityMonthData(activityKey, payload) {
  return adminRequest(`${novoQualityMonthAdminBase(activityKey)}/clear-data`, {
    method: 'POST', body: JSON.stringify({ ...payload, confirm: 'CLEAR_NOVO_QUALITY_MONTH_DATA' }),
  })
}

export function reviewNanshaOpenMicEntry(activityKey, entryId, payload) {
  return adminRequest(`/admin/activities/${activityKey}/nansha-open-mic/entries/${entryId}/review`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getCharts(activityKey, params = {}) {
  const search = new URLSearchParams(params)
  const suffix = search.toString() ? `?${search.toString()}` : ''
  return adminRequest(`/admin/activities/${activityKey}/charts${suffix}`)
}

export function getAnalyticsFunnel(activityKey) {
  return adminRequest(`/admin/analytics/funnel/${activityKey}`)
}

export function getAnalyticsLottery(activityKey) {
  return adminRequest(`/admin/analytics/lottery/${activityKey}`)
}

export function getAnalyticsTrend(activityKey) {
  return adminRequest(`/admin/analytics/trend/${activityKey}`)
}

export function getSourceAccess(activityKey, params = {}) {
  const search = new URLSearchParams(params)
  return adminRequest(`/admin/analytics/source-access/${activityKey}?${search.toString()}`)
}

export function getDataSchema(activityKey) {
  return adminRequest(`/admin/activities/${activityKey}/data-schema`)
}

export function getDataViews(activityKey) {
  return adminRequest(`/admin/activities/${activityKey}/data-views`)
}

export function getDataRows(activityKey, viewKey, params) {
  const search = new URLSearchParams(params)
  return adminRequest(`/admin/activities/${activityKey}/data/${viewKey}?${search.toString()}`)
}

export function exportDataRows(activityKey, viewKey, params) {
  const search = new URLSearchParams()
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    if (Array.isArray(value)) {
      if (!value.length) {
        search.append(key, '')
        return
      }
      value.forEach((item) => {
        if (item !== undefined && item !== null && item !== '') search.append(key, String(item))
      })
      return
    }
    search.append(key, String(value))
  })
  return adminRequest(`/admin/activities/${activityKey}/data/${viewKey}/export?${search.toString()}`)
}

export function retractSongWish(activityKey, wishId) {
  return adminRequest(`/admin/activities/${activityKey}/song-wish-lottery/wishes/${wishId}/retract`, {
    method: 'POST',
  })
}

export function reviewLongMarchRecording(activityKey, recordingId, payload) {
  return adminRequest(`/long-march-study/admin/activities/${activityKey}/recordings/${recordingId}/review`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getLongMarchRecordingPlayUrl(activityKey, recordingId) {
  return adminRequest(`/long-march-study/admin/activities/${activityKey}/recordings/${recordingId}/play-url`)
}

export function adjustLongMarchProfile(activityKey, profileId, payload) {
  return adminRequest(`/long-march-study/admin/activities/${activityKey}/profiles/${profileId}/adjust`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function reviewLongMarchShareScreenshot(activityKey, screenshotId, payload) {
  return adminRequest(`/long-march-study/admin/activities/${activityKey}/share-screenshots/${screenshotId}/review`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getOperationLogs(params = {}) {
  const search = new URLSearchParams(params)
  return adminRequest(`/admin/operation-logs?${search.toString()}`)
}

export function getLoginLogs(params = {}) {
  const search = new URLSearchParams(params)
  return adminRequest(`/admin/login-logs?${search.toString()}`)
}

export function getAccounts() {
  return adminRequest('/admin/accounts')
}

export function createAccount(payload) {
  return adminRequest('/admin/accounts', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getAccount(id) {
  return adminRequest(`/admin/accounts/${id}`)
}

export function updateAccount(id, payload) {
  return adminRequest(`/admin/accounts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deleteAccount(id) {
  return adminRequest(`/admin/accounts/${id}`, {
    method: 'DELETE',
  })
}

export function updateAccountActivities(id, activityIds) {
  return adminRequest(`/admin/accounts/${id}/activities`, {
    method: 'POST',
    body: JSON.stringify({ activityIds }),
  })
}

export function updateAccountPermissions(id, permissions) {
  return adminRequest(`/admin/accounts/${id}/permissions`, {
    method: 'POST',
    body: JSON.stringify({ permissions }),
  })
}

export function importQuizQuestions(activityKey, file, mode = 'append') {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('mode', mode)
  return adminRequest(`/quiz/admin/activities/${activityKey}/questions/import`, {
    method: 'POST',
    body: formData,
  })
}

export function clearQuizQuestions(activityKey, confirm = 'CLEAR_QUIZ_QUESTIONS') {
  return adminRequest(`/quiz/admin/activities/${activityKey}/questions/clear`, {
    method: 'POST',
    body: JSON.stringify({ confirm }),
  })
}

export function getQuizAdminOverview(activityKey, params = {}) {
  const search = new URLSearchParams(params)
  return adminRequest(`/quiz/admin/activities/${activityKey}/overview?${search.toString()}`)
}

export function getFengchengQuizPhaseSettings(activityKey) {
  return adminRequest(`/quiz/admin/activities/${activityKey}/fengcheng-phase`)
}

export function updateFengchengQuizActivePhase(activityKey, activePhaseNo) {
  return adminRequest(`/quiz/admin/activities/${activityKey}/fengcheng-phase`, {
    method: 'PUT',
    body: JSON.stringify({ activePhaseNo }),
  })
}

export function updateFengchengQuizPhaseSchedule(activityKey, phaseNo, payload) {
  return adminRequest(`/quiz/admin/activities/${activityKey}/fengcheng-phase/${phaseNo}/schedule`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function clearFengchengQuizPhaseData(activityKey, phaseNo) {
  return adminRequest(`/quiz/admin/activities/${activityKey}/fengcheng-phase/${phaseNo}/data`, {
    method: 'DELETE',
    body: JSON.stringify({ confirm: `CLEAR_FENGCHENG_PHASE_${phaseNo}` }),
  })
}

export function getQuizAdminCategories(activityKey, params = {}) {
  const search = new URLSearchParams(params)
  return adminRequest(`/quiz/admin/activities/${activityKey}/categories?${search.toString()}`)
}

export function getQuizAdminQuestions(activityKey, params = {}) {
  const search = new URLSearchParams(params)
  return adminRequest(`/quiz/admin/activities/${activityKey}/questions?${search.toString()}`)
}

export function getQuizAdminAttempts(activityKey, params = {}) {
  const search = new URLSearchParams(params)
  return adminRequest(`/quiz/admin/activities/${activityKey}/attempts?${search.toString()}`)
}

export function getQuizAdminAttemptAnswers(activityKey, attemptId) {
  return adminRequest(`/quiz/admin/activities/${activityKey}/attempts/${attemptId}/answers`)
}

export function getQuizAdminRank(activityKey, params = {}) {
  const search = new URLSearchParams(params)
  return adminRequest(`/quiz/admin/activities/${activityKey}/rank?${search.toString()}`)
}

export function createPaymentDemoJsapiOrder(payload) {
  return adminRequest('/pay/demo/jsapi-order', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getPaymentDemoOrder(orderNo) {
  return adminRequest(`/pay/demo/orders/${encodeURIComponent(orderNo)}`)
}

export function syncPaymentDemoOrder(orderNo) {
  return adminRequest(`/pay/demo/orders/${encodeURIComponent(orderNo)}/sync`, {
    method: 'POST',
  })
}

export function closePaymentDemoOrder(orderNo) {
  return adminRequest(`/pay/demo/orders/${encodeURIComponent(orderNo)}/close`, {
    method: 'POST',
  })
}

export function createPaymentDemoTransfer(payload) {
  return adminRequest('/pay/demo/transfers', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getPaymentDemoTransfer(payoutNo) {
  return adminRequest(`/pay/demo/transfers/${encodeURIComponent(payoutNo)}`)
}

export function retryPaymentDemoTransfer(payoutNo) {
  return adminRequest(`/pay/demo/transfers/${encodeURIComponent(payoutNo)}/retry`, {
    method: 'POST',
  })
}

export function syncPaymentDemoTransfer(payoutNo) {
  return adminRequest(`/pay/demo/transfers/${encodeURIComponent(payoutNo)}/sync`, {
    method: 'POST',
  })
}

export function syncNanhaiChallengePayout(activityKey, drawId) {
  return adminRequest(`/nanhai-inspection-challenge/admin/activities/${encodeURIComponent(activityKey)}/draws/${encodeURIComponent(drawId)}/payout/sync`, {
    method: 'POST',
  })
}

export function retryNanhaiChallengePayout(activityKey, drawId, reason) {
  return adminRequest(`/nanhai-inspection-challenge/admin/activities/${encodeURIComponent(activityKey)}/draws/${encodeURIComponent(drawId)}/payout/retry`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  })
}
