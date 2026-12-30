import { useEffect, useState } from 'react'
import { Alert, Button, Card, Col, Drawer, Flex, Modal, Row, Select, Space, Spin, Statistic, Table, Tag, Typography, message } from 'antd'
import { adminRequest } from '../api'

const labels = { leader: '工作负责人', foreman: '班组长' }
const roles = Object.keys(labels)
const fmt = value => value == null ? '—' : value.toFixed(2)
const date = value => new Date(value).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })
const standard = (question, score) => question.options.find(o => o.score === score)?.label
const maximum = q => Math.max(...q.options.map(o => o.score))
const formula = '最终得分 = 工作负责人均分 + 班组长均分，满分 45 分。两组分别按实际评价次数求平均，缺任一组时暂不计算最终得分。'

async function exportResults(data) {
  const { default: ExcelJS } = await import('exceljs')
  const book = new ExcelJS.Workbook()
  function sheet(title, columns, rows) {
    const page = book.addWorksheet(title, { views: [{ state: 'frozen', ySplit: 1, xSplit: 1 }] })
    page.columns = columns.map(header => ({ header, width: Math.max(14, header.length * 2 + 5) }))
    page.addRows(rows)
    page.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
    page.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF234A76' } }
    page.getRow(1).height = 24
    page.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } }
    return page
  }
  const summary = sheet('技工评分', ['技工', '工作负责人次数', '工作负责人均分 / 30', '班组长次数', '班组长均分 / 15', '最终得分 / 45'],
    data.rows.map(r => [r.worker, r.leader.count, r.leader.average, r.foreman.count, r.foreman.average, r.score ?? '待评']))
  for (const i of [3, 5, 6]) summary.getColumn(i).numFmt = '0.00'
  for (const role of roles) {
    const questions = data.criteria[role]
    const averages = sheet(labels[role] + '分项均分', ['技工', '评价次数', ...questions.map(q => q.text), '平均分'],
      data.rows.map(r => [r.worker, r[role].count, ...r[role].items, r[role].average]))
    for (let i = 3; i <= questions.length + 3; i++) averages.getColumn(i).numFmt = '0.00'
    const records = sheet(labels[role] + '明细', ['技工', '评价人身份（班组）', '提交时间（北京时间）', '总分', ...questions.flatMap(q => [q.text, q.short + '得分'])],
      data.details.filter(r => r.role === role).map(r => [r.worker, labels[r.role] + '（' + (r.team || '未记录') + '）', date(r.createdAt), r.total,
        ...questions.flatMap((q, i) => [standard(q, r.scores[i]), r.scores[i]])]))
    questions.forEach((_, i) => {
      records.getColumn(5 + i * 2).width = 42
      records.getColumn(5 + i * 2).alignment = { wrapText: true }
    })
    records.eachRow((row, i) => { if (i > 1) row.height = 54 })
  }
  const url = URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  const a = document.createElement('a')
  a.href = url
  a.download = '外聘技工等级评价.xlsx'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function DetailTable({ data, worker }) {
  const [role, setRole] = useState()
  const [name, setName] = useState(worker)
  const rows = data.details.map((r, i) => ({ ...r, key: data.details.length - i })).filter(r => (!name || r.worker === name) && (!role || r.role === role))
  return <Flex vertical gap={14}>
    <Space wrap>
      {!worker && <Select style={{ width: 150 }} allowClear placeholder="全部技工" options={data.rows.map(r => ({ value: r.worker, label: r.worker }))} onChange={setName} />}
      <Select style={{ width: 160 }} allowClear placeholder="全部身份" options={roles.map(value => ({ value, label: labels[value] }))} onChange={setRole} />
      <Typography.Text type="secondary">共 {rows.length} 条，展开查看所选标准与分值</Typography.Text>
    </Space>
    <Table size="small" dataSource={rows} scroll={{ x: 540 }} pagination={{ pageSize: 10, showSizeChanger: false }}
      expandable={{ expandRowByClick: true, expandedRowRender: row => <Flex vertical gap={8}>
        {data.criteria[row.role].map((q, i) => <div key={q.id}>
          <Tag color="blue">{row.scores[i]} 分</Tag><b>{q.text}</b>{' '}{standard(q, row.scores[i])}
        </div>)}
      </Flex> }}
      columns={[
        { title: '技工', dataIndex: 'worker' },
        { title: '评价身份', dataIndex: 'role', render: (role, row) => labels[role] + '（' + (row.team || '未记录') + '）' },
        { title: '总分', dataIndex: 'total' },
        { title: '提交时间（北京时间）', dataIndex: 'createdAt', render: date },
      ]} />
  </Flex>
}

function ItemTable({ data, role, worker }) {
  const questions = data.criteria[role]
  return <Card size="small" title={labels[role] + ' · 分项均分'}>
    <Table size="small" rowKey="worker" pagination={false} dataSource={data.rows.filter(r => !worker || r.worker === worker)}
      scroll={{ x: 230 + questions.length * 90 }} columns={[
        { title: '技工', dataIndex: 'worker', fixed: 'left', width: 84 },
        { title: '次数', dataIndex: [role, 'count'], width: 60 },
        ...questions.map((q, i) => ({
          title: <span title={q.text}>{q.short.split(' ')[1]} / {maximum(q)}</span>,
          dataIndex: [role, 'items', i], render: fmt,
        })),
        { title: '均分', dataIndex: [role, 'average'], render: fmt },
      ]} />
  </Card>
}

