import { useEffect, useMemo, useState } from 'react'
import {
  Avatar,
  Button,
  Card,
  Collapse,
  Empty,
  Input,
  Layout,
  message,
  Modal,
  QRCode,
  Select,
  Space,
  Tabs,
  Tag,
  Tooltip,
  Typography,
} from 'antd'
import {
  BarChartOutlined,
  CopyOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  LinkOutlined,
  LoginOutlined,
  LogoutOutlined,
  QrcodeOutlined,
  SearchOutlined,
  CloudSyncOutlined,
  CodeOutlined,
  SettingOutlined,
  TableOutlined,
  TeamOutlined,
  ToolOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import AccountPage from './AccountPage'
import { FlowerSettings, FlowerUserManager } from '../components/FlowerAdmin'
import ActivityConfigPage from './ActivityConfigPage'
import TechRateAdmin from '../components/TechRateAdmin'
import ActivityDashboard from './ActivityDashboard'
import DataViewPage from './DataViewPage'
import { TrafficQuizData, TrafficQuizOverview } from '../components/TrafficQuizAdmin'
import LoginLogPage from './LoginLogPage'
import OperationLogPage from './OperationLogPage'
import PaymentTestPage from './PaymentTestPage'
import PermissionPage from './PermissionPage'
import QuizQuestionImportPage from './QuizQuestionImportPage'
import QualityMonthAdminPage from './QualityMonthAdminPage'
import NovoQualityMonthAdminPage from './NovoQualityMonthAdminPage'
import { getActivityCdnRefreshProgress, getDataSchema, getDeployment, refreshActivityCdn, startDeployment } from '../api'

const { Header, Sider, Content } = Layout
const { Text, Title } = Typography
const WEB_ORIGIN = 'https://web.zice8.com'

const tabs = [
  { key: 'overview', label: '概览', icon: <DashboardOutlined /> },
  { key: 'activityConfig', label: '活动配置', icon: <SettingOutlined /> },
  { key: 'dashboard', label: '数据看板', icon: <BarChartOutlined /> },
  { key: 'data', label: '数据表', icon: <TableOutlined /> },
  { key: 'flowerUsers', label: '用户管理', icon: <UserOutlined />, activityTypes: ['flower_quiz'] },
  { key: 'quizImport', label: '题库导入', icon: <UploadOutlined />, activityTypes: ['quiz'] },
  { key: 'qualityMonth', label: '质量月管理', icon: <SafetyCertificateOutlined />, activityTypes: ['otsuka_quality_month_quiz', 'novo_quality_month'] },
  { key: 'permissions', label: '权限配置', icon: <TeamOutlined /> },
  { key: 'accounts', label: '账号管理', icon: <TeamOutlined /> },
  { key: 'loginLogs', label: '登录日志', icon: <LoginOutlined /> },
  { key: 'logs', label: '操作日志', icon: <DatabaseOutlined /> },
  { key: 'paymentTest', label: '支付链路测试', icon: <ToolOutlined /> },
]

const phaseQuizLotteryScopeOptions = [
  { value: 'all', label: '总览' },
  ...Array.from({ length: 6 }, (_, index) => ({
    value: String(index + 1),
    label: `第${index + 1}期`,
  })),
]

export default function AdminLayout({
  adminUser,
  activities,
  selectedActivity,
  onActivityUpdate,
  activeTab,
  onSelectActivity,
  onChangeTab,
  onLogout,
}) {
  const [keyword, setKeyword] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [quizViewKeysByActivity, setQuizViewKeysByActivity] = useState({})
  const [phaseScopeByActivity, setPhaseScopeByActivity] = useState({})
  const [qrActivity, setQrActivity] = useState(null)
  const [deployOpen, setDeployOpen] = useState(false)
  const [deployment, setDeployment] = useState(null)
  const [deployError, setDeployError] = useState('')
  const [deployLoading, setDeployLoading] = useState(false)
  const [cdnLoading, setCdnLoading] = useState(false)
  const [cdnTask, setCdnTask] = useState(null)

  useEffect(() => {
    if (!cdnTask?.taskId) return undefined
    let active = true
    let timer
    let failures = 0
    const startedAt = Date.now()
    const poll = async () => {
      if (Date.now() - startedAt > 15 * 60 * 1000) {
        setCdnTask((current) => current?.sequence === cdnTask.sequence ? { ...current, status: 'QueryError', error: '15 分钟内未获取到完成状态，请到阿里云控制台核查' } : current)
        return
      }
      try {
        const result = await getActivityCdnRefreshProgress(cdnTask.activityKey, cdnTask.taskId)
        if (!active) return
        failures = 0
        setCdnTask((current) => current?.sequence === cdnTask.sequence ? { ...current, ...result, error: '' } : current)
        if (['Complete', 'Failed', 'Timeout', 'Canceled'].includes(result.status)) return
      } catch (error) {
        if (!active) return
        failures += 1
        if (failures >= 3) {
          setCdnTask((current) => current?.sequence === cdnTask.sequence ? { ...current, status: 'QueryError', error: error.message } : current)
          return
        }
      }
      timer = window.setTimeout(poll, 2500)
    }
    poll()
    return () => { active = false; window.clearTimeout(timer) }
  }, [cdnTask?.activityKey, cdnTask?.taskId, cdnTask?.sequence])

  useEffect(() => {
    if (!deployOpen) return undefined
    let alive = true
    const refresh = () => getDeployment().then((result) => {
      if (alive) { setDeployment(result); setDeployError('') }
    }).catch((error) => {
      if (alive) setDeployError(error.message)
    })
    refresh()
    const timer = window.setInterval(refresh, 2500)
    return () => { alive = false; window.clearInterval(timer) }
  }, [deployOpen])

  const confirmDeployment = () => Modal.confirm({
    title: '运行全站部署脚本？',
    content: '将执行宝塔服务器上的 deploy-zice8-all.sh。部署期间 Web 和 API 可能短暂不可用。',
    okText: '确认运行',
    cancelText: '取消',
    onOk: async () => {
      setDeployLoading(true)
      try {
        setDeployment(await startDeployment())
        setDeployOpen(true)
        message.success('部署任务已启动')
      } catch (error) {
        message.error(error.message)
        throw error
      } finally {
        setDeployLoading(false)
      }
    },
  })

  const confirmCdnRefresh = (activity) => Modal.confirm({
    title: '确认刷新当前活动 CDN？',
    content: <div>将提交以下 URL 的文件刷新任务：<br /><Text copyable>{buildActivityUrl(activity)}</Text></div>,
    okText: '确认刷新',
    cancelText: '取消',
    onOk: async () => {
      setCdnLoading(true)
      try {
        const result = await refreshActivityCdn(activity.activityKey)
        setCdnTask((current) => ({ activityKey: activity.activityKey, taskId: result.taskId, status: 'Pending', percent: 0, error: '', sequence: (current?.sequence || 0) + 1 }))
        message.success(`刷新任务已提交：${result.taskId}`)
      } catch (error) {
        message.error(error.message)
        throw error
      } finally {
        setCdnLoading(false)
      }
    },
  })

  useEffect(() => {
    if (!selectedActivity || selectedActivity.type !== 'quiz') return
    const activityKey = selectedActivity.activityKey
    if (quizViewKeysByActivity[activityKey]) return
    let alive = true
    getDataSchema(activityKey)
      .then((schema) => {
        if (!alive) return
        const viewKeys = new Set((schema?.views || []).map((view) => view.viewKey))
        setQuizViewKeysByActivity((current) => ({ ...current, [activityKey]: viewKeys }))
      })
      .catch(() => {
        if (!alive) return
        setQuizViewKeysByActivity((current) => ({ ...current, [activityKey]: new Set() }))
      })
    return () => {
      alive = false
    }
  }, [quizViewKeysByActivity, selectedActivity])

  const currentQuizViewKeys = selectedActivity?.type === 'quiz'
    ? quizViewKeysByActivity[selectedActivity.activityKey] || null
    : null
  const canManageActivityConfig = adminUser.role === 'super_admin'
  const canAccessQuizImport = selectedActivity?.type === 'quiz'
    ? (currentQuizViewKeys ? currentQuizViewKeys.has('quiz_import') : true)
    : false
  const canAccessQuizOverview = selectedActivity?.type === 'quiz'
    ? (currentQuizViewKeys ? currentQuizViewKeys.has('quiz_overview') : true)
    : true
  const selectedPhaseScope = selectedActivity?.type === 'phase_quiz_lottery'
    ? phaseScopeByActivity[selectedActivity.activityKey] || 'all'
    : 'all'
  const techRateView = selectedActivity?.type === 'tech_rate'
    ? <TechRateAdmin key={selectedActivity.activityKey} activity={selectedActivity} view={activeTab} />
    : null
  const selectedActivityUrl = selectedActivity ? buildActivityUrl(selectedActivity) : ''

  const visibleTabs = tabs.filter((tab) => {
    if (adminUser.role !== 'super_admin' && ['accounts', 'permissions', 'loginLogs', 'logs', 'paymentTest'].includes(tab.key)) return false
    if (tab.key === 'flowerUsers' && (!canManageActivityConfig || selectedActivity?.type !== 'flower_quiz')) return false
    if (tab.key === 'activityConfig' && !canManageActivityConfig) return false
    if (tab.activityTypes?.length && selectedActivity && !tab.activityTypes.includes(selectedActivity.type)) return false
    if (tab.key === 'quizImport' && selectedActivity?.type === 'quiz' && !canAccessQuizImport) return false
    if (selectedActivity?.type === 'quiz' && ['overview', 'dashboard'].includes(tab.key) && !canAccessQuizOverview) return false
    return true
  })
  const activityTypes = useMemo(() => Array.from(new Set(activities.map((activity) => activity.type))).filter(Boolean), [activities])
  const filteredActivities = useMemo(
    () =>
      activities.filter((activity) => {
        const text = `${activity.title} ${activity.activityKey} ${activity.type}`.toLowerCase()
        const matchesKeyword = !keyword.trim() || text.includes(keyword.trim().toLowerCase())
        const matchesType = !typeFilter || activity.type === typeFilter
        const matchesStatus = !statusFilter || String(activity.status) === statusFilter
        return matchesKeyword && matchesType && matchesStatus
      }),
    [activities, keyword, statusFilter, typeFilter],
  )

  useEffect(() => {
    if (activeTab === 'paymentTest' && adminUser.role !== 'super_admin') {
      onChangeTab('overview')
      return
    }
    if (!selectedActivity) return
    if (activeTab === 'activityConfig' && !canManageActivityConfig) {
      onChangeTab('overview')
    }
    if (activeTab === 'quizImport' && selectedActivity.type === 'quiz' && !canAccessQuizImport) {
      onChangeTab('data')
    }
    if (selectedActivity.type === 'quiz' && ['overview', 'dashboard'].includes(activeTab) && !canAccessQuizOverview) {
      onChangeTab('data')
    }
  }, [activeTab, adminUser.role, canAccessQuizImport, canAccessQuizOverview, canManageActivityConfig, onChangeTab, selectedActivity])

  return (
    <Layout className="admin-shell">
      <Header className="admin-topbar">
        <div className="admin-brand">
          <strong>Zice8 Admin</strong>
          <span>活动数据控制台</span>
        </div>
        <Space size={12} className="admin-topbar-user">
          {adminUser.role === 'super_admin' ? (
            <Button icon={<CodeOutlined />} onClick={() => setDeployOpen(true)}>运行终端</Button>
          ) : null}
          <Avatar icon={<UserOutlined />} />
          <div className="admin-user-meta">
            <Text strong>{adminUser.nickname || adminUser.username}</Text>
            <Tag color={adminUser.role === 'super_admin' ? 'blue' : 'default'}>{adminUser.role}</Tag>
          </div>
          <Tooltip title="退出登录">
            <Button icon={<LogoutOutlined />} onClick={onLogout}>退出</Button>
          </Tooltip>
        </Space>
      </Header>

      <Layout className="admin-body">
        <Sider width={280} className="admin-sider">
          <Space direction="vertical" size={10} className="admin-sider-filters">
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索活动名称 / key / 类型"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
            <Space.Compact block>
              <Select
                value={typeFilter}
                onChange={setTypeFilter}
                style={{ width: '50%' }}
                options={[{ value: '', label: '全部类型' }, ...activityTypes.map((type) => ({ value: type, label: type }))]}
              />
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                style={{ width: '50%' }}
                options={[
                  { value: '', label: '全部状态' },
                  { value: '1', label: '启用' },
                  { value: '0', label: '禁用' },
                ]}
              />
            </Space.Compact>
          </Space>
          <div className="admin-activity-list">
            {filteredActivities.length ? (
              filteredActivities.map((activity) => (
                <button
                  type="button"
                  key={activity.activityKey}
                  className={`admin-activity-item ${activity.activityKey === selectedActivity?.activityKey ? 'is-active' : ''}`}
                  onClick={() => onSelectActivity(activity.activityKey)}
                >
                  <span>{activity.title}</span>
                  <small>{activity.activityKey}</small>
                  <Space size={6}>
                    <Tag color="blue">{activity.type}</Tag>
                    <Tag color={activity.status === 1 ? 'green' : 'red'}>{activity.status === 1 ? '启用' : '禁用'}</Tag>
                  </Space>
                </button>
              ))
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无可访问活动" />
            )}
          </div>
        </Sider>

        <Content className="admin-content">
          {selectedActivity && !['loginLogs', 'paymentTest'].includes(activeTab) ? (
            <Card className="admin-activity-card" size="small">
              <div className={`admin-activity-summary ${selectedActivity.type === 'phase_quiz_lottery' ? 'is-phase-scoped' : ''}`}>
                <div>
                  <Text type="secondary">当前活动</Text>
                  <div className="admin-activity-title-line">
                    <Title level={4} style={{ margin: 0 }}>
                      <a href={selectedActivityUrl} target="_blank" rel="noreferrer">
                        {selectedActivity.title}
                      </a>
                    </Title>
                    <Tooltip title="打开活动链接">
                      <Button
                        type="text"
                        size="small"
                        icon={<LinkOutlined />}
                        href={selectedActivityUrl}
                        target="_blank"
                      />
                    </Tooltip>
                    <Tooltip title="复制活动链接">
                      <Button
                        type="text"
                        size="small"
                        icon={<CopyOutlined />}
                        onClick={() => copyActivityUrl(selectedActivityUrl)}
                      />
                    </Tooltip>
                    <Tooltip title="活动二维码">
                      <Button
                        type="text"
                        size="small"
                        icon={<QrcodeOutlined />}
                        onClick={() => setQrActivity(selectedActivity)}
                      />
                    </Tooltip>
                    {adminUser.role === 'super_admin' ? (
                      <>
                      <Tooltip title="刷新当前活动 CDN">
                        <Button
                          type="text"
                          size="small"
                          icon={<CloudSyncOutlined />}
                          loading={cdnLoading}
                          onClick={() => confirmCdnRefresh(selectedActivity)}
                        />
                      </Tooltip>
                      {cdnTask?.activityKey === selectedActivity.activityKey ? (
                        <Text className="admin-cdn-progress" title={cdnTask.error || cdnTask.description || ''}>
                          {cdnTask.status === 'Complete' ? '刷新成功 100%' :
                            ['Failed', 'Timeout', 'Canceled'].includes(cdnTask.status) ? `刷新失败 ${cdnTask.percent}%` :
                              cdnTask.status === 'QueryError' ? '进度查询失败' : `刷新中 ${cdnTask.percent}%`}
                        </Text>
                      ) : null}
                      </>
                    ) : null}
                  </div>
                </div>
                <div><Text type="secondary">Activity Key</Text><strong>{selectedActivity.activityKey}</strong></div>
                <div><Text type="secondary">类型</Text><strong>{selectedActivity.type}</strong></div>
                <div><Text type="secondary">开始时间</Text><strong>{formatDate(selectedActivity.startTime)}</strong></div>
                <div><Text type="secondary">结束时间</Text><strong>{formatDate(selectedActivity.endTime)}</strong></div>
                {selectedActivity.type === 'phase_quiz_lottery' ? (
                  <div className="admin-phase-scope">
                    <Text type="secondary">数据范围</Text>
                    <Select
                      value={selectedPhaseScope}
                      onChange={(value) => {
                        setPhaseScopeByActivity((current) => ({
                          ...current,
                          [selectedActivity.activityKey]: value,
                        }))
                      }}
                      options={phaseQuizLotteryScopeOptions}
                      style={{ width: 140 }}
                    />
                  </div>
                ) : null}
              </div>
            </Card>
          ) : null}

          {selectedActivity?.type === 'flower_quiz' && (
            <Space wrap className="flower-admin-links">
              {canManageActivityConfig && <Button onClick={() => onChangeTab('activityConfig')}>活动时间与奖品配置</Button>}
              <Button onClick={() => onChangeTab('data')}>参与明细与现场核销</Button>
              {canManageActivityConfig && <Button danger onClick={() => onChangeTab('flowerUsers')}>按用户 ID 删除</Button>}
            </Space>
          )}
          <Tabs
            className="admin-tabs"
            activeKey={activeTab}
            onChange={onChangeTab}
            items={visibleTabs.map((tab) => ({ key: tab.key, label: <Space size={6}>{tab.icon}{tab.label}</Space> }))}
          />

          {!selectedActivity && !['loginLogs', 'paymentTest'].includes(activeTab) ? <Card><Empty description="请选择左侧活动" /></Card> : null}
          {selectedActivity && activeTab === 'overview' ? techRateView || (selectedActivity.type === 'jtqa' ? <TrafficQuizOverview activity={selectedActivity} /> : <ActivityDashboard activity={selectedActivity} compact phaseScope={selectedPhaseScope} />) : null}
          {selectedActivity?.type === 'flower_quiz' && activeTab === 'flowerUsers' && canManageActivityConfig && (
            <FlowerUserManager key={selectedActivity.activityKey} activity={selectedActivity} />
          )}
          {selectedActivity && activeTab === 'activityConfig' && canManageActivityConfig ? (
            selectedActivity.type === 'flower_quiz' ? <div className="admin-stack">
              <FlowerSettings key={selectedActivity.activityKey} activity={selectedActivity} onActivityUpdate={onActivityUpdate} />
              <Collapse items={[{ key: 'common', label: '通用配置（背景音乐）', children: <ActivityConfigPage activity={selectedActivity} /> }]} />
            </div> : <ActivityConfigPage activity={selectedActivity} />
          ) : null}
          {selectedActivity && activeTab === 'activityConfig' && !canManageActivityConfig ? <Card><Empty description="无权修改活动配置" /></Card> : null}
          {selectedActivity && activeTab === 'dashboard' ? techRateView || (selectedActivity.type === 'jtqa' ? <TrafficQuizOverview activity={selectedActivity} /> : <ActivityDashboard activity={selectedActivity} phaseScope={selectedPhaseScope} />) : null}
          {selectedActivity && activeTab === 'data' ? techRateView || (selectedActivity.type === 'jtqa' ? <TrafficQuizData activity={selectedActivity} /> : <DataViewPage activity={selectedActivity} canRedeemFraud={canManageActivityConfig} phaseScope={selectedPhaseScope} />) : null}
          {selectedActivity && activeTab === 'quizImport' && selectedActivity.type === 'quiz' && canAccessQuizImport ? <QuizQuestionImportPage activity={selectedActivity} /> : null}
          {selectedActivity && activeTab === 'quizImport' && selectedActivity.type === 'quiz' && !canAccessQuizImport ? <Card><Empty description="无权访问题库导入，请联系管理员授权。" /></Card> : null}
          {selectedActivity && activeTab === 'qualityMonth' && selectedActivity.type === 'otsuka_quality_month_quiz' ? <QualityMonthAdminPage activity={selectedActivity} /> : null}
          {selectedActivity && activeTab === 'qualityMonth' && selectedActivity.type === 'novo_quality_month' ? <NovoQualityMonthAdminPage activity={selectedActivity} /> : null}
          {selectedActivity && activeTab === 'accounts' && adminUser.role === 'super_admin' ? <AccountPage /> : null}
          {activeTab === 'loginLogs' && adminUser.role === 'super_admin' ? <LoginLogPage /> : null}
          {selectedActivity && activeTab === 'permissions' && adminUser.role === 'super_admin' ? <PermissionPage activity={selectedActivity} activities={activities} /> : null}
          {selectedActivity && activeTab === 'logs' ? <OperationLogPage activity={selectedActivity} /> : null}
          {activeTab === 'paymentTest' && adminUser.role === 'super_admin' ? <PaymentTestPage /> : null}
        </Content>
      </Layout>
      <Modal
        title="部署终端"
        open={deployOpen}
        width={800}
        onCancel={() => setDeployOpen(false)}
        footer={<Button type="primary" icon={<CodeOutlined />} loading={deployLoading} disabled={!deployment?.configured || deployment?.run?.running} onClick={confirmDeployment}>运行部署脚本</Button>}
      >
        <Text type="secondary">固定执行 /www/scripts/deploy-zice8-all.sh；日志每 2.5 秒更新。</Text>
        <div className="admin-deploy-status">
          {deployError || (!deployment?.configured ? '服务器尚未配置脚本路径或 API 无法读取脚本' : !deployment.run ? '尚无部署记录' : deployment.run.running ? '部署中…' : deployment.run.interrupted ? '部署进程已中断，请检查日志后重新运行' : deployment.run.exitCode === 0 ? '部署成功' : `部署失败（退出码 ${deployment.run.exitCode}）`)}
        </div>
        <pre className="admin-deploy-log">{deployment?.run?.log || '等待输出…'}</pre>
      </Modal>
      <Modal
        title="活动二维码"
        open={Boolean(qrActivity)}
        footer={null}
        onCancel={() => setQrActivity(null)}
        centered
      >
        {qrActivity ? (
          <div className="admin-activity-qr">
            <QRCode value={buildActivityUrl(qrActivity)} size={220} />
            <Text copyable={{ text: buildActivityUrl(qrActivity) }}>{buildActivityUrl(qrActivity)}</Text>
          </div>
        ) : null}
      </Modal>
    </Layout>
  )
}

function formatDate(value) {
  if (!value) return '-'
  return String(value).replace('T', ' ').slice(0, 16)
}

function buildActivityUrl(activity) {
  const key = encodeURIComponent(activity.activityKey)
  if (activity.type === 'long_march_study') {
    return `${WEB_ORIGIN}/${encodeURIComponent(activity.type)}/${key}`
  }
  const pathPrefixByType = {
    appointment: '/appointment',
    brochure_quiz_lottery: '/brochure-quiz-lottery',
    phase_quiz_lottery: '/phase-quiz-lottery',
    material_review_registration: '/material-registration',
    pdf: '/pdf',
    tjrcb_pension_manual: '/tjrcb-pension-manual',
    tufe_campus_open_day: '/tufe-campus-open-day',
    xiwuqi_99_road_night: '/xiwuqi-99-road-night',
    latex_allergy_risk_test: '/latex-allergy-risk-test',
    longwen_beer_quiz: '/longwen-beer-quiz',
    otsuka_quality_month_quiz: '/quality-month',
    novo_quality_month: '/novo-quality-month',
    quiz: '/quiz',
  }
  const prefix = pathPrefixByType[activity.type] || `/${encodeURIComponent(activity.type || '')}`
  return `${WEB_ORIGIN}${prefix}/${key}`
}

async function copyActivityUrl(url) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url)
    } else {
      const textarea = document.createElement('textarea')
      textarea.value = url
      textarea.style.position = 'fixed'
      textarea.style.left = '-9999px'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      textarea.remove()
    }
    message.success('活动链接已复制')
  } catch {
    message.error('复制失败，请手动复制链接')
  }
}
