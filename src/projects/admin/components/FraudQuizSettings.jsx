import { useEffect, useState } from 'react'
import { Alert, Button, Card, InputNumber, Space, Table, message } from 'antd'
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
  )
}