export default function TechRateAdmin({ activity, view }) {
  const [data, setData] = useState()
  const [error, setError] = useState('')
  const [worker, setWorker] = useState()
  const [version, refresh] = useState(0)
  const [exporting, setExporting] = useState(false)
  const path = '/admin/tech-rate/' + encodeURIComponent(activity.activityKey)
  useEffect(() => {
    let controller
    let retry
    async function watch(signal) {
      const options = { cache: 'no-store', signal }
      try {
        while (!signal.aborted) {
          const result = await adminRequest(path, options)
          if (signal.aborted) return
          setData(result)
          setError('')
          // 长轮询只传递变更通知，评分提交后重新读取汇总和明细。
          while (!signal.aborted) {
            const update = await adminRequest(path + '/changes?since=' + result.submissions, options)
            if (update.changed) break
          }
        }
      } catch (e) {
        if (signal.aborted) return
        setError(e.message)
        if (e.status !== 401 && e.status !== 403) retry = setTimeout(reconnect, 3000)
      }
    }
    function stop() {
      clearTimeout(retry)
      controller?.abort()
    }
    function reconnect() {
      stop()
      if (document.hidden) return
      controller = new AbortController()
      watch(controller.signal)
    }
    reconnect()
    document.addEventListener('visibilitychange', reconnect)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', reconnect)
    }
  }, [path, version])
  const reload = () => { setError(''); setData(null); refresh(n => n + 1) }
  if (error) return <Alert type="error" title={error} action={<Button onClick={reload}>重试</Button>} />
  if (!data) return <Spin />
  const columns = [
    { title: '技工姓名', dataIndex: 'worker', fixed: 'left', width: 96 },
    ...roles.map(role => ({
      title: labels[role], children: [
        { title: '评价次数', dataIndex: [role, 'count'] },
        { title: role === 'leader' ? '均分 / 30' : '均分 / 15', dataIndex: [role, 'average'], render: fmt },
      ],
    })),
    { title: '最终得分 / 45', dataIndex: 'score', render: v => v == null ? <Tag>待评</Tag> : <Typography.Text strong type="success">{fmt(v)}</Typography.Text> },
    { title: '操作', render: (_, r) => <Button type="link" size="small" onClick={() => setWorker(r.worker)}>查看明细</Button> },
  ]
  return <Flex vertical gap={16}>
    <Flex justify="space-between" align="center" wrap gap={10}>
      <Typography.Title level={4} style={{ margin: 0 }}>{({ overview: '技工评分汇总', dashboard: '各项平均分', data: '匿名评价明细' })[view]}</Typography.Title>
      <Space><Button danger onClick={() => Modal.confirm({
        title: '清空所有评价数据？',
        content: '将删除本活动全部评分、草稿、已评价状态，以及所有微信身份和班组绑定，无法恢复。评价人需重新输入身份码并选择班组。',
        okText: '确认清空', okButtonProps: { danger: true }, cancelText: '取消',
        onOk: async () => { await adminRequest(path + '/clear', { method: 'POST' }); message.success('评价数据已清空'); reload() },
      })}>清空所有评价数据</Button><Tag color="green">提交后自动更新</Tag><Button onClick={reload}>刷新</Button><Button type="primary" loading={exporting} onClick={async () => {
        setExporting(true)
        try { await exportResults(await adminRequest(path, { cache: 'no-store' })) } catch { message.error('导出失败，请重试') } finally { setExporting(false) }
      }}>导出全部 Excel</Button></Space>
    </Flex>
    {view === 'overview' && <>
      <Row gutter={[12, 12]}>
        {roles.map(role => <Col key={role} xs={24} lg={7}><Card size="small">
          <Statistic title={labels[role] + '身份码'} value={data.codes[role] || '未生成'}
            formatter={v => <Typography.Text style={{ fontSize: 22 }} copyable>{v}</Typography.Text>} />
        </Card></Col>)}
        <Col xs={12} lg={5}><Card size="small"><Statistic title="匿名提交份数" value={data.submissions} /></Card></Col>
        <Col xs={12} lg={5}><Card size="small"><Statistic title="两组均已评价" value={data.rows.filter(r => r.score != null).length} suffix={'/ ' + data.rows.length + ' 人'} /></Card></Col>
      </Row>
      <Alert type="info" showIcon title={formula} />
      <Table rowKey="worker" columns={columns} dataSource={data.rows} size="small" pagination={false} scroll={{ x: 890 }} />
      <Drawer open={!!worker} title={worker + ' · 评价明细'} onClose={() => setWorker(null)} size="large" destroyOnHidden>
        {worker && <Flex vertical gap={16}>
          {roles.map(role => <ItemTable key={role} data={data} role={role} worker={worker} />)}
          <DetailTable key={worker} data={data} worker={worker} />
        </Flex>}
      </Drawer>
    </>}
    {view === 'dashboard' && roles.map(role => <ItemTable key={role} data={data} role={role} />)}
    {view === 'data' && <DetailTable data={data} />}
  </Flex>
}
