/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, Image, Input, Popconfirm, Select, Space, Tabs, Tag, Typography, message } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { redeemFraudVoucher, adjustLongMarchProfile, exportDataRows, getDataRows, getDataSchema, getLongMarchRecordingPlayUrl, retractSongWish, retryNanhaiChallengePayout, reviewLongMarchRecording, reviewLongMarchShareScreenshot, reviewNanshaOpenMicEntry, syncNanhaiChallengePayout } from '../api'
import { AdminDataToolbar, AdminDataViewShell, AdminTableBlock, buildAdminColumnsFromSchema } from '../components/AdminDataTable'
import QuizAdminDataPage from './QuizAdminDataPage'
import { LvyuanParticipantsPage } from '../components/LvyuanFruitfulAdmin'
import SafeDriverQuizAdmin from '../components/SafeDriverQuizAdmin'
import PinganFamilyAdmin from '../components/PinganFamilyAdmin'
import TreeholeAdmin from '../components/TreeholeAdmin'
import { FlowerRecords } from '../components/FlowerAdmin'
import SwapPollAdmin from "../components/SwapPollAdmin";
import WinterMeetAdmin from '../components/WinterMeetAdmin'

const pageSize = 20
const emptyData = { columns: [], rows: [], pagination: { page: 1, pageSize, total: 0 } }

export default function DataViewPage({ activity, phaseScope = 'all' }) {
  if (activity.type === 'flower_quiz') return <FlowerRecords key={activity.activityKey} activity={activity} />
  if (activity.type === "swap_poll") return <SwapPollAdmin activity={activity} />
  if (activity.type === 'winter_meet') return <Tabs defaultActiveKey="works" items={[
    { key: 'works', label: '作品管理', children: <WinterMeetAdmin activity={activity} /> },
    { key: 'records', label: '参与数据', children: <GenericDataViewPage activity={activity} phaseScope={phaseScope} /> },
  ]} />
  if (activity.type === 'lvyuan_consumer_game_collection') return <LvyuanParticipantsPage activity={activity} />
  if (activity.type === 'safe_driver_quiz_lottery') return <SafeDriverQuizAdmin activity={activity} />
  if (activity.type === 'treehole') return <TreeholeAdmin activity={activity} />
  if (activity.type === 'pfh') return <PinganFamilyAdmin activity={activity} />
  return activity.type === 'quiz' ? <QuizAdminDataPage activity={activity} /> : <GenericDataViewPage activity={activity} phaseScope={phaseScope} />
}

