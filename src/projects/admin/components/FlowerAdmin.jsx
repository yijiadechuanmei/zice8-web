import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Col,
  Input,
  InputNumber,
  Popconfirm,
  Progress,
  Row,
  Select,
  Space,
  Spin,
  Statistic,
  Switch,
  Table,
  Tabs,
  Tag,
  message,
} from 'antd'
import { adminRequest } from '../api'

const pathFor = (a) => '/admin/flower-quiz/' + encodeURIComponent(a.activityKey)
const time = (v) =>
  v
    ? new Date(v).toLocaleString('zh-CN', {
        timeZone: 'Asia/Shanghai',
        hour12: false,
      })
    : '—'
const post = (path, body) =>
  adminRequest(path, { method: 'POST', body: JSON.stringify(body) })
const fmt = (n) => (n / 100).toFixed(2) + '%'
function useReport(path, version = 0) {
  const [report, setReport] = useState(null)
  useEffect(() => {
    let active = true
    adminRequest(path)
      .then((data) => {
        if (active) setReport({ path, version, data })
      })
      .catch((e) => {
        if (active) setReport({ path, version, error: e.message })
      })
    return () => {
      active = false
    }
  }, [path, version])
  if (report?.path !== path || report.version !== version)
    return { loading: true }
  return report
}
const stockColumns = [
  { title: '奖品', dataIndex: 'name', width: 310 },
  { title: '总量', dataIndex: 'quantity' },
  { title: '已中', dataIndex: 'issued' },
  { title: '剩余', render: (_, r) => r.quantity - r.issued },
  { title: '已预约', dataIndex: 'booked' },
  { title: '已领取', dataIndex: 'redeemed' },
]
export function FlowerOverview({ activity, refreshNonce }) {
  const { data: d, error } = useReport(
    pathFor(activity) + '/summary',
    refreshNonce,
  )
  if (error) return <Alert type="error" title={error} />
  if (!d) return <Spin />
  const metrics = {
    完成测试: d.completed,
    邀请完成: d.invited,
    奖励机会: d.bonus,
    抽奖人数: d.players,
    抽奖次数: d.draws,
    未中奖次数: d.draws - d.wins,
    中奖人数: d.wins,
    实际中奖率: d.draws ? ((d.wins * 100) / d.draws).toFixed(2) + '%' : '—',
    待预约: d.wins - d.booked,
    已预约: d.booked,
    待领取: d.booked - d.redeemed,
    已领取: d.redeemed,
  }
  return (
    <>
      <Row gutter={[16, 16]}>
        {Object.entries(metrics).map(([label, value]) => (
          <Col key={label} xs={12} lg={6} xl={4}>
            <Card className="admin-kpi-card" size="small">
              <Statistic title={label} value={value} />
            </Card>
          </Col>
        ))}
      </Row>
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <Card className="admin-card" title="花型分布">
            {d.flowers.map((f) => (
              <div key={f.flower}>
                {f.flower} · {f.count} 人
                <Progress
                  percent={
                    d.completed ? Math.round((f.count * 100) / d.completed) : 0
                  }
                  size="small"
                />
              </div>
            ))}
          </Card>
        </Col>
        <Col xs={24} xl={12}>
          <Card className="admin-card" title="预约到访分布">
            <Table
              size="small"
              rowKey="date"
              dataSource={d.dates}
              columns={[
                { title: '到访日期', dataIndex: 'date' },
                { title: '预约人数', dataIndex: 'count' },
              ]}
              pagination={{ pageSize: 5, hideOnSinglePage: true }}
            />
          </Card>
        </Col>
      </Row>
      <Card
        className="admin-card"
        title="奖品库存与领取"
        extra={
          <Tag color={d.config.enabled ? 'green' : 'default'}>
            {d.config.enabled ? '抽奖开启' : '抽奖关闭'}
          </Tag>
        }
      >
        <Table
          size="small"
          rowKey="prizeNo"
          dataSource={d.pool}
          columns={[
            ...stockColumns,
            { title: '设置概率', dataIndex: 'rateBps', render: fmt },
          ]}
          pagination={false}
          scroll={{ x: 825 }}
        />
      </Card>
    </>
  )
}
export function FlowerSettings({ activity }) {
  const path = pathFor(activity)
  const { data, error } = useReport(path + '/summary')
  if (error) return <Alert type="error" title={error} />
  return data ? <SettingsForm path={path} data={data} /> : <Spin />
}
function SettingsForm({ path, data }) {
  const [draft, setDraft] = useState({
    ...data.config,
    rates: data.pool.map((p) => p.rateBps),
  })
  const [saving, setSaving] = useState(false)
  const total = draft.rates.reduce((n, v) => n + v, 0)
  const invalid =
    total > 10000 ||
    (draft.enabled && (!total || !draft.start || !draft.end)) ||
    draft.start > draft.end ||
    Boolean(draft.start) !== Boolean(draft.end)
  async function save() {
    setSaving(true)
    try {
      await post(path + '/config', draft)
      message.success('抽奖与预约设置已保存')
    } catch (e) {
      message.error(e.message)
    } finally {
      setSaving(false)
    }
  }
  return (
    <Card
      size="small"
      title="花的礼赞 · 抽奖与预约"
      extra={
        <Button
          type="primary"
          loading={saving}
          disabled={invalid}
          onClick={save}
        >
          保存抽奖设置
        </Button>
      }
    >
      <Space wrap size="middle">
        <Switch
          checkedChildren="开启抽奖"
          unCheckedChildren="关闭抽奖"
          checked={draft.enabled}
          onChange={(enabled) => setDraft({ ...draft, enabled })}
        />
        {['start', 'end'].map((k, i) => (
          <label key={k}>
            {i ? '预约截止日' : '预约开始日'}
            <Input
              type="date"
              value={draft[k]}
              onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
            />
          </label>
        ))}
      </Space>
      <Table
        size="small"
        rowKey="prizeNo"
        pagination={false}
        scroll={{ x: 880 }}
        dataSource={data.pool}
        columns={[
          ...stockColumns,
          {
            title: '单次中奖概率 (%)',
            width: 165,
            render: (_, p, i) => (
              <InputNumber
                aria-label={p.name}
                min={0}
                max={100}
                precision={2}
                step={0.01}
                value={draft.rates[i] / 100}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    rates: draft.rates.map((n, j) =>
                      i === j ? Math.round((v || 0) * 100) : n,
                    ),
                  })
                }
              />
            ),
          },
        ]}
      />
      <Alert
        type={invalid ? 'warning' : 'info'}
        title={
          '中奖概率合计 ' +
          fmt(total) +
          (total <= 10000
            ? ' · 谢谢参与 ' + fmt(10000 - total)
            : ' · 合计不能超过 100%')
        }
        description="各奖品独立设置，售罄后对应概率计入谢谢参与。开启前请设置大于 0 的总概率及预约起止日。关闭后保留抽奖机会，已中奖用户仍可预约。"
      />
    </Card>
  )
}
const views = {
  entries: '答题记录',
  invites: '邀请明细',
  draws: '抽奖流水',
  winners: '中奖与核销',
}
const field = (title, dataIndex, render, width = 120) => ({
  title,
  dataIndex,
  render,
  width,
})
const stamp = (title, key) => field(title, key, time, 185)
const person = field('用户 ID', 'userId')
const gift = field('奖品', 'prize', (v) => v || '—', 275)
const source = field('邀请人 ID', 'inviterId')
const award = field('奖励邀请人', 'credited', (v) => (v ? '是' : '否'))
const status = (r) =>
  r.redeemedAt ? '已领取' : r.reservedAt ? '已预约' : '待预约'
