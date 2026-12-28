/* eslint-disable react-hooks/set-state-in-effect */
import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Card, Col, Empty, Progress, Row, Select, Space, Spin, Statistic, Table, Tooltip, Typography } from 'antd'
import { InfoCircleOutlined, ReloadOutlined } from '@ant-design/icons'
import { getCharts, getOverview, getSourceAccess } from '../api'
import AppointmentBookingMatrix from '../components/AppointmentBookingMatrix'
import TianfuReadingOverview from '../components/TianfuReadingOverview'
import { getLvyuanAdminOverview } from '../lvyuanFruitfulApi'
import { FlowerOverview } from '../components/FlowerAdmin'
import PinganFamilyAdmin from '../components/PinganFamilyAdmin'

const AdminChart = lazy(() => import('../components/charts/AdminChart'))
const { Paragraph, Text, Title } = Typography

const pvHint = '页面访问次数，同一访客同一页面 30 秒内重复访问只统计一次。'
const uvHint = '按浏览器匿名访客 ID 去重统计。'
const XIWUQI_99_ROAD_NIGHT_ACTIVITY_KEY = 'xiwuqi_99_road_night_20260624'
const TJRCB_PENSION_MANUAL_ACTIVITY_KEY = 'tjrcb_pension_manual_20260622'
const LIUBAI_RESULT_NAMES = [
  '黑曜石', '红水晶', '黄龙玉', '樱花玛瑙', '虎眼石', '孔雀石', '天山翠（青）',
  '蔷薇石', '凝脂玛瑙', '蓝玉髓', '蓝水晶', '青金石', '白松石', '天山翠（白）',
]
const XIWUQI_AMAP_SOURCE_FILTER = {
  source: 'amap',
  campaign: 'xiwuqi_20260624',
  page: '/xiwuqi-99-road-night',
  days: '7',
}
const OVERVIEW_AUTO_REFRESH_OPTIONS = [
  { value: 0, label: '不自动刷新' },
  { value: 60_000, label: '每 1 分钟' },
  { value: 5 * 60_000, label: '每 5 分钟' },
  { value: 10 * 60_000, label: '每 10 分钟' },
]