function GenericDataViewPage({ activity, phaseScope = 'all' }) {
  const [views, setViews] = useState([])
  const [activeViewKey, setActiveViewKey] = useState('')
  const latestDataRequest = useRef(0)
  const [hiddenColumnsByView, setHiddenColumnsByView] = useState({})
  const [data, setData] = useState(emptyData)
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [dataRefreshKey, setDataRefreshKey] = useState(0)
  const [sortField, setSortField] = useState('')
  const [sortOrder, setSortOrder] = useState('desc')
  const [appointmentDate, setAppointmentDate] = useState('')
  const [appointmentSlot, setAppointmentSlot] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [schemaLoading, setSchemaLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [adjustingProfileId, setAdjustingProfileId] = useState('')
  const [recordingPlayUrls, setRecordingPlayUrls] = useState({})
  const [loadingRecordingPlayId, setLoadingRecordingPlayId] = useState('')
  const [reviewingRecordingId, setReviewingRecordingId] = useState('')
  const [reviewingShareScreenshotId, setReviewingShareScreenshotId] = useState('')
  const [reviewingNanshaEntryId, setReviewingNanshaEntryId] = useState('')
  const [retractingWishId, setRetractingWishId] = useState('')
  const [nanhaiPayoutAction, setNanhaiPayoutAction] = useState('')
  const [error, setError] = useState('')
  const phaseNo = activity.type === 'phase_quiz_lottery' && phaseScope !== 'all' ? phaseScope : ''

  useEffect(() => {
    let alive = true
    setSchemaLoading(true)
    setError('')
    setViews([])
    setActiveViewKey('')
    setAppointmentDate('')
    setAppointmentSlot('')
    setStatus('')
    getDataSchema(activity.activityKey)
      .then((schema) => {
        if (!alive) return
        setViews(schema.views || [])
        setActiveViewKey(schema.views?.[0]?.viewKey || '')
        setHiddenColumnsByView({})
        setPage(1)
      })
      .catch((err) => {
        if (alive) setError(err.message || '数据视图加载失败')
      })
      .finally(() => {
        if (alive) setSchemaLoading(false)
      })
    return () => {
      alive = false
    }
  }, [activity.activityKey])

  useEffect(() => {
    const requestId = ++latestDataRequest.current
    if (!activeViewKey) {
      setData(emptyData)
      return
    }
    let alive = true
    setLoading(true)
    setError('')
    getDataRows(activity.activityKey, activeViewKey, {
      page: String(page),
      pageSize: String(pageSize),
        keyword,
        sortField,
        sortOrder,
        date: appointmentDate,
        slot: appointmentSlot,
        status,
        phaseNo,
      })
      .then((result) => {
        if (alive && requestId === latestDataRequest.current) setData(result)
      })
      .catch((err) => {
        if (alive && requestId === latestDataRequest.current) setError(err.message || '数据加载失败')
      })
      .finally(() => {
        if (alive && requestId === latestDataRequest.current) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [activity.activityKey, activity.type, activeViewKey, appointmentDate, appointmentSlot, page, keyword, sortField, sortOrder, status, phaseNo, dataRefreshKey])

  useEffect(() => {
    setPage(1)
    setData({ columns: [], rows: [], pagination: { page: 1, pageSize, total: 0 } })
  }, [phaseNo])

  const activeView = useMemo(() => views.find((view) => view.viewKey === activeViewKey), [views, activeViewKey])
  const isFraudWins = activity.type === 'fzqa' && activeViewKey === 'fz_wins'
  const canRedeemFraud = isFraudWins && activeView?.actions?.redeem === true
  const canSearchVoucher = isFraudWins && activeView?.canSearch &&
    activeView.fields?.some(field => field.key === 'voucher' && field.searchable)
  const hiddenColumns = useMemo(() => hiddenColumnsByView[activeViewKey] || {}, [activeViewKey, hiddenColumnsByView])
  const visibleColumns = useMemo(() => data.columns.filter((column) => !hiddenColumns[column.key]), [data.columns, hiddenColumns])
  const visibleFieldKeys = useMemo(
    () => visibleColumns
      .map((column) => String(column.key || '').trim())
      .filter(Boolean),
    [visibleColumns],
  )
  const exportableFieldKeys = useMemo(() => {
    const exportable = new Set((activeView?.fields || []).filter((field) => field.canExport).map((field) => field.fieldKey || field.key))
    return visibleFieldKeys.filter((key) => exportable.has(key))
  }, [activeView?.fields, visibleFieldKeys])

  const handleReviewRecording = useCallback(async (row, payload, action) => {
    if (!row?.id) return
    setReviewingRecordingId(`${row.id}:${action}`)
    try {
      const result = await reviewLongMarchRecording(activity.activityKey, row.id, payload)
      const recording = result?.recording || {}
      setData((current) => ({
        ...current,
        rows: current.rows.map((item) => item.id === row.id ? {
          ...item,
          status: recording.status || payload.status || item.status,
          featured: recording.featured ?? payload.featured ?? item.featured,
          audioUrl: recording.audioUrl ?? item.audioUrl,
          mediaId: recording.mediaId ?? item.mediaId,
          reviewedAt: recording.reviewedAt || new Date().toISOString(),
        } : item),
      }))
      message.success(action === 'rejected' ? '已驳回录音' : action === 'featured' ? '已设为精选' : '已通过审核')
    } catch (err) {
      message.error(err.message || '审核失败')
    } finally {
      setReviewingRecordingId('')
    }
  }, [activity.activityKey])

  const handleLoadRecordingPlayUrl = useCallback(async (row) => {
    if (!row?.id) return
    setLoadingRecordingPlayId(row.id)
    try {
      const result = await getLongMarchRecordingPlayUrl(activity.activityKey, row.id)
      const audioUrl = result?.audioUrl || row.audioUrl
      setRecordingPlayUrls((current) => ({ ...current, [row.id]: audioUrl }))
      setData((current) => ({
        ...current,
        rows: current.rows.map((item) => item.id === row.id ? { ...item, audioUrl } : item),
      }))
    } catch (err) {
      message.error(err.message || '音频加载失败')
    } finally {
      setLoadingRecordingPlayId('')
    }
  }, [activity.activityKey])

  const handleReviewShareScreenshot = useCallback(async (row, payload, action) => {
    if (!row?.id) return
    setReviewingShareScreenshotId(`${row.id}:${action}`)
    try {
      const result = await reviewLongMarchShareScreenshot(activity.activityKey, row.id, payload)
      const screenshot = result?.screenshot || {}
      setData((current) => ({
        ...current,
        rows: current.rows.map((item) => item.id === row.id ? {
          ...item,
          status: screenshot.status || payload.status || item.status,
          pointsEarned: screenshot.pointsEarned ?? item.pointsEarned,
          rejectReason: screenshot.rejectReason ?? payload.rejectReason ?? item.rejectReason,
          reviewedAt: screenshot.reviewedAt || new Date().toISOString(),
        } : item),
      }))
      message.success(action === 'rejected' ? '已驳回截图' : '已通过截图审核')
    } catch (err) {
      message.error(err.message || '审核失败')
    } finally {
      setReviewingShareScreenshotId('')
    }
  }, [activity.activityKey])

  const handleReviewNanshaEntry = useCallback(async (row, action) => {
    if (!row?.id) return
    let reason = ''
    if (action === 'reject') {
      const input = window.prompt('请输入驳回原因（必填）')
      if (input === null) return
      reason = input.trim()
      if (!reason) {
        message.warning('请输入驳回原因')
        return
      }
    }
    setReviewingNanshaEntryId(`${row.id}:${action}`)
    try {
      await reviewNanshaOpenMicEntry(activity.activityKey, row.id, { action, reason })
      setData((current) => ({
        ...current,
        rows: current.rows.filter((item) => item.id !== row.id),
      }))
      setDataRefreshKey((current) => current + 1)
      message.success({
        feature: '已精选作品，等待终审上架',
        reject: '作品已标记为不通过',
        publish: '作品已上架到前端',
        withdraw: '已撤回精选，作品回到初审',
        restore_pending: '已撤回不通过状态，作品回到初审',
        withdraw_published: '已撤回上架作品，作品回到终审精选',
      }[action])
    } catch (err) {
      message.error(err.message || '审核失败')
    } finally {
      setReviewingNanshaEntryId('')
    }
  }, [activity.activityKey])

  const handleAdjustProfile = useCallback(async (row, action, options = {}) => {
    if (!row?.id) return
    const actionLabels = {
      add_points: '补分',
      deduct_points: '扣分',
      clear_points: '清零',
      disqualify: '取消资格',
      restore: '恢复资格',
    }
    let payload = { action, ...options }
    if (action === 'add_points' || action === 'deduct_points') {
      const input = window.prompt(action === 'add_points' ? '请输入补充积分' : '请输入扣减积分')
      if (input === null) return
      const points = Number.parseInt(input, 10)
      if (!Number.isInteger(points) || points <= 0) {
        message.warning('请输入大于 0 的调整积分')
        return
      }
      const reason = (window.prompt('请输入操作原因（必填，会展示在用户积分流水）') || '').trim()
      if (!reason) {
        message.warning('请输入操作原因')
        return
      }
      payload = { action, points, reason }
    } else if (action === 'clear_points') {
      const reason = (window.prompt('请输入清零原因（必填，会展示在用户积分流水）') || '').trim()
      if (!reason) {
        message.warning('请输入清零原因')
        return
      }
      payload = { action, reason }
    }
    setAdjustingProfileId(`${row.id}:${action}`)
    try {
      const result = await adjustLongMarchProfile(activity.activityKey, row.id, payload)
      const profile = result?.profile || {}
      setData((current) => ({
        ...current,
        rows: current.rows.map((item) => item.id === row.id ? {
          ...item,
          totalPoints: profile.totalPoints ?? item.totalPoints,
          remainingPoints: profile.remainingPoints ?? item.remainingPoints,
          status: profile.status ?? item.status,
          lastPointAt: profile.lastPointAt || item.lastPointAt,
          updatedAt: profile.updatedAt || new Date().toISOString(),
        } : item),
      }))
      message.success(`已${actionLabels[action] || '操作'}`)
    } catch (err) {
      message.error(err.message || '操作失败')
    } finally {
      setAdjustingProfileId('')
    }
  }, [activity.activityKey])

  const handleRetractSongWish = useCallback(async (row) => {
    if (!row?.id) return
    setRetractingWishId(row.id)
    try {
      const result = await retractSongWish(activity.activityKey, row.id)
      const wish = result?.wish || {}
      setData((current) => ({
        ...current,
        rows: current.rows.map((item) => item.id === row.id ? {
          ...item,
          isVisible: false,
          retractedAt: wish.retractedAt || new Date().toISOString(),
        } : item),
      }))
      message.success('已撤回该许愿内容，前台不再展示')
    } catch (err) {
      message.error(err.message || '撤回失败')
    } finally {
      setRetractingWishId('')
    }
  }, [activity.activityKey])

  const updateNanhaiDrawRow = useCallback((row, result) => {
    setData((current) => ({
      ...current,
      rows: current.rows.map((item) => item.id === row.id ? {
        ...item,
        payoutNo: result?.payoutNo ?? item.payoutNo,
        payoutStatus: result?.payoutStatus ?? item.payoutStatus,
        wechatState: result?.wechatState ?? item.wechatState,
        failureCode: result?.failureCode ?? '',
        failureReason: result?.failureReason ?? '',
        updatedAt: new Date().toISOString(),
      } : item),
    }))
  }, [])

  const handleNanhaiPayoutSync = useCallback(async (row) => {
    if (!row?.id || !row?.payoutNo) return
    setNanhaiPayoutAction(`${row.id}:sync`)
    try {
      const result = await syncNanhaiChallengePayout(activity.activityKey, row.id)
      updateNanhaiDrawRow(row, result)
      message.success(`已同步，当前状态：${result?.payoutStatus || '-'}`)
    } catch (err) {
      message.error(err.message || '同步微信发放状态失败')
    } finally {
      setNanhaiPayoutAction('')
    }
  }, [activity.activityKey, updateNanhaiDrawRow])

  const handleNanhaiPayoutRetry = useCallback(async (row) => {
    if (!row?.id) return
    const reason = (window.prompt('请输入重新发放原因（必填，将写入发放操作流水）') || '').trim()
    if (!reason) {
      message.warning('必须填写重新发放原因')
      return
    }
    setNanhaiPayoutAction(`${row.id}:retry`)
    try {
      const result = await retryNanhaiChallengePayout(activity.activityKey, row.id, reason)
      updateNanhaiDrawRow(row, result)
      message.success(`重新发放已处理，当前状态：${result?.payoutStatus || '-'}`)
    } catch (err) {
      message.error(err.message || '重新发放失败')
    } finally {
      setNanhaiPayoutAction('')
    }
  }, [activity.activityKey, updateNanhaiDrawRow])

  const tableColumns = useMemo(() => {
    const columns = buildAdminColumnsFromSchema(null, visibleColumns, Object.fromEntries(
      visibleColumns.map((column) => [
        column.key,
        {
          sortOrder: sortField === column.key ? (sortOrder === 'asc' ? 'ascend' : 'descend') : null,
        },
      ]),
    ))
    if (activity.type === 'fzqa') {
      for (const column of columns) {
        if (column.key === 'voucher' && isFraudWins) {
          column.fixed = 'left'
          column.width = 188
          column.ellipsis = false
          column.render = value => value ? (
            <Typography.Text strong copyable={{ text: value, tooltips: ['复制兑奖码', '已复制'] }}
              style={{ fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
              {value}
            </Typography.Text>
          ) : '—'
        }
        if (['started','submitted','drawn','redeemed','visited','changed'].includes(column.key)) column.width = 185
        if (/^q\d+$/.test(column.key)) {
          column.width = 76
          column.align = 'center'
        }
        if (['snapshot','before','after'].includes(column.key)) {
          column.width = 310
          column.ellipsis = false
          column.render = value => <span style={{ whiteSpace: 'normal' }}>{value || '—'}</span>
        }
      }
    }
    if (canRedeemFraud) {
      columns.push({
        title: '核销', key: 'redeem', fixed: 'right', width: 100,
        render: (_, row) => row.redeemed ? <Tag color="green">已领取</Tag> : !row.voucher ? '—' : (
          <Popconfirm title={`确认向${row.name || '该用户'}发放${row.prize || row.level || '奖品'}？`} description={`兑奖码 ${row.voucher}，核销后不可重复领取。`}
            okText="确认核销" cancelText="取消" onConfirm={async () => {
              try {
                await redeemFraudVoucher(activity.activityKey, row.voucher)
                message.success('已核销')
              } catch (e) { message.error(e.message) }
              setDataRefreshKey(n => n + 1)
            }}>
            <Button type="link" size="small">核销</Button>
          </Popconfirm>
        ),
      })
    }
    if (activity.type === 'xiangyu_global_treasure' && activeViewKey === 'xiangyu_global_treasure_draws') {
      const drawResultColumn = columns.find((column) => column.key === 'drawResult' || column.dataIndex === 'drawResult')
      if (drawResultColumn) {
        drawResultColumn.render = (value) => <Tag color={value === '中奖' ? 'green' : 'default'}>{value || '-'}</Tag>
      }
      const redemptionStatusColumn = columns.find((column) => column.key === 'redemptionStatus' || column.dataIndex === 'redemptionStatus')
      if (redemptionStatusColumn) {
        redemptionStatusColumn.render = (value) => {
          const color = value === '已核销' ? 'green' : value === '待核销' ? 'orange' : 'default'
          return <Tag color={color}>{value || '-'}</Tag>
        }
      }
    }
    if (activity.type === 'lucky_draw_20260920' && activeViewKey === 'lucky_draw_20260920_records') {
      const outcomeColumn = columns.find((column) => column.key === 'outcome' || column.dataIndex === 'outcome')
      if (outcomeColumn) {
        outcomeColumn.render = (value) => <Tag color={value === '中奖' ? 'green' : 'default'}>{value || '-'}</Tag>
      }
      const wonColumn = columns.find((column) => column.key === 'won' || column.dataIndex === 'won')
      if (wonColumn) {
        wonColumn.render = (value) => value ? <Tag color="green">是</Tag> : <Tag>否</Tag>
      }
    }
    if (activity.type === 'long_march_study' && activeViewKey === 'long_march_profiles') {
      const statusColumn = columns.find((column) => column.key === 'status' || column.dataIndex === 'status')
      if (statusColumn) {
        statusColumn.render = (value) => Number(value) === 0 ? <Tag color="red">已取消</Tag> : <Tag color="green">有效</Tag>
      }
      columns.push({
        title: '人工操作',
        key: 'profileActions',
        fixed: 'right',
        width: 280,
        render: (_, row) => (
          <Space size={6} wrap>
            <Button
              size="small"
              loading={adjustingProfileId === `${row.id}:add_points`}
              disabled={Boolean(adjustingProfileId)}
              onClick={() => handleAdjustProfile(row, 'add_points')}
            >
              补分
            </Button>
            <Button
              size="small"
              danger
              loading={adjustingProfileId === `${row.id}:deduct_points`}
              disabled={Boolean(adjustingProfileId)}
              onClick={() => handleAdjustProfile(row, 'deduct_points')}
            >
              扣分
            </Button>
            <Popconfirm
              title="确认清零该用户积分？"
              okText="清零"
              cancelText="取消"
              onConfirm={() => handleAdjustProfile(row, 'clear_points')}
            >
              <Button
                size="small"
                danger
                loading={adjustingProfileId === `${row.id}:clear_points`}
                disabled={Boolean(adjustingProfileId)}
              >
                清零
              </Button>
            </Popconfirm>
            {Number(row.status) === 0 ? (
              <Popconfirm
                title="确认恢复该用户排名资格？"
                okText="恢复"
                cancelText="取消"
                onConfirm={() => handleAdjustProfile(row, 'restore', { reason: '后台恢复排名资格' })}
              >
                <Button
                  size="small"
                  loading={adjustingProfileId === `${row.id}:restore`}
                  disabled={Boolean(adjustingProfileId)}
                >
                  恢复
                </Button>
              </Popconfirm>
            ) : (
              <Popconfirm
                title="确认取消该用户排名资格？"
                okText="取消资格"
                cancelText="返回"
                onConfirm={() => handleAdjustProfile(row, 'disqualify', { reason: '后台取消排名资格' })}
              >
                <Button
                  size="small"
                  loading={adjustingProfileId === `${row.id}:disqualify`}
                  disabled={Boolean(adjustingProfileId)}
                >
                  取消资格
                </Button>
              </Popconfirm>
            )}
          </Space>
        ),
      })
    }
    if (activity.type === 'nansha_open_mic' && ['nansha_open_mic_entries', 'nansha_open_mic_featured_entries', 'nansha_open_mic_rejected_entries', 'nansha_open_mic_published_entries'].includes(activeViewKey)) {
      const videoColumn = columns.find((column) => column.key === 'videoUrl' || column.dataIndex === 'videoUrl')
      if (videoColumn) {
        videoColumn.width = 260
        videoColumn.render = (value, row) => value ? <NanshaVideoPreview videoUrl={value} coverUrl={row.coverUrl} /> : '-'
      }
      const statusColumn = columns.find((column) => column.key === 'reviewStatus' || column.dataIndex === 'reviewStatus')
      if (statusColumn) {
        statusColumn.render = (value) => {
          const statusMap = {
            pending: { color: 'orange', text: '待初审' },
            featured: { color: 'blue', text: '已精选，待终审' },
            published: { color: 'green', text: '已上架' },
            rejected: { color: 'red', text: '初审不通过' },
          }
          const item = statusMap[value] || { color: 'default', text: value || '-' }
          return <Tag color={item.color}>{item.text}</Tag>
        }
      }
      if (activeViewKey === 'nansha_open_mic_entries') columns.push({
        title: '初审操作', key: 'nanshaReviewActions', fixed: 'right', width: 180,
        render: (_, row) => <Space size={6} wrap>
          <Button size="small" type="primary" loading={reviewingNanshaEntryId === `${row.id}:feature`} disabled={Boolean(reviewingNanshaEntryId)} onClick={() => handleReviewNanshaEntry(row, 'feature')}>精选</Button>
          <Button size="small" danger loading={reviewingNanshaEntryId === `${row.id}:reject`} disabled={Boolean(reviewingNanshaEntryId)} onClick={() => handleReviewNanshaEntry(row, 'reject')}>不通过</Button>
        </Space>,
      })
      if (activeViewKey === 'nansha_open_mic_featured_entries') columns.push({
        title: '终审操作', key: 'nanshaReviewActions', fixed: 'right', width: 180,
        render: (_, row) => <Space size={6} wrap>
          <Button size="small" type="primary" loading={reviewingNanshaEntryId === `${row.id}:publish`} disabled={Boolean(reviewingNanshaEntryId)} onClick={() => handleReviewNanshaEntry(row, 'publish')}>上架</Button>
          <Button size="small" loading={reviewingNanshaEntryId === `${row.id}:withdraw`} disabled={Boolean(reviewingNanshaEntryId)} onClick={() => handleReviewNanshaEntry(row, 'withdraw')}>撤回</Button>
        </Space>,
      })
      if (activeViewKey === 'nansha_open_mic_rejected_entries') columns.push({
        title: '初审操作', key: 'nanshaReviewActions', fixed: 'right', width: 180,
        render: (_, row) => <Space size={6} wrap>
          <Button size="small" type="primary" loading={reviewingNanshaEntryId === `${row.id}:restore_pending`} disabled={Boolean(reviewingNanshaEntryId)} onClick={() => handleReviewNanshaEntry(row, 'restore_pending')}>撤回到初审</Button>
        </Space>,
      })
      if (activeViewKey === 'nansha_open_mic_published_entries') columns.push({
        title: '操作', key: 'nanshaReviewActions', fixed: 'right', width: 120,
        render: (_, row) => (
          <Popconfirm
            title="确认撤回该已上架作品？"
            description="撤回后作品将回到终审精选，不再在前端展示。"
            okText="撤回"
            cancelText="取消"
            onConfirm={() => handleReviewNanshaEntry(row, 'withdraw_published')}
          >
            <Button
              size="small"
              loading={reviewingNanshaEntryId === `${row.id}:withdraw_published`}
              disabled={Boolean(reviewingNanshaEntryId)}
            >
              撤回
            </Button>
          </Popconfirm>
        ),
      })
    }
    if (activity.type === 'long_march_study' && activeViewKey === 'long_march_recordings') {
      const audioColumn = columns.find((column) => column.key === 'audioUrl' || column.dataIndex === 'audioUrl')
      if (audioColumn) {
        audioColumn.width = 240
        audioColumn.render = (value, row) => {
          const playableUrl = recordingPlayUrls[row.id] || (/\.(mp3|m4a|mp4|wav|ogg|aac)(?:[?#]|$)/i.test(value || '') ? value : '')
          if (playableUrl) {
            return <audio src={playableUrl} controls preload="none" style={{ width: 210, maxWidth: '100%' }} />
          }
          if (!value && !row.mediaId) return '-'
          return (
            <Button
              size="small"
              loading={loadingRecordingPlayId === row.id}
              disabled={Boolean(loadingRecordingPlayId)}
              onClick={() => handleLoadRecordingPlayUrl(row)}
            >
              加载播放
            </Button>
          )
        }
      }
      columns.push({
        title: '审核操作',
        key: 'reviewActions',
        fixed: 'right',
        width: 220,
        render: (_, row) => (
          <Space size={6} wrap>
            <Button
              size="small"
              type={row.status === 'approved' ? 'default' : 'primary'}
              loading={reviewingRecordingId === `${row.id}:approved`}
              disabled={Boolean(reviewingRecordingId) || row.status === 'approved'}
              onClick={() => handleReviewRecording(row, { status: 'approved' }, 'approved')}
            >
              通过
            </Button>
            <Button
              size="small"
              loading={reviewingRecordingId === `${row.id}:featured`}
              disabled={Boolean(reviewingRecordingId) || row.featured}
              onClick={() => handleReviewRecording(row, { status: 'approved', featured: true }, 'featured')}
            >
              精选
            </Button>
            <Popconfirm
              title="确认驳回该录音？"
              okText="驳回"
              cancelText="取消"
              onConfirm={() => handleReviewRecording(row, { status: 'rejected', featured: false, rejectReason: '后台审核驳回' }, 'rejected')}
            >
              <Button
                size="small"
                danger
                loading={reviewingRecordingId === `${row.id}:rejected`}
                disabled={Boolean(reviewingRecordingId) || row.status === 'rejected' || row.status === 'approved'}
              >
                驳回
              </Button>
            </Popconfirm>
          </Space>
        ),
      })
    }
    if (activity.type === 'long_march_study' && activeViewKey === 'long_march_share_screenshots') {
      const imageColumn = columns.find((column) => column.key === 'imageUrl' || column.dataIndex === 'imageUrl')
      if (imageColumn) {
        imageColumn.width = 96
        imageColumn.render = (value) => value ? (
          <Image
            src={value}
            alt="分享截图"
            width={56}
            height={56}
            style={{ objectFit: 'cover', borderRadius: 6 }}
          />
        ) : '-'
      }
      columns.push({
        title: '审核操作',
        key: 'shareReviewActions',
        fixed: 'right',
        width: 160,
        render: (_, row) => (
          <Space size={6} wrap>
            <Button
              size="small"
              type={row.status === 'approved' ? 'default' : 'primary'}
              loading={reviewingShareScreenshotId === `${row.id}:approved`}
              disabled={Boolean(reviewingShareScreenshotId) || row.status === 'approved'}
              onClick={() => handleReviewShareScreenshot(row, { status: 'approved' }, 'approved')}
            >
              通过
            </Button>
            <Popconfirm
              title="确认驳回该分享截图？"
              okText="驳回"
              cancelText="取消"
              onConfirm={() => handleReviewShareScreenshot(row, { status: 'rejected', rejectReason: '后台审核驳回' }, 'rejected')}
            >
              <Button
                size="small"
                danger
                loading={reviewingShareScreenshotId === `${row.id}:rejected`}
                disabled={Boolean(reviewingShareScreenshotId) || row.status === 'rejected'}
              >
                驳回
              </Button>
            </Popconfirm>
          </Space>
        ),
      })
    }
    if (activity.type === 'song_wish_lottery' && activeViewKey === 'song_wish_lottery_wishes') {
      const visibilityColumn = columns.find((column) => column.key === 'isVisible' || column.dataIndex === 'isVisible')
      if (visibilityColumn) {
        visibilityColumn.render = (value) => value ? <Tag color="green">展示中</Tag> : <Tag color="red">已撤回</Tag>
      }
      columns.push({
        title: '展示操作',
        key: 'songWishActions',
        fixed: 'right',
        width: 124,
        render: (_, row) => row.isVisible ? (
          <Popconfirm
            title="确认撤回该许愿内容？"
            description="撤回后该内容将不会在前台滚动区显示。"
            okText="撤回展示"
            cancelText="取消"
            onConfirm={() => handleRetractSongWish(row)}
          >
            <Button
              size="small"
              danger
              loading={retractingWishId === row.id}
              disabled={Boolean(retractingWishId)}
            >
              撤回展示
            </Button>
          </Popconfirm>
        ) : <Tag>已撤回</Tag>,
      })
    }
    if (activity.type === 'nanhai_inspection_challenge' && activeViewKey === 'nanhai_challenge_draws') {
      const payoutStatusColumn = columns.find((column) => column.key === 'payoutStatus' || column.dataIndex === 'payoutStatus')
      if (payoutStatusColumn) {
        payoutStatusColumn.render = (value) => {
          const color = value === 'success' ? 'green' : value === 'failed' ? 'red' : value ? 'orange' : 'default'
          return <Tag color={color}>{value || '-'}</Tag>
        }
      }
      columns.push({
        title: '发放操作',
        key: 'nanhaiPayoutActions',
        fixed: 'right',
        width: 190,
        render: (_, row) => (
          <Space size={6} wrap>
            <Button
              size="small"
              loading={nanhaiPayoutAction === `${row.id}:sync`}
              disabled={!row.payoutNo || Boolean(nanhaiPayoutAction)}
              onClick={() => handleNanhaiPayoutSync(row)}
            >
              同步微信
            </Button>
            {row.prizeAmount && row.status === 'miss' && ['failed', 'canceled'].includes(row.payoutStatus) ? (
              <Popconfirm
                title="系统会先核验微信终态，确认未成功后才允许重发，是否继续？"
                okText="继续"
                cancelText="取消"
                onConfirm={() => handleNanhaiPayoutRetry(row)}
              >
                <Button
                  size="small"
                  danger
                  loading={nanhaiPayoutAction === `${row.id}:retry`}
                  disabled={Boolean(nanhaiPayoutAction)}
                >
                  重新发放
                </Button>
              </Popconfirm>
            ) : null}
          </Space>
        ),
      })
    }
    if (activity.type === 'shide') {
      for (const column of columns) {
        if (column.key === 'userId') column.fixed = 'left'
        if (column.key === 'answers' || column.key === 'questionIds') {
          column.width = column.key === 'answers' ? 320 : 180
          column.ellipsis = false
          column.render = value => <span style={{ whiteSpace: 'normal' }}>{value || '—'}</span>
        }
      }
    }
    return columns
  }, [activity.activityKey, activity.type, canRedeemFraud, isFraudWins, activeViewKey, adjustingProfileId, handleAdjustProfile, handleLoadRecordingPlayUrl, handleNanhaiPayoutRetry, handleNanhaiPayoutSync, handleRetractSongWish, handleReviewNanshaEntry, handleReviewRecording, handleReviewShareScreenshot, loadingRecordingPlayId, nanhaiPayoutAction, recordingPlayUrls, retractingWishId, reviewingNanshaEntryId, reviewingRecordingId, reviewingShareScreenshotId, sortField, sortOrder, visibleColumns])

  async function handleExport() {
    if (!activeViewKey || !activeView?.canExport) return
    setExporting(true)
    setError('')
    try {
      const result = await exportDataRows(activity.activityKey, activeViewKey, {
        keyword,
        sortField,
        sortOrder,
        date: appointmentDate,
        slot: appointmentSlot,
        status,
        phaseNo,
        fields: exportableFieldKeys,
      })
      downloadCsv(result.filename || `${activity.activityKey}-${activeViewKey}.csv`, result.csv || '')
      message.success('CSV 已导出')
    } catch (err) {
      const text = getExportErrorMessage(err)
      setError(text)
      message.error(text)
    } finally {
      setExporting(false)
    }
  }

  function handleTableChange(pagination, filters, sorter) {
    if (pagination?.current !== page) setPage(pagination.current || 1)
    if (sorter?.field) {
      setSortField(sorter.order ? sorter.field : '')
      setSortOrder(sorter.order === 'ascend' ? 'asc' : 'desc')
      setPage(1)
    }
  }

  return (
    <AdminDataViewShell
      title="数据表"
      description={activeView?.description || '选择一个授权数据视图'}
      views={views}
      activeViewKey={activeViewKey}
      onChangeView={(viewKey) => {
        latestDataRequest.current += 1
        if (activity.type === 'fzqa') setKeyword('')
        setActiveViewKey(viewKey)
        setData(emptyData)
        setPage(1)
        setSortField('')
        setAppointmentDate('')
        setAppointmentSlot('')
        setStatus('')
      }}
      error={error}
      loading={schemaLoading}
    >
      <AdminTableBlock
        key={`${activity.activityKey}:${activeViewKey}`}
        toolbar={(
          <AdminDataToolbar
            search={(
              <Space wrap>
                {!['fz_stock', 'fz_changes'].includes(activeViewKey) && <Input.Search
                  allowClear
                  prefix={canSearchVoucher ? <span>兑奖码</span> : <SearchOutlined />}
                  aria-label={canSearchVoucher ? '搜索兑奖码、姓名、手机号或 ID' : undefined}
                  placeholder={canSearchVoucher ? '也可查姓名 / 手机号 / ID' : getKeywordPlaceholder(activity, activeViewKey)}
                  value={keyword}
                  onChange={(event) => {
                    setKeyword(event.target.value)
                    setPage(1)
                  }}
                  onSearch={(value) => {
                    setKeyword(value)
                    setPage(1)
                  }}
                  style={{ width: canSearchVoucher ? 290 : 260 }}
                />}
                {activity.type === 'fzqa' && <>
                  {activeViewKey !== 'fz_stock' && <Input type="date" aria-label="流水日期" style={{ width: 155 }} value={appointmentDate}
                    onChange={e => { setAppointmentDate(e.target.value); setPage(1) }} />}
                  {fraudStatuses[activeViewKey] && <Select aria-label="参与状态" style={{ width: 120 }} value={status}
                    options={[{ value: '', label: '全部状态' }, ...fraudStatuses[activeViewKey].map(value => ({ value, label: fraudLabels[value] }))]}
                    onChange={value => { setStatus(value); setPage(1) }} />}
                  {['fz_all','fz_wins','fz_draws'].includes(activeViewKey) && <Select aria-label="奖项" style={{ width: 120 }} value={appointmentSlot}
                    options={['全部奖项','一等奖','二等奖','三等奖'].map((label,i) => ({ label, value: ['', 'A', 'B', 'C'][i] }))}
                    onChange={value => { setAppointmentSlot(value); setPage(1) }} />}
                  <Button onClick={() => setDataRefreshKey(n => n + 1)}>刷新</Button>
                </>}
                {activity.type === 'shide' && <>
                  {activeViewKey === 'shide_daily' && <>
                    <Select aria-label="学习日期" value={appointmentDate} style={{ width: 130 }}
                      options={[{ value: '', label: '全部日期' }, ...Array.from({ length: 10 }, (_, i) => ({ value: '2026-12-' + (i + 18), label: '12月' + (i + 18) + '日' }))]}
                      onChange={value => { setAppointmentDate(value); setPage(1) }} />
                    <Select aria-label="参与状态" value={status} style={{ width: 130 }}
                      options={[{ value: '', label: '全部状态' }, { value: 'learning', label: '学习中' }, { value: 'ready', label: '学习达标' }, { value: 'started', label: '答题中' }, { value: 'submitted', label: '已交卷' }]}
                      onChange={value => { setStatus(value); setPage(1) }} />
                  </>}
                  <Button onClick={() => setDataRefreshKey(n => n + 1)}>刷新</Button>
                </>}
                {activity.type === 'appointment' ? (
                  <>
                    <Input
                      allowClear
                      placeholder={activeViewKey === 'appointment_whitelist' ? '允许日期 YYYY-MM-DD' : '预约日期 YYYY-MM-DD'}
                      value={appointmentDate}
                      onChange={(event) => {
                        setAppointmentDate(event.target.value.trim())
                        setPage(1)
                      }}
                      style={{ width: 180 }}
                    />
                    <Input
                      allowClear
                      placeholder="时间段"
                      value={appointmentSlot}
                      onChange={(event) => {
                        setAppointmentSlot(event.target.value.trim())
                        setPage(1)
                      }}
                      style={{ width: 180 }}
                    />
                    <Select
                      value={status}
                      onChange={(value) => {
                        setStatus(value)
                        setPage(1)
                      }}
                      style={{ width: 140 }}
                      options={getAppointmentStatusOptions(activeViewKey)}
                    />
                  </>
                ) : null}
                {activity.type === 'nanhai_inspection_challenge' ? (
                  <Select
                    allowClear
                    placeholder="筛选状态"
                    value={status || undefined}
                    onChange={(value) => {
                      setStatus(value || '')
                      setPage(1)
                    }}
                    style={{ width: 180 }}
                    options={getNanhaiStatusOptions(activeViewKey)}
                  />
                ) : null}
              </Space>
            )}
            showColumns={Boolean(data.columns.length)}
            columnOptions={data.columns.map((column) => ({ label: column.title, value: column.key }))}
            selectedColumnKeys={data.columns.filter((column) => !hiddenColumns[column.key]).map((column) => column.key)}
            onChangeColumns={(keys) => {
              const selected = new Set(keys)
              setHiddenColumnsByView((current) => ({
                ...current,
                [activeViewKey]: Object.fromEntries(data.columns.map((column) => [column.key, !selected.has(column.key)])),
              }))
            }}
            exportDisabled={!activeViewKey || !activeView?.canExport || !exportableFieldKeys.length}
            exporting={exporting}
            onExport={handleExport}
            exportTooltip={!activeView?.canExport ? '当前账号无导出权限' : (!exportableFieldKeys.length ? '当前没有可导出的字段' : '')}
          />
        )}
        tableProps={{
          rowKey: (row, index) => `${activeViewKey}:${row.attemptId ?? row.drawId ?? row.id ?? row.participantId ?? 'row'}:${row.questionNo ?? row.mode ?? index}`,
          columns: tableColumns,
          dataSource: data.rows,
          loading: loading || schemaLoading,
          pagination: {
            current: data.pagination?.page || page,
            pageSize,
            total: data.pagination?.total || 0,
            showSizeChanger: false,
            showTotal: (total) => `共 ${total} 条`,
          },
          onChange: handleTableChange,
        }}
      />
    </AdminDataViewShell>
  )
}

function NanshaVideoPreview({ videoUrl, coverUrl }) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return <span style={{ color: '#d4380d', lineHeight: 1.5 }}>视频文件不可播放<br />请让用户重新上传视频</span>
  }
  return (
    <video controls preload="metadata" playsInline webkit-playsinline="true" poster={coverUrl} onError={() => setFailed(true)} style={{ width: 230, maxHeight: 180, borderRadius: 6, background: '#000' }}>
      <source src={videoUrl} type="video/mp4" />
      当前浏览器不支持视频播放
    </video>
  )
}

function getNanhaiStatusOptions(viewKey) {
  if (viewKey === 'nanhai_challenge_progress') return [
    { value: 'in_progress', label: '闯关中' },
    { value: 'completed', label: '已通关' },
  ]
  if (viewKey === 'nanhai_challenge_answers') return [
    { value: 'correct', label: '答对' },
    { value: 'wrong', label: '答错' },
  ]
  if (viewKey === 'nanhai_challenge_draws') return [
    { value: 'paying', label: '等待微信终态' },
    { value: 'won', label: '中奖且已到账' },
    { value: 'miss', label: '未中奖' },
    { value: 'payout:failed', label: '微信发放失败' },
  ]
  if (viewKey === 'nanhai_challenge_authorizations') return [
    { value: 'WAIT_USER_CONFIRM', label: '待用户授权' },
    { value: 'TAKING_EFFECT', label: '授权生效' },
    { value: 'CLOSED', label: '授权关闭' },
  ]
  if (viewKey === 'nanhai_challenge_payout_orders') return [
    { value: 'pending', label: '待受理/未知' },
    { value: 'accepted', label: 'ACCEPTED' },
    { value: 'processing', label: 'PROCESSING / TRANSFERING' },
    { value: 'success', label: 'SUCCESS' },
    { value: 'failed', label: 'FAIL / CANCELLED' },
  ]
  if (viewKey === 'nanhai_challenge_payout_logs') return [
    { value: 'success', label: '操作成功' },
    { value: 'failed', label: '操作异常/失败' },
  ]
  return []
}

const fraudLabels = { started:'答题中',submitted:'已交卷',failed:'未全对',passed:'全对',eligible:'待抽奖',drawn:'已抽奖',miss:'未中奖',win:'中奖',pending:'待领取',redeemed:'已领取' }
const fraudStatuses = {
  fz_all: Object.keys(fraudLabels),
  fz_answers: ['failed','passed','eligible'],
  fz_draws: ['win','miss','pending','redeemed'],
  fz_wins: ['pending','redeemed'],
}

function getKeywordPlaceholder(activity, viewKey) {
  if (activity.type === 'fzqa') {
    if (viewKey === 'fz_visits') return '访客 ID / 用户 ID'
    return ['fz_answers', 'fz_wins'].includes(viewKey) ? '姓名 / 手机号 / ID / 昵称' : '姓名 / 手机号 / ID / 兑奖码'
  }
  if (activity.type === 'shide') return '搜索姓名 / 单位 / 手机号 / ID / 昵称'
  if (activity.type === 'appointment') {
    return viewKey === 'appointment_bookings'
      ? '搜索房号 / 姓名 / 手机号'
      : '搜索房号 / 姓名'
  }
  if (activity.type === 'material_review_registration') {
    return '搜索单位 / 姓名 / 联系方式'
  }
  return '输入关键词'
}

function getAppointmentStatusOptions(viewKey) {
  if (viewKey === 'appointment_bookings') {
    return [
      { value: '', label: '全部状态' },
      { value: 'booked', label: '已预约' },
    ]
  }
  return [
    { value: '', label: '全部状态' },
    { value: '1', label: '启用' },
    { value: '0', label: '禁用' },
  ]
}

function getExportErrorMessage(err) {
  if (err?.errorCode === 'no_export_fields' || err?.message === '没有可导出的字段，请先配置字段权限') {
    return '没有可导出的字段，请先配置字段权限'
  }
  if (err?.status === 403 || err?.response?.code === 403) return '无导出权限'
  return err?.message || '导出失败'
}

function downloadCsv(filename, csv) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