const columnsByView = {
  entries: [
    person,
    stamp('交卷时间', 'createdAt'),
    field('花型', 'flower'),
    ...[0, 1, 2].map((i) =>
      field('第' + (i + 1) + '题', ['answers', i], undefined, 220),
    ),
    source,
    field('邀请奖励', 'bonus'),
    field('已抽次数', 'used'),
    gift,
  ],
  invites: [
    source,
    person,
    stamp('好友交卷时间', 'createdAt'),
    award,
    field('好友花型', 'flower'),
  ],
  draws: [
    person,
    stamp('抽奖时间', 'createdAt'),
    field('第几次', 'attempt'),
    gift,
  ],
  winners: [
    person,
    stamp('中奖时间', 'wonAt'),
    gift,
    field('领取状态', 'status', (_, r) => status(r)),
    field('姓名', 'name'),
    field('手机', 'phone', undefined, 140),
    field('到访日期', 'visitDate'),
    stamp('预约时间', 'reservedAt'),
    field('凭证码', 'voucher', undefined, 165),
    stamp('核销时间', 'redeemedAt'),
    field('核销人 ID', 'operatorId'),
  ],
}
const recordPath = (path, filters, page, size) =>
  path + '/records?' + new URLSearchParams({ ...filters, page, size })
async function download(path, filters) {
  const { default: ExcelJS } = await import('exceljs')
  const book = new ExcelJS.Workbook()
  const sheet = book.addWorksheet(views[filters.view])
  const cols = columnsByView[filters.view]
  sheet.columns = cols.map((c) => ({
    header: c.title,
    width: Math.ceil(c.width / 7),
  }))
  for (let page = 1; ; page++) {
    const { rows, total } = await adminRequest(
      recordPath(path, filters, page, 500),
    )
    rows.forEach((row) =>
      sheet.addRow(
        cols.map((c) => {
          const key = c.dataIndex
          const value = Array.isArray(key) ? row[key[0]][key[1]] : row[key]
          return c.render ? c.render(value, row) : (value ?? '')
        }),
      ),
    )
    if (page * 500 >= total || !rows.length) break
  }
  sheet.getRow(1).font = { bold: true }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]))
  link.download = '花的礼赞-' + views[filters.view] + '.xlsx'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
