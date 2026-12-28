import { useEffect, useState } from 'react'
import { Button, Input, Modal, Space, Table, Tag, message } from 'antd'
import { adminRequest } from '../api'

const labels = {
  pending: '待验证',
  ready: '待领取',
  locked: '办理中',
  paid: '已发放',
  full: '未获名额',
}
const time = (value) =>
  value
    ? new Date(value).toLocaleString('zh-CN', {
        hour12: false,
        timeZone: 'Asia/Shanghai',
      })
    : '—'

export default function SwapPollAdmin({ activity }) {
  const path = '/admin/swap-poll/' + encodeURIComponent(activity.activityKey)
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [version, refresh] = useState(0)
  const [data, setData] = useState({ list: [], total: 0, questions: [] })
  const [loading, setLoading] = useState(false)
  const [dialog, setDialog] = useState(null)
  const [value, setValue] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    let live = true
    setLoading(true)
    adminRequest(
      path + '?' + new URLSearchParams({ page: String(page), code: filter }),
    )
      .then((d) => {
        if (live) setData(d)
      })
      .catch((e) => {
        if (live) {
          setData({ list: [], total: 0, questions: [] })
          message.error(e.message)
        }
      })
      .finally(() => {
        if (live) setLoading(false)
      })
    return () => {
      live = false
    }
  }, [path, page, filter, version])
  function open(row, action) {
    setValue('')
    setDialog({ row, action })
  }
  async function save() {
    if (!value.trim() || saving) return
    setSaving(true)
    try {
      const lock = dialog.action === 'lock'
      await adminRequest(path + '/' + dialog.row.code + '/' + dialog.action, {
        method: 'POST',
        body: JSON.stringify(
          lock ? { recipient: value.trim() } : { receipt: value.trim() },
        ),
      })
      message.success(
        lock ? '已锁定，请核对收款人后手动发放 10 元' : '已登记发放',
      )
      setDialog(null)
    } catch (e) {
      message.error(e.message)
    } finally {
      setSaving(false)
      refresh((v) => v + 1)
    }
  }
  const columns = [
    { title: '提交时间（北京时间）', dataIndex: 'createdAt', render: time },
    { title: '领取码', dataIndex: 'code', render: (v) => v || '—' },
    {
      title: '状态',
      dataIndex: 'state',
      render: (v) => <Tag>{labels[v]}</Tag>,
    },
    { title: '领取人微信号', dataIndex: 'recipient' },
    {
      title: '操作',
      render: (_, r) => (
        <Space>
          <Button size="small" onClick={() => open(r, 'view')}>
            答卷详情
          </Button>
          {r.state === 'ready' && (
            <Button size="small" onClick={() => open(r, 'lock')}>
              锁单办理
            </Button>
          )}
          {r.state === 'locked' && (
            <Button size="small" onClick={() => open(r, 'paid')}>
              登记已转账
            </Button>
          )}
        </Space>
      ),
    },
  ]
  return (
    <section>
      <h2>车主答卷与红包核销</h2>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search
          allowClear
          placeholder="输入完整领取码"
          enterButton="查询"
          onSearch={(v) => {
            setFilter(v.trim())
            setPage(1)
            refresh((n) => n + 1)
          }}
        />
        <Button onClick={() => refresh((n) => n + 1)}>刷新</Button>
      </Space>
      <Table
        rowKey="id"
        columns={columns}
        dataSource={data.list}
        loading={loading}
        scroll={{ x: 760 }}
        pagination={{
          current: page,
          pageSize: 20,
          total: data.total,
          showSizeChanger: false,
          onChange: setPage,
        }}
      />
      {dialog && (
        <Modal
          open
          title={
            { view: '答卷详情', lock: '锁定领取资格', paid: '登记手动转账' }[
              dialog.action
            ]
          }
          confirmLoading={saving}
          onCancel={() => {
            if (!saving) setDialog(null)
          }}
          onOk={dialog.action === 'view' ? () => setDialog(null) : save}
          okButtonProps={{
            disabled: dialog.action !== 'view' && !value.trim(),
          }}
        >
          {dialog.action === 'view' ? (
            <>
              <p>
                微信用户编号 {dialog.row.userId} · {labels[dialog.row.state]}
              </p>
              {dialog.row.lockedAt && (
                <p>
                  经办人编号 {dialog.row.operatorId} · 锁定于{' '}
                  {time(dialog.row.lockedAt)}
                </p>
              )}
              {dialog.row.paidAt && (
                <p>
                  发放于 {time(dialog.row.paidAt)} · 流水 {dialog.row.receipt}
                </p>
              )}
              {data.questions.map((q, i) => (
                <div key={q.id}>
                  <strong>
                    {q.id}. {q.title}
                  </strong>
                  <p>
                    {dialog.row.answers[i].map((v) => q.options[v]).join('、')}
                    {q.id === 3 && dialog.row.other
                      ? '：' + dialog.row.other
                      : ''}
                  </p>
                </div>
              ))}
            </>
          ) : (
            <>
              <p>领取码 {dialog.row.code} · 10 元</p>
              <p>
                {dialog.action === 'lock'
                  ? '核对群成员后填写其微信号。锁单成功后，在原会话手动转账。'
                  : '请确认已向 ' +
                    dialog.row.recipient +
                    ' 转账，核对原账单再登记。'}
              </p>
              <Input
                autoFocus
                value={value}
                maxLength={dialog.action === 'lock' ? 80 : 100}
                placeholder={
                  dialog.action === 'lock' ? '领取人微信号' : '支付流水号'
                }
                onChange={(e) => setValue(e.target.value)}
              />
            </>
          )}
        </Modal>
      )}
    </section>
  )
}
