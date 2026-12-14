import { useState } from 'react'
import { Button, Card, Input, Modal, Select, Space, Typography, message } from 'antd'
import { adminRequest } from '../api'

const scopes = { debug: '仅测试数据', formal: '仅正式数据', all: '正式和测试数据' }

export default function ShideSettings({ activity, initialIds }) {
  const [ids, setIds] = useState(initialIds.join('、'))
  const [userId, setUserId] = useState('')
  const [scope, setScope] = useState('debug')
  const [target, setTarget] = useState(null)
  const [saving, setSaving] = useState(false)
  const [clearing, setClearing] = useState(false)
  const base = '/admin/activities/' + encodeURIComponent(activity.activityKey) + '/shide'
  const link = window.location.origin + '/shide/' + encodeURIComponent(activity.activityKey) + '?debug'
  const valid = (id) => /^[1-9]\d{0,18}$/.test(id) && BigInt(id) <= 9223372036854775807n

  async function save() {
    const testUserIds = [...new Set(ids.split(/[\s,，、]+/).filter(Boolean))]
    if (!testUserIds.every(valid)) return message.warning('请输入有效的微信用户 ID')
    setSaving(true)
    try {
      const result = await adminRequest(base + '/test-users', {
        method: 'POST',
        body: JSON.stringify({ testUserIds }),
      })
      setIds(result.testUserIds.join('、'))
      message.success('测试名单已保存')
    } catch (e) {
      message.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function clear() {
    if (!target || clearing) return
    setClearing(true)
    try {
      const { cleared } = await adminRequest(base + '/users/' + target.userId + '/' + target.scope, {
        method: 'DELETE',
      })
      message.success(
        '已清除用户 ' +
          target.userId +
          ' 的正式记录 ' +
          cleared.formal +
          ' 天、测试记录 ' +
          cleared.debug +
          ' 天',
      )
      setTarget(null)
      setUserId('')
    } catch (e) {
      message.error(e.message)
    } finally {
      setClearing(false)
    }
  }

  return (
    <>
      <Card size="small" title="日期调试与测试人员">
        <Space direction="vertical" style={{ width: '100%' }}>
          <Typography.Text copyable={{ text: link }}>{link}</Typography.Text>
          <Typography.Text type="secondary">
            名单内的微信用户可切换日期、跳过计时和测试答题。测试不计入正式成绩和概览。用逗号或换行分隔
            ID，清空后保存可关闭测试。
          </Typography.Text>
          <Input.TextArea
            aria-label="测试人员 ID"
            value={ids}
            rows={2}
            disabled={saving}
            onChange={(e) => setIds(e.target.value)}
          />
          <Button type="primary" onClick={save} loading={saving}>
            保存测试名单
          </Button>
        </Space>
      </Card>
      <Card size="small" title="按微信用户 ID 清除活动数据">
        <Space direction="vertical">
          <Typography.Text type="secondary">
            可在数据表中查询微信用户
            ID。清除所选范围内全部日期的学习进度、抽题、答卷和积分，保留微信账号、测试名单、访问统计和其他活动数据。
          </Typography.Text>
          <Space wrap>
            <Input
              inputMode="numeric"
              placeholder="输入微信用户 ID"
              value={userId}
              onChange={(e) => setUserId(e.target.value.trim())}
            />
            <Select
              aria-label="清除范围"
              style={{ width: 180 }}
              value={scope}
              onChange={setScope}
              options={Object.entries(scopes).map(([value, label]) => ({ value, label }))}
            />
            <Button danger disabled={!valid(userId)} onClick={() => setTarget({ userId, scope })}>
              清除该用户数据
            </Button>
          </Space>
        </Space>
      </Card>
      <Modal
        title="确认清除该用户的活动数据？"
        open={!!target}
        onCancel={() => {
          if (!clearing) setTarget(null)
        }}
        onOk={clear}
        confirmLoading={clearing}
        okButtonProps={{ danger: true }}
        okText="确认清除"
        cancelText="取消"
      >
        <p>
          {activity.title}（{activity.activityKey}）
        </p>
        <p>
          微信用户 ID <strong>{target?.userId}</strong>
        </p>
        <Typography.Text type="danger">{scopes[target?.scope]}，清除后不可恢复。</Typography.Text>
      </Modal>
    </>
  )
}