export function FlowerRecords({ activity }) {
  const path = pathFor(activity)
  const [filters, setFilters] = useState({ view: 'entries' })
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)
  const [exporting, setExporting] = useState(false)
  const { view } = filters
  const { data: summary } = useReport(path + '/summary')
  const { data, loading, error } = useReport(
    recordPath(path, filters, page, 20),
    version,
  )
  function change(patch) {
    setFilters({ ...filters, ...patch })
    setPage(1)
  }
  function refresh() {
    setVersion((n) => n + 1)
  }
  async function redeem(voucher) {
    try {
      await post(path + '/redeem', { voucher })
      message.success('领取成功，凭证已核销')
    } catch (e) {
      message.error(e.message)
    } finally {
      refresh()
    }
  }
  const cols = columnsByView[view].slice()
  if (view === 'winners')
    cols.push({
      title: '现场领取',
      fixed: 'right',
      width: 105,
      render: (_, r) =>
        r.voucher && !r.redeemedAt ? (
          <Popconfirm
            title="确认已核对凭证并发放奖品？"
            description={r.name + ' · ' + r.voucher + ' · ' + r.prize}
            onConfirm={() => redeem(r.voucher)}
          >
            <Button size="small" type="primary">
              核销
            </Button>
          </Popconfirm>
        ) : (
          status(r)
        ),
    })
  return (
    <Card
      className="admin-card"
      title="花的礼赞 · 数据表"
      extra={
        <Space>
          <Button onClick={refresh}>刷新</Button>
          <Button
            loading={exporting}
            onClick={async () => {
              setExporting(true)
              try {
                await download(path, filters)
              } catch (e) {
                message.error(e.message)
              } finally {
                setExporting(false)
              }
            }}
          >
            导出 Excel
          </Button>
        </Space>
      }
    >
      <Tabs
        activeKey={view}
        onChange={(view) => {
          setFilters({ view })
          setPage(1)
        }}
        items={Object.entries(views).map(([key, label]) => ({ key, label }))}
      />
      <Space wrap key={view}>
        <Input.Search
          style={{ width: 320 }}
          allowClear
          placeholder={
            view === 'draws' ? '用户 ID' : '用户或邀请人 ID、姓名、手机、凭证码'
          }
          onSearch={(q) => change({ q: q.trim() })}
          enterButton="查询"
        />
        {view === 'entries' && (
          <Select
            placeholder="花型"
            allowClear
            style={{ width: 120 }}
            options={summary?.flowers.map((f) => ({
              label: f.flower,
              value: f.flower,
            }))}
            onChange={(flower) => change({ flower: flower || '' })}
          />
        )}
        {['winners', 'draws'].includes(view) && (
          <Select
            placeholder="奖品"
            allowClear
            style={{ width: 255 }}
            options={[
              ...(view === 'draws' ? [{ label: '谢谢参与', value: '0' }] : []),
              ...(summary?.pool || []).map((p) => ({
                label: p.name,
                value: String(p.prizeNo),
              })),
            ]}
            onChange={(prize) => change({ prize: prize || '' })}
          />
        )}
        {view === 'winners' && (
          <>
            <Select
              allowClear
              placeholder="领取状态"
              style={{ width: 120 }}
              options={[
                { label: '待预约', value: 'pending' },
                { label: '已预约', value: 'booked' },
                { label: '已领取', value: 'claimed' },
              ]}
              onChange={(status) => change({ status: status || '' })}
            />
            <Input
              type="date"
              aria-label="到访日期"
              onChange={(e) => change({ date: e.target.value })}
            />
          </>
        )}
      </Space>
      {error && <Alert type="error" title={error} />}
      <Table
        size="small"
        rowKey="id"
        columns={cols}
        loading={loading}
        dataSource={data?.rows || []}
        scroll={{ x: cols.reduce((n, c) => n + c.width, 0) }}
        pagination={{
          current: page,
          pageSize: 20,
          total: data?.total || 0,
          onChange: setPage,
          showSizeChanger: false,
          showTotal: (t) => '共 ' + t + ' 条',
        }}
      />
    </Card>
  )
}
