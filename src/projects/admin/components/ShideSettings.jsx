import { useState } from 'react'
import { Button, Card, Input, Modal, Space, Typography, message } from 'antd'
import { adminRequest } from '../api'

export default function ShideSettings({ activity }) {
  const [userId, setUserId] = useState('')
  const [target, setTarget] = useState(null)
  const [clearing, setClearing] = useState(false)
  const base = '/admin/activities/' + encodeURIComponent(activity.activityKey) + '/shide'
  const link = window.location.origin + '/shide/' + encodeURIComponent(activity.activityKey) + '?debug'
  const valid = (id) => /^[1-9]\d{0,18}$/.test(id) && BigInt(id) <= 9223372036854775807n

  async function clear() {
    if (!target || clearing) return
    setClearing(true)
    try {
      await adminRequest(base + '/users/' + target.userId, {
        method: 'DELETE',
      })
      message.success('已清除用户 ' + target.userId + ' 的活动记录')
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
      <Card size="small" title="日期查看">
        <Space direction="vertical" style={{ width: '100%' }}>
          <Typography.Text copyable={{ text: link }}>{link}</Typography.Text>
          <Typography.Text type="secondary">
            通过此链接可切换活动日期查看对应内容；登记、学习计时、答题和积分均按正常活动规则记录。
          </Typography.Text>
        </Space>
      </Card>
      <Card size="small" title="按微信用户 ID 清除活动数据">
        <Space direction="vertical">
          <Typography.Text type="secondary">
            可在数据表中查询微信用户
            ID。清除该用户的登记信息、全部日期的学习进度、抽题、答卷和积分，保留微信账号、访问统计和其他活动数据。
          </Typography.Text>
          <Space wrap>
            <Input
              inputMode="numeric"
              placeholder="输入微信用户 ID"
              value={userId}
              onChange={(e) => setUserId(e.target.value.trim())}
            />
            <Button danger disabled={!valid(userId)} onClick={() => setTarget({ userId })}>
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
        <Typography.Text type="danger">包含登记信息，清除后不可恢复。</Typography.Text>
      </Modal>
    </>
  )
}