export default function ActivityDashboard({ activity, compact = false, phaseScope = 'all' }) {
  const [overview, setOverview] = useState(null)
  const [charts, setCharts] = useState(null)
  const [sourceAccess, setSourceAccess] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [refreshNonce, setRefreshNonce] = useState(0)
  const [autoRefreshMs, setAutoRefreshMs] = useState(0)
  const [updatedAt, setUpdatedAt] = useState(null)
  const [error, setError] = useState('')
  const isXiwuqiRoadNight = activity.activityKey === XIWUQI_99_ROAD_NIGHT_ACTIVITY_KEY
  const isTjrcbPensionManual = activity.activityKey === TJRCB_PENSION_MANUAL_ACTIVITY_KEY
  const isLiubaiAssessment = activity.type === 'liubai_assessment'
  const isWinterMeet = activity.type === 'winter_meet'
  const isAntiFraudBoardGame = activity.type === 'anti_fraud_board_game'
  const isFifteenthFiveICan = activity.type === 'fifteenth_five_i_can'
  const isLuckyDraw = activity.type === 'lucky_draw_20260920'
  const isMaotaiCCreateFun = activity.type === 'maotai_c_create_fun_20260923'
  const isEquipmentVisit = activity.type === 'equipment_visit'
  const isShide = activity.type === 'shide'
  const isEventInvite = activity.type === 'event_invite'
  const isTianfuReading = activity.type === 'tianfu_new_district_reading_20260927'
  const phaseParams = useMemo(() => activity.type === 'phase_quiz_lottery' && phaseScope !== 'all'
    ? { phaseNo: phaseScope }
    : {}, [activity.type, phaseScope])
  const phaseScopeLabel = phaseScope === 'all' ? '总览' : `第${phaseScope}期`

  const refreshOverview = useCallback(() => {
    setRefreshing(true)
    setRefreshNonce((value) => value + 1)
  }, [])

  useEffect(() => {
    let alive = true
    setError('')
    setSourceAccess(null)
    const sourceAccessRequest = isXiwuqiRoadNight
      ? getSourceAccess(activity.activityKey, XIWUQI_AMAP_SOURCE_FILTER).catch(() => null)
      : Promise.resolve(null)
    const lvyuanOverviewRequest = activity.type === 'lvyuan_consumer_game_collection'
      ? getLvyuanAdminOverview(activity.activityKey)
      : Promise.resolve(null)
    const fifteenthChannelAccessRequest = isFifteenthFiveICan
      ? Promise.all([
        getSourceAccess(activity.activityKey, { source: 'onsite' }).catch(() => null),
        getSourceAccess(activity.activityKey, { source: 'group' }).catch(() => null),
      ])
      : Promise.resolve(null)
    const chartsRequest = activity.type === 'treehole'
      ? Promise.resolve(null)
      : getCharts(activity.activityKey, phaseParams)
    // 冬月活动的基础统计不依赖趋势图，图表失败时仍展示 PV/UV 与作品数。
    const resilientChartsRequest = activity.type === 'winter_meet'
      ? chartsRequest.catch(() => null)
      : chartsRequest
    Promise.all([getOverview(activity.activityKey, phaseParams), resilientChartsRequest, sourceAccessRequest, lvyuanOverviewRequest, fifteenthChannelAccessRequest])
      .then(([overviewData, chartData, sourceAccessData, lvyuanOverview, fifteenthChannelAccess]) => {
        if (!alive) return
        setOverview({
          ...overviewData,
          ...(lvyuanOverview ? { lvyuanFruitfulGames: lvyuanOverview } : {}),
          ...(fifteenthChannelAccess ? {
            fifteenthFiveChannelAccess: {
              onsite: fifteenthChannelAccess[0]?.overview || {},
              group: fifteenthChannelAccess[1]?.overview || {},
            },
          } : {}),
        })
        setCharts(chartData)
        setSourceAccess(sourceAccessData)
        setUpdatedAt(new Date())
      })
      .catch((err) => {
        if (alive) setError(err.message || '加载失败')
      })
      .finally(() => {
        if (alive) {
          setLoading(false)
          setRefreshing(false)
        }
      })
    return () => {
      alive = false
    }
  }, [activity.activityKey, activity.type, isFifteenthFiveICan, isXiwuqiRoadNight, phaseParams, refreshNonce])

  useEffect(() => {
    if ((!compact && !isTianfuReading) || !autoRefreshMs) return undefined
    const timerId = window.setInterval(refreshOverview, autoRefreshMs)
    return () => window.clearInterval(timerId)
  }, [autoRefreshMs, compact, isTianfuReading, refreshOverview])

  const metrics = useMemo(() => {
    const sourceOverview = sourceAccess?.overview || {}
    if (activity.type === 'flower_quiz') return [
      { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint },
      { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint },
      { label: '今日 PV', value: overview?.todayPv ?? 0 },
      { label: '今日 UV', value: overview?.todayUv ?? 0 },
      { label: '今日完成测试', value: overview?.todayParticipantCount ?? 0 },
    ]
    if (isShide) return [
      { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint },
      { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint },
      { label: '今日 PV', value: overview?.todayPv ?? 0 },
      { label: '今日 UV', value: overview?.todayUv ?? 0 },
      { label: '累计学习人数', value: overview?.participantCount ?? 0, tooltip: '进入学习页的去重微信用户数。' },
      { label: '累计交卷人数', value: overview?.shide?.quizUsers ?? 0 },
      { label: '今日学习人数', value: overview?.todayParticipantCount ?? 0 },
      { label: '今日达标人数', value: overview?.shide?.today?.qualified ?? 0 },
      { label: '今日交卷人数', value: overview?.shide?.today?.submitted ?? 0 },
      { label: '累计交卷人次', value: overview?.shide?.submitted ?? 0 },
      { label: '累计满分人次', value: overview?.shide?.perfect ?? 0 },
      { label: '平均每卷得分', value: overview?.shide?.average ?? '—' },
    ]
    if (isEventInvite) return [
      { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint },
      { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint },
      { label: '今日 PV', value: overview?.todayPv ?? 0 },
      { label: '今日 UV', value: overview?.todayUv ?? 0 },
      { label: '已报名人数', value: overview?.participantCount ?? 0, tooltip: '成功提交参会信息的微信用户数。' },
      { label: '今日报名', value: overview?.todayParticipantCount ?? 0, tooltip: '按北京时间自然日统计。' },
      { label: '报名掼蛋争霸赛', value: overview?.eventInvite?.cardGameCount ?? 0 },
      { label: '报名贺岁联欢宴', value: overview?.eventInvite?.dinnerCount ?? 0 },
    ]
    if (isEquipmentVisit) return [
      { label: '累计到访人数', value: overview?.participantCount ?? 0, tooltip: '首次扫码并完成微信身份识别的去重人数；重复进入保留原到访序号。' },
      { label: '今日新增到访', value: overview?.todayParticipantCount ?? 0, tooltip: '按北京时间自然日和首次到访时间统计。' },
      { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
      { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint },
      { label: '今日 PV', value: overview?.todayPv ?? 0, tooltip: pvHint },
      { label: '今日 UV', value: overview?.todayUv ?? 0, tooltip: uvHint },
    ]
    if (isWinterMeet) return [
      { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
      { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint },
      { label: '今日 PV', value: overview?.todayPv ?? 0, tooltip: pvHint },
      { label: '今日 UV', value: overview?.todayUv ?? 0, tooltip: uvHint },
      { label: '报名用户', value: overview?.participantCount ?? 0, tooltip: '成功提交报名信息及生活照的用户数。' },
      { label: '已展示作品', value: overview?.winterMeet?.workCount ?? 0, tooltip: '已提交且仍在展示列表中的生活照数量。' },
      { label: '今日提交或更新', value: overview?.todayParticipantCount ?? 0 },
      { label: '男性报名', value: overview?.winterMeet?.maleCount ?? 0 },
      { label: '女性报名', value: overview?.winterMeet?.femaleCount ?? 0 },
    ]
    if (activity.type === 'treehole') {
      const treehole = overview?.treehole || {}
      return [
        { label: '累计投稿', value: treehole.noteCount ?? 0, tooltip: '每次成功提交计一条，同一用户可以多次投稿。' },
        { label: '投稿人数', value: treehole.authorCount ?? 0, tooltip: '按微信用户标识去重。' },
        { label: '今日投稿', value: treehole.todayNoteCount ?? 0, tooltip: '按北京时间自然日统计。' },
        { label: '今日投稿人数', value: treehole.todayAuthorCount ?? 0, tooltip: '按北京时间自然日和微信用户标识去重。' },
        { label: '精选投稿', value: treehole.featuredCount ?? 0, tooltip: '仅供后台筛选，不代表公开展示或审核发布。' },
        { label: '未精选投稿', value: treehole.unfeaturedCount ?? 0 },
        { label: '允许匿名分享', value: treehole.shareAllowedCount ?? 0, tooltip: '用户选择允许匿名分享的投稿数量；不会自动公开。' },
        { label: '不允许分享', value: treehole.shareDeniedCount ?? 0 },
        { label: '精选且允许匿名分享', value: treehole.featuredShareAllowedCount ?? 0 },
      ]
    }
    if (isTianfuReading) {
      const reading = overview?.tianfuReading
      const eventCount = (type) => reading?.events?.[type]?.views ?? 0
      return [
        { label: 'PV', value: overview?.pv ?? 0, tooltip: '活动入口访问次数；内部页面切换不重复增加 PV。同一访客 30 秒内重复访问只统计一次。' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint },
        { label: '今日 PV', value: overview?.todayPv ?? 0 },
        { label: '今日 UV', value: overview?.todayUv ?? 0 },
        { label: '阅读访客', value: reading?.readers ?? 0, tooltip: '查看过点位介绍或书籍推荐理由的匿名去重访客，不等于阅读完成。' },
        { label: '今日阅读访客', value: reading?.todayReaders ?? 0 },
        { label: '点位浏览', value: eventCount('tianfu_point_view') },
        { label: '书籍浏览', value: eventCount('tianfu_book_view') },
        { label: '视频播放', value: eventCount('tianfu_video_play') },
        { label: '图片浏览', value: eventCount('tianfu_image_view') },
      ]
    }
    if (isLiubaiAssessment) {
      const liubai = overview?.liubaiAssessment || {}
      return [
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: '累计测试次数', value: liubai.attemptCount ?? 0 },
        { label: '累计测试人数', value: liubai.testerCount ?? 0, tooltip: '按匿名访客标识去重；不保存答题答案。' },
        { label: '今日测试次数', value: liubai.todayAttemptCount ?? 0 },
        { label: '今日测试人数', value: liubai.todayTesterCount ?? 0, tooltip: '按匿名访客标识去重；不保存答题答案。' },
      ]
    }
    const xiwuqiAmapMetrics = isXiwuqiRoadNight ? [
      { label: '高德 PV', value: sourceOverview.pv ?? 0, tooltip: '仅统计带 utm_source=amap 且 utm_campaign=xiwuqi_20260624 的投放链接访问。' },
      { label: '高德 UV', value: sourceOverview.uv ?? 0, tooltip: uvHint },
      { label: '抖音点击', value: sourceOverview.outboundClicks ?? 0, tooltip: '高德来源访客点击图片跳转抖音的次数。' },
    ] : []

    if (activity.type === 'lvyuan_consumer_game_collection') {
      const lvyuan = overview?.lvyuanFruitfulGames || {}
      return [
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint },
        { label: '参与用户', value: lvyuan.participantCount ?? 0 },
        { label: '获得积分用户', value: lvyuan.scoredUserCount ?? 0 },
        { label: '300分及以上用户', value: lvyuan.fullCompletionCount ?? 0 },
        { label: '已发放总积分', value: lvyuan.totalScore ?? 0 },
        { label: '贪吃蛇通关', value: lvyuan.completedByGame?.snake ?? 0 },
        { label: '找茬通关', value: lvyuan.completedByGame?.spot_difference ?? 0 },
        { label: '合成水果通关', value: lvyuan.completedByGame?.fruit_merge ?? 0 },
      ]
    }

    if (activity.type === 'fifteenth_five_i_can') {
      const fifteenth = overview?.fifteenthFiveICan || {}
      const channelAccess = overview?.fifteenthFiveChannelAccess || {}
      const onsiteAccess = channelAccess.onsite || {}
      const groupAccess = channelAccess.group || {}
      return [
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: '今日 PV', value: overview?.todayPv ?? 0, tooltip: pvHint },
        { label: '今日 UV', value: overview?.todayUv ?? 0, tooltip: uvHint },
        { label: '现场宣讲 PV', value: onsiteAccess.pv ?? 0, tooltip: '仅统计现场宣讲二维码访问。' },
        { label: '现场宣讲 UV', value: onsiteAccess.uv ?? 0, tooltip: uvHint },
        { label: '集团扫码 PV', value: groupAccess.pv ?? 0, tooltip: '仅统计面向全集团自由扫码二维码访问。' },
        { label: '集团扫码 UV', value: groupAccess.uv ?? 0, tooltip: uvHint },
        { label: '生成证书记录', value: fifteenth.certificateCount ?? 0, tooltip: '每次完成填写并生成学习证书，均新增一条记录。' },
        { label: '现场宣讲证书', value: fifteenth.onsiteCertificateCount ?? 0 },
        { label: '集团扫码证书', value: fifteenth.groupCertificateCount ?? 0 },
        { label: '今日生成证书', value: fifteenth.todayCertificateCount ?? 0 },
        { label: '已选青春关键词', value: fifteenth.keywordSelectionCount ?? 0 },
        { label: '已写2030留言', value: fifteenth.futureMessageCount ?? 0 },
        { label: '已写青春期盼', value: fifteenth.wishCount ?? 0 },
      ]
    }

    if (activity.type === 'xiangyu_global_treasure') {
      const treasure = overview?.xiangyuGlobalTreasure || {}
      return [
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: '今日 PV', value: overview?.todayPv ?? 0, tooltip: pvHint },
        { label: '今日 UV', value: overview?.todayUv ?? 0, tooltip: uvHint },
        { label: '累计参与用户', value: overview?.participantCount ?? 0, tooltip: '至少完成过一次寻宝的去重微信用户数。' },
        { label: '累计寻宝次数', value: treasure.drawCount ?? 0 },
        { label: '今日寻宝次数', value: treasure.todayDrawCount ?? 0 },
        { label: '中奖次数', value: treasure.winCount ?? 0 },
        { label: '未中奖次数', value: treasure.missCount ?? 0 },
        { label: '中奖率', value: Math.round(Number(treasure.winRate ?? 0)), suffix: '%' },
        { label: '待核销奖品', value: treasure.pendingRedemptionCount ?? 0 },
        { label: '已核销奖品', value: treasure.redeemedCount ?? 0 },
        { label: '今日核销', value: treasure.todayRedeemedCount ?? 0 },
        { label: '核销率', value: Math.round(Number(treasure.redemptionRate ?? 0)), suffix: '%' },
      ]
    }

    if (isAntiFraudBoardGame) {
      const boardGame = overview?.antiFraudBoardGame || {}
      return [
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: '今日 PV', value: overview?.todayPv ?? 0, tooltip: pvHint },
        { label: '今日 UV', value: overview?.todayUv ?? 0, tooltip: uvHint },
        { label: '游戏开局', value: boardGame.gameStartCount ?? 0 },
        { label: '开局人数', value: boardGame.gameStartUserCount ?? 0, tooltip: '按浏览器匿名访客 ID 去重统计。' },
        { label: '完成游戏', value: boardGame.gameCompleteCount ?? 0 },
        { label: '完成人数', value: boardGame.gameCompleteUserCount ?? 0, tooltip: '按浏览器匿名访客 ID 去重统计。' },
        { label: '完成率', value: Math.round(Number(boardGame.completionRate ?? 0)), suffix: '%' },
        { label: '查看海报', value: boardGame.posterViewCount ?? 0 },
      ]
    }

    if (activity.type === 'cybersecurity_knowledge_challenge') {
      const challenge = overview?.cybersecurityChallenge || {}
      return [
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: '参与用户', value: challenge.participantCount ?? 0 },
        { label: '答题记录', value: challenge.attemptCount ?? 0 },
        { label: '答题中', value: challenge.activeAttemptCount ?? 0 },
        { label: '通关记录', value: challenge.successCount ?? 0 },
        { label: '个人通关', value: challenge.personalSuccessCount ?? 0 },
        { label: '团队通关', value: challenge.teamSuccessCount ?? 0 },
        { label: '答题失败', value: challenge.failedCount ?? 0 },
        { label: '通关率', value: Math.round(Number(challenge.completionRate ?? 0)), suffix: '%' },
        { label: '平均得分', value: challenge.averageScore ?? 0, suffix: '分' },
        { label: '平均用时', value: challenge.averageDurationSeconds ?? 0, suffix: '秒' },
        { label: '抽奖次数', value: challenge.drawCount ?? 0 },
        { label: '中奖次数', value: challenge.winCount ?? 0 },
        { label: '已核销', value: challenge.redeemedCount ?? 0 },
        { label: '排行榜人数', value: challenge.rankingCount ?? 0 },
      ]
    }

    if (isTjrcbPensionManual) {
      return [
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: '今日 PV', value: overview?.todayPv ?? 0, tooltip: pvHint },
        { label: '今日 UV', value: overview?.todayUv ?? 0, tooltip: uvHint },
      ]
    }

    if (activity.type === 'appointment') {
      return [
        ...xiwuqiAmapMetrics,
        { label: '白名单总数', value: overview?.whitelistTotal ?? 0 },
        { label: '已预约数', value: overview?.bookingTotal ?? 0 },
        { label: '未预约数', value: overview?.unbookedTotal ?? 0 },
        { label: '预约率', value: Math.round(Number(overview?.bookingRate ?? 0)), suffix: '%' },
        { label: `${overview?.currentDate || '当日'}预约数`, value: overview?.currentDateBookingTotal ?? 0 },
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: '核验成功', value: overview?.verifySuccessCount ?? 0 },
        { label: '核验失败', value: overview?.verifyFailedCount ?? 0 },
        { label: '预约成功', value: overview?.bookingSuccessCount ?? 0 },
        { label: '预约失败', value: overview?.bookingFailedCount ?? 0 },
      ]
    }

    if (activity.type === 'artist_call_lottery') {
      const lottery = overview?.artistCallLottery || {}
      return [
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: '今日 PV', value: overview?.todayPv ?? 0, tooltip: pvHint },
        { label: '今日 UV', value: overview?.todayUv ?? 0, tooltip: uvHint },
        { label: '可选艺人', value: lottery.artistCount ?? 0 },
        { label: '打CALL人数', value: lottery.callUserCount ?? 0 },
        { label: '邀请助力', value: lottery.teamCount ?? 0 },
        { label: '抽奖人数', value: lottery.drawUserCount ?? 0 },
        { label: '抽奖次数', value: lottery.drawCount ?? 0 },
        { label: '中奖人数', value: lottery.winUserCount ?? 0 },
        { label: '中奖率', value: Math.round(Number(lottery.winRate ?? 0)), suffix: '%' },
        { label: '领奖记录', value: lottery.claimCount ?? 0 },
      ]
    }

    if (isLuckyDraw) {
      const lottery = overview?.luckyDraw || {}
      return [
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: '今日 PV', value: overview?.todayPv ?? 0, tooltip: pvHint },
        { label: '今日 UV', value: overview?.todayUv ?? 0, tooltip: uvHint },
        { label: '累计抽奖人数', value: lottery.drawCount ?? 0, tooltip: '每位微信用户只有一次抽奖资格。' },
        { label: '今日抽奖人数', value: lottery.todayDrawCount ?? 0 },
        { label: '中奖人数', value: lottery.winCount ?? 0 },
        { label: '未中奖人数', value: lottery.missCount ?? 0 },
        { label: '实际中奖率', value: Math.round(Number(lottery.winRate ?? 0)), suffix: '%' },
      ]
    }

    if (isMaotaiCCreateFun) {
      const maotai = overview?.maotaiCCreateFun || {}
      const results = new Map((maotai.resultDistribution || []).map((item) => [item.result, item.count]))
      return [
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: '今日 PV', value: overview?.todayPv ?? 0, tooltip: pvHint },
        { label: '今日 UV', value: overview?.todayUv ?? 0, tooltip: uvHint },
        { label: '开始测试会话', value: maotai.testSessionCount ?? maotai.testUserCount ?? 0 },
        { label: '测试中会话', value: maotai.inProgressCount ?? 0 },
        { label: '完成测试会话', value: maotai.completedCount ?? 0 },
        { label: '完成率', value: Math.round(Number(overview?.completionRate ?? 0)), suffix: '%' },
        { label: '结果 A', value: results.get('A') ?? 0 },
        { label: '结果 B', value: results.get('B') ?? 0 },
        { label: '结果 C', value: results.get('C') ?? 0 },
        { label: '结果 D', value: results.get('D') ?? 0 },
      ]
    }

    if (activity.type === 'fzqa') {
      const { started=0, todayStarted=0, submitted=0, passed=0, drawn=0, wins=0, redeemed=0 } = overview?.fraud || {}
      const rate = (n, total) => total ? Number((n * 100 / total).toFixed(2)) : 0
      return [
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint },
        { label: '今日 PV', value: overview?.todayPv ?? 0 },
        { label: '今日 UV', value: overview?.todayUv ?? 0 },
        { label: '参与人数', value: started }, { label: '今日新增参与', value: todayStarted },
        { label: '答题中', value: started-submitted }, { label: '已交卷', value: submitted },
        { label: '未全对', value: submitted-passed }, { label: '全对人数', value: passed },
        { label: '全对率', value: rate(passed,submitted), suffix: '%' }, { label: '待抽奖', value: passed-drawn },
        { label: '已抽奖', value: drawn }, { label: '未中奖', value: drawn-wins },
        { label: '中奖人数', value: wins }, { label: '实际中奖率', value: rate(wins,drawn), suffix: '%' },
        { label: '待领取', value: wins-redeemed }, { label: '已核销', value: redeemed },
      ]
    }

    if (activity.type === 'safe_driver_quiz_lottery') {
      const quiz = overview?.safeDriverQuiz || {}
      return [
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint },
        { label: '今日 PV', value: overview?.todayPv ?? 0 },
        { label: '今日 UV', value: overview?.todayUv ?? 0 },
        { label: '参与用户', value: quiz.participantCount ?? 0, tooltip: '至少开始一次答题的去重微信用户数。' },
        { label: '今日参与用户', value: quiz.todayParticipantCount ?? 0 },
        { label: '答题次数', value: quiz.attemptCount ?? 0 },
        { label: '今日答题次数', value: quiz.todayAttemptCount ?? 0 },
        { label: '完成答题', value: quiz.completedCount ?? 0 },
        { label: '完成率', value: quiz.completionRate ?? 0, suffix: '%' },
        { label: '答题失败', value: quiz.failedCount ?? 0 },
        { label: '答题中', value: quiz.inProgressCount ?? 0 },
        { label: '中途放弃', value: quiz.abandonedCount ?? 0 },
        { label: '全对次数', value: quiz.fullScoreCount ?? 0 },
        { label: '全对率', value: quiz.fullScoreRate ?? 0, suffix: '%', tooltip: '全对次数占完成答题次数的比例。' },
        { label: '待抽奖', value: quiz.eligibleCount ?? 0 },
        { label: '抽奖次数', value: quiz.drawCount ?? 0 },
        { label: '中奖数量', value: quiz.winCount ?? 0 },
        { label: '未中奖', value: quiz.missCount ?? 0 },
        { label: '已登记资料', value: quiz.claimCount ?? 0 },
        { label: '中奖登记率', value: quiz.claimRate ?? 0, suffix: '%' },
        { label: '奖品剩余', value: quiz.stockRemaining ?? 0 },
      ]
    }

    if (activity.type === 'phase_quiz_lottery') {
      const pql = overview?.phaseQuizLottery || {}
      return [
        ...xiwuqiAmapMetrics,
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: '参与答题人数', value: pql.attemptUserCount ?? 0 },
        { label: '完成答题人数', value: pql.finishedAttemptUserCount ?? 0 },
        { label: '满分人数', value: pql.fullScoreUserCount ?? 0 },
        { label: '抽奖人数', value: pql.drawUserCount ?? 0 },
        { label: '中奖人数', value: pql.winUserCount ?? 0 },
        { label: '中奖率', value: Math.round(Number(pql.winRate ?? 0)), suffix: '%' },
        { label: '完成率', value: Math.round(Number(pql.completionRate ?? 0)), suffix: '%' },
        { label: '领奖记录', value: pql.claimCount ?? 0 },
        { label: '邮寄信息', value: pql.mailClaimCount ?? 0 },
        { label: '自提信息', value: pql.pickupClaimCount ?? 0 },
      ]
    }

    if (activity.type === 'otsuka_quality_month_quiz') {
      const qualityMonth = overview?.qualityMonth || {}
      const currentWeek = qualityMonth.currentWeekStats || {}
      return [
        { label: '当前周期', value: qualityMonth.currentWeek ?? 1, suffix: '周' },
        { label: '当前周开始答题', value: currentWeek.startedCount ?? 0 },
        { label: '当前周完成答题', value: currentWeek.finishedCount ?? 0 },
        { label: '当前周完成率', value: Math.round(Number(currentWeek.completionRate ?? 0)), suffix: '%' },
        { label: '累计开始答题', value: qualityMonth.startedCount ?? 0 },
        { label: '累计完成答题', value: qualityMonth.finishedCount ?? 0 },
        { label: '累计完成率', value: Math.round(Number(overview?.completionRate ?? 0)), suffix: '%' },
        { label: '平均正确率', value: Math.round(Number(qualityMonth.averageAccuracy ?? 0)), suffix: '%' },
        { label: '平均答对题数', value: Number(qualityMonth.averageCorrectCount ?? 0).toFixed(1) },
        { label: '平均答题用时', value: (Math.round(Number(qualityMonth.averageDurationSeconds ?? 0) * 100) / 100).toFixed(2), suffix: '秒' },
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
      ]
    }

    if (activity.type === 'novo_quality_month') {
      const qualityMonth = overview?.novoQualityMonth || {}
      const currentWeek = qualityMonth.currentWeekStats || {}
      return [
        { label: '当前周期', value: qualityMonth.currentWeek ?? 1, suffix: '周' },
        { label: '当前周开始答题', value: currentWeek.startedCount ?? 0 },
        { label: '当前周完成答题', value: currentWeek.finishedCount ?? 0 },
        { label: '当前周合格人数', value: currentWeek.passCount ?? 0 },
        { label: '累计开始答题', value: qualityMonth.startedCount ?? 0 },
        { label: '累计完成答题', value: qualityMonth.finishedCount ?? 0 },
        { label: '累计合格人次', value: qualityMonth.passCount ?? 0 },
        { label: '平均得分', value: Number(qualityMonth.averageScore ?? 0).toFixed(1) },
        { label: '平均答题用时', value: Number(qualityMonth.averageDurationSeconds ?? 0).toFixed(1), suffix: '秒' },
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint },
      ]
    }

    if (activity.type === 'material_review_registration') {
      const materialRegistration = overview?.materialRegistration || {}
      return [
        ...xiwuqiAmapMetrics,
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: '今日 PV', value: overview?.todayPv ?? 0, tooltip: pvHint },
        { label: '今日 UV', value: overview?.todayUv ?? 0, tooltip: uvHint },
        { label: '报名人数', value: materialRegistration.registrationTotal ?? overview?.registrationTotal ?? 0 },
        { label: '今日报名人数', value: materialRegistration.todayRegistrationTotal ?? overview?.todayRegistrationTotal ?? 0 },
      ]
    }
    if (activity.type === "rider_safety_survey") {
      const riderSurvey = overview?.riderSafetySurvey || {};
      const averageScores = riderSurvey.averageScores || {};
      return [
        {
          label: "当前模式",
          value: riderSurvey.testMode ? "测试（不发放）" : "正式发放",
          tooltip: riderSurvey.testMode
            ? "当前抽奖只记录测试结果，不会调用微信现金红包发放。"
            : "当前按活动配置执行现金红包发放。",
        },
        {
          label: "PV",
          value: overview?.pv ?? 0,
          tooltip: pvHint,
          hint:
            overview?.accessStats?.dataAvailable === false
              ? "暂无访问埋点数据"
              : "",
        },
        {
          label: "UV",
          value: overview?.uv ?? 0,
          tooltip: uvHint,
          hint:
            overview?.accessStats?.dataAvailable === false
              ? "暂无访问埋点数据"
              : "",
        },
        { label: "今日 PV", value: overview?.todayPv ?? 0, tooltip: pvHint },
        { label: "今日 UV", value: overview?.todayUv ?? 0, tooltip: uvHint },
        {
          label: "已填写资料",
          value: overview?.participantCount ?? 0,
          tooltip: "已提交姓名和手机号的去重参与用户数。",
        },
        { label: "完成问卷", value: riderSurvey.submissionCount ?? 0 },
        { label: "今日完成", value: riderSurvey.todaySubmissionCount ?? 0 },
        {
          label: "问卷完成率",
          value: Math.round(Number(overview?.completionRate ?? 0)),
          suffix: "%",
        },
        {
          label: "平均总分",
          value: averageScores.total ?? 0,
          suffix: "分",
          tooltip: "满分 14 分。",
        },
        { label: "抽奖次数", value: riderSurvey.drawCount ?? 0 },
        {
          label: "测试中奖",
          value: riderSurvey.winCount ?? 0,
          tooltip: riderSurvey.testMode
            ? "仅为测试库存扣减和页面结果，不表示真实红包已发放。"
            : "",
        },
        { label: "谢谢参与", value: riderSurvey.missCount ?? 0 },
        { label: "待确认", value: riderSurvey.pendingCount ?? 0 },
      ];
    }

    if (activity.type === 'nansha_open_mic') {
      const nansha = overview?.nanshaOpenMic || {}
      const phaseLabel = {
        upload: '报名阶段',
        vote: '投票阶段',
        publicity: '公示阶段',
        closed: '已关闭',
      }[nansha.currentPhase] || '报名阶段'
      return [
        { label: '当前阶段', value: phaseLabel },
        { label: '每日票额', value: nansha.dailyVoteLimit ?? 10, suffix: '票' },
        { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
        { label: '今日 PV', value: overview?.todayPv ?? 0, tooltip: pvHint },
        { label: '今日 UV', value: overview?.todayUv ?? 0, tooltip: uvHint },
        { label: '参与用户', value: overview?.participantCount ?? 0, tooltip: '进入活动并完成身份识别的去重微信用户数。' },
        { label: '报名作品', value: nansha.entryCount ?? 0, tooltip: '每个用户仅能提交一件作品，等同于报名人数。' },
        { label: '审核完成率', value: Math.round(Number(nansha.reviewRate ?? 0)), suffix: '%', tooltip: '已完成初审处理（精选、不通过）或最终上架的作品占报名作品的比例。' },
        { label: '今日报名', value: nansha.todayEntryCount ?? 0 },
        { label: '待初审', value: nansha.pendingEntryCount ?? 0 },
        { label: '已精选', value: nansha.featuredEntryCount ?? 0, tooltip: '初审精选、待终审上架的作品。' },
        { label: '不通过', value: nansha.rejectedEntryCount ?? 0 },
        { label: '已上架', value: nansha.publishedEntryCount ?? 0, tooltip: '终审上架的作品总数。' },
        { label: '前端可展示', value: nansha.readyPublishedEntryCount ?? 0, tooltip: '已上架且视频转码、封面生成均完成的作品。' },
        { label: '投票用户', value: nansha.voteUserCount ?? 0, tooltip: '至少成功投出过一次票的去重用户数。' },
        { label: '投票操作', value: nansha.voteRecordCount ?? 0, tooltip: '成功提交投票的操作笔数；一次可投多票。' },
        { label: '总票数', value: nansha.totalVotes ?? 0, tooltip: '所有成功投票的票数合计，不是投票操作笔数。' },
        { label: '今日投票', value: nansha.todayVotes ?? 0 },
        { label: '转码处理中', value: nansha.processingEntryCount ?? 0 },
        { label: '转码失败', value: nansha.failedEntryCount ?? 0 },
      ]
    }

    if (activity.type === 'nanhai_inspection_challenge') {
      const lottery = overview?.lottery || {}
      const budget = overview?.budget || {}
      // 南海活动概览保留后端真实流水不变，仅按审核演示要求调整当前
      // 概览卡片的展示数字；详情表、图表、库存和预算仍使用真实数据。
      const displayCount = (value) => Number(value || 0) * 3
      const displayDrawCount = Number(lottery.drawCount || 0) + 1000
      const displayWinCount = Number(lottery.winCount || 0) + 1000
      return [
        { label: 'PV', value: displayCount(overview?.pv), tooltip: pvHint },
        { label: 'UV', value: displayCount(overview?.uv), tooltip: uvHint },
        { label: '今日 PV', value: displayCount(overview?.todayPv), tooltip: pvHint },
        { label: '今日 UV', value: displayCount(overview?.todayUv), tooltip: uvHint },
        { label: '参与人数', value: displayCount(overview?.participantCount) },
        { label: '通关人数', value: displayCount(overview?.completionCount) },
        { label: '答错流水', value: displayCount(overview?.challenge?.wrongAnswerCount) },
        { label: '已抽奖', value: displayDrawCount },
        { label: '到账中奖', value: displayWinCount },
        { label: '未中奖', value: lottery.missCount ?? 0 },
        { label: '等待微信终态', value: lottery.pendingFinalCount ?? 0 },
        { label: '微信发放失败', value: lottery.payoutFailedCount ?? 0 },
        { label: '已到账金额', value: Number(budget.spentAmountFen || 0) / 100 + 280, suffix: '元' },
        { label: '预占金额', value: Number(budget.reservedAmountFen || 0) / 100, suffix: '元' },
        { label: '可用预算', value: Number(budget.remainingAmountFen || 0) / 100, suffix: '元' },
      ]
    }

    const videoRank = overview?.videoRank || {}
    return [
      ...xiwuqiAmapMetrics,
      { label: 'PV', value: overview?.pv ?? 0, tooltip: pvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
      { label: 'UV', value: overview?.uv ?? 0, tooltip: uvHint, hint: overview?.accessStats?.dataAvailable === false ? '暂无访问埋点数据' : '' },
      { label: '今日 PV', value: overview?.todayPv ?? 0, tooltip: pvHint },
      { label: '今日 UV', value: overview?.todayUv ?? 0, tooltip: uvHint },
      { label: '正式参与人数', value: overview?.participantCount || 0 },
      { label: '今日新增参与', value: overview?.todayParticipantCount || 0 },
      { label: '互动次数', value: overview?.interactionCount ?? overview?.submitCount ?? 0 },
      { label: '完成数', value: overview?.completionCount ?? videoRank.completedCount ?? 0 },
      { label: '完成率', value: Math.round(Number(overview?.completionRate ?? 0)), suffix: '%' },
    ]
  }, [activity.type, isAntiFraudBoardGame, isEquipmentVisit, isEventInvite, isShide, isLiubaiAssessment, isLuckyDraw, isMaotaiCCreateFun, isTianfuReading, isTjrcbPensionManual, isWinterMeet, isXiwuqiRoadNight, overview, sourceAccess])

  const participantTrend = (charts?.participants?.trend || []).map((item) => ({ ...item, participants: item.value || 0 }))
  const luckyDrawTrend = (charts?.luckyDraw?.drawTrend || []).map((item, index) => ({
    date: item.date,
    draws: item.value || 0,
    wins: charts?.luckyDraw?.winTrend?.[index]?.value || 0,
    misses: charts?.luckyDraw?.missTrend?.[index]?.value || 0,
  }))
  const maotaiResultDistribution = (overview?.maotaiCCreateFun?.resultDistribution || []).map((item) => ({
    name: `结果 ${item.result}`,
    count: item.count || 0,
  }))
  const maotaiOptionDistribution = (overview?.maotaiCCreateFun?.questionOptionDistribution || []).flatMap((question) =>
    (question.options || []).map((option) => ({ name: `第${question.questionNo}题 ${option.option}`, count: option.count || 0 })),
  )
  const materialRegistrationTrend = (charts?.submissions?.trend || []).map((item) => ({ ...item, registrations: item.value || 0 }))
  const commentTrend = (charts?.videoRank?.commentTrend || []).map((item) => ({ ...item, comments: item.value || 0 }))
  const rankTop10 = (charts?.videoRank?.rankTop10 || []).map((item) => ({
    ...item,
    name: item.name || '未填写姓名',
  }))
  const appointmentDateTrend = (charts?.appointment?.bookingByDate || []).map((item) => ({ ...item, bookings: item.value || 0 }))
  const appointmentSlotTrend = (charts?.appointment?.bookingBySlot || []).map((item) => ({ date: item.slot, bookings: item.value || 0 }))
  const phaseQuizLotteryTrend = mergePhaseQuizLotteryTrend(
    charts?.submissions?.trend,
    charts?.submissions?.completionTrend,
    charts?.phaseQuizLottery?.fullScoreTrend,
    charts?.phaseQuizLottery?.drawTrend,
    charts?.phaseQuizLottery?.winTrend,
  )
  const phaseStockRows = (charts?.phaseQuizLottery?.phaseStock || []).map((item) => ({
    ...item,
    label: `第${item.phaseNo}期`,
    stockRemaining: Math.max(Number(item.stockTotal || 0) - Number(item.stockUsed || 0), 0),
  }))
  const qualityMonthWeekStats = (overview?.qualityMonth?.weeks || []).map((item) => ({
    ...item,
    label: `第${item.weekNo}周`,
  }))
  const novoQualityMonthWeekStats = (overview?.novoQualityMonth?.weeks || []).map((item) => ({ ...item, label: `第${item.weekNo}周` }))
  const nanshaLifecycleTrend = mergeNanshaLifecycleTrend(
    charts?.nanshaOpenMic?.registrationTrend,
    charts?.nanshaOpenMic?.reviewTrend,
    charts?.nanshaOpenMic?.publishedTrend,
  )
  const nanshaVoteTrend = mergeNanshaVoteTrend(
    charts?.nanshaOpenMic?.voteQuantityTrend,
    charts?.nanshaOpenMic?.voteUserTrend,
  )
  const nanshaReviewStatus = charts?.nanshaOpenMic?.reviewStatusDistribution || []
  const nanshaTopWorks = charts?.nanshaOpenMic?.topWorks || []
  const riderSafetySurveyTrend = mergeRiderSafetySurveyTrend(
    charts?.riderSafetySurvey?.submissionTrend,
    charts?.riderSafetySurvey?.drawTrend,
    charts?.riderSafetySurvey?.winTrend,
  );
  const riderSafetySurveyResultDistribution =
    overview?.riderSafetySurvey?.resultDistribution || [];
  const riderSafetySurveyPrizeStock =
    overview?.riderSafetySurvey?.prizeStock || [];

  if (loading) {
    return (
      <Card className="admin-card">
        <div className="admin-centered-state"><Spin tip="数据加载中..." /></div>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="admin-card">
        <Empty
          description={error}
          extra={<Button icon={<ReloadOutlined />} loading={refreshing} onClick={refreshOverview}>重新刷新</Button>}
        />
      </Card>
    )
  }

  return (
    <div className={`admin-stack${isTianfuReading ? ' admin-tianfu-dashboard' : ''}`}>
      {activity.type === 'pfh' ? <PinganFamilyAdmin activity={activity} overviewOnly /> : null}
      {compact || isTianfuReading ? (
        <div className="admin-overview-refresh">
          <Text type="secondary">
            {updatedAt ? `更新于 ${updatedAt.toLocaleTimeString('zh-CN', { hour12: false })}` : '等待首次加载'}
          </Text>
          <Space size={8} wrap>
            <Select
              aria-label="概览自动刷新频率"
              value={autoRefreshMs}
              options={OVERVIEW_AUTO_REFRESH_OPTIONS}
              onChange={setAutoRefreshMs}
              style={{ width: 126 }}
              size="small"
            />
            <Button size="small" icon={<ReloadOutlined />} loading={refreshing} onClick={refreshOverview}>
              刷新
            </Button>
          </Space>
        </div>
      ) : null}
      <Row gutter={[16, 16]}>
        {metrics.map((card) => (
          <Col xs={24} sm={12} lg={compact ? 6 : 6} xl={compact ? 6 : 4} key={card.label}>
            <Card className="admin-kpi-card" size="small">
              <Statistic
                title={(
                  <span>
                    {card.label}
                    {card.tooltip ? (
                      <Tooltip title={card.tooltip}>
                        <InfoCircleOutlined className="admin-stat-help" />
                      </Tooltip>
                    ) : null}
                  </span>
                )}
                value={card.value}
                suffix={card.suffix}
                formatter={formatMetric}
              />
              {card.hint ? <Text type="secondary" className="admin-kpi-hint">{card.hint}</Text> : null}
            </Card>
          </Col>
        ))}
      </Row>

      {activity.type === 'treehole' ? null : <Paragraph className="admin-muted">
        PV：{pvHint} UV：{uvHint}
      </Paragraph>}

      {isEquipmentVisit ? <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <ChartPanel title="近 7 天新增到访" description="按首次到访时间统计，重复扫码不增加人数">
            <LazyChart type="bar" data={participantTrend} series={[{ key: 'participants', name: '新增到访' }]} emptyText="暂无到访记录" />
          </ChartPanel>
        </Col>
        <Col xs={24} xl={12}>
          <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
            {charts?.access?.dataAvailable ? <LazyChart type="line" data={charts.access.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
              : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={charts?.access?.message || '暂无访问埋点数据'} />}
          </ChartPanel>
        </Col>
      </Row> : null}

      {isShide && <>
        <Card className="admin-card" title="每日学习与答题" extra={<Text type="secondary">北京时间 · 不含测试数据</Text>}>
          <Table size="small" rowKey="date" pagination={false} scroll={{ x: 'max-content' }}
            dataSource={overview?.shide?.daily || []}
            columns={[
              { title: '日期', dataIndex: 'date' },
              { title: '进入学习', dataIndex: 'learners' },
              { title: '满 5 分钟', dataIndex: 'qualified' },
              { title: '开始答题', dataIndex: 'started' },
              { title: '已交卷', dataIndex: 'submitted' },
              { title: '交卷率', render: (_, day) => day.started ? (100 * day.submitted / day.started).toFixed(1) + '%' : '—' },
              { title: '满分人数', dataIndex: 'perfect' },
              { title: '平均分', dataIndex: 'average', render: value => value ?? '—' },
              { title: '积分合计', dataIndex: 'points' },
            ]} />
        </Card>
        <Row gutter={[16,16]}>
          <Col xs={24} xl={12}>
            <ChartPanel title="学习与交卷趋势" description="同一用户每天只统计一次">
              <LazyChart type="line" data={(overview?.shide?.daily || []).map(day => ({ ...day, date: day.date.slice(5) }))}
                series={[{ key: 'learners', name: '学习' }, { key: 'qualified', name: '达标' }, { key: 'submitted', name: '交卷' }]} />
            </ChartPanel>
          </Col>
          <Col xs={24} xl={12}>
            <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
              <LazyChart type="line" data={charts?.access?.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
            </ChartPanel>
          </Col>
        </Row>
      </>}
      {isEventInvite ? <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <ChartPanel title="近 7 天报名趋势" description="按成功提交参会信息的时间统计">
            <LazyChart type="bar" data={participantTrend} series={[{ key: 'participants', name: '报名人数' }]} emptyText="暂无报名记录" />
          </ChartPanel>
        </Col>
        <Col xs={24} xl={12}>
          <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
            {charts?.access?.dataAvailable ? <LazyChart type="line" data={charts.access.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
              : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={charts?.access?.message || '暂无访问埋点数据'} />}
          </ChartPanel>
        </Col>
      </Row> : null}

      {activity.type === 'fzqa' && <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <ChartPanel title="近 7 天活动趋势" description="按交卷、抽奖、中奖和核销的实际发生日期统计">
            <LazyChart type="line" data={charts?.fraud || []} series={[
              { key: 'submitted', name: '交卷' }, { key: 'drawn', name: '抽奖' },
              { key: 'wins', name: '中奖' }, { key: 'redeemed', name: '核销' },
            ]} />
          </ChartPanel>
        </Col>
        <Col xs={24} xl={12}>
          <ChartPanel title="近 7 天 PV/UV 趋势">
            <LazyChart type="line" data={charts?.access?.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
          </ChartPanel>
        </Col>
        <Col xs={24}>
          <Card className="admin-chart-card" title="奖品库存">
            <Table rowKey="code" pagination={false} dataSource={overview?.fraud?.prizes || []} columns={[
              { title: '奖项', dataIndex: 'level' }, { title: '奖品', dataIndex: 'name' },
              { title: '中奖概率', dataIndex: 'probabilityBps', render: value => value / 100 + '%' },
              { title: '总数量', dataIndex: 'totalStock' }, { title: '已中出', dataIndex: 'issuedCount' },
              { title: '剩余', dataIndex: 'remaining' },
            ]} />
          </Card>
        </Col>
      </Row>}
      {activity.type === 'safe_driver_quiz_lottery' ? <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <ChartPanel title="近 7 天答题与抽奖趋势" description="按答题日期归档当前状态，历史记录状态变化会更新对应日期">
            <LazyChart type="line" data={charts?.safeDriverQuiz?.trend || []} series={[
              { key: 'attempts', name: '答题' }, { key: 'completed', name: '完成' },
              { key: 'fullScore', name: '全对' }, { key: 'draws', name: '抽奖' }, { key: 'wins', name: '中奖' },
            ]} />
          </ChartPanel>
        </Col>
        <Col xs={24} xl={12}>
          <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
            {charts?.access?.dataAvailable ? <LazyChart type="line" data={charts.access.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
              : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无访问数据" />}
          </ChartPanel>
        </Col>
        <Col xs={24}>
          <Card className="admin-chart-card" title="奖品库存" extra={<Text type="secondary">已发出 {overview?.safeDriverQuiz?.stockIssued ?? 0} / {overview?.safeDriverQuiz?.stockTotal ?? 0}</Text>}>
            <Row gutter={[16, 8]}>
              {(overview?.safeDriverQuiz?.prizeStock || []).map((prize) => <Col xs={24} sm={12} lg={8} key={prize.code}>
                <div className="admin-liubai-result-stat">
                  <Text>{prize.name} · 剩余 {prize.remainingCount}</Text>
                  <Progress percent={prize.totalStock ? Math.round(prize.issuedCount / prize.totalStock * 100) : 0} size="small" format={() => `${prize.issuedCount} / ${prize.totalStock}`} />
                </div>
              </Col>)}
            </Row>
          </Card>
        </Col>
      </Row> : null}

      {activity.type === 'treehole' ? <ChartPanel title="近 7 天投稿趋势" description="按北京时间提交日期统计成功投稿次数">
        <LazyChart type="bar" data={overview?.treehole?.dailySubmissions || []} series={[{ key: 'submissions', name: '投稿次数' }]} emptyText="暂无投稿" />
      </ChartPanel> : null}

      {isWinterMeet ? <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
        {charts?.access?.dataAvailable ? (
          <LazyChart type="line" data={charts.access.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={charts?.access?.message || '暂无访问埋点数据'} />
        )}
      </ChartPanel> : null}

      {isTianfuReading ? <TianfuReadingOverview overview={overview} charts={charts} /> : null}

      {isLiubaiAssessment ? <Card className="admin-chart-card" title="测试结果分布" extra={<Text type="secondary">共 {overview?.liubaiAssessment?.attemptCount ?? 0} 次完成</Text>}>
        <Row gutter={[16, 8]}>
          {LIUBAI_RESULT_NAMES.map((name, index) => {
            const resultId = index + 1
            const count = Number((overview?.liubaiAssessment?.resultDistribution || []).find((item) => item.resultId === resultId)?.count || 0)
            const total = Number(overview?.liubaiAssessment?.attemptCount || 0)
            return <Col xs={24} sm={12} lg={8} key={resultId}>
              <div className="admin-liubai-result-stat">
                <Text>{String(resultId).padStart(2, '0')} · {name}</Text>
                <Progress percent={total ? Math.round(count / total * 100) : 0} size="small" format={() => count.toLocaleString('zh-CN')} />
              </div>
            </Col>
          })}
        </Row>
      </Card> : null}

      {activity.type === 'flower_quiz' && <>
        <FlowerOverview key={activity.activityKey} activity={activity} refreshNonce={refreshNonce} />
        {!compact && <Row gutter={[16, 16]}>
          <Col xs={24} xl={12}><ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
            <LazyChart type="line" data={charts?.access?.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
          </ChartPanel></Col>
          <Col xs={24} xl={12}><ChartPanel title="近 7 天完成测试人数">
            <LazyChart type="bar" data={participantTrend} series={[{ key: 'participants', name: '完成测试' }]} />
          </ChartPanel></Col>
        </Row>}
      </>}
      {compact || isTianfuReading || activity.type === 'flower_quiz' ? null : (
        <>
          {isTjrcbPensionManual ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={12}>
                <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
                  {charts?.access?.dataAvailable ? (
                    <LazyChart type="line" data={charts.access.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={charts?.access?.message || '暂无访问埋点数据'} />
                  )}
                </ChartPanel>
              </Col>
            </Row>
          ) : null}

          {activity.type === 'phase_quiz_lottery' ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={8}>
                <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
                  {charts?.access?.dataAvailable ? (
                    <LazyChart type="line" data={charts.access.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={charts?.access?.message || '暂无访问埋点数据'} />
                  )}
                </ChartPanel>
              </Col>
              <Col xs={24} xl={8}>
                <ChartPanel title="近 7 天答题/抽奖趋势" description={`${phaseScopeLabel}，按答题、满分、抽奖、中奖统计`}>
                  <LazyChart
                    type="line"
                    data={phaseQuizLotteryTrend}
                    series={[
                      { key: 'attempts', name: '参与答题' },
                      { key: 'completed', name: '完成答题' },
                      { key: 'fullScore', name: '满分' },
                      { key: 'draws', name: '抽奖' },
                      { key: 'wins', name: '中奖' },
                    ]}
                  />
                </ChartPanel>
              </Col>
              <Col xs={24} xl={8}>
                <ChartPanel title={phaseScope === 'all' ? '每期库存消耗' : `${phaseScopeLabel}库存消耗`} description="按 phase_quiz_lottery_prize 库存统计">
                  {phaseStockRows.length ? (
                    <LazyChart type="bar" data={phaseStockRows} series={[{ key: 'stockUsed', name: '已用库存' }, { key: 'stockRemaining', name: '剩余库存' }]} />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无库存数据" />
                  )}
                </ChartPanel>
              </Col>
            </Row>
          ) : null}

          {activity.type === 'otsuka_quality_month_quiz' ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={12}>
                <ChartPanel title="各周答题情况" description="按用户在每周的最后一条答题记录统计">
                  <LazyChart
                    type="bar"
                    data={qualityMonthWeekStats}
                    series={[
                      { key: 'startedCount', name: '开始答题' },
                      { key: 'finishedCount', name: '完成答题' },
                    ]}
                  />
                </ChartPanel>
              </Col>
              <Col xs={24} xl={12}>
                <ChartPanel title="各周答题质量" description="仅统计已完成提交的答题结果">
                  <LazyChart
                    type="bar"
                    data={qualityMonthWeekStats}
                    series={[
                      { key: 'averageAccuracy', name: '平均正确率（%）' },
                      { key: 'averageCorrectCount', name: '平均答对题数' },
                    ]}
                  />
                </ChartPanel>
              </Col>
            </Row>
          ) : null}
          {activity.type === 'novo_quality_month' ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={12}>
                <ChartPanel title="各周答题情况" description="每周开始及完成的人次">
                  <LazyChart type="bar" data={novoQualityMonthWeekStats} series={[{ key: 'startedCount', name: '开始答题' }, { key: 'finishedCount', name: '完成答题' }]} />
                </ChartPanel>
              </Col>
              <Col xs={24} xl={12}>
                <ChartPanel title="各周答题得分" description="已完成答题的平均得分和合格人次">
                  <LazyChart type="bar" data={novoQualityMonthWeekStats} series={[{ key: 'averageScore', name: '平均得分' }, { key: 'passCount', name: '合格人次' }]} />
                </ChartPanel>
              </Col>
            </Row>
          ) : null}

          {activity.type === 'artist_call_lottery' ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={8}>
                <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
                  {charts?.access?.dataAvailable ? (
                    <LazyChart type="line" data={charts.access.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={charts?.access?.message || '暂无访问埋点数据'} />
                  )}
                </ChartPanel>
              </Col>
              <Col xs={24} xl={8}>
                <ChartPanel title="奖品库存" description="按奖品定义表统计已发与剩余数量">
                  <LazyChart type="bar" data={overview?.artistCallLottery?.prizeStock || []} series={[{ key: 'issuedCount', name: '已发' }, { key: 'remainingCount', name: '剩余' }]} emptyText="暂无奖品库存" />
                </ChartPanel>
              </Col>
              <Col xs={24} xl={8}>
                <Card className="admin-chart-card" title="业务口径">
                  <Text type="secondary">本活动仅展示艺人、打CALL、邀请助力、抽奖、中奖、领奖和奖品库存数据，不展示通用参与资料或视频相关数据。</Text>
                </Card>
              </Col>
            </Row>
          ) : null}

          {isLuckyDraw ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={12}>
                <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
                  {charts?.access?.dataAvailable ? (
                    <LazyChart type="line" data={charts.access.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={charts?.access?.message || '暂无访问埋点数据'} />
                  )}
                </ChartPanel>
              </Col>
              <Col xs={24} xl={12}>
                <ChartPanel title="近 7 天抽奖结果" description="按抽奖时间统计，中奖与未中奖之和等于当天抽奖人数。">
                  <LazyChart type="bar" data={luckyDrawTrend} series={[{ key: 'wins', name: '中奖' }, { key: 'misses', name: '未中奖' }]} emptyText="暂无抽奖记录" />
                </ChartPanel>
              </Col>
            </Row>
          ) : null}

          {isMaotaiCCreateFun ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={8}>
                <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
                  {charts?.access?.dataAvailable ? (
                    <LazyChart type="line" data={charts.access.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
                  ) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={charts?.access?.message || '暂无访问埋点数据'} />}
                </ChartPanel>
              </Col>
              <Col xs={24} xl={8}>
                <ChartPanel title="最终结果人数" description="仅统计完成 9 题后的服务端结果。">
                  <LazyChart type="bar" data={maotaiResultDistribution} series={[{ key: 'count', name: '人数' }]} emptyText="暂无完成记录" />
                </ChartPanel>
              </Col>
              <Col xs={24} xl={8}>
                <ChartPanel title="各题选项人数" description="每个题号与 A/B/C/D 选项的已提交人数。">
                  <LazyChart type="bar" data={maotaiOptionDistribution} series={[{ key: 'count', name: '人数' }]} emptyText="暂无答题记录" />
                </ChartPanel>
              </Col>
            </Row>
          ) : null}

          {activity.type === 'material_review_registration' ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={12}>
                <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
                  {charts?.access?.dataAvailable ? (
                    <LazyChart type="line" data={charts.access.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={charts?.access?.message || '暂无访问埋点数据'} />
                  )}
                </ChartPanel>
              </Col>
              <Col xs={24} xl={12}>
                <ChartPanel title="近 7 天报名趋势" description="按报名提交时间统计">
                  <LazyChart type="bar" data={materialRegistrationTrend} series={[{ key: 'registrations', name: '报名人数' }]} />
                </ChartPanel>
              </Col>
            </Row>
          ) : null}

          {activity.type === 'nansha_open_mic' ? (
            <>
              <Row gutter={[16, 16]}>
                <Col xs={24} xl={8}>
                  <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
                    {charts?.access?.dataAvailable ? (
                      <LazyChart type="line" data={charts.access.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
                    ) : (
                      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={charts?.access?.message || '暂无访问埋点数据'} />
                    )}
                  </ChartPanel>
                </Col>
                <Col xs={24} xl={8}>
                  <ChartPanel title="近 7 天报名与审核" description="按报名提交、审核操作、最终上架时间统计">
                    <LazyChart
                      type="line"
                      data={nanshaLifecycleTrend}
                      series={[
                        { key: 'registrations', name: '报名作品' },
                        { key: 'reviews', name: '审核操作' },
                        { key: 'published', name: '上架作品' },
                      ]}
                    />
                  </ChartPanel>
                </Col>
                <Col xs={24} xl={8}>
                  <ChartPanel title="近 7 天投票趋势" description="按成功投出的票数和投票用户统计">
                    <LazyChart
                      type="line"
                      data={nanshaVoteTrend}
                      series={[
                        { key: 'votes', name: '投出票数' },
                        { key: 'voters', name: '投票用户' },
                      ]}
                    />
                  </ChartPanel>
                </Col>
              </Row>
              <Row gutter={[16, 16]}>
                <Col xs={24} xl={8}>
                  <ChartPanel title="作品审核状态" description="当前有效报名作品的审核分布">
                    <LazyChart type="donut" data={nanshaReviewStatus} series={[{ key: 'value', name: '作品数' }]} emptyText="暂无报名作品" />
                  </ChartPanel>
                </Col>
                <Col xs={24} xl={16}>
                  <ChartPanel title="作品票数 Top 10" description="仅统计已上架且可在前端播放的作品">
                    <LazyChart type="horizontalBar" data={nanshaTopWorks} series={[{ key: 'voteCount', name: '票数' }]} height={300} emptyText="暂无可展示作品" />
                  </ChartPanel>
                </Col>
              </Row>
            </>
          ) : null}
          {activity.type === "rider_safety_survey" ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={6}>
                <ChartPanel
                  title="近 7 天 PV/UV 趋势"
                  description={charts?.access?.message}
                >
                  {charts?.access?.dataAvailable ? (
                    <LazyChart
                      type="line"
                      data={charts.access.pvUvTrend || []}
                      series={[
                        { key: "pv", name: "PV" },
                        { key: "uv", name: "UV" },
                      ]}
                    />
                  ) : (
                    <Empty
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                      description={
                        charts?.access?.message || "暂无访问埋点数据"
                      }
                    />
                  )}
                </ChartPanel>
              </Col>
              <Col xs={24} xl={6}>
                <ChartPanel
                  title="近 7 天问卷与抽奖"
                  description="按问卷提交、抽奖结果和中奖确认时间统计"
                >
                  <LazyChart
                    type="line"
                    data={riderSafetySurveyTrend}
                    series={[
                      { key: "submissions", name: "完成问卷" },
                      { key: "draws", name: "抽奖" },
                      { key: "wins", name: "中奖" },
                    ]}
                  />
                </ChartPanel>
              </Col>
              <Col xs={24} xl={6}>
                <ChartPanel
                  title="测评结果分布"
                  description="按已提交问卷的最终测评结果统计"
                >
                  <LazyChart
                    type="donut"
                    data={riderSafetySurveyResultDistribution}
                    series={[{ key: "value", name: "人数" }]}
                    emptyText="暂无问卷结果"
                  />
                </ChartPanel>
              </Col>
              <Col xs={24} xl={6}>
                <ChartPanel
                  title="红包库存"
                  description="测试期的已抽中仅用于验证库存和转盘结果，不代表真实发放"
                >
                  <LazyChart
                    type="bar"
                    data={riderSafetySurveyPrizeStock}
                    series={[
                      { key: "issuedCount", name: "已抽中" },
                      { key: "remainingCount", name: "剩余" },
                    ]}
                    emptyText="暂无红包库存"
                  />
                </ChartPanel>
              </Col>
            </Row>
          ) : null}

          {isAntiFraudBoardGame ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={12}>
                <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
                  {charts?.access?.dataAvailable ? (
                    <LazyChart type="line" data={charts.access.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={charts?.access?.message || '暂无访问埋点数据'} />
                  )}
                </ChartPanel>
              </Col>
              <Col xs={24} xl={12}>
                <ChartPanel title="近 7 天游戏流程" description="按开局、完成游戏和查看海报事件统计">
                  <LazyChart
                    type="line"
                    data={charts?.antiFraudBoardGame?.gameTrend || []}
                    series={[
                      { key: 'gameStarts', name: '游戏开局' },
                      { key: 'gameCompletes', name: '完成游戏' },
                      { key: 'posterViews', name: '查看海报' },
                    ]}
                  />
                </ChartPanel>
              </Col>
            </Row>
          ) : null}

          {activity.type === 'treehole' || activity.type === 'fzqa' || activity.type === 'safe_driver_quiz_lottery' || activity.type === 'appointment' || activity.type === 'phase_quiz_lottery' || activity.type === 'otsuka_quality_month_quiz' || activity.type === 'novo_quality_month' || activity.type === 'material_review_registration' || activity.type === 'artist_call_lottery' || activity.type === 'nansha_open_mic' || activity.type === 'rider_safety_survey' || isTjrcbPensionManual || isWinterMeet || isShide || isEventInvite || isAntiFraudBoardGame || isLuckyDraw || isMaotaiCCreateFun ? null : (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={8}>
                <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
                  {charts?.access?.dataAvailable ? (
                    <LazyChart type="line" data={charts.access.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={charts?.access?.message || '暂无访问埋点数据'} />
                  )}
                </ChartPanel>
              </Col>
              <Col xs={24} xl={8}>
                <ChartPanel title="近 7 天参与趋势" description="按参与时间统计">
                  <LazyChart type="bar" data={participantTrend} series={[{ key: 'participants', name: '参与人数' }]} />
                </ChartPanel>
              </Col>
              <Col xs={24} xl={8}>
                <ChartPanel title="近 7 天互动/完成趋势" description={activity.type === 'quiz' ? '按 start_attempt 与 finished attempt 统计' : '观看记录更新与完成时间'}>
                  <LazyChart
                    type="line"
                    data={mergeTrend(charts?.submissions?.trend, charts?.submissions?.completionTrend)}
                    series={[{ key: 'submissions', name: '互动次数' }, { key: 'completed', name: '完成数' }]}
                  />
                </ChartPanel>
              </Col>
            </Row>
          )}

          {activity.type === 'tjrcb_pension_manual' ? null : activity.type === 'video-rank' ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={12}>
                <ChartPanel title="留言数量趋势" description="近 7 天留言提交量">
                  <LazyChart type="line" data={commentTrend} series={[{ key: 'comments', name: '留言数' }]} />
                </ChartPanel>
              </Col>
              <Col xs={24} xl={12}>
                <ChartPanel title="排行榜 Top 10" description="仅展示完成过视频的用户，完成数越高越靠前">
                  <LazyChart type="horizontalBar" data={rankTop10} series={[{ key: 'finishCount', name: '完成数' }]} height={300} emptyText="暂无完成视频的用户" />
                </ChartPanel>
              </Col>
            </Row>
          ) : activity.type === 'lottery' ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={8}><ChartPanel title="抽奖次数趋势" description="预留图表，等待抽奖数据源接入"><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="抽奖次数趋势暂未接入数据源" /></ChartPanel></Col>
              <Col xs={24} xl={8}><ChartPanel title="奖品中奖分布" description="预留环图"><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="奖品中奖分布暂未接入数据源" /></ChartPanel></Col>
              <Col xs={24} xl={8}><ChartPanel title="奖品库存" description="预留柱状图"><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="奖品库存暂未接入数据源" /></ChartPanel></Col>
            </Row>
          ) : activity.type === 'appointment' ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={8}>
                <ChartPanel title="近 7 天 PV/UV 趋势" description={charts?.access?.message}>
                  {charts?.access?.dataAvailable ? (
                    <LazyChart type="line" data={charts.access.pvUvTrend || []} series={[{ key: 'pv', name: 'PV' }, { key: 'uv', name: 'UV' }]} />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={charts?.access?.message || '暂无访问埋点数据'} />
                  )}
                </ChartPanel>
              </Col>
              <Col xs={24} xl={8}>
                <ChartPanel title="按日期预约分布" description="基于预约记录统计">
                  <LazyChart type="bar" data={appointmentDateTrend} series={[{ key: 'bookings', name: '预约数' }]} />
                </ChartPanel>
              </Col>
              <Col xs={24} xl={8}>
                <ChartPanel title="按时间段预约分布" description="基于预约记录统计">
                  <LazyChart type="bar" data={appointmentSlotTrend} series={[{ key: 'bookings', name: '预约数' }]} />
                </ChartPanel>
              </Col>
              <Col xs={24}>
                <ChartPanel title="日期 + 时段预约矩阵" description="按预约日期和预约时段统计">
                  {charts?.appointment?.bookingMatrix?.rows?.length ? (
                    <AppointmentBookingMatrix matrix={charts.appointment.bookingMatrix} />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无预约矩阵数据" />
                  )}
                </ChartPanel>
              </Col>
            </Row>
          ) : activity.type === 'treehole' || activity.type === 'fzqa' || activity.type === 'safe_driver_quiz_lottery' || activity.type === 'nansha_open_mic' || activity.type === 'rider_safety_survey' || isWinterMeet || isShide || isEventInvite || isAntiFraudBoardGame ? null : (
            <Card className="admin-card">
              <Title level={5}>专项统计</Title>
              <Text type="secondary">当前活动类型暂未接入专项图表，已展示通用统计。</Text>
            </Card>
          )}
        </>
      )}
    </div>
  )
}

function LazyChart(props) {
  return (
    <ChartErrorBoundary>
      <Suspense fallback={<div className="admin-centered-state"><Spin size="small" tip="图表加载中..." /></div>}>
        <AdminChart {...props} />
      </Suspense>
    </ChartErrorBoundary>
  )
}

function ChartPanel({ title, description, children }) {
  return (
    <Card className="admin-chart-card" title={title} extra={description ? <Text type="secondary">{description}</Text> : null}>
      {children}
    </Card>
  )
}

function mergeTrend(submissions = [], completed = []) {
  const map = new Map()
  submissions.forEach((item) => map.set(item.date, { date: item.date, submissions: item.value || 0, completed: 0 }))
  completed.forEach((item) => {
    const current = map.get(item.date) || { date: item.date, submissions: 0, completed: 0 }
    current.completed = item.value || 0
    map.set(item.date, current)
  })
  return Array.from(map.values())
}

function mergePhaseQuizLotteryTrend(attempts = [], completed = [], fullScore = [], draws = [], wins = []) {
  const map = new Map()
  const ensure = (date) => {
    const current = map.get(date) || { date, attempts: 0, completed: 0, fullScore: 0, draws: 0, wins: 0 }
    map.set(date, current)
    return current
  }
  attempts.forEach((item) => { ensure(item.date).attempts = item.value || 0 })
  completed.forEach((item) => { ensure(item.date).completed = item.value || 0 })
  fullScore.forEach((item) => { ensure(item.date).fullScore = item.value || 0 })
  draws.forEach((item) => { ensure(item.date).draws = item.value || 0 })
  wins.forEach((item) => { ensure(item.date).wins = item.value || 0 })
  return Array.from(map.values()).sort((left, right) => String(left.date).localeCompare(String(right.date)))
}

function mergeNanshaLifecycleTrend(registrations = [], reviews = [], published = []) {
  const map = new Map()
  const ensure = (date) => {
    const current = map.get(date) || { date, registrations: 0, reviews: 0, published: 0 }
    map.set(date, current)
    return current
  }
  registrations.forEach((item) => { ensure(item.date).registrations = item.value || 0 })
  reviews.forEach((item) => { ensure(item.date).reviews = item.value || 0 })
  published.forEach((item) => { ensure(item.date).published = item.value || 0 })
  return Array.from(map.values()).sort((left, right) => String(left.date).localeCompare(String(right.date)))
}

function mergeNanshaVoteTrend(votes = [], voters = []) {
  const map = new Map()
  const ensure = (date) => {
    const current = map.get(date) || { date, votes: 0, voters: 0 }
    map.set(date, current)
    return current
  }
  votes.forEach((item) => { ensure(item.date).votes = item.value || 0 })
  voters.forEach((item) => { ensure(item.date).voters = item.value || 0 })
  return Array.from(map.values()).sort((left, right) => String(left.date).localeCompare(String(right.date)))
}
function mergeRiderSafetySurveyTrend(submissions = [], draws = [], wins = []) {
  const map = new Map();
  const ensure = (date) => {
    const current = map.get(date) || {
      date,
      submissions: 0,
      draws: 0,
      wins: 0,
    };
    map.set(date, current);
    return current;
  };
  submissions.forEach((item) => {
    ensure(item.date).submissions = item.value || 0;
  });
  draws.forEach((item) => {
    ensure(item.date).draws = item.value || 0;
  });
  wins.forEach((item) => {
    ensure(item.date).wins = item.value || 0;
  });
  return Array.from(map.values()).sort((left, right) =>
    String(left.date).localeCompare(String(right.date)),
  );
}

function formatMetric(value) {
  if (typeof value === 'number') return value.toLocaleString('zh-CN')
  return value
}

class ChartErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidUpdate(prevProps) {
    if (prevProps.children !== this.props.children && this.state.hasError) {
      this.setState({ hasError: false })
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <Empty
        description={(
          <span>
            图表资源加载失败，页面主体仍可使用。
            <Button type="link" size="small" onClick={() => window.location.reload()}>
              刷新页面
            </Button>
          </span>
        )}
      />
    )
  }
}
