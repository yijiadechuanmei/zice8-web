/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from 'react'
import { Alert, Button, Card, Input, InputNumber, Popconfirm, Select, Space, Switch, Table, Tag, Typography, message } from 'antd'
import {
  clearLongwenBeerQuizData,
  clearEventInviteUserData,
  clearSafeDriverQuizUserData,
  clearTrafficQuizUserData,
  clearXiangyuGlobalTreasureData,
  clearRiderSafetySurveyData,
  configureRiderSafetySurveyPayoutTest,
  clearSongWishLotteryDraws,
  createNanshaOpenMicEntryVideoUploadPolicy,
  deleteNanshaOpenMicEntry,
  getActivityConfig,
  getArtistCallLotteryPrizes,
  getNanhaiChallengeDrawControl,
  getNanhaiChallengePrizes,
  getRiderSafetySurveySettings,
  getNanhaiChallengeRegionAccessExemptions,
  getNanshaOpenMicConfig,
  getTianfuNewDistrictReadingStage,
  getSongWishLotteryResultConfig,
  manualDrawSongWishLottery,
  revokeSongWishLotteryDraw,
  resetNanshaOpenMicData,
  saveArtistCallLotteryPrizes,
  saveNanhaiChallengeDrawAutoControl,
  saveNanhaiChallengePrizes,
  saveRiderSafetySurveySettings,
  reissueRiderSafetySurveyCash,
  resetNanhaiChallengeData,
  saveSongWishLotteryResultConfig,
  updateActivityBgmConfig,
  updateActivityStatus,
  updateNanhaiChallengeDrawManualControl,
  updateNanhaiChallengeRegionAccessExemption,
  updateNanshaOpenMicConfig,
  updateNanshaOpenMicEntryVideo,
  updateTianfuNewDistrictReadingStage,
  updateRiderSafetySurveyMode,
  uploadAdminFileToOss,
} from '../api'
import { LvyuanDataClearPanel } from '../components/LvyuanFruitfulAdmin'
import CybersecurityChallengeAdmin from '../components/CybersecurityChallengeAdmin'
import { FlowerSettings } from '../components/FlowerAdmin'
import ShideSettings from '../components/ShideSettings'
import TrafficQuizTestUsers from '../components/TrafficQuizTestUsers'
import SafeDriverQuizSettings from '../components/SafeDriverQuizSettings'
import PinganFamilyTestTools from '../components/PinganFamilyTestTools'
import PinganFamilyDrawSettings from '../components/PinganFamilyDrawSettings'

const { Text, Title } = Typography

const defaultBgm = {
  enabled: false,
  url: '',
  loop: true,
  autoplay: true,
  showControl: true,
  volume: 0.6,
}

const defaultNanhaiDrawControl = {
  effectiveMode: 'normal',
  manualMode: 'normal',
  manualReason: '',
  autoEnabled: true,
  windowSeconds: 180,
  maxWinCount: 60,
  maxWinsPerIp: 20,
  maxWinAmountFen: 6000,
  cooldownSeconds: 180,
  autoPausedUntil: null,
  autoReason: '',
  autoTriggerCount: 0,
  recentMetrics: { winCount: 0, winAmountFen: 0 },
  events: [],
}

