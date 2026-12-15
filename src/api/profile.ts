import request from '@/utils/http'
import { uploadFileToStorage } from '@/utils/chunkUpload'

/**
 * 个人中心：头像上传 / 手机邮箱安全换绑
 *
 * 与后端 /api/profile/** 对齐（需登录 + 签名，http 已处理）。
 */

/** 头像上传响应 */
export interface AvatarUploadResult {
  key: string
  url: string
}

/** 最近登录记录 */
export interface LoginRecord {
  id?: number | null
  action: string
  /** 1-成功 0-失败 */
  status: number
  ip?: string | null
  userAgent?: string | null
  createTime?: string | null
}

/** 个人菜单显示设置 */
export interface UserMenuOptionNode {
  id: number
  name: string
  path: string
  children?: UserMenuOptionNode[]
}

export interface UserMenuOptions {
  items: UserMenuOptionNode[]
  hiddenPaths: string[]
}

/** 当前账号可管理的菜单树与已隐藏路径 */
export function fetchMenuOptions() {
  return request.get<UserMenuOptions>({
    url: '/api/profile/menu-options'
  })
}

/** 保存当前账号的菜单显示/隐藏设置 */
export function updateMenuVisibility(hiddenPaths: string[]) {
  return request.put<boolean>({
    url: '/api/profile/menu-visibility',
    data: { hiddenPaths }
  })
}

/**
 * 上传头像：直传对象存储后按 key 绑定
 */
export function uploadAvatar(file: Blob) {
  const fileName = (file as File).name || 'avatar.jpg'
  return uploadFileToStorage(file, { fileName, bizType: 'user-avatar' }).then((key) =>
    request.post<AvatarUploadResult>({
      url: `/api/profile/avatar/key?key=${encodeURIComponent(key)}&fileName=${encodeURIComponent(fileName)}`
    })
  )
}

/**
 * 移除（清空）头像
 */
export function removeAvatar() {
  return request.del<boolean>({
    url: '/api/profile/avatar'
  })
}

/**
 * 发送换绑验证码（新手机号/新邮箱 + 安全验证）
 * 已绑定手机号/邮箱时传 ticket，未绑定时传 password。
 */
export function sendChangeContactCode(contact: string, password: string, ticket?: string) {
  return request.post<Api.Auth.SendCodeResult>({
    url: '/api/profile/change-contact/send-code',
    data: { contact, password, ticket }
  })
}

/**
 * 确认换绑（校验验证码）
 */
export function confirmChangeContactCode(verifyId: string, code: string) {
  return request.post<boolean>({
    url: '/api/profile/change-contact/confirm',
    data: { verifyId, code }
  })
}

/** 当前账号可用的安全验证方式 */
export interface SecurityChannel {
  bound: boolean
  channel?: 'phone' | 'email' | string
  maskedContact?: string
  passwordFallback: boolean
}

/** 绑定联系方式验证码发送结果 */
export interface BoundCodeResult extends Api.Auth.SendCodeResult {
  channel: string
  maskedContact: string
}

/** 查询安全验证方式：已绑定手机/邮箱优先，未绑定回退旧密码 */
export function fetchSecurityChannel() {
  return request.get<SecurityChannel>({
    url: '/api/profile/security-channel'
  })
}

/** 向已绑定的手机号/邮箱发送安全验证码 */
export function sendBoundChannelCode() {
  return request.post<BoundCodeResult>({
    url: '/api/profile/verify-bound/send'
  })
}

/**
 * 校验绑定手机号/邮箱验证码，返回 10 分钟一次性的安全票据
 * scene: change-contact | password
 */
export function confirmBoundChannelCode(verifyId: string, code: string, scene: string) {
  return request.post<string>({
    url: '/api/profile/verify-bound/confirm',
    data: { verifyId, code, scene }
  })
}

/**
 * 修改当前登录密码（已绑定手机/邮箱时传 ticket，未绑定时校验旧密码）
 */
export function changePassword(oldPassword: string, newPassword: string, ticket?: string) {
  return request.put<boolean>({
    url: '/api/profile/password',
    data: { oldPassword, newPassword, ticket }
  })
}

/**
 * 最近登录记录（个人中心安全概览）
 */
export function fetchLoginRecords(limit = 8) {
  return request.get<LoginRecord[]>({
    url: '/api/profile/login-records',
    params: { limit }
  })
}
