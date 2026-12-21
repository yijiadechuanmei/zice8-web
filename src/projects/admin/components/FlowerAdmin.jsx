import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Col,
  Input,
  InputNumber,
  Modal,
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
  { title: '已中奖', dataIndex: 'wins' },
  { title: '已占用', dataIndex: 'issued' },
  { title: '剩余', render: (_, r) => Math.max(0, r.quantity - r.issued) },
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
      <Space wrap>
        <Tag color={d.schedule?.phase === 'active' ? 'green' : 'default'}>
          {phaseNames[d.schedule?.phase] || '活动状态'}
        </Tag>
        <span>
          活动时间（北京） {d.schedule?.startTime?.replace('T', ' ') || '不限'}{' '}
          至 {d.schedule?.endTime?.replace('T', ' ') || '不限'}
        </span>
        <Tag color={d.config.enabled ? 'green' : 'default'}>
          {d.config.enabled ? '抽奖开启' : '抽奖关闭'}
        </Tag>
        <span>
          预约日期 {d.config.start || '未设置'} 至 {d.config.end || '未设置'}
        </span>
      </Space>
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
const phaseNames = {
  active: '进行中',
  disabled: '已停用',
  not_started: '未开始',
  ended: '已结束',
}

export function FlowerSettings({ activity, onActivityUpdate }) {
  const path = pathFor(activity)
  const { data, error } = useReport(path + '/summary')
  if (error) return <Alert type="error" title={error} />
  if (!data) return <Spin />
  if (!data.schedule)
    return (
      <Alert
        type="warning"
        title="当前 API 版本不支持活动时间和库存编辑，请先部署最新 API。"
      />
    )
  return (
    <>
      <ScheduleForm
        path={path}
        initial={data.schedule}
        onSave={(changes) => onActivityUpdate(activity.activityKey, changes)}
      />
      <SettingsForm path={path} data={data} />
      {data.canManage && <ForcedPrizes path={path} data={data} />}
    </>
  )
}
function ForcedPrizes({ path, data }) {
  const [rows, setRows] = useState(data.forced || {})
  const [userId, setUserId] = useState('')
  const [prizeNo, setPrizeNo] = useState(null)
  const [saving, setSaving] = useState(false)
  async function save(id, prize) {
    setSaving(true)
    try {
      await post(path + '/forced', { userId: id, prizeNo: prize })
      setRows((old) => {
        const next = { ...old }
        if (prize === null) delete next[id]
        else next[id] = prize
        return next
      })
      setUserId('')
      setPrizeNo(null)
      message.success('已保存')
    } catch (e) {
      message.error(e.message)
    } finally {
      setSaving(false)
    }
  }
  return (
    <Card className="admin-card" title="指定用户必中奖品">
      <p>指定用户下次抽奖直接获得所选奖品，忽略首次限制、概率和库存。每人最多中奖一次，指定成功后自动移除配置。库存不足时仍会记录发放数量。</p>
      <Space wrap>
        <Input value={userId} onChange={(e) => setUserId(e.target.value.trim())} placeholder="用户 ID" maxLength={19} />
        <Select style={{ width: 220 }} value={prizeNo} onChange={setPrizeNo} placeholder="选择奖品"
          options={data.pool.map((p) => ({ value: p.prizeNo, label: p.name }))} />
        <Button type="primary" loading={saving} disabled={!/^[1-9]\d*$/.test(userId) || !prizeNo}
          onClick={() => save(userId, prizeNo)}>添加或更新</Button>
      </Space>
      {Object.entries(rows).map(([id, no]) => (
        <p key={id}>用户 {id} · {data.pool.find((p) => p.prizeNo === no)?.name || no}{' '}
          <Button disabled={saving} onClick={() => save(id, null)}>移除</Button>
        </p>
      ))}
    </Card>
  )
}
function ScheduleForm({ path, initial, onSave }) {
  const [draft, setDraft] = useState(initial)
  const [saving, setSaving] = useState(false)
  const invalid =
    draft.startTime && draft.endTime && draft.startTime >= draft.endTime
  async function save() {
    setSaving(true)
    try {
      const { startTime, endTime, status } = draft
      const saved = await post(path + '/schedule', {
        startTime,
        endTime,
        status,
      })
      onSave(saved)
      message.success('活动时间与状态已保存')
    } catch (e) {
      message.error(e.message)
    } finally {
      setSaving(false)
    }
  }
  return (
    <Card
      className="admin-card"
      title="活动时间 · 北京时间"
      extra={
        <Button
          type="primary"
          loading={saving}
          disabled={!!invalid}
          onClick={save}
        >
          保存活动时间
        </Button>
      }
    >
      <Space wrap size="large">
        <Switch
          checkedChildren="活动启用"
          unCheckedChildren="活动停用"
          checked={draft.status === 1}
          onChange={(checked) =>
            setDraft({ ...draft, status: checked ? 1 : 0 })
          }
        />
        {['startTime', 'endTime'].map((k, i) => (
          <label className="flower-admin-label" key={k}>
            {i ? '结束时间' : '开始时间'}
            <Input
              type="datetime-local"
              step={1}
              value={draft[k]}
              onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
            />
          </label>
        ))}
        <Button
          onClick={() => setDraft({ ...draft, startTime: '', endTime: '' })}
        >
          不限时间
        </Button>
      </Space>
      <p className="flower-admin-hint">
        {invalid
          ? '结束时间必须晚于开始时间。'
          : '留空表示不限制对应时间。活动时间控制答题和抽奖，结束后已中奖用户仍可预约或出示凭证。停用后整个活动入口关闭。'}
      </p>
    </Card>
  )
}
function SettingsForm({ path, data }) {
  const [draft, setDraft] = useState(data.config)
  const [pool, setPool] = useState(data.pool)
  const [saving, setSaving] = useState(false)
  const total = pool.reduce((n, p) => n + p.rateBps, 0)
  const available = pool.reduce(
    (n, p) => n + (p.quantity > p.issued ? p.rateBps : 0),
    0,
  )
  const badNames =
    pool.some((p) => !p.name.trim()) ||
    new Set(pool.map((p) => p.name.trim())).size !== pool.length
  const badStock = pool.some(
    (p) =>
      !Number.isInteger(p.quantity) ||
      p.quantity < 0 ||
      (p.quantity > 0 && p.quantity < p.issued),
  )
  const problem = badNames
    ? '请填写不重复的奖品名称'
    : badStock
      ? '总量可设为 0，非零时不能低于已占用库存'
      : total > 10000
        ? '中奖概率合计不能超过 100%'
        : (draft.start || draft.end) &&
            (!draft.start || !draft.end || draft.start > draft.end)
          ? '请填写有效的预约起止日期'
          : ''
  function edit(i, changes) {
    setPool((rows) => rows.map((r, j) => (j === i ? { ...r, ...changes } : r)))
  }
  async function save() {
    setSaving(true)
    try {
      const rows = pool.map(({ prizeNo, name, quantity }) => ({
        prizeNo,
        name: name.trim(),
        quantity,
      }))
      await post(path + '/config', {
        ...draft,
        pool: rows,
        rates: pool.map((p) => p.rateBps),
      })
      setPool(pool.map((p, i) => ({ ...p, ...rows[i] })))
      message.success('奖品、概率与预约设置已保存')
    } catch (e) {
      message.error(e.message)
    } finally {
      setSaving(false)
    }
  }
  return (
    <Card
      className="admin-card"
      title="奖品配置与预约"
      extra={
        <Button
          type="primary"
          disabled={!!problem}
          loading={saving}
          onClick={save}
        >
          保存奖品配置
        </Button>
      }
    >
      <Space wrap size="large">
        <Switch
          checkedChildren="抽奖开启"
          unCheckedChildren="抽奖关闭"
          checked={draft.enabled}
          onChange={(enabled) => setDraft({ ...draft, enabled })}
        />
        {['start', 'end'].map((k, i) => (
          <label key={k} className="flower-admin-label">
            {i ? '预约截止日' : '预约开始日'}
            <Input
              type="date"
              value={draft[k]}
              onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
            />
          </label>
        ))}
      </Space>
      <p className="flower-admin-hint">
        奖品图片按序号与幸运机对应。改名会同步更新中奖记录和凭证，图片请在 OSS 更新。总量可设为 0，已有中奖记录会保留。补货时，总量填写已占用数量加上新增可发份数。预约起止日仅限定到访日期，不影响抽奖时间。
      </p>
      <Table
        size="small"
        rowKey="prizeNo"
        pagination={false}
        scroll={{ x: 865 }}
        dataSource={pool}
        columns={[
          { title: '序号', dataIndex: 'prizeNo', width: 58 },
          {
            title: '奖品名称',
            width: 338,
            render: (_, p, i) => (
              <Input
                aria-label={'奖品名称' + p.prizeNo}
                value={p.name}
                maxLength={100}
                onChange={(e) => edit(i, { name: e.target.value })}
              />
            ),
          },
          {
            title: '总量',
            width: 124,
            render: (_, p, i) => (
              <InputNumber
                aria-label={'奖品总量' + p.prizeNo}
                min={0}
                max={2147483647}
                precision={0}
                value={p.quantity}
                onChange={(quantity) => edit(i, { quantity })}
              />
            ),
          },
          { title: '已占用', dataIndex: 'issued', width: 75 },
          {
            title: '剩余',
            width: 70,
            render: (_, p) => Math.max(0, p.quantity - p.issued),
          },
          {
            title: '中奖概率 (%)',
            width: 142,
            render: (_, p, i) => (
              <InputNumber
                aria-label={'中奖概率' + p.prizeNo}
                min={0}
                max={100}
                precision={2}
                step={0.01}
                value={p.rateBps / 100}
                onChange={(v) =>
                  edit(i, { rateBps: Math.round((v || 0) * 100) })
                }
              />
            ),
          },
          {
            title: '状态',
            render: (_, p) => (
              <Tag
                color={
                  !p.rateBps
                    ? 'default'
                    : p.quantity <= p.issued
                      ? 'red'
                      : 'green'
                }
              >
                {!p.rateBps
                  ? '暂停'
                  : p.quantity <= p.issued
                    ? '已发完'
                    : '有库存'}
              </Tag>
            ),
          },
        ]}
      />
      <Alert
        type={problem ? 'warning' : 'info'}
        title={
          problem ||
          '总量 ' +
            pool.reduce((sum, p) => sum + p.quantity, 0) +
            ' 份 · 设置概率 ' +
            fmt(total) +
            ' · 有库存奖品概率 ' +
            fmt(available) +
            ' · 谢谢参与 ' +
            fmt(10000 - available)
        }
        description="首次抽奖固定为谢谢参与，第 2、3 次按配置概率抽取，每人最多中奖 1 次。售罄奖品的概率计入谢谢参与。全部售罄或全部概率为 0% 时，普通抽奖照常扣次，100% 为谢谢参与。关闭抽奖会保留机会，不影响已中奖用户预约。"
      />
    </Card>
  )
}

