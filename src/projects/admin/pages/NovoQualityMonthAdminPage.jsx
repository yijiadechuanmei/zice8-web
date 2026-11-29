/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Card, Input, Popconfirm, Select, Space, Table, Tag, Typography, message } from 'antd'
import { clearNovoQualityMonthData, getNovoQualityMonthSettings, updateNovoQualityMonthCurrentWeek, updateNovoQualityMonthWeekSchedule } from '../api'

const { Text, Title } = Typography
const wallInput = (value) => value ? String(value).slice(0, 16) : ''

export default function NovoQualityMonthAdminPage({ activity }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [userId, setUserId] = useState('')
  const [schedules, setSchedules] = useState({})
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const next = await getNovoQualityMonthSettings(activity.activityKey)
      setData(next)
      setSchedules(Object.fromEntries(next.weeks.map((week) => [week.weekNo, { startTime: wallInput(week.startTime), endTime: wallInput(week.endTime) }])))
    } catch (error) { message.error(error.message || '配置加载失败') } finally { setLoading(false) }
  }, [activity.activityKey])
  useEffect(() => { load() }, [load])

  async function perform(action, successText) {
    setBusy(true)
    try { await action(); message.success(successText); await load() }
    catch (error) { message.error(error.message || '操作失败') }
    finally { setBusy(false) }
  }

  function editSchedule(weekNo, field, value) {
    setSchedules((current) => ({ ...current, [weekNo]: { ...current[weekNo], [field]: value } }))
  }

  const columns = [
    { title: '周次', dataIndex: 'weekNo', width: 84, render: (value) => <Tag color={value === data?.currentWeek ? 'blue' : 'default'}>第 {value} 周</Tag> },
    { title: '主题', dataIndex: 'title', width: 210 },
    { title: '题库', dataIndex: 'questionCount', width: 75 },
    { title: '开始', dataIndex: 'startedCount', width: 75 },
    { title: '完成', dataIndex: 'finishedCount', width: 75 },
    { title: '平均分', dataIndex: 'averageScore', width: 80, render: (value) => Number(value || 0).toFixed(1) },
    { title: '开始时间（北京时间）', width: 195, render: (_, row) => <Input type="datetime-local" value={schedules[row.weekNo]?.startTime || ''} onChange={(event) => editSchedule(row.weekNo, 'startTime', event.target.value)} /> },
    { title: '结束时间（北京时间）', width: 195, render: (_, row) => <Input type="datetime-local" value={schedules[row.weekNo]?.endTime || ''} onChange={(event) => editSchedule(row.weekNo, 'endTime', event.target.value)} /> },
    { title: '操作', width: 88, render: (_, row) => <Button size="small" loading={busy} onClick={() => perform(() => updateNovoQualityMonthWeekSchedule(activity.activityKey, row.weekNo, schedules[row.weekNo] || { startTime: '', endTime: '' }), `第 ${row.weekNo} 周时间已保存`)}>保存</Button> },
  ]
  const resultColumns = [
    { title: '用户ID', dataIndex: 'userId' },
    { title: 'Initial', dataIndex: 'initials' },
    { title: 'Area', dataIndex: 'area' },
    { title: '微信昵称', dataIndex: 'nickname' },
    { title: '周次', dataIndex: 'weekNo', render: (value) => `第 ${value} 周` },
    { title: '得分', dataIndex: 'score', render: (value) => `${value} 分` },
    { title: '用时', dataIndex: 'durationSeconds', render: (value) => `${Number(value || 0).toFixed(1)} 秒` },
    { title: '提交时间', dataIndex: 'submittedAt', render: wallInput },
  ]

  return <Space direction="vertical" size={16} style={{ width: '100%' }}>
    <Card loading={loading}>
      <Title level={4}>诺和诺德质量月 · 第 {data?.currentWeek || '-'} 周</Title>
      <Text type="secondary">每周抽取 3 道单选、1 道判断、1 道多选；满分 100 分，70 分合格。切换周次后旧周成绩保留。</Text>
      <div style={{ marginTop: 16 }}><Space wrap>
        <Select value={data?.currentWeek} style={{ width: 250 }} options={(data?.weeks || []).map((week) => ({ value: week.weekNo, label: `第 ${week.weekNo} 周｜${week.title}` }))} onChange={(weekNo) => perform(() => updateNovoQualityMonthCurrentWeek(activity.activityKey, weekNo), `已切换到第 ${weekNo} 周`)} disabled={busy || loading} />
        <Button onClick={load} loading={loading}>刷新</Button>
      </Space></div>
    </Card>
    <Card title="每周题库与开放时间"><Table rowKey="weekNo" columns={columns} dataSource={data?.weeks || []} loading={loading} pagination={false} scroll={{ x: 1150 }} /></Card>
    <Card title="最近完成记录"><Table rowKey="id" columns={resultColumns} dataSource={data?.recentResults || []} loading={loading} scroll={{ x: 900 }} pagination={{ pageSize: 10 }} /></Card>
    <Card title="清除答题数据">
      <Alert type="warning" showIcon message="清除后不可恢复，请先核对用户ID和活动。" style={{ marginBottom: 16 }} />
      <Space wrap>
        <Input placeholder="用户ID" value={userId} onChange={(event) => setUserId(event.target.value)} style={{ width: 170 }} />
        <Popconfirm title="清除该用户四周的答题及资料？" onConfirm={() => { if (!/^\d+$/.test(userId.trim())) { message.warning('请输入数字用户ID'); return } perform(() => clearNovoQualityMonthData(activity.activityKey, { scope: 'user', userId: userId.trim() }), '用户数据已清除'); setUserId('') }}><Button danger disabled={busy}>清除指定用户</Button></Popconfirm>
        <Popconfirm title="清除本活动全部答题及资料？" description="题库和周次配置保留。" onConfirm={() => perform(() => clearNovoQualityMonthData(activity.activityKey, { scope: 'all', userId: '' }), '本活动答题数据已清除')}><Button danger disabled={busy}>清除全部数据</Button></Popconfirm>
      </Space>
    </Card>
  </Space>
}
