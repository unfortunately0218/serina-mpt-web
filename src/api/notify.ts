import request from '@/utils/http'

/**
 * 通知测试接口（短信 / 邮件真实发送探测）
 * POST /api/notify/test-sms、/api/notify/test-email
 *
 * 请求时关闭统一错误提示，由页面 catch 后用 ElMessage.error
 * 展示后端透传的平台错误（火山 errorCode::message / SMTP 未配置等）。
 */

/** 测试发送短信到指定手机号 */
export function testSms(target: string) {
  return request.post<string>({
    url: '/api/notify/test-sms',
    data: { target },
    showErrorMessage: false
  })
}

/** 测试发送邮件到指定邮箱 */
export function testEmail(target: string) {
  return request.post<string>({
    url: '/api/notify/test-email',
    data: { target },
    showErrorMessage: false
  })
}