export default function ActivityConfigPage({ activity }) {
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [statusSaving, setStatusSaving] = useState(false)
  const [error, setError] = useState('')
  const [activityStatus, setActivityStatus] = useState(Number(activity?.status) === 1 ? 1 : 0)
  const [bgm, setBgm] = useState(defaultBgm)
  const [prizes, setPrizes] = useState([])
  const [prizeSaving, setPrizeSaving] = useState(false)
  const [nanhaiPrizes, setNanhaiPrizes] = useState([])
  const [nanhaiBudget, setNanhaiBudget] = useState(null)
  const [nanhaiPrizeSaving, setNanhaiPrizeSaving] = useState(false)
  const [nanhaiDrawControl, setNanhaiDrawControl] = useState(defaultNanhaiDrawControl)
  const [nanhaiControlLoaded, setNanhaiControlLoaded] = useState(false)
  const [nanhaiControlReason, setNanhaiControlReason] = useState('')
  const [nanhaiControlSaving, setNanhaiControlSaving] = useState(false)
  const [nanhaiResetUserId, setNanhaiResetUserId] = useState('')
  const [nanhaiResetting, setNanhaiResetting] = useState(false)
  const [nanhaiRegionExemptions, setNanhaiRegionExemptions] = useState([])
  const [nanhaiRegionUserId, setNanhaiRegionUserId] = useState('')
  const [nanhaiRegionReason, setNanhaiRegionReason] = useState('')
  const [nanhaiRegionSaving, setNanhaiRegionSaving] = useState(false)
  const [songWishResult, setSongWishResult] = useState({ publishAt: '2026-07-29T00:00', prizes: [], winners: [], entryTotal: 0, winnerTotal: 0 })
  const [songWishSaving, setSongWishSaving] = useState(false)
  const [manualDrawing, setManualDrawing] = useState(false)
  const [manualPrizeId, setManualPrizeId] = useState('')
  const [manualTargets, setManualTargets] = useState('')
  const [revokeDrawId, setRevokeDrawId] = useState('')
  const [clearingDraws, setClearingDraws] = useState(false)
  const [nanshaConfig, setNanshaConfig] = useState({ currentPhase: 'upload', dailyVoteLimit: 10, uploadStartAt: '', uploadEndAt: '' })
  const [nanshaConfigSaving, setNanshaConfigSaving] = useState(false)
  const [nanshaResetting, setNanshaResetting] = useState(false)
  const [nanshaDeleteEntryId, setNanshaDeleteEntryId] = useState('')
  const [nanshaDeletingEntry, setNanshaDeletingEntry] = useState(false)
  const [nanshaVideoEntryId, setNanshaVideoEntryId] = useState('')
  const [nanshaVideoFile, setNanshaVideoFile] = useState(null)
  const [nanshaVideoInputKey, setNanshaVideoInputKey] = useState(0)
  const [nanshaVideoProgress, setNanshaVideoProgress] = useState(0)
  const [nanshaVideoUploading, setNanshaVideoUploading] = useState(false)
  const [tianfuReadingStage, setTianfuReadingStage] = useState(1)
  const [tianfuReadingStageSaving, setTianfuReadingStageSaving] = useState(false)
  const [longwenClearing, setLongwenClearing] = useState(false)
  const [safeDriverUserId, setSafeDriverUserId] = useState('')
  const [safeDriverClearing, setSafeDriverClearing] = useState(false)
  const [shideUsers, setShideUsers] = useState(null)
  const [eventInviteUserId, setEventInviteUserId] = useState('')
  const [eventInviteClearing, setEventInviteClearing] = useState(false)
  const [trafficQuizUserId, setTrafficQuizUserId] = useState('')
  const [trafficQuizClearing, setTrafficQuizClearing] = useState(false)
  const [xiangyuClearScope, setXiangyuClearScope] = useState('user')
  const [xiangyuUserId, setXiangyuUserId] = useState('')
  const [xiangyuClearing, setXiangyuClearing] = useState(false)
  const [riderSafetyClearScope, setRiderSafetyClearScope] = useState('user')
  const [riderSafetyUserId, setRiderSafetyUserId] = useState('')
  const [riderSafetyClearing, setRiderSafetyClearing] = useState(false)
  const [riderSafetyTestMode, setRiderSafetyTestMode] = useState(true)
  const [riderSafetyModeSaving, setRiderSafetyModeSaving] = useState(false)
  const [riderSafetySettings, setRiderSafetySettings] = useState({
    prizes: [],
    maxWinningUsersPerIp: 3,
    guaranteed68UserIds: [],
    payoutTest: { active: false, amountFen: 20, maxStock: 20, prize: null },
    budget: null,
  })
  const [riderSafetySettingsSaving, setRiderSafetySettingsSaving] = useState(false)
  const [riderSafetyGuaranteed68UserIds, setRiderSafetyGuaranteed68UserIds] = useState('')
  const [riderSafetyPayoutTestStock, setRiderSafetyPayoutTestStock] = useState(5)
  const [riderSafetyPayoutTestSaving, setRiderSafetyPayoutTestSaving] = useState(false)
  const [riderSafetyReissueGrantId, setRiderSafetyReissueGrantId] = useState('')
  const [riderSafetyReissueAmountYuan, setRiderSafetyReissueAmountYuan] = useState(2)
  const [riderSafetyReissueReason, setRiderSafetyReissueReason] = useState('')
  const [riderSafetyReissuing, setRiderSafetyReissuing] = useState(false)

  useEffect(() => {
    if (!activity?.activityKey) return
    let alive = true
    setLoading(true)
    setError('')
    getActivityConfig(activity.activityKey)
      .then((data) => {
        if (!alive) return
        if (activity.type === 'shide') setShideUsers({ key: activity.activityKey, ids: data.testUserIds || [] })
        setActivityStatus(Number(data?.activity?.status) === 1 ? 1 : 0)
        setRiderSafetyTestMode(data?.configJson?.testMode === true)
        setBgm({
          enabled: Boolean(data?.bgm?.enabled),
          url: String(data?.bgm?.url || ''),
          loop: data?.bgm?.loop !== false,
          autoplay: data?.bgm?.autoplay !== false,
          showControl: data?.bgm?.showControl !== false,
          volume: Number.isFinite(Number(data?.bgm?.volume)) ? Number(data.bgm.volume) : 0.6,
        })
      })
      .catch((err) => {
        if (!alive) return
        const text = err?.response?.data?.errorCode === 'activity_config_permission_denied'
          ? '无权修改活动配置'
          : (err.message || '活动配置加载失败')
        setError(text)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })

    if (activity.type === 'artist_call_lottery') {
      getArtistCallLotteryPrizes(activity.activityKey)
        .then((data) => { if (alive) setPrizes(data?.prizes || []) })
        .catch((err) => { if (alive) setError(err.message || '奖品配置加载失败') })
    } else {
      setPrizes([])
    }

    if (activity.type === 'nanhai_inspection_challenge') {
      setNanhaiControlLoaded(false)
      getNanhaiChallengePrizes(activity.activityKey)
        .then((data) => {
          if (!alive) return
          setNanhaiPrizes(data?.prizes || [])
          setNanhaiBudget(data?.budget || null)
        })
        .catch((err) => { if (alive) setError(err.message || '红包配置加载失败') })
      getNanhaiChallengeDrawControl(activity.activityKey)
        .then((data) => {
          if (!alive) return
          setNanhaiDrawControl({ ...defaultNanhaiDrawControl, ...(data || {}) })
          setNanhaiControlLoaded(true)
        })
        .catch((err) => { if (alive) setError(err.message || '抽奖控制状态加载失败') })
      getNanhaiChallengeRegionAccessExemptions(activity.activityKey)
        .then((data) => { if (alive) setNanhaiRegionExemptions(data?.exemptions || []) })
        .catch((err) => { if (alive) setError(err.message || '地区人工放行记录加载失败') })
    } else {
      setNanhaiPrizes([])
      setNanhaiBudget(null)
      setNanhaiDrawControl(defaultNanhaiDrawControl)
      setNanhaiControlLoaded(false)
      setNanhaiRegionExemptions([])
    }

    if (activity.type === 'rider_safety_survey') {
      getRiderSafetySurveySettings(activity.activityKey)
        .then((data) => {
          if (!alive) return
          setRiderSafetySettings({
            prizes: data?.prizes || [],
            maxWinningUsersPerIp: Number(data?.maxWinningUsersPerIp ?? 3),
            guaranteed68UserIds: data?.guaranteed68UserIds || [],
            payoutTest: data?.payoutTest || { active: false, amountFen: 20, maxStock: 20, prize: null },
            budget: data?.budget || null,
          })
          setRiderSafetyGuaranteed68UserIds((data?.guaranteed68UserIds || []).join('\n'))
        })
        .catch((err) => { if (alive) setError(err.message || '骑手安全问卷配置加载失败') })
    } else {
      setRiderSafetySettings({ prizes: [], maxWinningUsersPerIp: 3, guaranteed68UserIds: [], payoutTest: { active: false, amountFen: 20, maxStock: 20, prize: null }, budget: null })
      setRiderSafetyGuaranteed68UserIds('')
    }

    if (activity.type === 'song_wish_lottery') {
      getSongWishLotteryResultConfig(activity.activityKey)
        .then((data) => {
          if (!alive) return
          setSongWishResult({
            publishAt: toDateTimeInput(data?.publishAt || '2026-07-29T00:00'),
            prizes: data?.prizes || [],
            winners: data?.winners || [],
            entryTotal: Number(data?.entryTotal || 0),
            winnerTotal: Number(data?.winnerTotal || 0),
          })
        })
        .catch((err) => { if (alive) setError(err.message || '歌曲许愿开奖配置加载失败') })
    }

    if (activity.type === 'nansha_open_mic') {
      getNanshaOpenMicConfig(activity.activityKey)
        .then((data) => {
          if (!alive) return
          setNanshaConfig({
            currentPhase: data?.currentPhase || 'upload',
            dailyVoteLimit: Number(data?.dailyVoteLimit || 10),
            uploadStartAt: toOptionalDateTimeInput(data?.uploadStartAt),
            uploadEndAt: toOptionalDateTimeInput(data?.uploadEndAt),
          })
        })
        .catch((err) => { if (alive) setError(err.message || '南沙活动阶段配置加载失败') })
    }

    if (activity.type === 'tianfu_new_district_reading_20260927') {
      getTianfuNewDistrictReadingStage(activity.activityKey)
        .then((data) => {
          if (alive) setTianfuReadingStage(Number(data?.currentStage) || 1)
        })
        .catch((err) => { if (alive) setError(err.message || '趣阅天府阶段配置加载失败') })
    } else {
      setTianfuReadingStage(1)
    }

    return () => {
      alive = false
    }
  }, [activity?.activityKey, activity?.type])

  async function handleSave() {
    setSaving(true)
    setError('')
    try {
      const data = await updateActivityBgmConfig(activity.activityKey, bgm)
      setBgm({
        enabled: Boolean(data?.bgm?.enabled),
        url: String(data?.bgm?.url || ''),
        loop: data?.bgm?.loop !== false,
        autoplay: data?.bgm?.autoplay !== false,
        showControl: data?.bgm?.showControl !== false,
        volume: Number.isFinite(Number(data?.bgm?.volume)) ? Number(data.bgm.volume) : 0.6,
      })
      message.success('活动背景音乐配置已保存')
    } catch (err) {
      const text = err?.response?.data?.errorCode === 'activity_config_permission_denied'
        ? '无权修改活动配置'
        : (err.message || '活动配置保存失败')
      setError(text)
      message.error(text)
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveNanshaConfig() {
    setNanshaConfigSaving(true)
    setError('')
    try {
      const data = await updateNanshaOpenMicConfig(activity.activityKey, {
        ...nanshaConfig,
        uploadStartAt: toOptionalDateTimeISOString(nanshaConfig.uploadStartAt),
        uploadEndAt: toOptionalDateTimeISOString(nanshaConfig.uploadEndAt),
      })
      setNanshaConfig({
        currentPhase: data.currentPhase,
        dailyVoteLimit: Number(data.dailyVoteLimit),
        uploadStartAt: toOptionalDateTimeInput(data.uploadStartAt),
        uploadEndAt: toOptionalDateTimeInput(data.uploadEndAt),
      })
      message.success('活动阶段、报名时间与每日票数已保存')
    } catch (err) {
      setError(err.message || '南沙活动配置保存失败')
    } finally {
      setNanshaConfigSaving(false)
    }
  }

  async function handleSaveTianfuReadingStage() {
    setTianfuReadingStageSaving(true)
    setError('')
    try {
      const data = await updateTianfuNewDistrictReadingStage(activity.activityKey, tianfuReadingStage)
      setTianfuReadingStage(Number(data?.currentStage) || 1)
      message.success('趣阅天府开放阶段已保存')
    } catch (err) {
      const text = err.message || '趣阅天府阶段配置保存失败'
      setError(text)
      message.error(text)
    } finally {
      setTianfuReadingStageSaving(false)
    }
  }

  async function handleResetNanshaData() {
    setNanshaResetting(true)
    setError('')
    try {
      const result = await resetNanshaOpenMicData(activity.activityKey)
      const cleared = result?.cleared || {}
      message.success(`已清空报名 ${cleared.entries || 0} 条、投票 ${cleared.votes || 0} 条、参与用户 ${cleared.participants || 0} 条`)
    } catch (err) {
      const text = err.message || '清空南沙活动数据失败'
      setError(text)
      message.error(text)
    } finally {
      setNanshaResetting(false)
    }
  }

  async function handleDeleteNanshaEntry() {
    const entryId = nanshaDeleteEntryId.trim()
    if (!/^\d+$/.test(entryId)) {
      message.warning('请输入正确的作品ID')
      return
    }
    setNanshaDeletingEntry(true)
    setError('')
    try {
      const result = await deleteNanshaOpenMicEntry(activity.activityKey, entryId)
      const deleted = result?.deleted || {}
      setNanshaDeleteEntryId('')
      message.success(`已删除作品 ${deleted.entryId || entryId} 的上传记录，可重新报名`)
    } catch (err) {
      const text = err.message || '删除指定作品上传记录失败'
      setError(text)
      message.error(text)
    } finally {
      setNanshaDeletingEntry(false)
    }
  }

  async function handleUpdateNanshaEntryVideo() {
    const entryId = nanshaVideoEntryId.trim()
    if (!/^\d+$/.test(entryId)) {
      message.warning('请输入正确的作品ID')
      return
    }
    if (!nanshaVideoFile) {
      message.warning('请选择要更新的视频')
      return
    }
    const contentType = getNanshaVideoContentType(nanshaVideoFile)
    if (!contentType) {
      message.warning('仅支持 MP4、MOV 或 WebM 视频')
      return
    }
    if (nanshaVideoFile.size > 2 * 1024 * 1024 * 1024) {
      message.warning('视频大小不能超过 2GB')
      return
    }
    setNanshaVideoUploading(true)
    setNanshaVideoProgress(0)
    setError('')
    try {
      const policy = await createNanshaOpenMicEntryVideoUploadPolicy(activity.activityKey, entryId, {
        kind: 'video',
        fileName: nanshaVideoFile.name,
        contentType,
        size: nanshaVideoFile.size,
        replace: true,
      })
      const videoUrl = await uploadAdminFileToOss(policy, nanshaVideoFile, setNanshaVideoProgress)
      const result = await updateNanshaOpenMicEntryVideo(activity.activityKey, entryId, { videoUrl })
      if (result?.entry?.mediaStatus === 'failed') {
        throw new Error(result.entry.mediaError || '视频转码任务提交失败')
      }
      setNanshaVideoFile(null)
      setNanshaVideoInputKey((value) => value + 1)
      message.success(`作品 ${entryId} 的视频已上传，正在转码并自动生成封面`)
    } catch (err) {
      const text = err.message || '更新作品视频失败'
      setError(text)
      message.error(text)
    } finally {
      setNanshaVideoUploading(false)
    }
  }

  async function handleClearLongwenBeerQuizData() {
    setLongwenClearing(true)
    setError('')
    try {
      const result = await clearLongwenBeerQuizData(activity.activityKey)
      const cleared = result?.cleared || {}
      message.success(`已清空 ${cleared.records || 0} 条答题记录、${cleared.participants || 0} 条参与记录`)
    } catch (err) {
      const text = err.message || '清空龙文答题数据失败'
      setError(text)
      message.error(text)
    } finally {
      setLongwenClearing(false)
    }
  }

  async function handleClearSafeDriverQuizUserData() {
    const userId = safeDriverUserId.trim()
    if (!/^[1-9]\d*$/.test(userId)) {
      message.warning('请输入要清除的正整数用户ID')
      return
    }
    setSafeDriverClearing(true)
    try {
      const result = await clearSafeDriverQuizUserData(activity.activityKey, userId)
      message.success(`已清除用户 ${userId} 的 ${result?.cleared?.attempts || 0} 条答题及抽奖记录`)
      setSafeDriverUserId('')
    } catch (err) {
      const text = err.message || '清空平安好司机用户数据失败'
      setError(text)
      message.error(text)
    } finally {
      setSafeDriverClearing(false)
    }
  }

  async function handleClearEventInviteUserData() {
    const userId = eventInviteUserId.trim()
    if (!/^[1-9]\d{0,18}$/.test(userId)) {
      message.warning('请输入正确的用户ID')
      return
    }
    setEventInviteClearing(true)
    setError('')
    try {
      const result = await clearEventInviteUserData(activity.activityKey, userId)
      message.success(`已清除用户 ${userId} 的 ${result?.cleared?.registrations || 0} 条报名记录`)
      setEventInviteUserId('')
    } catch (err) {
      const text = err.message || '清除邀请函报名数据失败'
      setError(text)
      message.error(text)
    } finally {
      setEventInviteClearing(false)
    }
  }

  async function handleClearTrafficQuizUserData() {
    const userId = trafficQuizUserId.trim()
    if (!/^[1-9]\d*$/.test(userId)) {
      message.warning('请输入要清除的正整数用户ID')
      return
    }
    setTrafficQuizClearing(true)
    setError('')
    try {
      const result = await clearTrafficQuizUserData(activity.activityKey, userId)
      const cleared = result?.cleared || {}
      message.success(`已清除用户 ${userId} 的 ${cleared.attempts || 0} 次挑战、${cleared.answers || 0} 条答案及积分记录`)
      setTrafficQuizUserId('')
    } catch (err) {
      const text = err.message || '清除文明交通用户数据失败'
      setError(text)
      message.error(text)
    } finally {
      setTrafficQuizClearing(false)
    }
  }

  async function handleClearXiangyuGlobalTreasureData() {
    const scope = xiangyuClearScope
    const userId = xiangyuUserId.trim()
    if (scope === 'user' && !/^[1-9]\d*$/.test(userId)) {
      message.warning('请输入要清除的正整数用户ID')
      return
    }
    setXiangyuClearing(true)
    setError('')
    try {
      const result = await clearXiangyuGlobalTreasureData(activity.activityKey, {
        scope,
        ...(scope === 'user' ? { userId } : {}),
      })
      const cleared = result?.cleared || {}
      if (scope === 'user') setXiangyuUserId('')
      message.success(`已清除抽奖 ${cleared.draws || 0} 条、参与记录 ${cleared.participants || 0} 条`)
    } catch (err) {
      const text = err.message || '清除象屿寻宝数据失败'
      setError(text)
      message.error(text)
    } finally {
      setXiangyuClearing(false)
    }
  }

  async function handleClearRiderSafetySurveyData() {
    const scope = riderSafetyClearScope
    const userId = riderSafetyUserId.trim()
    if (!riderSafetyTestMode && scope !== 'user') {
      message.warning('正式阶段仅允许清除指定用户')
      return
    }
    if (scope === 'user' && !/^[1-9]\d*$/.test(userId)) {
      message.warning('请输入要清除的正整数用户ID')
      return
    }
    setRiderSafetyClearing(true)
    setError('')
    try {
      const result = await clearRiderSafetySurveyData(activity.activityKey, {
        scope,
        ...(scope === 'user' ? { userId } : {}),
      })
      const cleared = result?.cleared || {}
      if (scope === 'user') setRiderSafetyUserId('')
      message.success(`已清除问卷 ${cleared.submissions || 0} 条、抽奖 ${cleared.draws || 0} 条；${cleared.resetCashPrizeStock ? '测试数据已重置，真实红包流水、库存和预算已保留' : '该用户可重新参与，真实红包流水、库存和预算已保留'}`)
    } catch (err) {
      const text = err.message || '清除骑手安全问卷数据失败'
      setError(text)
      message.error(text)
    } finally {
      setRiderSafetyClearing(false)
    }
  }

  async function handleRiderSafetyModeChange(mode) {
    setRiderSafetyModeSaving(true)
    setError('')
    try {
      const result = await updateRiderSafetySurveyMode(activity.activityKey, mode)
      const testMode = result?.testMode === true
      setRiderSafetyTestMode(testMode)
      message.success(testMode ? '已切换至测试阶段，红包不会真实发放' : '已切换至正式阶段，后续红包将按微信授权和风控规则发放')
    } catch (err) {
      const text = err.message || '活动阶段切换失败'
      setError(text)
      message.error(text)
    } finally {
      setRiderSafetyModeSaving(false)
    }
  }

  function updateRiderSafetyPrize(prizeId, patch) {
    setRiderSafetySettings((current) => ({
      ...current,
      prizes: current.prizes.map((prize) => prize.id === prizeId ? { ...prize, ...patch } : prize),
    }))
  }

  async function handleSaveRiderSafetySettings() {
    if (riderSafetySettings.prizes.length !== 2) {
      message.warning('红包档位未加载完成，请刷新后重试')
      return
    }
    const maxWinningUsersPerIp = Number(riderSafetySettings.maxWinningUsersPerIp)
    if (!Number.isInteger(maxWinningUsersPerIp) || maxWinningUsersPerIp < 0 || maxWinningUsersPerIp > 100) {
      message.warning('单IP中奖用户上限应为0到100之间的整数')
      return
    }
    const invalidPrize = riderSafetySettings.prizes.find((prize) => {
      const amountFen = Number(prize.amountFen)
      const stockTotal = Number(prize.stockTotal)
      return !Number.isInteger(amountFen) || amountFen < 100 || !Number.isInteger(stockTotal) || stockTotal < Number(prize.stockIssued || 0) + Number(prize.stockReserved || 0)
    })
    if (invalidPrize) {
      message.warning('请检查奖品金额、库存，并确保库存不低于已发放和预留数量')
      return
    }
    const guaranteed68Tokens = riderSafetyGuaranteed68UserIds
      .split(/[\s,，]+/)
      .map((value) => value.trim())
      .filter(Boolean)
    if (guaranteed68Tokens.some((userId) => !/^[1-9]\d{0,18}$/.test(userId))) {
      message.warning('68元必中用户ID仅支持正整数，请逐行或用逗号分隔填写')
      return
    }
    const guaranteed68UserIds = [...new Set(guaranteed68Tokens)]
    if (guaranteed68UserIds.length > 100) {
      message.warning('一次最多登记100个68元必中用户ID')
      return
    }
    setRiderSafetySettingsSaving(true)
    setError('')
    try {
      const data = await saveRiderSafetySurveySettings(activity.activityKey, {
        maxWinningUsersPerIp,
        guaranteed68UserIds,
        prizes: riderSafetySettings.prizes.map((prize) => ({
          id: prize.id,
          amountFen: Number(prize.amountFen),
          stockTotal: Number(prize.stockTotal),
          enabled: prize.enabled === true,
        })),
      })
      setRiderSafetySettings({
        prizes: data?.prizes || [],
        maxWinningUsersPerIp: Number(data?.maxWinningUsersPerIp ?? 3),
        guaranteed68UserIds: data?.guaranteed68UserIds || [],
        payoutTest: data?.payoutTest || { active: false, amountFen: 20, maxStock: 20, prize: null },
        budget: data?.budget || null,
      })
      setRiderSafetyGuaranteed68UserIds((data?.guaranteed68UserIds || []).join('\n'))
      message.success('奖品、库存、预算和IP风控配置已保存')
    } catch (err) {
      const text = err.message || '骑手安全问卷配置保存失败'
      setError(text)
      message.error(text)
    } finally {
      setRiderSafetySettingsSaving(false)
    }
  }

  async function handleConfigureRiderSafetyPayoutTest(action) {
    const testStock = Number(riderSafetyPayoutTestStock)
    if (action === 'enable' && (!Number.isInteger(testStock) || testStock < 1 || testStock > 20)) {
      message.warning('0.2元测试红包数量应为1到20个')
      return
    }
    setRiderSafetyPayoutTestSaving(true)
    setError('')
    try {
      const data = await configureRiderSafetySurveyPayoutTest(activity.activityKey, action === 'enable' ? { action, testStock } : { action })
      setRiderSafetySettings({
        prizes: data?.prizes || [],
        maxWinningUsersPerIp: Number(data?.maxWinningUsersPerIp ?? 3),
        payoutTest: data?.payoutTest || { active: false, amountFen: 20, maxStock: 20, prize: null },
        budget: data?.budget || null,
      })
      message.success(action === 'enable' ? '已开启0.2元真实发放测试，后续抽奖仅发放该测试红包' : '已恢复正式红包奖池；测试已发放金额已从正式可发额度中扣除')
    } catch (err) {
      const text = err.message || '真实红包测试配置失败'
      setError(text)
      message.error(text)
    } finally {
      setRiderSafetyPayoutTestSaving(false)
    }
  }

  async function handleRiderSafetyCashReissue() {
    const sourceGrantId = riderSafetyReissueGrantId.trim()
    const amountFen = Math.round(Number(riderSafetyReissueAmountYuan) * 100)
    const reason = riderSafetyReissueReason.trim()
    if (!/^\d+$/.test(sourceGrantId)) {
      message.warning('请输入失败红包记录ID')
      return
    }
    if (!Number.isInteger(amountFen) || amountFen < 100 || amountFen > 20000) {
      message.warning('补发金额应为1至200元')
      return
    }
    if (!reason) {
      message.warning('请填写补发原因')
      return
    }
    setRiderSafetyReissuing(true)
    setError('')
    try {
      const result = await reissueRiderSafetySurveyCash(activity.activityKey, {
        sourceGrantId,
        amountFen,
        reason,
      })
      setRiderSafetyReissueGrantId('')
      setRiderSafetyReissueReason('')
      message.success(`已发起补发，补发记录ID：${result?.grantId || '-'}，请在“红包发放记录”中跟进状态`)
    } catch (err) {
      const text = err.message || '红包补发失败'
      setError(text)
      message.error(text)
    } finally {
      setRiderSafetyReissuing(false)
    }
  }

  async function handleStatusChange(enabled) {
    setStatusSaving(true)
    setError('')
    try {
      const data = await updateActivityStatus(activity.activityKey, enabled ? 1 : 0)
      setActivityStatus(Number(data?.status) === 1 ? 1 : 0)
      message.success(enabled ? '活动已启用' : '活动已停用')
    } catch (err) {
      const text = err.message || '活动状态更新失败'
      setError(text)
      message.error(text)
    } finally {
      setStatusSaving(false)
    }
  }

  function updatePrize(index, patch) {
    setPrizes((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item))
  }

  function addPrize() {
    setPrizes((items) => [...items, {
      id: '', prizeName: '', prizeLevel: '', prizeImage: '', prizeType: 'win', probability: 0, quantity: 0, issuedCount: 0, remainingCount: 0, enabled: true,
    }])
  }

  async function handleSavePrizes() {
    setPrizeSaving(true)
    setError('')
    try {
      const data = await saveArtistCallLotteryPrizes(activity.activityKey, prizes)
      setPrizes(data?.prizes || [])
      message.success('奖品配置已保存')
    } catch (err) {
      const text = err.message || '奖品配置保存失败'
      setError(text)
      message.error(text)
    } finally {
      setPrizeSaving(false)
    }
  }

  function updateNanhaiPrize(index, patch) {
    setNanhaiPrizes((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item))
  }

  async function handleSaveNanhaiPrizes() {
    setNanhaiPrizeSaving(true)
    setError('')
    try {
      const data = await saveNanhaiChallengePrizes(activity.activityKey, nanhaiPrizes)
      setNanhaiPrizes(data?.prizes || [])
      setNanhaiBudget(data?.budget || null)
      message.success('红包数量与概率已保存')
    } catch (err) {
      const text = err.message || '红包配置保存失败'
      setError(text)
      message.error(text)
    } finally {
      setNanhaiPrizeSaving(false)
    }
  }

  async function handleSaveNanhaiAutoControl() {
    setNanhaiControlSaving(true)
    setError('')
    try {
      const data = await saveNanhaiChallengeDrawAutoControl(activity.activityKey, {
        autoEnabled: Boolean(nanhaiDrawControl.autoEnabled),
        windowSeconds: Number(nanhaiDrawControl.windowSeconds),
        maxWinCount: Number(nanhaiDrawControl.maxWinCount),
        maxWinsPerIp: Number(nanhaiDrawControl.maxWinsPerIp),
        maxWinAmountFen: Number(nanhaiDrawControl.maxWinAmountFen),
        cooldownSeconds: Number(nanhaiDrawControl.cooldownSeconds),
      })
      setNanhaiDrawControl({ ...defaultNanhaiDrawControl, ...(data || {}) })
      message.success('自动熔断参数已保存')
    } catch (err) {
      const text = err.message || '自动熔断参数保存失败'
      setError(text)
      message.error(text)
    } finally {
      setNanhaiControlSaving(false)
    }
  }

  async function handleNanhaiControlAction(action) {
    const reason = nanhaiControlReason.trim()
    if (action !== 'resume' && reason.length < 2) {
      message.warning('请先填写至少2个字的操作原因')
      return
    }
    setNanhaiControlSaving(true)
    setError('')
    try {
      const data = await updateNanhaiChallengeDrawManualControl(activity.activityKey, {
        action,
        reason: reason || '后台恢复正常抽奖',
      })
      setNanhaiDrawControl({ ...defaultNanhaiDrawControl, ...(data || {}) })
      setNanhaiControlReason('')
      message.success(action === 'pause' ? '抽奖已暂停' : action === 'force_loss' ? '已开启强制未中奖' : '已恢复正常抽奖')
    } catch (err) {
      const text = err.message || '抽奖控制操作失败'
      setError(text)
      message.error(text)
    } finally {
      setNanhaiControlSaving(false)
    }
  }

  async function handleResetNanhaiData() {
    const userId = nanhaiResetUserId.trim()
    if (!/^[1-9]\d*$/.test(userId)) {
      message.warning('请输入要清除的正整数用户ID')
      return
    }
    setNanhaiResetting(true)
    setError('')
    try {
      const result = await resetNanhaiChallengeData(activity.activityKey, {
        scope: 'user',
        userId,
      })
      const cleared = result?.cleared || {}
      setNanhaiResetUserId('')
      const config = await getNanhaiChallengePrizes(activity.activityKey)
      setNanhaiPrizes(config?.prizes || [])
      setNanhaiBudget(config?.budget || null)
      message.success(`已清除抽奖 ${cleared.draws || 0} 条、答题 ${cleared.answers || 0} 条、授权 ${cleared.authorizations || 0} 条`)
    } catch (err) {
      const text = err.message || '清除幸福南海活动数据失败'
      setError(text)
      message.error(text)
    } finally {
      setNanhaiResetting(false)
    }
  }

  async function handleNanhaiRegionAccess(action, targetUserId = nanhaiRegionUserId) {
    const userId = String(targetUserId || '').trim()
    const reason = nanhaiRegionReason.trim()
    if (!/^[1-9]\d*$/.test(userId)) {
      message.warning('请输入要人工放行的正整数用户ID')
      return
    }
    if (action === 'allow' && reason.length < 2) {
      message.warning('请填写至少2个字的核验原因')
      return
    }
    setNanhaiRegionSaving(true)
    setError('')
    try {
      const data = await updateNanhaiChallengeRegionAccessExemption(activity.activityKey, {
        action,
        userId,
        reason: action === 'allow' ? reason : '撤销人工放行',
      })
      setNanhaiRegionExemptions(data?.exemptions || [])
      if (action === 'allow') {
        setNanhaiRegionUserId('')
        setNanhaiRegionReason('')
      }
      message.success(action === 'allow' ? '已人工放行该用户' : '已撤销该用户的人工放行')
    } catch (err) {
      const text = err.message || '地区人工放行操作失败'
      setError(text)
      message.error(text)
    } finally {
      setNanhaiRegionSaving(false)
    }
  }

  function updateSongWishPrize(index, patch) {
    setSongWishResult((current) => ({
      ...current,
      prizes: current.prizes.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item),
    }))
  }

  function addSongWishPrize() {
    setSongWishResult((current) => ({
      ...current,
      prizes: [...current.prizes, {
        id: '', prizeLevel: '', prizeName: '', prizeImage: '', quantity: 0, issuedCount: 0, remainingCount: 0, enabled: true,
      }],
    }))
  }

  async function handleSaveSongWishResult() {
    setSongWishSaving(true)
    setError('')
    try {
      const data = await saveSongWishLotteryResultConfig(activity.activityKey, {
        publishAt: songWishResult.publishAt,
        prizes: songWishResult.prizes,
      })
      setSongWishResult((current) => ({
        ...current,
        publishAt: toDateTimeInput(data?.publishAt || current.publishAt),
        prizes: data?.prizes || [],
      }))
      message.success('歌曲许愿开奖配置已保存')
    } catch (err) {
      const text = err.message || '歌曲许愿开奖配置保存失败'
      setError(text)
      message.error(text)
    } finally {
      setSongWishSaving(false)
    }
  }

  async function handleManualDraw() {
    const targets = manualTargets.split(/[\s,，;；]+/).map((item) => item.trim()).filter(Boolean)
    if (!manualPrizeId) {
      message.warning('请选择要发放的奖项')
      return
    }
    if (!targets.length) {
      message.warning('请输入 OpenID 或用户ID')
      return
    }
    setManualDrawing(true)
    setError('')
    try {
      const data = await manualDrawSongWishLottery(activity.activityKey, { prizeId: manualPrizeId, targets })
      const skipped = Math.max(Number(data?.requested || 0) - Number(data?.awarded || 0), 0)
      message.success(`已指定 ${data?.awarded || 0} 名中奖用户${skipped ? `，${skipped} 名未处理` : ''}`)
      if (skipped) {
        const detail = (data?.results || []).filter((item) => item.status !== 'awarded').slice(0, 3).map((item) => `${item.target}：${item.message}`).join('；')
        if (detail) message.warning(detail)
      }
      setManualTargets('')
      const next = await getSongWishLotteryResultConfig(activity.activityKey)
      setSongWishResult({
        publishAt: toDateTimeInput(next?.publishAt || songWishResult.publishAt),
        prizes: next?.prizes || [],
        winners: next?.winners || [],
        entryTotal: Number(next?.entryTotal || 0),
        winnerTotal: Number(next?.winnerTotal || 0),
      })
    } catch (err) {
      const text = err.message || '手动开奖失败'
      setError(text)
      message.error(text)
    } finally {
      setManualDrawing(false)
    }
  }

  async function refreshSongWishResult() {
    const next = await getSongWishLotteryResultConfig(activity.activityKey)
    setSongWishResult((current) => ({
      ...current,
      publishAt: toDateTimeInput(next?.publishAt || current.publishAt),
      prizes: next?.prizes || [],
      winners: next?.winners || [],
      entryTotal: Number(next?.entryTotal || 0),
      winnerTotal: Number(next?.winnerTotal || 0),
    }))
  }

  async function handleRevokeSongWishWinner(drawId) {
    setRevokeDrawId(drawId)
    setError('')
    try {
      await revokeSongWishLotteryDraw(activity.activityKey, drawId)
      await refreshSongWishResult()
      message.success('已撤销中奖记录，奖项名额已回补')
    } catch (err) {
      const text = err.message || '撤销中奖记录失败'
      setError(text)
      message.error(text)
    } finally {
      setRevokeDrawId('')
    }
  }

  async function handleClearSongWishWinners() {
    setClearingDraws(true)
    setError('')
    try {
      const data = await clearSongWishLotteryDraws(activity.activityKey)
      await refreshSongWishResult()
      message.success(`已清空 ${data?.cleared || 0} 条中奖记录，奖项名额已全部回补`)
    } catch (err) {
      const text = err.message || '清空中奖名单失败'
      setError(text)
      message.error(text)
    } finally {
      setClearingDraws(false)
    }
  }

  const prizeProbability = prizes.filter((item) => item.enabled).reduce((sum, item) => sum + Number(item.probability || 0), 0)
  const prizeColumns = [
    { title: '奖品名称', dataIndex: 'prizeName', width: 150, render: (value, _, index) => <Input value={value} onChange={(event) => updatePrize(index, { prizeName: event.target.value })} /> },
    { title: '等级', dataIndex: 'prizeLevel', width: 110, render: (value, _, index) => <Input value={value} onChange={(event) => updatePrize(index, { prizeLevel: event.target.value })} /> },
    { title: '图片 URL', dataIndex: 'prizeImage', width: 220, render: (value, _, index) => <Input value={value} onChange={(event) => updatePrize(index, { prizeImage: event.target.value })} /> },
    { title: '类型', dataIndex: 'prizeType', width: 110, render: (value, _, index) => <Select value={value} options={[{ value: 'win', label: '中奖' }, { value: 'thanks', label: '谢谢参与' }]} onChange={(prizeType) => updatePrize(index, { prizeType })} /> },
    { title: '概率 %', dataIndex: 'probability', width: 100, render: (value, _, index) => <InputNumber min={0} max={100} precision={2} value={value} onChange={(probability) => updatePrize(index, { probability: Number(probability || 0) })} /> },
    { title: '数量', dataIndex: 'quantity', width: 90, render: (value, _, index) => <InputNumber min={0} precision={0} value={value} disabled={prizes[index]?.prizeType === 'thanks'} onChange={(quantity) => updatePrize(index, { quantity: Number(quantity || 0) })} /> },
    { title: '已发/剩余', width: 92, render: (_, item) => `${item.issuedCount || 0}/${item.remainingCount || 0}` },
    { title: '启用', dataIndex: 'enabled', width: 70, render: (value, _, index) => <Switch size="small" checked={value} onChange={(enabled) => updatePrize(index, { enabled })} /> },
    { title: '', width: 62, render: (_, __, index) => <Popconfirm title="确认删除该奖项？" onConfirm={() => setPrizes((items) => items.filter((_, itemIndex) => itemIndex !== index))}><Button danger type="link">删除</Button></Popconfirm> },
  ]

  const nanhaiProbability = nanhaiPrizes
    .filter((item) => item.enabled)
    .reduce((sum, item) => sum + Number(item.probability || 0), 0)
  const nanhaiProposedBudgetYuan = nanhaiPrizes.reduce(
    (sum, item) => sum + Number(item.amount || 0) * Number(item.quantity || 0),
    0,
  ) / 100
  const nanhaiApprovedLimitYuan = Number(nanhaiBudget?.approvedLimitYuan || 5000)
  const nanhaiBudgetOverLimit = nanhaiProposedBudgetYuan > nanhaiApprovedLimitYuan
  const nanhaiProbabilityOverLimit = nanhaiProbability > 100.0001
  const nanhaiMissProbability = Math.max(0, 100 - nanhaiProbability)
  const nanhaiPrizeColumns = [
    { title: '红包金额', dataIndex: 'amountYuan', width: 110, render: (value) => `${Number(value || 0)} 元` },
    { title: '奖品名称', dataIndex: 'prizeName', width: 170 },
    { title: '概率 %', dataIndex: 'probability', width: 120, render: (value, _, index) => <InputNumber min={0} max={100} step={0.01} precision={2} value={value} disabled={!nanhaiPrizes[index]?.enabled} onChange={(probability) => updateNanhaiPrize(index, { probability: Number(probability || 0) })} /> },
    { title: '总数量', dataIndex: 'quantity', width: 110, render: (value, item, index) => <InputNumber min={Number(item.issuedCount || 0) + Number(item.reservedCount || 0)} precision={0} value={value} onChange={(quantity) => updateNanhaiPrize(index, { quantity: Number(quantity || 0) })} /> },
    { title: '预占/已到账/剩余', width: 150, render: (_, item) => `${item.reservedCount || 0} / ${item.issuedCount || 0} / ${item.remainingCount || 0}` },
    { title: '启用', dataIndex: 'enabled', width: 80, render: (value, _, index) => <Switch size="small" checked={value} onChange={(enabled) => updateNanhaiPrize(index, { enabled })} /> },
  ]
  const nanhaiControlMode = {
    normal: { label: '正常抽奖', color: 'success' },
    paused: { label: '手动暂停', color: 'warning' },
    force_loss: { label: '强制未中奖', color: 'error' },
    auto_force_loss: { label: '自动强制未中奖', color: 'error' },
  }[nanhaiDrawControl.effectiveMode] || { label: '状态异常', color: 'error' }
  const nanhaiControlEventColumns = [
    { title: '时间', dataIndex: 'createdAt', width: 180, render: (value) => value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '-' },
    { title: '来源', dataIndex: 'source', width: 90, render: (value) => value === 'admin' ? '后台' : '系统' },
    { title: '操作', dataIndex: 'action', width: 150 },
    { title: '状态', dataIndex: 'mode', width: 120 },
    { title: '原因', dataIndex: 'reason' },
  ]

  const songWishPrizeColumns = [
    { title: '奖项等级', dataIndex: 'prizeLevel', width: 130, render: (value, _, index) => <Input value={value} placeholder="如：一等奖" onChange={(event) => updateSongWishPrize(index, { prizeLevel: event.target.value })} /> },
    { title: '奖品名称', dataIndex: 'prizeName', width: 160, render: (value, _, index) => <Input value={value} onChange={(event) => updateSongWishPrize(index, { prizeName: event.target.value })} /> },
    { title: '奖品图片 OSS URL', dataIndex: 'prizeImage', width: 260, render: (value, _, index) => <Input value={value} onChange={(event) => updateSongWishPrize(index, { prizeImage: event.target.value })} /> },
    { title: '中奖名额', dataIndex: 'quantity', width: 100, render: (value, _, index) => <InputNumber min={0} precision={0} value={value} onChange={(quantity) => updateSongWishPrize(index, { quantity: Number(quantity || 0) })} /> },
    { title: '已发/剩余', width: 100, render: (_, item) => `${item.issuedCount || 0}/${item.remainingCount || 0}` },
    { title: '启用', dataIndex: 'enabled', width: 70, render: (value, _, index) => <Switch size="small" checked={value} onChange={(enabled) => updateSongWishPrize(index, { enabled })} /> },
    { title: '', width: 62, render: (_, item, index) => <Popconfirm title="确认删除该奖项？" disabled={Number(item.issuedCount || 0) > 0} onConfirm={() => setSongWishResult((current) => ({ ...current, prizes: current.prizes.filter((_, itemIndex) => itemIndex !== index) }))}><Button danger type="link" disabled={Number(item.issuedCount || 0) > 0}>删除</Button></Popconfirm> },
  ]

  const songWishWinnerColumns = [
    { title: '用户ID', dataIndex: 'userId', width: 110 },
    { title: '昵称', dataIndex: 'nickname', width: 130 },
    { title: 'OpenID', dataIndex: 'openid', width: 220, ellipsis: true },
    { title: '奖项', dataIndex: 'prizeLevel', width: 110 },
    { title: '奖品', dataIndex: 'prizeName', width: 160 },
    { title: '指定时间', dataIndex: 'createdAt', width: 170 },
    { title: '操作', width: 92, fixed: 'right', render: (_, item) => <Popconfirm title="撤销后将回补该奖项名额，确认撤销？" onConfirm={() => handleRevokeSongWishWinner(item.id)}><Button danger type="link" loading={revokeDrawId === item.id}>撤销</Button></Popconfirm> },
  ]

  return (
    <Card className="admin-card" loading={loading}>
      <div className="admin-page-head">
        <div>
          <Title level={4}>活动配置</Title>
          <Text type="secondary">通用移动端配置，当前先提供背景音乐能力，后续可复用到 quiz、video-rank、抽奖和其他活动。</Text>
        </div>
        <Button type="primary" onClick={handleSave} loading={saving}>
          保存通用配置（背景音乐）
        </Button>
      </div>

      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        {activity.type === 'flower_quiz' && <FlowerSettings key={activity.activityKey} activity={activity} />}
        {activity.type === 'shide' && shideUsers?.key === activity.activityKey && (
          <ShideSettings key={activity.activityKey} activity={activity} initialIds={shideUsers.ids} />
        )}
        {activity.type === 'event_invite' && (
          <Card size="small" title="按用户 ID 清除报名数据" style={{ borderColor: '#ffccc7' }}>
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <Text type="secondary">仅清除该用户在当前邀请函活动的报名记录，使其可重新填写；微信账号、其他活动及访问统计不受影响。用户 ID 可在报名数据表中查看。</Text>
              <Space wrap>
                <Input
                  value={eventInviteUserId}
                  onChange={(event) => setEventInviteUserId(event.target.value.replace(/\D/g, ''))}
                  inputMode="numeric"
                  maxLength={19}
                  placeholder="输入微信用户 ID"
                  style={{ width: 240 }}
                />
                <Popconfirm
                  title={`确认清除用户 ${eventInviteUserId || '-'} 的报名记录？`}
                  description="该操作不可恢复，仅影响当前邀请函活动。"
                  okText="确认清除"
                  cancelText="取消"
                  onConfirm={handleClearEventInviteUserData}
                  disabled={!/^[1-9]\d{0,18}$/.test(eventInviteUserId)}
                >
                  <Button danger loading={eventInviteClearing} disabled={!/^[1-9]\d{0,18}$/.test(eventInviteUserId)}>清除该用户数据</Button>
                </Popconfirm>
              </Space>
            </Space>
          </Card>
        )}
        {activity.type === 'pfh' && <><PinganFamilyDrawSettings key={`${activity.activityKey}-draw`} activityKey={activity.activityKey} /><PinganFamilyTestTools key={activity.activityKey} activityKey={activity.activityKey} /></>}
        {activity.type === 'cybersecurity_knowledge_challenge' && <CybersecurityChallengeAdmin key={activity.activityKey} activityKey={activity.activityKey} />}
        {activity.type === 'safe_driver_quiz_lottery' ? (
          <><SafeDriverQuizSettings activityKey={activity.activityKey} /><Card size="small" title="清空平安好司机测试用户数据" style={{ borderColor: '#ffccc7' }}>
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <Text type="secondary">仅删除该用户在当前活动的答题、抽奖和登记记录，不会删除微信账号或修改活动配置。删除中奖记录后会释放对应奖品名额。</Text>
              <Space wrap>
                <Input
                  value={safeDriverUserId}
                  onChange={(event) => setSafeDriverUserId(event.target.value.replace(/\D/g, ''))}
                  inputMode="numeric"
                  placeholder="输入微信用户 ID"
                  style={{ width: 240 }}
                />
                <Popconfirm
                  title={`确认清除用户 ${safeDriverUserId || '-'} 在当前活动的全部数据？`}
                  description="该用户的答题、抽奖和中奖邮寄信息将被删除。"
                  okText="确认清除"
                  cancelText="取消"
                  onConfirm={handleClearSafeDriverQuizUserData}
                  disabled={!/^[1-9]\d*$/.test(safeDriverUserId)}
                >
                  <Button danger loading={safeDriverClearing} disabled={!/^[1-9]\d*$/.test(safeDriverUserId)}>清空该用户数据</Button>
                </Popconfirm>
              </Space>
            </Space>
          </Card></>
        ) : null}
        {activity.type === 'jtqa' ? (
          <><TrafficQuizTestUsers activityKey={activity.activityKey} />
          <Card size="small" title="清除文明交通活动用户数据" style={{ borderColor: '#ffccc7' }}>
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <Text type="secondary">按微信用户 ID 清除该用户在当前活动的挑战、逐题答案、累计积分和参与记录，使其可重新答题。微信账号、其他活动数据及题库保留；最终排名锁定后不可清除。</Text>
              <Space wrap>
                <Input
                  value={trafficQuizUserId}
                  onChange={(event) => setTrafficQuizUserId(event.target.value.replace(/\D/g, ''))}
                  inputMode="numeric"
                  maxLength={19}
                  placeholder="输入微信用户 ID"
                  style={{ width: 240 }}
                />
                <Popconfirm
                  title={`确认清除用户 ${trafficQuizUserId || '-'} 在文明交通活动的全部数据？`}
                  description="清除后，该用户的挑战次数和积分将重置，排行榜会重新计算。此操作不可恢复。"
                  okText="确认清除"
                  cancelText="取消"
                  onConfirm={handleClearTrafficQuizUserData}
                  disabled={!/^[1-9]\d*$/.test(trafficQuizUserId)}
                >
                  <Button danger loading={trafficQuizClearing} disabled={!/^[1-9]\d*$/.test(trafficQuizUserId)}>清除该用户数据</Button>
                </Popconfirm>
              </Space>
            </Space>
          </Card></>
        ) : null}
        {error ? <Alert type="error" showIcon message={error} /> : null}

        <Card size="small" title="活动状态">
          <Space direction="vertical" size={12}>
            <Switch
              checked={activityStatus === 1}
              checkedChildren="启用"
              unCheckedChildren="停用"
              loading={statusSaving}
              onChange={handleStatusChange}
            />
            <Text type="secondary">
              停用后，活动公开页面将显示“活动暂未开放”，公共业务接口也会拒绝访问。
            </Text>
          </Space>
        </Card>

        {activity.type === 'lvyuan_consumer_game_collection' ? (
          <LvyuanDataClearPanel activityKey={activity.activityKey} />
        ) : null}

        {activity.type === 'tianfu_new_district_reading_20260927' ? (
          <Card
            size="small"
            title="阶段设置"
            extra={<Button type="primary" loading={tianfuReadingStageSaving} onClick={handleSaveTianfuReadingStage}>保存阶段设置</Button>}
          >
            <Space direction="vertical" size={14} style={{ width: '100%' }}>
              <Alert
                type="info"
                showIcon
                message="阶段按顺序开放区域"
                description="第一阶段开放天府公园；第二阶段在保留天府公园的基础上解锁兴隆湖；第三阶段开放天府公园、兴隆湖和海创园。"
              />
              <label>
                <Text strong>当前开放阶段</Text>
                <div style={{ marginTop: 8 }}>
                  <Select
                    style={{ width: 310 }}
                    value={tianfuReadingStage}
                    options={[
                      { label: '第一阶段：开放天府公园', value: 1 },
                      { label: '第二阶段：解锁兴隆湖', value: 2 },
                      { label: '第三阶段：解锁海创园', value: 3 },
                    ]}
                    onChange={(value) => setTianfuReadingStage(Number(value))}
                  />
                </div>
              </label>
            </Space>
          </Card>
        ) : null}

        {activity.type === 'nansha_open_mic' ? (
          <Card
            size="small"
            title="报名投票阶段"
            extra={<Button type="primary" loading={nanshaConfigSaving} onClick={handleSaveNanshaConfig}>保存阶段配置</Button>}
          >
            <Space direction="vertical" size={14} style={{ width: '100%' }}>
              <Alert
                type="info"
                showIcon
                message="阶段由后台手动切换"
                description="上传阶段仅在报名时间范围内允许报名；投票阶段展示审核通过的作品并开放投票；公示期仅展示投票结果排行榜；关闭阶段停止报名和投票。"
              />
              <Space wrap size={18}>
                <label>
                  <Text strong>当前阶段</Text>
                  <div style={{ marginTop: 8 }}>
                    <Select
                      style={{ width: 180 }}
                      value={nanshaConfig.currentPhase}
                      options={[
                        { label: '第一阶段：上传报名', value: 'upload' },
                        { label: '第二阶段：作品投票', value: 'vote' },
                        { label: '第三阶段：投票结果公示', value: 'publicity' },
                        { label: '活动关闭', value: 'closed' },
                      ]}
                      onChange={(value) => setNanshaConfig((current) => ({ ...current, currentPhase: value }))}
                    />
                  </div>
                </label>
                <label>
                  <Text strong>报名开始时间</Text>
                  <div style={{ marginTop: 8 }}>
                    <Input
                      style={{ width: 210 }}
                      type="datetime-local"
                      value={nanshaConfig.uploadStartAt}
                      onChange={(event) => setNanshaConfig((current) => ({ ...current, uploadStartAt: event.target.value }))}
                    />
                  </div>
                </label>
                <label>
                  <Text strong>报名结束时间（首页倒计时）</Text>
                  <div style={{ marginTop: 8 }}>
                    <Input
                      style={{ width: 210 }}
                      type="datetime-local"
                      value={nanshaConfig.uploadEndAt}
                      onChange={(event) => setNanshaConfig((current) => ({ ...current, uploadEndAt: event.target.value }))}
                    />
                  </div>
                </label>
                <label>
                  <Text strong>每人每天票数</Text>
                  <div style={{ marginTop: 8 }}>
                    <InputNumber
                      min={1}
                      max={100}
                      value={nanshaConfig.dailyVoteLimit}
                      onChange={(value) => setNanshaConfig((current) => ({ ...current, dailyVoteLimit: Number(value || 10) }))}
                    />
                  </div>
                </label>
              </Space>
              <Card size="small" type="inner" title="按作品 ID 更新视频" style={{ marginTop: 18 }}>
                <Space direction="vertical" size={10} style={{ width: '100%' }}>
                  <Alert
                    type="info"
                    showIcon
                    message="视频将按报名流程直传 OSS，并自动转码、生成独立封面"
                    description="仅更新指定作品的视频文件；作品名称、作者、审核状态和票数均保留。转码期间已上架作品会暂不展示，处理完成后自动恢复。支持 MP4、MOV、WebM，最大 2GB。"
                  />
                  <Space wrap align="center">
                    <Input
                      style={{ width: 180 }}
                      placeholder="请输入作品ID"
                      value={nanshaVideoEntryId}
                      disabled={nanshaVideoUploading}
                      onChange={(event) => setNanshaVideoEntryId(event.target.value.replace(/\D/g, ''))}
                    />
                    <input
                      key={nanshaVideoInputKey}
                      type="file"
                      accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
                      disabled={nanshaVideoUploading}
                      onChange={(event) => setNanshaVideoFile(event.target.files?.[0] || null)}
                    />
                    <Popconfirm
                      title="确认更新该作品的视频？"
                      description="上传后将自动转码并重新生成视频封面。"
                      okText="确认更新"
                      cancelText="取消"
                      onConfirm={handleUpdateNanshaEntryVideo}
                      disabled={nanshaVideoUploading || !/^\d+$/.test(nanshaVideoEntryId.trim()) || !nanshaVideoFile}
                    >
                      <Button type="primary" loading={nanshaVideoUploading} disabled={!/^\d+$/.test(nanshaVideoEntryId.trim()) || !nanshaVideoFile}>
                        更新视频
                      </Button>
                    </Popconfirm>
                  </Space>
                  {nanshaVideoFile ? <Text type="secondary">已选择：{nanshaVideoFile.name}（{formatNanshaVideoSize(nanshaVideoFile.size)}）</Text> : null}
                  {nanshaVideoUploading ? <Text strong>上传进度：{nanshaVideoProgress}%</Text> : null}
                </Space>
              </Card>
              <Card size="small" type="inner" title="危险操作">
                <Space direction="vertical" size={10} style={{ width: '100%' }}>
                  <Text strong>删除指定作品上传记录</Text>
                  <Text type="secondary">用于处理单个用户上传失败或需要重新报名的情况。请输入数据表中的作品ID；仅删除该作品的报名记录、审核记录和关联投票，不影响其他用户、微信用户及活动配置。</Text>
                  <Space.Compact style={{ maxWidth: 420 }}>
                    <Input
                      placeholder="请输入作品ID"
                      value={nanshaDeleteEntryId}
                      onChange={(event) => setNanshaDeleteEntryId(event.target.value.replace(/\D/g, ''))}
                    />
                    <Popconfirm
                      title="确认删除该作品上传记录？"
                      description="删除后该用户可以重新上传，操作不可恢复。"
                      okText="确认删除"
                      cancelText="取消"
                      onConfirm={handleDeleteNanshaEntry}
                    >
                      <Button danger loading={nanshaDeletingEntry} disabled={!/^\d+$/.test(nanshaDeleteEntryId.trim())}>删除指定作品</Button>
                    </Popconfirm>
                  </Space.Compact>
                  <Text type="secondary">清空本活动全部报名作品、审核记录、投票记录、每日票数和参与用户；活动阶段、报名时间、每日票数配置及 OSS 原始视频文件会保留。</Text>
                  <Popconfirm
                    title="确认清空南沙新声全部业务数据？"
                    description="该操作不可恢复，清空后所有用户均可重新报名和投票。"
                    okText="确认清空"
                    cancelText="取消"
                    onConfirm={handleResetNanshaData}
                  >
                    <Button danger loading={nanshaResetting}>清空活动数据</Button>
                  </Popconfirm>
                </Space>
              </Card>
            </Space>
          </Card>
        ) : null}

        {activity.type === 'longwen_beer_quiz' ? (
          <Card size="small" title="答题数据管理">
            <Space direction="vertical" size={10} style={{ width: '100%' }}>
              <Text type="secondary">清空本活动的全部答题、中奖和核销记录，同时移除参与记录；操作审计会保留。清空后用户可以重新参与。</Text>
              <Popconfirm
                title="确认清空龙文啤酒答题数据？"
                description="该操作不可恢复，已答题和已核销用户均可重新参与。"
                okText="确认清空"
                cancelText="取消"
                onConfirm={handleClearLongwenBeerQuizData}
              >
                <Button danger loading={longwenClearing}>清空答题数据</Button>
              </Popconfirm>
            </Space>
          </Card>
        ) : null}

        {activity.type === 'xiangyu_global_treasure' ? (
          <Card size="small" title="寻宝数据管理" style={{ borderColor: '#ffccc7' }}>
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <Alert
                type="warning"
                showIcon
                message="清除后用户可立即重新参与"
                description="只删除本活动的单位名称、当天抽奖结果、核销记录与活动参与记录；不会删除微信用户、活动配置、操作审计或其他项目数据。"
              />
              <Space wrap>
                <Select
                  value={xiangyuClearScope}
                  style={{ width: 150 }}
                  options={[{ value: 'user', label: '清除指定用户' }, { value: 'all', label: '清除所有数据' }]}
                  onChange={setXiangyuClearScope}
                />
                {xiangyuClearScope === 'user' ? (
                  <Input
                    style={{ width: 230 }}
                    placeholder="请输入用户ID"
                    value={xiangyuUserId}
                    onChange={(event) => setXiangyuUserId(event.target.value.replace(/\D/g, ''))}
                  />
                ) : null}
                <Popconfirm
                  title={xiangyuClearScope === 'all' ? '确认清除象屿寻宝全部数据？' : '确认清除该用户的象屿寻宝数据？'}
                  description={xiangyuClearScope === 'all' ? '该操作不可恢复，所有用户将恢复为可参与状态；不会影响其他活动。' : `用户ID：${xiangyuUserId || '未填写'}；仅影响该用户的本活动抽奖与核销记录。`}
                  okText="确认清除"
                  cancelText="取消"
                  onConfirm={handleClearXiangyuGlobalTreasureData}
                >
                  <Button danger loading={xiangyuClearing} disabled={xiangyuClearScope === 'user' && !/^[1-9]\d*$/.test(xiangyuUserId.trim())}>
                    {xiangyuClearScope === 'all' ? '清除所有数据' : '清除指定用户'}
                  </Button>
                </Popconfirm>
              </Space>
            </Space>
          </Card>
        ) : null}

        {activity.type === 'rider_safety_survey' ? (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Card size="small" title="活动阶段" style={{ borderColor: riderSafetyTestMode ? '#ffe58f' : '#ffccc7' }}>
              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                <Alert
                  type={riderSafetyTestMode ? 'warning' : 'error'}
                  showIcon
                  message={riderSafetyTestMode ? '当前：测试阶段' : '当前：正式阶段'}
                  description={riderSafetyTestMode ? '抽奖只扣减测试库存，不会调用微信现金红包发放；可清除个人或全部测试数据。若曾有正式发放记录，真实红包流水、库存和预算会保留。' : '抽奖可能真实发放现金红包；允许按用户ID重置参与资格，保留资金流水和额度，禁止清除全部数据。'}
                />
                <Popconfirm
                  title={riderSafetyTestMode ? '确认切换至正式阶段？' : '确认切换回测试阶段？'}
                  description={riderSafetyTestMode ? '请先通过“清除全部数据”清空本活动测试参与、问卷、抽奖和测试红包记录；切换后将开启真实红包发放。' : '所有正式红包发放结束后即可切回测试阶段；已完成的真实红包流水、库存和预算将保留，不会影响测试。'}
                  okText="确认切换"
                  cancelText="取消"
                  onConfirm={() => handleRiderSafetyModeChange(riderSafetyTestMode ? 'formal' : 'test')}
                >
                  <Button danger={!riderSafetyTestMode} type={riderSafetyTestMode ? 'primary' : 'default'} loading={riderSafetyModeSaving}>
                    {riderSafetyTestMode ? '切换至正式阶段' : '切换至测试阶段'}
                  </Button>
                </Popconfirm>
              </Space>
            </Card>
            <Card size="small" title="红包奖品与风控配置">
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <Alert
                  type="info"
                  showIcon
                  message="配置受预算与库存硬限制保护"
                  description="金额以元展示、以分保存；总预算不可超过安全上限，库存不可低于已发放和预留数量。单IP上限按已中奖或发放中的不同用户数计算，设为0表示关闭该项限制。"
                />
                <Card
                  size="small"
                  type="inner"
                  title="甲方真实红包测试"
                  style={{ borderColor: riderSafetySettings.payoutTest?.active ? '#faad14' : undefined }}
                >
                  <Space direction="vertical" size={10} style={{ width: '100%' }}>
                    {riderSafetySettings.payoutTest?.active ? (
                      <Alert
                        type="warning"
                        showIcon
                        message="0.2元真实发放测试进行中"
                        description={`正式 2 元、68 元奖池已暂时关闭；当前仅可发放 0.2 元测试红包。测试库存内的有效参与者必中奖，不受单IP中奖人数限制影响。已成功 ${riderSafetySettings.payoutTest?.prize?.stockIssued || 0} 个，处理中 ${riderSafetySettings.payoutTest?.prize?.stockReserved || 0} 个，剩余 ${riderSafetySettings.payoutTest?.prize?.remainingCount || 0} 个。恢复正式奖池时，已成功测试金额会从正式可发预算中扣除。`}
                      />
                    ) : (
                      <Alert
                        type="info"
                        showIcon
                        message="正式环境端到端验收专用"
                        description="开启后会关闭 2 元、68 元的剩余可抽库存，仅开放少量 0.2 元红包，完整走微信授权、抽奖、商家转账和到账查询链路。历史中奖与已完成发放记录会保留并继续计入预算；只有处理中红包会阻止切换。"
                      />
                    )}
                    <Space wrap align="end">
                      {!riderSafetySettings.payoutTest?.active ? (
                        <label>
                          <Text strong>0.2元测试红包数量</Text>
                          <div style={{ marginTop: 6 }}>
                            <InputNumber
                              min={1}
                              max={riderSafetySettings.payoutTest?.maxStock || 20}
                              precision={0}
                              value={riderSafetyPayoutTestStock}
                              disabled={riderSafetyTestMode}
                              onChange={(value) => setRiderSafetyPayoutTestStock(Number(value || 0))}
                            />
                          </div>
                        </label>
                      ) : null}
                      <Popconfirm
                        title={riderSafetySettings.payoutTest?.active ? '确认恢复正式红包奖池？' : '确认开启0.2元真实红包测试？'}
                        description={riderSafetySettings.payoutTest?.active ? '测试红包全部结束后才可恢复。已实际发放的测试金额会计入活动总上限，因此正式 2 元红包库存可能相应减少。' : '此操作会立刻关闭常规 2 元、68 元抽奖并启用真实微信转账。请确认商户平台已允许单笔0.2元转账；历史中奖记录会保留，只有处理中红包会阻止切换。'}
                        okText="确认"
                        cancelText="取消"
                        onConfirm={() => handleConfigureRiderSafetyPayoutTest(riderSafetySettings.payoutTest?.active ? 'restore' : 'enable')}
                      >
                        <Button
                          danger={!riderSafetySettings.payoutTest?.active}
                          type={riderSafetySettings.payoutTest?.active ? 'primary' : 'default'}
                          loading={riderSafetyPayoutTestSaving}
                          disabled={!riderSafetySettings.payoutTest?.active && riderSafetyTestMode}
                        >
                          {riderSafetySettings.payoutTest?.active ? '恢复正式奖池' : '开启0.2元真实测试'}
                        </Button>
                      </Popconfirm>
                      {riderSafetyTestMode ? <Text type="warning">请先切换至正式阶段，测试阶段不会发起真实转账。</Text> : null}
                    </Space>
                  </Space>
                </Card>
                {riderSafetySettings.prizes.map((prize) => (
                  <Card key={prize.id} size="small" type="inner" title={prize.prizeName}>
                    <Space wrap size={16}>
                      <label>
                        <Text strong>金额（元）</Text>
                        <div style={{ marginTop: 6 }}>
                          <InputNumber
                            min={1}
                            max={200}
                            precision={2}
                            value={Number(prize.amountFen || 0) / 100}
                            disabled={riderSafetySettings.payoutTest?.active}
                            onChange={(value) => updateRiderSafetyPrize(prize.id, { amountFen: Math.round(Number(value || 0) * 100) })}
                          />
                        </div>
                      </label>
                      <label>
                        <Text strong>总库存</Text>
                        <div style={{ marginTop: 6 }}>
                          <InputNumber
                            min={Number(prize.stockIssued || 0) + Number(prize.stockReserved || 0)}
                            max={100000}
                            precision={0}
                            value={Number(prize.stockTotal || 0)}
                            disabled={riderSafetySettings.payoutTest?.active}
                            onChange={(value) => updateRiderSafetyPrize(prize.id, { stockTotal: Number(value || 0) })}
                          />
                        </div>
                      </label>
                      <label>
                        <Text strong>启用奖项</Text>
                          <div style={{ marginTop: 9 }}><Switch disabled={riderSafetySettings.payoutTest?.active} checked={prize.enabled === true} onChange={(enabled) => updateRiderSafetyPrize(prize.id, { enabled })} /></div>
                      </label>
                      <Text type="secondary">已发放 {prize.stockIssued || 0} · 预留 {prize.stockReserved || 0} · 剩余 {prize.remainingCount || 0}</Text>
                    </Space>
                  </Card>
                ))}
                <Card size="small" type="inner" title="68元红包指定用户必中">
                  <Space direction="vertical" size={8} style={{ width: '100%' }}>
                    <Text type="secondary">
                      每行一个用户ID，也可用逗号分隔。已登记的用户在正式常规抽奖中固定获得68元红包；系统会预留对应库存，不受随机批次和单IP中奖人数限制影响。
                    </Text>
                    <Input.TextArea
                      rows={4}
                      placeholder={'例如：\n19104\n19105'}
                      value={riderSafetyGuaranteed68UserIds}
                      disabled={riderSafetySettings.payoutTest?.active}
                      onChange={(event) => setRiderSafetyGuaranteed68UserIds(event.target.value)}
                    />
                    <Text type="secondary">
                      当前已登记 {riderSafetySettings.guaranteed68UserIds?.length || 0} 人。仍须完成问卷与微信零钱授权，且受68元库存、总预算及每个用户仅一次抽奖限制保护。
                    </Text>
                  </Space>
                </Card>
                <Space wrap size={16} align="end">
                  <label>
                    <Text strong>单IP最多中奖用户数</Text>
                    <div style={{ marginTop: 6 }}>
                      <InputNumber
                        min={0}
                        max={100}
                        precision={0}
                        value={riderSafetySettings.maxWinningUsersPerIp}
                        disabled={riderSafetySettings.payoutTest?.active}
                        onChange={(value) => setRiderSafetySettings((current) => ({ ...current, maxWinningUsersPerIp: Number(value || 0) }))}
                      />
                    </div>
                  </label>
                  <Text type="secondary">0 = 不限制；默认建议 3</Text>
                  <Text type="secondary">
                    预算：{Number(riderSafetySettings.budget?.totalAmountYuan || 0).toFixed(2)} / {Number(riderSafetySettings.budget?.maxAmountYuan || 0).toFixed(2)} 元；
                    已发放 {Number(riderSafetySettings.budget?.spentAmountFen || 0) / 100} 元，预留 {Number(riderSafetySettings.budget?.reservedAmountFen || 0) / 100} 元
                  </Text>
                  <Popconfirm
                    title="确认保存红包与IP风控配置？"
                    description="保存后会立即影响后续抽奖；不会改写已生成的红包记录。"
                    okText="确认保存"
                    cancelText="取消"
                    onConfirm={handleSaveRiderSafetySettings}
                  >
                    <Button type="primary" loading={riderSafetySettingsSaving} disabled={riderSafetySettings.payoutTest?.active}>保存配置</Button>
                  </Popconfirm>
                </Space>
              </Space>
            </Card>
            <Card size="small" title="失败红包补发" style={{ borderColor: '#ffccc7' }}>
              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                <Alert
                  type={riderSafetyTestMode ? 'info' : 'warning'}
                  showIcon
                  message="仅正式阶段，且仅允许补发微信已明确失败的原红包"
                  description="补发会新建独立的红包和微信转账流水，不会覆盖原失败记录。必须填写失败红包记录ID、金额和补发原因；成功或处理中红包不可补发。"
                />
                <Space wrap>
                  <Input
                    style={{ width: 190 }}
                    placeholder="失败红包记录ID"
                    value={riderSafetyReissueGrantId}
                    onChange={(event) => setRiderSafetyReissueGrantId(event.target.value.replace(/\D/g, ''))}
                  />
                  <InputNumber
                    style={{ width: 130 }}
                    min={1}
                    max={200}
                    precision={2}
                    addonAfter="元"
                    value={riderSafetyReissueAmountYuan}
                    onChange={(value) => setRiderSafetyReissueAmountYuan(Number(value || 0))}
                  />
                  <Input
                    style={{ width: 260 }}
                    maxLength={120}
                    placeholder="补发原因（必填）"
                    value={riderSafetyReissueReason}
                    onChange={(event) => setRiderSafetyReissueReason(event.target.value)}
                  />
                  <Popconfirm
                    title="确认发起真实红包补发？"
                    description="该操作将调用微信商家转账。请确认原红包已失败、金额正确且授权仍有效。"
                    okText="确认补发"
                    cancelText="取消"
                    onConfirm={handleRiderSafetyCashReissue}
                  >
                    <Button danger loading={riderSafetyReissuing} disabled={riderSafetyTestMode || !riderSafetyReissueGrantId || !riderSafetyReissueReason.trim()}>
                      发起金额补发
                    </Button>
                  </Popconfirm>
                </Space>
              </Space>
            </Card>
            <Card size="small" title="问卷数据清除" style={{ borderColor: '#ffccc7' }}>
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <Alert
                type="warning"
                showIcon
                message="仅限超级管理员；操作不可恢复"
                description={riderSafetyTestMode ? '测试阶段可清除个人或全部测试数据，并按保留的真实红包流水重新计算库存和预算。' : '正式阶段仅可清除指定用户的参与数据，使其重新参与；保留真实红包流水、库存和预算占用。处理中红包须结束后才能清除。'}
              />
              <Space wrap>
                <Select
                  value={riderSafetyClearScope}
                  style={{ width: 150 }}
                  options={[{ value: 'user', label: '清除指定用户' }, { value: 'all', label: '清除全部数据', disabled: !riderSafetyTestMode }]}
                  onChange={setRiderSafetyClearScope}
                />
                {riderSafetyClearScope === 'user' ? (
                  <Input
                    style={{ width: 230 }}
                    placeholder="请输入用户ID"
                    value={riderSafetyUserId}
                    onChange={(event) => setRiderSafetyUserId(event.target.value.replace(/\D/g, ''))}
                  />
                ) : null}
                <Popconfirm
                  title={riderSafetyClearScope === 'all' ? '确认清除本活动全部问卷数据？' : '确认清除该用户的问卷数据？'}
                  description={riderSafetyClearScope === 'all' ? '清除全部测试参与数据；不会删除微信用户、活动配置、其他活动数据或已完成的真实红包流水。红包库存和预算将按保留流水重新计算。' : `用户ID：${riderSafetyUserId || '未填写'}；${riderSafetyTestMode ? '清除测试参与数据，并按保留的真实红包流水重新计算库存' : '重置参与资格，保留真实红包流水及库存、预算消耗，再次抽奖可能再次真实发放红包'}。`}
                  okText="确认清除"
                  cancelText="取消"
                  onConfirm={handleClearRiderSafetySurveyData}
                >
                  <Button danger loading={riderSafetyClearing} disabled={(!riderSafetyTestMode && riderSafetyClearScope !== 'user') || (riderSafetyClearScope === 'user' && !/^[1-9]\d*$/.test(riderSafetyUserId.trim()))}>
                    {riderSafetyClearScope === 'all' ? '清除全部数据' : '清除指定用户'}
                  </Button>
                </Popconfirm>
              </Space>
            </Space>
            </Card>
          </Space>
        ) : null}

        <Card size="small" title="移动端音效配置">
          <Space direction="vertical" size={14} style={{ width: '100%' }}>
            <Alert
              type="info"
              showIcon
              message="活动级通用配置"
              description="保存到 activity.mobile_config_json.bgm。quiz、video-rank、抽奖、大屏、小游戏等活动都可以复用同一套背景音乐能力。"
            />

            <Space wrap size={18}>
              <label><Text strong>开启背景音乐</Text><div style={{ marginTop: 8 }}><Switch checked={bgm.enabled} onChange={(checked) => setBgm((value) => ({ ...value, enabled: checked }))} /></div></label>
              <label><Text strong>循环播放</Text><div style={{ marginTop: 8 }}><Switch checked={bgm.loop} onChange={(checked) => setBgm((value) => ({ ...value, loop: checked }))} /></div></label>
              <label><Text strong>自动播放</Text><div style={{ marginTop: 8 }}><Switch checked={bgm.autoplay} onChange={(checked) => setBgm((value) => ({ ...value, autoplay: checked }))} /></div></label>
              <label><Text strong>显示音乐按钮</Text><div style={{ marginTop: 8 }}><Switch checked={bgm.showControl} onChange={(checked) => setBgm((value) => ({ ...value, showControl: checked }))} /></div></label>
            </Space>

            <div>
              <Text strong>音乐 URL</Text>
              <Input
                value={bgm.url}
                onChange={(event) => setBgm((value) => ({ ...value, url: event.target.value }))}
                placeholder="https://assets.zice8.com/common/audio/bgm.mp3"
                style={{ marginTop: 8, maxWidth: 760 }}
              />
            </div>

            <div>
              <Text strong>音量</Text>
              <div style={{ marginTop: 8 }}>
                <InputNumber
                  min={0}
                  max={1}
                  step={0.1}
                  value={bgm.volume}
                  onChange={(value) => setBgm((current) => ({ ...current, volume: Number(value ?? 0.6) }))}
                />
              </div>
            </div>
          </Space>
        </Card>

        {activity.type === 'nanhai_inspection_challenge' ? (
          <Card
            size="small"
            title="抽奖风控与熔断"
            extra={<Tag color={nanhaiControlMode.color}>{nanhaiControlMode.label}</Tag>}
          >
            <Space direction="vertical" size={14} style={{ width: '100%' }}>
              <Alert
                type={nanhaiDrawControl.effectiveMode === 'normal' ? 'info' : 'warning'}
                showIcon
                message={`当前状态：${nanhaiControlMode.label}`}
                description={nanhaiDrawControl.effectiveMode === 'auto_force_loss'
                  ? `${nanhaiDrawControl.autoReason || '短时中奖异常'}。在恢复前，所有新抽奖都会固定未中奖并消耗机会；预计恢复时间：${nanhaiDrawControl.autoPausedUntil ? new Date(nanhaiDrawControl.autoPausedUntil).toLocaleString('zh-CN', { hour12: false }) : '等待系统确认'}`
                  : nanhaiDrawControl.effectiveMode === 'paused'
                    ? '新用户抽奖会收到“活动暂时维护中”，不会生成抽奖记录，也不会消耗抽奖机会。'
                    : nanhaiDrawControl.effectiveMode === 'force_loss'
                      ? '所有新抽奖都会生成未中奖记录并消耗一次机会；已产生的中奖和发放单仍继续处理。'
                      : '按现有概率、库存、预算、IP 上限和自动熔断规则正常抽奖。'}
              />

              <Input.TextArea
                rows={2}
                maxLength={255}
                showCount
                value={nanhaiControlReason}
                onChange={(event) => setNanhaiControlReason(event.target.value)}
                placeholder="暂停或强制未中奖前必须填写原因，操作会写入审计日志"
              />
              <Space wrap>
                <Popconfirm
                  title="确认恢复正常抽奖？"
                  description="恢复后，新用户将重新按概率、库存和预算参与抽奖。"
                  onConfirm={() => handleNanhaiControlAction('resume')}
                >
                  <Button type="primary" disabled={!nanhaiControlLoaded} loading={nanhaiControlSaving}>恢复正常</Button>
                </Popconfirm>
                <Popconfirm
                  title="确认暂停抽奖？"
                  description="暂停期间不会生成抽奖记录，也不会消耗用户机会。"
                  onConfirm={() => handleNanhaiControlAction('pause')}
                >
                  <Button disabled={!nanhaiControlLoaded} loading={nanhaiControlSaving}>暂停且保留机会</Button>
                </Popconfirm>
                <Popconfirm
                  title="确认让所有新抽奖都未中奖？"
                  description="该操作会消耗用户唯一一次抽奖机会，只建议在明确止损时使用。"
                  onConfirm={() => handleNanhaiControlAction('force_loss')}
                >
                  <Button danger disabled={!nanhaiControlLoaded} loading={nanhaiControlSaving}>强制全部未中奖</Button>
                </Popconfirm>
              </Space>

              <Card size="small" type="inner" title="自动熔断参数">
                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  <Space wrap size={20}>
                    <label>
                      <Text strong>启用自动熔断</Text>
                      <div style={{ marginTop: 8 }}>
                        <Switch
                          disabled={!nanhaiControlLoaded}
                          checked={Boolean(nanhaiDrawControl.autoEnabled)}
                          onChange={(autoEnabled) => setNanhaiDrawControl((current) => ({ ...current, autoEnabled }))}
                        />
                      </div>
                    </label>
                    <label>
                      <Text strong>统计窗口（秒）</Text>
                      <div style={{ marginTop: 8 }}>
                        <InputNumber min={60} max={3600} precision={0} value={nanhaiDrawControl.windowSeconds} onChange={(windowSeconds) => setNanhaiDrawControl((current) => ({ ...current, windowSeconds: Number(windowSeconds || 60) }))} />
                      </div>
                    </label>
                    <label>
                      <Text strong>窗口中奖人数上限</Text>
                      <div style={{ marginTop: 8 }}>
                        <InputNumber min={1} max={10000} precision={0} value={nanhaiDrawControl.maxWinCount} onChange={(maxWinCount) => setNanhaiDrawControl((current) => ({ ...current, maxWinCount: Number(maxWinCount || 1) }))} />
                      </div>
                    </label>
                    <label>
                      <Text strong>单 IP 中奖上限</Text>
                      <div style={{ marginTop: 8 }}>
                        <InputNumber min={1} max={1000} precision={0} value={nanhaiDrawControl.maxWinsPerIp} onChange={(maxWinsPerIp) => setNanhaiDrawControl((current) => ({ ...current, maxWinsPerIp: Number(maxWinsPerIp || 1) }))} />
                      </div>
                    </label>
                    <label>
                      <Text strong>窗口中奖金额上限（元）</Text>
                      <div style={{ marginTop: 8 }}>
                        <InputNumber min={0.01} max={5000} precision={2} value={Number(nanhaiDrawControl.maxWinAmountFen || 0) / 100} onChange={(value) => setNanhaiDrawControl((current) => ({ ...current, maxWinAmountFen: Math.round(Number(value || 0.01) * 100) }))} />
                      </div>
                    </label>
                    <label>
                      <Text strong>自动恢复冷却（秒）</Text>
                      <div style={{ marginTop: 8 }}>
                        <InputNumber min={60} max={86400} precision={0} value={nanhaiDrawControl.cooldownSeconds} onChange={(cooldownSeconds) => setNanhaiDrawControl((current) => ({ ...current, cooldownSeconds: Number(cooldownSeconds || 60) }))} />
                      </div>
                    </label>
                  </Space>
                  <Text type="secondary">
                    同一出口网络累计中奖满 {Number(nanhaiDrawControl.maxWinsPerIp || 0)} 人后，该 IP 后续只会未中奖；最近 {nanhaiDrawControl.windowSeconds} 秒已承诺中奖 {Number(nanhaiDrawControl.recentMetrics?.winCount || 0)} 人、{(Number(nanhaiDrawControl.recentMetrics?.winAmountFen || 0) / 100).toFixed(2)} 元。达到自动熔断任一阈值后会切换为全部未中奖并消耗机会；冷却结束后自动恢复。
                  </Text>
                  <Button type="primary" disabled={!nanhaiControlLoaded} loading={nanhaiControlSaving} onClick={handleSaveNanhaiAutoControl}>保存风控参数</Button>
                </Space>
              </Card>

              <Card size="small" type="inner" title={`最近控制记录（累计自动触发 ${Number(nanhaiDrawControl.autoTriggerCount || 0)} 次）`}>
                <Table rowKey="id" columns={nanhaiControlEventColumns} dataSource={nanhaiDrawControl.events || []} pagination={false} size="small" scroll={{ x: 760 }} />
              </Card>
            </Space>
          </Card>
        ) : null}

        {activity.type === 'artist_call_lottery' ? (
          <Card size="small" title="抽奖奖品配置" extra={<Space><Text type={Math.abs(prizeProbability - 100) < 0.001 ? 'success' : 'danger'}>启用概率：{prizeProbability.toFixed(2)}%</Text><Button type="primary" loading={prizeSaving} onClick={handleSavePrizes}>保存奖品</Button></Space>}>
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <Alert type="info" showIcon message="概率与库存独立管理" description="概率决定抽中哪个奖项；数量为可发放上限。谢谢参与也需要配置概率，启用奖项总概率必须为 100%。" />
              <Table rowKey={(item, index) => item.id || `new-${index}`} columns={prizeColumns} dataSource={prizes} pagination={false} size="small" scroll={{ x: 1120 }} />
              <Button onClick={addPrize}>新增奖项</Button>
            </Space>
          </Card>
        ) : null}

        {activity.type === 'nanhai_inspection_challenge' ? (
          <Card
            size="small"
            title="微信红包数量与概率"
            extra={<Space wrap><Text type={nanhaiProbabilityOverLimit ? 'danger' : 'success'}>红包概率 {nanhaiProbability.toFixed(2)}%</Text><Text type={nanhaiProbabilityOverLimit ? 'danger' : 'secondary'}>谢谢参与 {nanhaiMissProbability.toFixed(2)}%</Text><Text type={nanhaiBudgetOverLimit ? 'danger' : 'success'}>本次释放 {nanhaiProposedBudgetYuan.toFixed(2)} / 上限 {nanhaiApprovedLimitYuan.toFixed(2)} 元</Text><Button type="primary" loading={nanhaiPrizeSaving} disabled={nanhaiBudgetOverLimit || nanhaiProbabilityOverLimit} onClick={handleSaveNanhaiPrizes}>保存红包配置</Button></Space>}
          >
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <Alert type={nanhaiBudgetOverLimit || nanhaiProbabilityOverLimit ? 'error' : 'info'} showIcon message="保存库存时自动同步释放预算" description={`红包概率可配置为 0–100%，剩余 ${nanhaiMissProbability.toFixed(2)}% 自动为谢谢参与。红包金额固定；本次库存对应 ${nanhaiProposedBudgetYuan.toFixed(2)} 元，保存后即成为抽奖可消费的硬预算，且永远不能超过 ${nanhaiApprovedLimitYuan.toFixed(2)} 元。当前已支出 ${Number(nanhaiBudget?.spentAmountFen || 0) / 100} 元、预占 ${Number(nanhaiBudget?.reservedAmountFen || 0) / 100} 元。`} />
              <Table rowKey="id" columns={nanhaiPrizeColumns} dataSource={nanhaiPrizes} pagination={false} size="small" scroll={{ x: 720 }} />
            </Space>
          </Card>
        ) : null}

        {activity.type === 'nanhai_inspection_challenge' ? (
          <Card size="small" title="参与数据重置" style={{ borderColor: '#ffccc7' }}>
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <Alert
                type="warning"
                showIcon
                message="仅清除本活动范围内的本地参与、答题、抽奖和商家转账授权记录"
                description="不会影响其他用户或其他项目。若目标范围存在发放中或已成功发放的红包，系统会拒绝清除，避免无法查单或重复发放；删除本地授权记录不会撤回微信侧已经完成的授权。"
              />
              <Space wrap>
                <Input
                  value={nanhaiResetUserId}
                  onChange={(event) => setNanhaiResetUserId(event.target.value.replace(/\D/g, ''))}
                  placeholder="输入指定用户ID"
                  style={{ width: 200 }}
                />
                <Popconfirm
                  title="确认清除该用户的幸福南海数据？"
                  description="将清除该用户的答题、抽奖、本地转账授权与参与记录；其他用户及其他项目不受影响。"
                  okText="确认清除"
                  cancelText="取消"
                  onConfirm={handleResetNanhaiData}
                >
                  <Button danger loading={nanhaiResetting} disabled={!/^[1-9]\d*$/.test(nanhaiResetUserId.trim())}>清除指定用户</Button>
                </Popconfirm>
              </Space>
            </Space>
          </Card>
        ) : null}

        {activity.type === 'nanhai_inspection_challenge' ? (
          <Card size="small" title="广东地区人工放行" style={{ borderColor: '#91caff' }}>
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <Alert
                type="info"
                showIcon
                message="仅在核验用户确属广东省参与者、但 IP 归属地异常时使用"
                description="输入用户ID和核验原因后可一键放行。放行只对该用户、该活动有效；IP仍会继续记录。授权与撤销均写入后台审计日志。"
              />
              <Space wrap align="start">
                <Input
                  value={nanhaiRegionUserId}
                  onChange={(event) => setNanhaiRegionUserId(event.target.value.replace(/\D/g, ''))}
                  placeholder="用户ID"
                  style={{ width: 180 }}
                />
                <Input
                  value={nanhaiRegionReason}
                  onChange={(event) => setNanhaiRegionReason(event.target.value)}
                  placeholder="核验原因，例如：电话确认广东省单位员工"
                  maxLength={255}
                  style={{ width: 300 }}
                />
                <Popconfirm
                  title="确认人工放行该用户？"
                  description="该用户将绕过广东省 IP 限制，但其他风控和抽奖限制仍然有效。"
                  okText="确认放行"
                  cancelText="取消"
                  onConfirm={() => handleNanhaiRegionAccess('allow')}
                >
                  <Button type="primary" loading={nanhaiRegionSaving} disabled={!/^[1-9]\d*$/.test(nanhaiRegionUserId.trim()) || nanhaiRegionReason.trim().length < 2}>一键放行</Button>
                </Popconfirm>
              </Space>
              <Table
                rowKey="userId"
                size="small"
                pagination={false}
                scroll={{ x: 760 }}
                dataSource={nanhaiRegionExemptions}
                columns={[
                  { title: '用户ID', dataIndex: 'userId', width: 130 },
                  { title: '核验原因', dataIndex: 'reason' },
                  { title: '授权时间', dataIndex: 'approvedAt', width: 190 },
                  { title: '操作', width: 120, render: (_, row) => <Popconfirm title="确认撤销该用户的人工放行？" onConfirm={() => handleNanhaiRegionAccess('revoke', row.userId)}><Button danger size="small" loading={nanhaiRegionSaving}>撤销</Button></Popconfirm> },
                ]}
              />
            </Space>
          </Card>
        ) : null}

        {activity.type === 'song_wish_lottery' ? (
          <Card
            size="small"
            title="歌曲许愿开奖配置"
            extra={<Space><Text type="secondary">入池 {songWishResult.entryTotal} 人 · 已中奖 {songWishResult.winnerTotal} 人</Text><Button type="primary" loading={songWishSaving} onClick={handleSaveSongWishResult}>保存配置</Button></Space>}
          >
            <Space direction="vertical" size={16} style={{ width: '100%' }}>
              <Alert type="info" showIcon message="定时公布，手动指定中奖" description="默认公布时间为 7 月 29 日。公布前前台只显示“未开奖”，不会泄露已指定的中奖结果；公布后未被指定的入池用户自动显示“未中奖”。" />
              <label className="admin-field-block">
                <Text strong>开奖公布时间（北京时间）</Text>
                <Input type="datetime-local" value={songWishResult.publishAt} onChange={(event) => setSongWishResult((current) => ({ ...current, publishAt: event.target.value }))} style={{ maxWidth: 260, marginTop: 8 }} />
              </label>
              <Table rowKey={(item, index) => item.id || `song-wish-prize-${index}`} columns={songWishPrizeColumns} dataSource={songWishResult.prizes} pagination={false} size="small" scroll={{ x: 1080 }} />
              <Button onClick={addSongWishPrize}>新增奖项</Button>
              <Alert type="warning" showIcon message="批量手动开奖" description="请先保存奖项配置。把甲方随机抽取的 OpenID 或用户ID 粘贴到下方，支持换行、逗号或空格分隔；系统会自动跳过未入池、重复中奖和名额已满的用户。" />
              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                <Select value={manualPrizeId || undefined} placeholder="选择要发放的奖项" onChange={setManualPrizeId} options={songWishResult.prizes.filter((item) => item.enabled && Number(item.remainingCount || item.quantity || 0) > 0).map((item) => ({ value: item.id, label: `${item.prizeLevel} · ${item.prizeName}（剩余 ${item.remainingCount ?? item.quantity}）` }))} style={{ maxWidth: 420 }} />
                <Input.TextArea value={manualTargets} onChange={(event) => setManualTargets(event.target.value)} rows={5} placeholder="粘贴 OpenID 或用户ID，一行一个；也支持逗号、空格分隔" />
                <Button type="primary" loading={manualDrawing} onClick={handleManualDraw}>批量指定中奖用户</Button>
              </Space>
              <div className="admin-page-head" style={{ marginTop: 8 }}>
                <div>
                  <Text strong>已指定中奖名单</Text>
                  <Text type="secondary" style={{ marginLeft: 8 }}>撤销或清空会自动回补对应奖项名额</Text>
                </div>
                <Popconfirm
                  title={`确认清空全部 ${songWishResult.winnerTotal} 条中奖记录？`}
                  description="清空后所有用户恢复为未中奖，奖项名额会全部回补。"
                  disabled={!songWishResult.winnerTotal}
                  onConfirm={handleClearSongWishWinners}
                >
                  <Button danger disabled={!songWishResult.winnerTotal} loading={clearingDraws}>清空中奖名单</Button>
                </Popconfirm>
              </div>
              <Table rowKey="id" columns={songWishWinnerColumns} dataSource={songWishResult.winners} pagination={songWishResult.winnerTotal > 500 ? { pageSize: 50 } : false} size="small" scroll={{ x: 1000 }} />
            </Space>
          </Card>
        ) : null}
      </Space>
    </Card>
  )
}

function toDateTimeInput(value) {
  return String(value || '').replace(' ', 'T').slice(0, 16) || '2026-07-29T00:00'
}

function toOptionalDateTimeInput(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}

function toOptionalDateTimeISOString(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function getNanshaVideoContentType(file) {
  const name = String(file?.name || '').toLowerCase()
  if (name.endsWith('.mp4')) return 'video/mp4'
  if (name.endsWith('.mov')) return 'video/quicktime'
  if (name.endsWith('.webm')) return 'video/webm'
  return ''
}

function formatNanshaVideoSize(size) {
  const value = Number(size) || 0
  if (value >= 1024 * 1024 * 1024) return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`
  return `${Math.max(value / (1024 * 1024), 0).toFixed(1)} MB`
}
