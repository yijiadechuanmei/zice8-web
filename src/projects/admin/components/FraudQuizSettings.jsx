import { useEffect, useState } from 'react'
import { Alert, Button, Card, Input, InputNumber, Modal, Space, Table, message } from 'antd'
import { adminRequest } from '../api'

const path = (key) => `/admin/activities/${encodeURIComponent(key)}/fzqa`

export default function FraudQuizSettings({ activityKey }) {
  const [rows, setRows] = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const endpoint = path(activityKey) + '/config'
  useEffect(() => {
    let active = true
    adminRequest(endpoint)
      .then((data) => {
        if (active) setRows(data)
      })
      .catch((e) => {
        if (active) setError(e.message)
      })
    return () => {
      active = false
    }
  }, [endpoint])

  function change(code, patch) {
    setRows((current) => current.map((row) => (row.code === code ? { ...row, ...patch } : row)))
  }
  async function save() {
    setSaving(true)
    try {
      setRows(await adminRequest(endpoint, { method: 'POST', body: JSON.stringify({ prizes: rows }) }))
      message.success('奖品配置已生效')
    } catch (e) {
      message.error(e.message)
    } finally {
      setSaving(false)
    }
  }
  const sum = rows.reduce((n, row) => n + row.probabilityBps, 0)
  const invalid =
    rows.length !== 3 ||
    sum > 10000 ||
    rows.some((row) => row.totalStock == null || row.totalStock < row.issuedCount || row.probabilityBps == null)
  return (
    <>
      <Card size="small" title="反诈问答 · 奖品设置">
        <Space orientation="vertical" size={12} style={{ width: '100%' }}>
          {error && <Alert type="error" title={error} />}
          <Table
            size="small"
            rowKey="code"
            pagination={false}
            scroll={{ x: 660 }}
            dataSource={rows}
            columns={[
              { title: '奖项', dataIndex: 'level' },
              { title: '奖品', dataIndex: 'name' },
              {
                title: '总数量',
                render: (_, row) => (
                  <InputNumber
                    aria-label={row.level + '总数量'}
                    value={row.totalStock}
                    disabled={saving}
                    precision={0}
                    min={row.issuedCount}
                    max={9999}
                    onChange={(totalStock) => change(row.code, { totalStock })}
                  />
                ),
              },
              { title: '已中出', dataIndex: 'issuedCount' },
              ...(rows.some((row) => row.retiredRedeemed)
                ? [{ title: '其中已删除用户已领取', dataIndex: 'retiredRedeemed' }]
                : []),
              {
                title: '剩余',
                render: (_, row) => (row.totalStock == null ? '—' : row.totalStock - row.issuedCount),
              },
              {
                title: '中奖概率（%）',
                render: (_, row) => (
                  <InputNumber
                    aria-label={row.level + '中奖概率'}
                    value={row.probabilityBps == null ? null : row.probabilityBps / 100}
                    disabled={saving}
                    min={0}
                    max={100}
                    precision={2}
                    step={0.01}
                    onChange={(v) => change(row.code, { probabilityBps: v == null ? null : Math.round(v * 100) })}
                  />
                ),
              },
            ]}
          />
          <Alert
            type={invalid ? 'warning' : 'info'}
            title={`总中奖概率 ${sum / 100}%，合计不能超过 100%。总数量包含已中出的奖品，抽中已发完的奖项按未中奖处理。`}
          />
          <Button type="primary" loading={saving} disabled={invalid} onClick={save}>
            保存奖品设置
          </Button>
        </Space>
      </Card>
      <FraudUserRemoval
        activityKey={activityKey}
        saving={saving}
        onRemoved={(prizes) => {
          setRows((current) =>
            current.map((row) => {
              const updated = prizes.find((p) => p.code === row.code)
              return updated
                ? { ...row, issuedCount: updated.issuedCount, retiredRedeemed: updated.retiredRedeemed }
                : row
            }),
          )
        }}
      />
    </>
  )
}

function FraudUserRemoval({ activityKey, saving, onRemoved }) {
  const [userId, setUserId] = useState('')
  const [match, setMatch] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const endpoint = path(activityKey) + '/users/'
  const id = userId.trim()

  async function lookup() {
    if (busy || saving) return
    if (!/^[1-9]\d{0,18}$/.test(id)) {
      setError('请输入有效的微信用户 ID')
      return
    }
    setError('')
    setBusy(true)
    try {
      setMatch(await adminRequest(endpoint + id))
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!match || busy) return
    setBusy(true)
    try {
      const result = await adminRequest(endpoint + match.userId, {
        method: 'DELETE',
        body: JSON.stringify({ version: match.version }),
      })
      onRemoved(result.prizes)
      setUserId('')
      message.success(`已删除用户 ${result.userId} 的活动数据${result.released ? '，奖品已退回库存' : ''}`)
    } catch (e) {
      setError(e.message)
    } finally {
      setMatch(null)
      setBusy(false)
    }
  }
  return (
    <Card size="small" title="反诈问答 · 删除用户信息">
      <Space orientation="vertical" size={12}>
        <span>
          请从「数据表 → 参与总表」复制微信用户 ID。删除后，该用户可重新参加本次活动。微信账号和其他活动不受影响。
        </span>
        <Space wrap>
          <Input
            aria-label="微信用户 ID"
            inputMode="numeric"
            placeholder="输入微信用户 ID"
            style={{ width: 240 }}
            value={userId}
            disabled={busy}
            onPressEnter={lookup}
            onChange={(e) => {
              setUserId(e.target.value)
              setError('')
            }}
          />
          <Button danger loading={busy && !match} disabled={saving || busy || !id} onClick={lookup}>
            查询并删除
          </Button>
        </Space>
        {error && <Alert type="error" title={error} />}
      </Space>
      <Modal
        title="确认删除该用户的反诈活动信息？"
        open={!!match}
        onCancel={() => setMatch(null)}
        okText="确认删除"
        okButtonProps={{ danger: true }}
        confirmLoading={busy}
        cancelText="取消"
        onOk={remove}
        cancelButtonProps={{ disabled: busy }}
        closable={!busy}
        mask={{ closable: false }}
        keyboard={!busy}
      >
        {match && (
          <Space orientation="vertical" size={12}>
            <strong>
              微信用户 ID {match.userId} · {match.name} · {match.phone}
            </strong>
            <span>
              {match.status}
              {match.award && ' · ' + match.award}
            </span>
            <Alert
              type="warning"
              title="操作不可恢复"
              description={
                '将删除本次报名、答题、抽奖和领奖记录，访问统计保留并解除用户关联。' +
                (!match.award
                  ? ''
                  : match.redeemed
                    ? '奖品已领取，不退回库存。'
                    : '原兑奖码立即失效，奖品退回库存。')
              }
            />
          </Space>
        )}
      </Modal>
    </Card>
  )
}