export function FlowerUserManager({ activity }) {
  const [id, setId] = useState('')
  return (
    <div className="admin-stack">
      <Card className="admin-card" title="按用户 ID 删除本活动数据">
        <p>
          仅处理「{activity.title}」（{activity.activityKey}
          ），不会删除微信账号及其他活动数据。请先在数据表中核对用户 ID。
        </p>
        <Space wrap className="flower-admin-links">
          <Input
            aria-label="要删除的用户 ID"
            value={id}
            maxLength={19}
            placeholder="请输入用户 ID"
            onChange={(e) => setId(e.target.value.trim())}
          />
          <ClearUser
            key={id}
            path={pathFor(activity)}
            id={id}
            onDone={() => setId('')}
            label="查询并预览"
          />
        </Space>
      </Card>
      <ResetActivity activity={activity} onDone={() => setId('')} />
    </div>
  )
}
function ResetActivity({ activity, onDone }) {
  const path = pathFor(activity)
  const [preview, setPreview] = useState(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  async function inspect() {
    setBusy(true)
    setText('')
    try {
      setPreview(await adminRequest(path + '/reset-preview'))
    } catch (e) {
      message.error(e.message)
    } finally {
      setBusy(false)
    }
  }
  async function reset() {
    if (!preview || busy || text !== activity.activityKey) return
    setBusy(true)
    try {
      await post(path + '/reset', {
        confirmation: text,
        revision: preview.revision,
      })
      onDone()
      message.success('本活动参与数据已清空，奖品库存已恢复')
    } catch (e) {
      message.error(e.message)
    } finally {
      setBusy(false)
      setPreview(null)
    }
  }
  return (
    <Card className="admin-card" title="清空本活动全部参与数据">
      <p>
        用于测试结束后重新开始。清除「{activity.title}
        」全部用户的活动数据，包括已核销记录，恢复全部奖品库存。保留活动配置、奖品设置和操作日志。
      </p>
      <Button danger loading={busy && !preview} onClick={inspect}>
        预览清空范围
      </Button>
      <Modal
        open={!!preview}
        title={'清空「' + activity.title + '」的全部参与数据？'}
        onCancel={() => !busy && setPreview(null)}
        okText="确认清空"
        cancelText="取消"
        confirmLoading={busy}
        okButtonProps={{
          danger: true,
          disabled: text !== activity.activityKey,
        }}
        onOk={reset}
      >
        {preview && (
          <>
            <p>
              参与 {preview.participants} 人，答卷 {preview.entries} 份，抽奖{' '}
              {preview.draws} 次，访问及行为记录 {preview.events} 条。
            </p>
            <p>
              中奖 {preview.wins} 人，预约 {preview.reserved} 人，核销{' '}
              {preview.redeemed} 人，将回补库存 {preview.issued} 份。
            </p>
            <Alert
              type="error"
              showIcon
              title="清空后无法撤销"
              description="包含全部测试和正式记录。所有邀请关系与领取凭证都会失效。不会删除微信账号或其他活动数据。"
            />
            <p>
              请输入活动 key <strong>{activity.activityKey}</strong> 确认
            </p>
            <Input
              aria-label="确认清空的活动 key"
              autoComplete="off"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </>
        )}
      </Modal>
    </Card>
  )
}
function ClearUser({ path, id, onDone, label = '删除' }) {
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const endpoint = path + '/users/' + encodeURIComponent(id)
  async function inspect() {
    setBusy(true)
    try {
      setPreview(await adminRequest(endpoint))
    } catch (e) {
      message.error(e.message)
    } finally {
      setBusy(false)
    }
  }
  async function clear() {
    setBusy(true)
    try {
      const result = await post(endpoint + '/clear', {
        revision: preview.revision,
      })
      message.success(
        result.restock
          ? '已删除，未领取奖品已回补库存'
          : '已删除该用户的本活动数据',
      )
      onDone()
    } catch (e) {
      message.error(e.message)
    } finally {
      setBusy(false)
      setPreview(null)
    }
  }
  return (
    <>
      <Button
        type={label === '删除' ? 'link' : 'default'}
        danger
        disabled={!/^[1-9]\d{0,18}$/.test(id)}
        onClick={inspect}
        loading={busy && !preview}
      >
        {label}
      </Button>
      <Modal
        open={!!preview}
        title={'确认删除本活动用户 ' + id + ' 的数据？'}
        okText="确认删除"
        cancelText="取消"
        okButtonProps={{ danger: true }}
        confirmLoading={busy}
        onCancel={() => !busy && setPreview(null)}
        onOk={clear}
      >
        {preview && (
          <>
            <p>
              测试结果 {preview.flower || '未交卷'}，抽奖 {preview.draws}{' '}
              次，邀请 {preview.invited} 人，访问记录 {preview.visits} 条。
            </p>
            {preview.prize && (
              <p>
                奖品 {preview.prize} ·{' '}
                {preview.redeemed
                  ? '已核销，不回补实物库存'
                  : (preview.reserved ? '已预约' : '未预约') +
                    '，删除后回补 1 份库存'}
              </p>
            )}
            <Alert
              type="warning"
              showIcon
              title="删除无法撤销，用户可重新参加"
              description="将删除该用户在当前活动的答卷、抽奖、中奖、预约、凭证及关联访问记录，解除邀请关系并重新计算邀请奖励。保留操作日志和其他用户的答卷。"
            />
          </>
        )}
      </Modal>
    </>
  )
}
const views = {
  users: '用户数据',
  entries: '答题记录',
  visits: '访问记录',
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
const drawColumns = [
  field('累计获得', 'earned'),
  field('好友奖励次数', 'bonus'),
  field('已抽次数', 'used'),
  field('当前可抽次数', 'remaining'),
]
const columnsByView = {
  users: [
    person,
    field('微信头像', 'avatar', (v) => v ? (
      <img src={v} alt="微信头像" width={40} height={40} style={{ borderRadius: '50%', objectFit: 'cover' }} />
    ) : '—', 85),
    ...drawColumns,
    field('微信昵称', 'nickname', (v) => v || '—', 155),
    field('姓名', 'name', (v) => v || '—'),
    field('手机号', 'phone', (v) => v || '—', 140),
    stamp('进入时间', 'joinedAt'),
    field('答题状态', 'completedAt', (v) => v ? '已完成' : '未完成'),
    field('花型', 'flower', (v) => v || '—'),
    gift,
  ],
  visits: [
    person,
    field('访问时间（北京）', 'createdAt', undefined, 200),
    field('访问页面', 'page'),
    field('设备', 'device'),
    field('花型', 'flower', (v) => v || '未交卷'),
  ],
  entries: [
    person,
    stamp('交卷时间', 'createdAt'),
    ...drawColumns,
    field('花型', 'flower'),
    ...[0, 1, 2].map((i) =>
      field('第' + (i + 1) + '题', ['answers', i], undefined, 220),
    ),
    source,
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
    header: c.dataIndex === 'avatar' ? '微信头像链接' : c.title,
    width: c.dataIndex === 'avatar' ? 44 : Math.ceil(c.width / 7),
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
          if (key === 'avatar') return value || ''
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
  const [filters, setFilters] = useState({ view: 'users' })
  const [page, setPage] = useState(1)
  const [searchId, setSearchId] = useState('')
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
  if (summary?.canManage && ['users', 'entries', 'visits'].includes(view))
    cols.push({
      title: '本活动数据',
      width: 108,
      fixed: 'right',
      render: (_, row) =>
        row.userId ? (
          <ClearUser
            key={row.userId}
            path={path}
            id={row.userId}
            onDone={() => {
              setPage(1)
              refresh()
            }}
          />
        ) : (
          '—'
        ),
    })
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
          setFilters({ view, userId: filters.userId || '' })
          setPage(1)
        }}
        items={Object.entries(views).map(([key, label]) => ({ key, label }))}
      />
      {view === 'users' && summary?.canManage && (
        <ForcedPrizes path={path} data={summary} />
      )}
      <Space wrap className="flower-admin-links">
        <Input.Search
          allowClear
          value={searchId}
          maxLength={19}
          style={{ width: 250 }}
          placeholder="精确用户 ID"
          onChange={(e) => setSearchId(e.target.value.replace(/\D/g, ''))}
          onSearch={(userId) => change({ userId })}
          enterButton="查用户"
        />
        {filters.userId && (
          <Tag
            closable
            onClose={() => {
              setSearchId('')
              change({ userId: '' })
            }}
          >
            用户 {filters.userId}
          </Tag>
        )}
      </Space>
      <Space wrap key={view}>
        {view !== 'visits' && (
          <>
            <Input.Search
              style={{ width: 320 }}
              allowClear
              placeholder={
                view === 'draws'
                  ? '用户 ID'
                  : view === 'users'
                    ? '用户 ID、微信昵称、姓名、手机、凭证码'
                    : '用户或邀请人 ID、姓名、手机、凭证码'
              }
              onSearch={(q) => change({ q: q.trim() })}
              enterButton="查询"
            />
          </>
        )}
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
